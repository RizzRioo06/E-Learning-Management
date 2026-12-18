import SearchField from '../../components/SearchField';
import PaginatedList from '../../components/PaginatedList';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/StudentHome.css';
import { courseAPI, categoryAPI, enrollmentAPI } from '../../services/api.js';
import Icon from '../../components/Icon';
import { readSession } from '../../utils/session';

export default function StudentHome() {
  const { user, role } = readSession();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const studentId = role === 'STUDENT' ? user?.studentId || user?.id : null;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [allCourses, allCategories, enrollments] = await Promise.all([
          courseAPI.getAllCourses(), categoryAPI.getAllCategories().catch(() => []),
          studentId ? enrollmentAPI.getEnrollmentsByStudentId(studentId).catch(() => []) : [],
        ]);
        if (cancelled) return;
        const enrolled = new Set(enrollments.map(item => item.courseId));
        setCourses((allCourses || []).filter(course => course.status === 'Published').map(course => ({ ...course, enrolled: enrolled.has(course.courseId) })));
        setCategories(allCategories || []);
      } catch {
        if (!cancelled) setError('We couldn’t load the courses. Please try again.');
      } finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [studentId, retry]);

  const filtered = courses.filter(course => `${course.title} ${course.description || ''}`.toLowerCase().includes(query.trim().toLowerCase()) && (category === 'All' || course.category?.name === category));
  const categoryNames = [...new Set([...categories.map(item => item.name), ...courses.map(item => item.category?.name)].filter(Boolean))];

  return <main className="student-home" id="main-content">
    <section className="catalog-intro">
      <div className="catalog-intro-copy">
        <p className="eyebrow">{studentId ? `Welcome back, ${user.firstName || 'learner'}` : 'A little learning. A lot of possibility.'}</p>
        <h1>{studentId ? <>Keep your curiosity<br/>moving forward.</> : <>Build skills.<br/><span>Make your next move.</span></>}</h1>
        <p className="intro-description">Practical courses, bite-sized lessons, and progress you can see. Find your next subject and learn at your own pace.</p>
        <div className="intro-actions">
          {studentId ? <Link className="btn btn-primary" to="/my-courses">Continue learning <Icon name="arrow" size={17}/></Link> : <a className="btn btn-primary" href="#courses">Explore courses <Icon name="arrow" size={17}/></a>}
          <span className="intro-note"><Icon name="check" size={16}/>Free to explore. Yours to learn.</span>
        </div>
      </div>
      <aside className="learning-note" aria-label="How learning works">
        <div className="learning-note-heading"><span className="note-icon"><Icon name="book" size={24}/></span><span>Your next chapter<br/><strong>starts with one lesson.</strong></span></div>
        <ol>
          <li><span>01</span><div><strong>Find your focus</strong><p>Explore subjects that interest you.</p></div></li>
          <li><span>02</span><div><strong>Learn by doing</strong><p>Work through lessons and quizzes.</p></div></li>
          <li><span>03</span><div><strong>See your progress</strong><p>Earn certificates as you complete courses.</p></div></li>
        </ol>
      </aside>
    </section>
    <section className="catalog-section" id="courses" aria-labelledby="catalog-title">
      <div className="catalog-heading"><div><p className="eyebrow">The course library</p><h2 id="catalog-title">Find something worth learning.</h2></div><span className="catalog-count" aria-live="polite">{!loading && !error && `${filtered.length} ${filtered.length === 1 ? 'course' : 'courses'}`}</span></div>
      <div className="catalog-tools">
        <div className="catalog-filters" aria-label="Filter by category">{['All', ...categoryNames].map(name => <button type="button" key={name} className={category === name ? 'active' : ''} aria-pressed={category === name} onClick={() => setCategory(name)}>{name === 'All' ? 'All subjects' : name}</button>)}</div>
        <SearchField value={query} onChange={setQuery} label="Search courses" placeholder="Search courses…"/>
      </div>
      {loading ? <div className="catalog-state" role="status"><span className="spinner-border spinner-border-sm"/><p>Loading your next opportunity…</p></div> : error ? <div className="catalog-state" role="alert"><Icon name="book" size={30}/><h3>Courses are taking a moment.</h3><p>{error}</p><button type="button" className="btn btn-primary" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : filtered.length === 0 ? <div className="catalog-state"><Icon name="search" size={30}/><h3>{courses.length ? 'No matching courses' : 'New courses are on the way'}</h3><p>{courses.length ? 'Try another subject or a shorter search.' : 'Check back soon for something new to learn.'}</p>{courses.length > 0 && <button className="btn btn-outline-secondary" onClick={() => { setQuery(''); setCategory('All'); }}>Clear filters</button>}</div> : <div className="catalog-grid"><PaginatedList items={filtered} pageSize={6} label="courses" resetKey={`${query}:${category}`}>{(course, index) => <CourseCard key={course.courseId} course={course} index={index}/>}</PaginatedList></div>}
    </section>
    <footer className="catalog-footer"><span>LearnHub · Learning, one step at a time.</span><span>© {new Date().getFullYear()} LearnHub</span></footer>
  </main>;
}

function CourseCard({ course, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = /^(https?:\/\/|data:image\/)/i.test(course.thumbnail || '') && !imageFailed;
  const target = course.enrolled ? `/course-player/${course.courseId}` : `/enroll/${course.courseId}`;
  return <article className="catalog-card">
    <Link to={target} className={`catalog-card-art art-${index % 3}`} tabIndex={-1} aria-hidden="true">
      {image ? <img src={course.thumbnail} alt="" loading="lazy" onError={() => setImageFailed(true)}/> : <><span className="course-art-label">{course.category?.name || 'Learn something new'}</span><Icon name={['book', 'file', 'grid'][index % 3]} size={50}/><span className="course-art-index">{String(index + 1).padStart(2, '0')}</span></>}
      <span className="course-level">{course.level || 'All levels'}</span>
    </Link>
    <div className="catalog-card-body">
      <span className="course-subject">{course.category?.name || 'General'}</span>
      <h3><Link to={target}>{course.title}</Link></h3>
      <p className="course-summary">{course.description || 'Build your knowledge, one lesson at a time.'}</p>
      <p className="course-byline">{course.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : 'LearnHub instructor'}</p>
      <div className="catalog-card-bottom"><span><Icon name="clock" size={15}/>{course.duration || 'Self-paced'}</span><Link to={target}>{course.enrolled ? 'Continue learning' : 'View course'}<Icon name="arrow" size={16}/></Link></div>
    </div>
  </article>;
}

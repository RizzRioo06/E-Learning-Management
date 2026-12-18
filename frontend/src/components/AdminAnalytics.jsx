import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/apiClient';
import Icon from './Icon';
import DataTable from './admin/DataTable';
import SearchField from './SearchField';
import '../pages/styles/AdminAnalytics.css';

const number = value => Math.max(0, Number(value) || 0);
const percent = (part, total) => total > 0 ? Math.min(100, number(part) / total * 100) : 0;
const format = value => number(value).toLocaleString();

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [courseError, setCourseError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    setCourseError('');
    const [summary, catalogue] = await Promise.allSettled([apiClient.get('/analytics/admin'), apiClient.get('/courses')]);
    if (summary.status === 'fulfilled' && summary.value.data?.success) {
      setAnalytics(summary.value.data.data);
      setUpdatedAt(new Date());
    } else setError('The overview couldn’t be refreshed. Please try again.');
    if (catalogue.status === 'fulfilled') setCourses(catalogue.value.data.data || catalogue.value.data || []);
    else setCourseError('Course records couldn’t be loaded.');
    setLoading(false);
  }, []);
  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (!analytics) return <section className="admin-overview"><div className="overview-heading"><div><p className="eyebrow">Platform overview</p><h1>Learning at a glance.</h1></div></div>{loading ? <div className="overview-loading" role="status"><span className="spinner-border spinner-border-sm"/>Loading current platform data…</div> : <div className="alert alert-danger" role="alert"><p>{error || 'No overview data is available.'}</p><button type="button" className="btn btn-outline-secondary" onClick={fetchAnalytics}>Try again</button></div>}</section>;
  const total = number(analytics.totalEnrollments);
  const completed = number(analytics.completedEnrollments);
  const inProgress = number(analytics.inProgressEnrollments);
  const completion = percent(completed, total);
  const published = number(analytics.publishedCourses);
  const draft = number(analytics.draftCourses);
  const courseTotal = number(analytics.totalCourses);
  const filtered = courses.filter(course => `${course.title} ${course.category?.name || ''} ${course.instructor?.firstName || ''} ${course.instructor?.lastName || ''}`.toLowerCase().includes(search.toLowerCase()));
  const metrics = [
    { label: 'Students', value: format(analytics.totalStudents), detail: 'Registered learners', icon: 'users' },
    { label: 'Courses', value: format(courseTotal), detail: `${format(published)} published · ${format(draft)} draft`, icon: 'book' },
    { label: 'Enrollments', value: format(total), detail: `${format(inProgress)} currently in progress`, icon: 'file' },
    { label: 'Completion rate', value: `${completion.toFixed(1)}%`, detail: `${format(completed)} of ${format(total)} enrollments completed`, icon: 'check' },
  ];
  const columns = [
    { key: 'title', label: 'Course', render: course => <div><strong>{course.title}</strong><small className="overview-course-category">{course.category?.name || 'General'}</small></div> },
    { key: 'instructor', label: 'Instructor', render: course => course.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : 'Unassigned' },
    { key: 'status', label: 'Status', render: course => <span className={`record-status ${course.status === 'Published' ? 'published' : 'draft'}`}>{course.status}</span> },
    { key: 'createdAt', label: 'Created', render: course => course.createdAt ? new Date(course.createdAt).toLocaleDateString() : '—' },
  ];
  return <section className="admin-overview" aria-busy={loading}>
    <div className="overview-heading"><div><p className="eyebrow">Platform overview</p><h1>Learning at a glance.</h1><p className="overview-description">A current view of your learners, courses, and learning progress.</p></div><div className="overview-refresh"><span>{updatedAt && `Updated ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}</span><button type="button" className="btn btn-outline-secondary" disabled={loading} onClick={fetchAnalytics}><Icon name="refresh" size={16}/>{loading ? 'Refreshing…' : 'Refresh'}</button></div></div>
    {error && <p className="alert alert-warning" role="alert">{error} Showing the last loaded summary.</p>}
    <div className="overview-metrics">{metrics.map(metric => <article key={metric.label} className="overview-metric"><div className="metric-label"><span>{metric.label}</span><Icon name={metric.icon} size={18}/></div><strong>{metric.value}</strong><p>{metric.detail}</p></article>)}</div>
    <div className="overview-detail-grid">
      <article className="overview-panel"><div className="overview-panel-heading"><h2>Learning progress</h2><span>{format(total)} enrollments</span></div><div className="overview-progress-content"><div className="completion-dial" role="img" aria-label={`${completion.toFixed(1)} percent of enrollments completed`}><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="52" fill="none" stroke="var(--surface-muted)" strokeWidth="10"/><circle cx="64" cy="64" r="52" fill="none" stroke="var(--accent)" strokeWidth="10" strokeDasharray={`${completion * 3.267} 326.726`} transform="rotate(-90 64 64)"/></svg><div><strong>{completion.toFixed(1)}%</strong><span>completed</span></div></div><div className="overview-legend"><div><span className="legend-dot completed"/><span>Completed</span><strong>{format(completed)}</strong></div><div><span className="legend-dot in-progress"/><span>In progress</span><strong>{format(inProgress)}</strong></div><p>Completion is measured across enrollments, including learners taking more than one course.</p></div></div></article>
      <article className="overview-panel"><div className="overview-panel-heading"><h2>Course library</h2><span>{format(courseTotal)} total</span></div><StatusBar label="Published" count={published} total={courseTotal} className="published"/><StatusBar label="Draft" count={draft} total={courseTotal} className="draft"/><div className="overview-team"><div><span>Instructors</span><strong>{format(analytics.totalInstructors)}</strong></div><div><span>Administrators</span><strong>{format(analytics.totalAdmins)}</strong></div></div></article>
    </div>
    <section className="overview-panel overview-records"><div className="list-toolbar"><div><h2>Course records</h2><p>Published courses and drafts across the platform.</p></div><SearchField value={search} onChange={setSearch} label="Search course records"/></div>{courseError ? <p className="alert alert-warning" role="alert">{courseError}</p> : <DataTable columns={columns} data={filtered} resetKey={search} label="courses" pageSize={5} emptyMessage="No courses match this search"/>}</section>
  </section>;
}
function StatusBar({ label, count, total, className }) {
  return <div className="overview-status-row"><div><span>{label}</span><strong>{format(count)} <small>{percent(count, total).toFixed(0)}%</small></strong></div><div className="overview-status-track" role="img" aria-label={`${format(count)} of ${format(total)} courses ${label.toLowerCase()}`}><span className={className} style={{ width: `${percent(count, total)}%` }}/></div></div>;
}

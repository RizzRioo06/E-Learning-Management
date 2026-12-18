import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import ModuleModal from '../../components/ModuleModal';
import CourseModal from '../../components/CourseModal';
import SearchField from '../../components/SearchField';
import PaginatedList from '../../components/PaginatedList';
import Icon from '../../components/Icon';
import { useAuth } from '../../state/AuthContext';
import { useToast } from '../../state/ToastContext';
import { adminCapabilities } from '../../utils/adminPermissions';
import '../styles/InstructorDashboard.css';

export default function CourseManage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { admin } = useAuth();
  const toast = useToast();
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingCourse, setEditingCourse] = useState(false);
  const [moduleEditor, setModuleEditor] = useState(null);
  const canEdit = !admin || adminCapabilities(admin.permissions).manageContent;
  const back = () => navigate(admin ? '/admin' : '/instructor/dashboard');

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [courseResponse, modulesResponse] = await Promise.all([
        apiClient.get(`/courses/${courseId}`, { signal }),
        apiClient.get(`/course-modules/course/${courseId}`, { signal }),
      ]);
      if (signal?.aborted) return;
      setCourse(courseResponse.data.data || courseResponse.data);
      setModules(modulesResponse.data.data || modulesResponse.data || []);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err.response?.status === 404 ? 'This course could not be found.' : err.response?.status === 403 ? 'You don’t have access to manage this course.' : 'We couldn’t load this course and its modules. Check your connection and try again.');
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [courseId]);
  useEffect(() => {
    const controller = new AbortController();
    setSearch('');
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function deleteModule(module) {
    if (!confirm(`Delete “${module.title}” and its lessons? This cannot be undone.`)) return;
    try {
      await apiClient.delete(`/course-modules/${module.moduleId}`);
      setModules(previous => previous.filter(item => item.moduleId !== module.moduleId));
      toast.add('Module deleted');
    } catch (err) { toast.add(err.response?.data?.message || 'The module couldn’t be deleted. Please try again.'); }
  }

  return <main className="course-manage-page"><div className="course-manage-container">
    {loading ? <div className="loading-state large" role="status">Loading course…</div> : error || !course ? <div className="error-state large" role="alert"><h1>Course unavailable</h1><p>{error || 'This course could not be found.'}</p><div className="module-actions"><button className="btn-secondary" onClick={back}><Icon name="back"/>Back to workspace</button><button className="btn-primary" onClick={() => load()}>Try again</button></div></div> : <>
      <header className="manage-top-bar">
        <button className="btn-secondary" onClick={back}><Icon name="back" size={17}/>Workspace</button>
        <div className="manage-top-info"><h1>{course.title}</h1><p>Manage modules and add course content</p></div>
        <span className={`status-badge ${course.status === 'Published' ? 'published' : 'draft'}`}>{course.status}</span>
        {canEdit && <button className="btn-secondary" onClick={() => setEditingCourse(true)}><Icon name="edit" size={17}/>Edit course</button>}
      </header>
      <section className="course-manage-card">
        <div className="section-header"><div><h2>Modules <span className="text-muted">({modules.length})</span></h2><p className="section-subtitle">Organize your lessons, videos, readings, and quizzes.</p></div>{canEdit && <button className="btn-primary" onClick={() => setModuleEditor({})}><Icon name="plus" size={17}/>Add module</button>}</div>
        {!modules.length ? <div className="empty-state large"><Icon name="book" size={32}/><h3>No modules yet</h3><p>{canEdit ? 'Add your first module to start building this course.' : 'This course has no modules yet.'}</p></div> : <div className="modules-list">
          <SearchField value={search} onChange={setSearch} label="Search modules"/>
          <PaginatedList items={modules.filter(item => `${item.title} ${item.description || ''}`.toLowerCase().includes(search.toLowerCase()))} resetKey={`${courseId}-${search}`} emptyMessage="No matching modules" pageSize={5} label="modules">{(module, index) => <article key={module.moduleId} className="module-item">
            <div className="module-number">{index + 1}</div><div className="module-info"><h3>{module.title}</h3><p>{module.description || 'No description provided.'}</p></div>
            <div className="module-actions"><button className="btn-secondary small" onClick={() => navigate(`/instructor/course/${courseId}/module/${module.moduleId}`)}>View lessons<Icon name="arrow" size={16}/></button>{canEdit && <><button className="btn-secondary small" onClick={() => setModuleEditor(module)}><Icon name="edit" size={16}/>Edit</button><button className="btn-icon" aria-label={`Delete module ${module.title}`} onClick={() => deleteModule(module)}><Icon name="trash" size={17}/></button></>}</div>
          </article>}</PaginatedList>
        </div>}
      </section>
    </>}
  </div>
    {editingCourse && <CourseModal course={course} onClose={() => setEditingCourse(false)} onSuccess={() => { setEditingCourse(false); load(); toast.add('Course updated'); }}/>}
    {moduleEditor && <ModuleModal courseId={Number(courseId)} module={moduleEditor.moduleId ? moduleEditor : undefined} onClose={() => setModuleEditor(null)} onSuccess={() => { setModuleEditor(null); load(); toast.add(moduleEditor.moduleId ? 'Module updated' : 'Module created'); }}/>}
  </main>;
}

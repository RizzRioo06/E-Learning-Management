import { useEffect, useId, useRef, useState } from 'react';
import apiClient from '../api/apiClient';
import { categoryAPI } from '../services/api';
import { useAuth } from '../state/AuthContext';
import { readSession } from '../utils/session';
import { findCategoryByName, normalizeCategoryName } from '../utils/categories';
import { formatFileSize, thumbnailError } from '../utils/courseFiles';
import Dialog from './Dialog';
import CloseButton from './CloseButton';
import Icon from './Icon';
import '../styles/course-editor.css';

export default function CourseModal({ course, onClose, onSuccess }) {
  const { admin } = useAuth();
  const prefix = useId();
  const imageInput = useRef(null);
  const readVersion = useRef(0);
  const [form, setForm] = useState({ title: course?.title || '', description: course?.description || '', categoryId: course?.categoryId || null, instructorId: course?.instructorId || null, status: course?.status || 'Draft', thumbnail: course?.thumbnail || '', level: course?.level || 'Beginner', duration: course?.duration || '' });
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState(course?.category?.name || '');
  const [instructors, setInstructors] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [imageName, setImageName] = useState(course?.thumbnail ? 'Current course image' : '');
  const [reading, setReading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const isAdmin = Boolean(admin);

  useEffect(() => {
    let active = true;
    setOptionsLoading(true);
    setOptionsError('');
    Promise.all([categoryAPI.getAllCategories(), isAdmin ? apiClient.get('/instructors').then(response => response.data.data || response.data) : []])
      .then(([categoryList, teacherList]) => {
        if (!active) return;
        setCategories(categoryList || []);
        setInstructors(teacherList || []);
        const current = (categoryList || []).find(category => category.categoryId === course?.categoryId);
        if (current) setCategoryName(current.name);
      })
      .catch(() => { if (active) setOptionsError('We couldn’t load the available categories or instructors.'); })
      .finally(() => { if (active) setOptionsLoading(false); });
    return () => { active = false; };
  }, [isAdmin, course?.categoryId, retry]);
  useEffect(() => () => { readVersion.current += 1; }, []);

  const update = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));
  const chosenCategory = findCategoryByName(categories, categoryName);
  const hasPreview = /^(data:image\/|https?:\/\/)/i.test(form.thumbnail) && !previewFailed;

  function changeImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const validation = thumbnailError(file);
    setImageError(validation);
    if (validation) return;
    const version = ++readVersion.current;
    const reader = new FileReader();
    setReading(true);
    reader.onload = () => {
      if (version !== readVersion.current) return;
      setForm(previous => ({ ...previous, thumbnail: String(reader.result) }));
      setImageName(`${file.name} · ${formatFileSize(file.size)}`);
      setPreviewFailed(false);
      setReading(false);
    };
    reader.onerror = () => { if (version === readVersion.current) { setImageError('This image couldn’t be read. Try another file.'); setReading(false); } };
    reader.readAsDataURL(file);
  }
  function removeImage() {
    readVersion.current += 1;
    setForm(previous => ({ ...previous, thumbnail: '' }));
    setImageName(''); setImageError(''); setPreviewFailed(false); setReading(false);
  }
  async function submit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const instructorId = isAdmin ? form.instructorId : readSession().user?.instructorId;
      if (!instructorId) throw new Error('Choose an instructor for this course.');
      if (optionsLoading || optionsError) throw new Error('Load the available categories before saving.');
      const name = normalizeCategoryName(categoryName);
      if (!name) throw new Error('Choose or enter a category.');
      let category = findCategoryByName(categories, name);
      if (!category) {
        category = await categoryAPI.createCategory(name);
        if (!category?.categoryId) throw new Error('The category couldn’t be saved. Please try again.');
        setCategories(previous => [...previous, category]);
        setCategoryName(category.name);
      }
      const payload = { ...form, title: form.title.trim(), description: form.description.trim(), categoryId: Number(category.categoryId), instructorId: Number(instructorId) };
      if (course) await apiClient.put(`/courses/${course.courseId}`, payload);
      else await apiClient.post('/courses', payload);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'We couldn’t reach LearnHub. Please try again.' : err.message) || 'The course couldn’t be saved.');
    } finally { setSaving(false); }
  }
  const close = () => { if (!saving) onClose(); };

  return <Dialog onClose={close} label={course ? 'Edit course' : 'Create course'} className="workspace-ui course-editor-dialog dialog-lg">
    <form className="course-editor" onSubmit={submit}>
      <div className="modal-header"><div><h2 className="modal-title">{course ? 'Edit course' : 'Create a course'}</h2><p className="editor-intro">Give learners a clear picture of what they’ll learn.</p></div><CloseButton onClick={close} disabled={saving}/></div>
      <div className="modal-body">
        {error && <p className="alert alert-danger" role="alert">{error}</p>}
        {optionsError && <div className="alert alert-warning" role="alert"><p>{optionsError}</p><button type="button" className="btn btn-outline-secondary" onClick={() => setRetry(value => value + 1)}>Try again</button></div>}
        <fieldset disabled={saving} className="editor-fields">
          {isAdmin && <div className="form-group"><label htmlFor={`${prefix}-instructor`}>Instructor</label><select id={`${prefix}-instructor`} className="form-select" name="instructorId" value={form.instructorId || ''} onChange={update} disabled={optionsLoading} required><option value="">Choose an instructor</option>{instructors.map(instructor => <option key={instructor.instructorId || instructor.id} value={instructor.instructorId || instructor.id}>{instructor.firstName} {instructor.lastName} · {instructor.email}</option>)}</select></div>}
          <div className="form-group"><label htmlFor={`${prefix}-title`}>Course title</label><input id={`${prefix}-title`} className="form-control" name="title" value={form.title} onChange={update} placeholder="e.g., Introduction to Web Development" maxLength={255} required/></div>
          <div className="form-group"><label htmlFor={`${prefix}-description`}>Description</label><textarea id={`${prefix}-description`} className="form-control" name="description" value={form.description} onChange={update} rows={4} placeholder="What will learners be able to do after this course?" required/></div>
          <section className="thumbnail-field" aria-labelledby={`${prefix}-thumbnail-label`}>
            <h3 id={`${prefix}-thumbnail-label`}>Course thumbnail <span>Optional</span></h3>
            <div className="thumbnail-upload">
              <div className="thumbnail-preview">{hasPreview ? <img src={form.thumbnail} alt="Course thumbnail preview" onError={() => setPreviewFailed(true)}/> : <div><Icon name="image" size={28}/><span>{form.thumbnail ? 'Preview unavailable' : 'Add a course image'}</span></div>}</div>
              <div className="thumbnail-upload-details"><p className="thumbnail-file-name">{reading ? 'Reading image…' : imageName || 'No image selected'}</p><p className="form-hint">Up to 2 MB. A 16:9 image works best.</p><div className="thumbnail-actions"><input ref={imageInput} id={`${prefix}-image`} type="file" accept="image/*" onChange={changeImage} className="visually-hidden" tabIndex={-1} aria-label="Choose course thumbnail"/><button type="button" className="btn btn-outline-secondary" disabled={reading} onClick={() => imageInput.current?.click()}><Icon name="upload" size={17}/>{form.thumbnail ? 'Replace image' : 'Choose image'}</button>{form.thumbnail && <button type="button" className="btn btn-outline-danger" onClick={removeImage}><Icon name="trash" size={16}/>Remove</button>}</div></div>
            </div>
            {imageError && <p className="field-error" role="alert">{imageError}</p>}
          </section>
          <div className="editor-grid"><div className="form-group"><label htmlFor={`${prefix}-level`}>Level</label><select id={`${prefix}-level`} className="form-select" name="level" value={form.level} onChange={update} required><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div><div className="form-group"><label htmlFor={`${prefix}-duration`}>Duration <span className="optional-label">Optional</span></label><input id={`${prefix}-duration`} className="form-control" name="duration" value={form.duration} onChange={update} placeholder="e.g., 6 weeks" maxLength={100}/></div></div>
          <div className="editor-grid"><div className="form-group"><label htmlFor={`${prefix}-category`}>Category</label><input id={`${prefix}-category`} className="form-control" list={`${prefix}-categories`} value={categoryName} onChange={event => setCategoryName(event.target.value)} placeholder={optionsLoading ? 'Loading categories…' : 'Choose or type a new category'} autoComplete="off" maxLength={100} disabled={optionsLoading} aria-describedby={`${prefix}-category-help`} required/><datalist id={`${prefix}-categories`}>{categories.map(category => <option key={category.categoryId} value={category.name}/>)}</datalist><p className="form-hint" id={`${prefix}-category-help`}>{chosenCategory ? 'Use this existing category, or type a new one.' : normalizeCategoryName(categoryName) ? `“${normalizeCategoryName(categoryName)}” will be created when you save.` : 'Choose an existing category or enter your own.'}</p></div><div className="form-group"><label htmlFor={`${prefix}-status`}>Status</label><select id={`${prefix}-status`} className="form-select" name="status" value={form.status} onChange={update} required><option value="Draft">Draft</option><option value="Published">Published</option></select><p className="form-hint">Drafts stay private until you publish.</p></div></div>
        </fieldset>
      </div>
      <div className="modal-footer"><button type="button" className="btn btn-secondary" disabled={saving} onClick={close}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving || reading || optionsLoading || Boolean(optionsError)}>{saving ? 'Saving…' : course ? 'Save changes' : 'Create course'}<Icon name="arrow" size={17}/></button></div>
    </form>
  </Dialog>;
}

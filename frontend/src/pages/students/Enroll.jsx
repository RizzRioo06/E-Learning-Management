import PaginatedList from '../../components/PaginatedList';
import CloseButton from '../../components/CloseButton';
import Dialog from '../../components/Dialog';
import { useToast } from '../../state/ToastContext';
import Icon from '../../components/Icon';
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom'
import { courseAPI, enrollmentAPI, courseModuleAPI, courseContentAPI, instructorAPI } from '../../services/api.js'

export default function Enroll() {
  const toast = useToast();
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [enrolled, setEnrolled] = useState(searchParams.get('enrolled') === '1')
  const [showSignInPrompt, setShowSignInPrompt] = useState(false)
  const [modules, setModules] = useState([])
  const [moduleLoading, setModuleLoading] = useState(false)
  const [courseContents, setCourseContents] = useState({})
  const [, setContentLoading] = useState(false)
  const [instructor, setInstructor] = useState(null)
  const [, setInstructorLoading] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  const fetchModuleContents = useCallback(async (moduleId) => {
    try {
      setContentLoading(true)
      const contentData = await courseContentAPI.getContentsByModuleId(moduleId)
      const sortedContents = contentData?.length
        ? [...contentData].sort((a, b) => a.contentOrder - b.contentOrder)
        : []

      setCourseContents((prev) => ({
        ...prev,
        [moduleId]: sortedContents
      }))
    } catch (err) {
      console.error(`Failed to fetch contents for module ${moduleId}:`, err)
      setCourseContents((prev) => ({
        ...prev,
        [moduleId]: []
      }))
    } finally {
      setContentLoading(false)
    }
  }, []);

  const fetchCourseModules = useCallback(async (courseId) => {
    try {
      setModuleLoading(true)
      const moduleData = await courseModuleAPI.getModulesByCourseId(courseId)

      if (moduleData?.length) {
        const sortedModules = [...moduleData].sort((a, b) => a.moduleOrder - b.moduleOrder)
        setModules(sortedModules)
        for (const module of sortedModules) {
          fetchModuleContents(module.moduleId)
        }
      } else {
        setModules([])
      }
    } catch (err) {
      console.error('Failed to fetch modules:', err)
      setModules([])
    } finally {
      setModuleLoading(false)
    }
  }, [fetchModuleContents]);

  const fetchInstructor = useCallback(async (instructorId) => {
    try {
      setInstructorLoading(true)
      const instructorData = await instructorAPI.getInstructorById(instructorId)
      setInstructor(instructorData)
    } catch (err) {
      console.error(`Failed to fetch instructor ${instructorId}:`, err)
      setInstructor(null)
    } finally {
      setInstructorLoading(false)
    }
  }, []);

  useEffect(() => {
    const fetchCourseAndEnrollmentStatus = async () => {
      try {
        setLoading(true)
        const courseData = await courseAPI.getCourseById(id)
        setCourse(courseData)

        const userData = localStorage.getItem('user')
        const token = localStorage.getItem('token')
        const userRole = localStorage.getItem('userRole')

        if (userData && token && userRole === 'STUDENT') {
          setIsLoggedIn(true)
          const user = JSON.parse(userData)
          try {
            const isEnrolled = await enrollmentAPI.checkEnrollment(user.studentId, id)
            setEnrolled(isEnrolled)
          } catch (err) {
            console.error('Failed to check enrollment status:', err)
          }
        } else {
          setIsLoggedIn(false)
        }

        fetchCourseModules(id)

        if (courseData?.instructorId) {
          fetchInstructor(courseData.instructorId)
        }
      } catch (err) {
        console.error('Failed to fetch course:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchCourseAndEnrollmentStatus()
  }, [id, fetchCourseModules, fetchInstructor])

  const onEnroll = async () => {

    const userData = localStorage.getItem('user')
    const token = localStorage.getItem('token')
    const userRole = localStorage.getItem('userRole')

    if (!userData || !token || userRole !== 'STUDENT') {
      setShowSignInPrompt(true)
      return
    }

    setEnrolling(true)

    try {
      const user = JSON.parse(userData)

      if (!user.studentId) {
        throw new Error('Invalid student information. Please sign in again.')
      }

      await enrollmentAPI.enrollInCourse(user.studentId, id)
      setEnrolled(true)
      toast.add('You’re enrolled. Your first lesson is ready.', { title: 'Enrollment complete' })
    } catch (err) {
      console.error('Failed to enroll:', err)
      toast.add(err?.response?.data?.message || err.message || 'We couldn’t enroll you. Please try again.', { type: 'error', title: 'Enrollment failed' })
    } finally {
      setEnrolling(false)
    }
  }

  const Badge = ({ text }) => (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '0 12px',
        height: 30,
        borderRadius: 999,
        background: 'rgba(255,255,255,0.2)',
        color: '#fff',
        fontWeight: 600,
        fontSize: 12,
        letterSpacing: 0.4
      }}
    >
      {text}
    </span>
  )

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div style={{ maxWidth: 900, margin: '10vh auto', textAlign: 'center' }}>
        <h2>Course not found</h2>
        <p>The course you are looking for does not exist.</p>
        <Link to="/" className="btn btn-primary">Back to courses</Link>
      </div>
    )
  }

  const courseCategory = course.category?.name || 'General'
  const courseLevel = course.level || 'Beginner'
  const courseDuration = course.duration || '6 weeks'
  const createdDate = course.createdAt ? new Date(course.createdAt).toLocaleDateString() : '—'
  const totalLessons = modules.reduce(
    (sum, module) => sum + (courseContents[module.moduleId]?.length || 0),
    0
  )
  const moduleSummary = moduleLoading
    ? 'Loading modules…'
    : modules.length === 0
      ? 'No modules published yet'
      : `${modules.length} ${modules.length === 1 ? 'module' : 'modules'} · ${totalLessons} ${totalLessons === 1 ? 'lesson' : 'lessons'}`

  const renderPrimaryCta = () => <button type="button" className="btn enroll-primary-action" disabled={enrolling} onClick={() => { if (!isLoggedIn) setShowSignInPrompt(true); else if (!enrolled) onEnroll(); else navigate(`/course-player/${course.courseId}`); }}>{enrolling ? 'Enrolling…' : !isLoggedIn ? 'Sign in to enroll' : enrolled ? 'Continue learning' : 'Enroll for free'}<Icon name="arrow" size={17}/></button>;

  const stats = [
    { label: 'Level', value: courseLevel },
    { label: 'Duration', value: courseDuration },
    { label: 'Created', value: createdDate }
  ]

  return (
    <div className="enroll-page" style={{ minHeight: '100vh', background: "var(--canvas)" }}>
      <Dialog open={showSignInPrompt} onClose={() => setShowSignInPrompt(false)} label={isLoggedIn ? 'Enroll to continue' : 'Sign in to enroll'}>
        <div className="modal-header"><h2 className="modal-title">{isLoggedIn ? 'Ready to start learning?' : 'Your next lesson starts here.'}</h2><CloseButton aria-label="Close dialog" onClick={() => setShowSignInPrompt(false)}/></div>
        <div className="modal-body"><p className="mb-0">{isLoggedIn ? 'Enroll in this course to access its lessons and track your progress.' : 'Sign in with a student account to enroll and save your learning progress.'}</p></div>
        <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowSignInPrompt(false)}>Not now</button><button type="button" className="btn btn-primary" onClick={() => { setShowSignInPrompt(false); if (isLoggedIn) onEnroll(); else navigate('/student/signin'); }}>{isLoggedIn ? 'Enroll for free' : 'Sign in'}</button></div>
      </Dialog>

      <div className="container" style={{ padding: '48px 16px 64px', maxWidth: 1220 }}>
        <div className="enroll-hero"
          style={{
            background: "var(--accent)",
            borderRadius: 12,
            padding: 40,
            marginBottom: 48,
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: "var(--shadow-sm)"
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: "var(--accent)",
              opacity: 0.4
            }}
          ></div>
          <div style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 32, gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))' }}>
            <div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                <Badge text={courseCategory} />
                <Badge text={courseLevel} />
                <Badge text={courseDuration} />
              </div>
              <h1 style={{ fontSize: '2.75rem', fontWeight: 800, marginBottom: 12 }}>{course.title}</h1>
              <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.92)', lineHeight: 1.65, marginBottom: 28 }}>
                {course.description || 'Learn industry-ready skills with immersive lessons, guided projects, and mentor support.'}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                {renderPrimaryCta()}
                <Link
                  to="/"
                  style={{
                    padding: '12px 22px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.35)',
                    color: 'white',
                    textDecoration: 'none',
                    fontWeight: 600
                  }}
                >
                  Back to catalog
                </Link>
              </div>
              {enrolled && (
                <p style={{ marginTop: 12, color: 'rgba(255,255,255,0.85)' }}>You are already enrolled in this course.</p>
              )}
            </div>
            <div
              style={{
                background: '#fff',
                borderRadius: 12,
                padding: 28,
                color: '#0f172a',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                boxShadow: "var(--shadow-sm)"
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: "var(--accent)" }}>Course overview</span>
                <span style={{ fontSize: 13, color: "var(--accent)" }}>{moduleSummary}</span>
              </div>
              <div style={{ borderRadius: 12, background: "var(--accent-soft)", padding: 20, textAlign: 'center' }}>
                {/^(https?:\/\/|data:image\/)/i.test(course.thumbnail || '') ? (
                  <img src={course.thumbnail} alt={course.title} style={{ width: '100%', borderRadius: 12, objectFit: 'cover', maxHeight: 160 }} />
                ) : (
                  <div style={{ fontSize: 54 }}><Icon name="book" size={48}/></div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {stats.map((stat) => (
                  <div key={stat.label} style={{ flex: 1, minWidth: 120 }}>
                    <div style={{ fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: '#94a3b8' }}>{stat.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="enroll-columns">
          <div>
            <div
              style={{
                background: '#fff',
                borderRadius: 12,
                padding: 32,
                marginBottom: 32,
                boxShadow: "var(--shadow-sm)"
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>Curriculum overview</h2>
                  <p style={{ margin: '6px 0 0', color: "var(--muted)" }}>{moduleSummary}</p>
                </div>
                <span style={{ background: "var(--accent-soft)", color: "var(--accent)", padding: '6px 14px', borderRadius: 999, fontWeight: 600 }}>
                  {modules.length || 0} modules
                </span>
              </div>
              <div style={{ height: 2, background: '#f3f4f6', marginBottom: 20 }}></div>
              {moduleLoading ? (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p style={{ marginTop: 12, color: "var(--muted)" }}>Fetching modules…</p>
                </div>
              ) : modules.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: "var(--muted)" }}>No modules available for this course yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <PaginatedList items={modules} pageSize={5} label="modules">{(module, index) => (
                    <div key={module.moduleId} style={{ display: 'flex', gap: 20 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: "var(--accent-soft)",
                            color: "var(--accent)",
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {index + 1}
                        </div>
                        {index < modules.length - 1 && <div style={{ flexGrow: 1, width: 2, background: "var(--border)", marginTop: 6 }}></div>}
                      </div>
                      <div style={{ flexGrow: 1, padding: 22, borderRadius: 12, background: '#f5f5ff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                          <div>
                            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>{module.title}</h3>
                            <p style={{ margin: '6px 0 0', color: "var(--muted)" }}>
                              {courseContents[module.moduleId]?.length || 0}{' '}
                              {courseContents[module.moduleId]?.length === 1 ? 'lesson' : 'lessons'}
                            </p>
                          </div>
                          <button
                            style={{
                              border: 'none',
                              background: "var(--accent)",
                              color: '#fff',
                              padding: '8px 16px',
                              borderRadius: 12,
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              if (enrolled) {
                                navigate(`/course-player/${course.courseId}`)
                              } else {
                                setShowSignInPrompt(true)
                              }
                            }}
                          >
                            View module
                          </button>
                        </div>
                        {courseContents[module.moduleId] && (
                          <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
                            {courseContents[module.moduleId].slice(0, 3).map((content) => (
                              <div key={content.contentId} style={{ display: 'flex', alignItems: 'center', gap: 12, color: "var(--muted)" }}>
                                <span
                                  style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: 12,
                                    background: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 600,
                                    color: "var(--accent)"
                                  }}
                                >
                                  <Icon name={String(content.contentType).toUpperCase() === 'VIDEO' ? 'play' : String(content.contentType).toUpperCase() === 'QUIZ' ? 'award' : 'file'} size={18}/>
                                </span>
                                <div>
                                  <div style={{ fontWeight: 600 }}>{content.title}</div>
                                  <div style={{ fontSize: 13, color: "var(--muted)" }}>{content.contentType}</div>
                                </div>
                              </div>
                            ))}
                            {courseContents[module.moduleId].length > 3 && (
                              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                                + {courseContents[module.moduleId].length - 3} more items
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}</PaginatedList>
                </div>
              )}
            </div>

            {/* What you'll learn section removed as requested */}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ background: '#fff', borderRadius: 12, padding: 28, boxShadow: "var(--shadow-sm)" }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 18 }}>Course information</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: 0.8 }}>Category</div>
                  <div style={{ fontWeight: 600 }}>{courseCategory}</div>
                </div>
                {course.status && (
                  <div>
                    <div style={{ fontSize: 12, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: 0.8 }}>Status</div>
                    <div style={{ fontWeight: 600 }}>{course.status}</div>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: 0.8 }}>Created</div>
                  <div style={{ fontWeight: 600 }}>{createdDate}</div>
                </div>

              </div>
            </div>

            {instructor && (
              <div className="enroll-instructor" style={{ background: '#0f172a', color: '#fff', borderRadius: 12, padding: 28, boxShadow: "var(--shadow-sm)" }}>
                <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: "#d4e2cd", marginBottom: 8 }}>Instructor</div>
                <h3 style={{ margin: 0 }}>{instructor.fullName || instructor.name}</h3>
                <p style={{ color: "#dce6d7", marginTop: 12 }}>
                  {instructor.bio || 'Experienced instructor guiding students through practical labs and real-world case studies.'}
                </p>
                {instructor.specialization && <p style={{ marginTop: 12, color: "#d4e2cd" }}>{instructor.specialization}</p>}
              </div>
            )}

            {/* Need help card removed as requested */}
          </div>
        </div>
      </div>
    </div>
  )
}


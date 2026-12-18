import SearchField from '../../components/SearchField';
import PaginatedList from '../../components/PaginatedList';
import Icon from '../../components/Icon';
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { certificateAPI, badgeAPI } from '../../services/api.js'

export default function Accomplishments() {
  const navigate = useNavigate()
  const [certificates, setCertificates] = useState([])
  const [search, setSearch] = useState('')
  const [badges, setBadges] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Function to fetch student badges
  const fetchStudentBadges = async (studentId) => {
    try {
      console.log('Fetching badges for student:', studentId);
      const badges = await badgeAPI.getStudentBadges(studentId);
      console.log('Badges data received:', badges);
      return badges;
    } catch (error) {
      console.error('Error fetching student badges:', error);
      return [];
    }
  };

  // Function to fetch student certificates
  const fetchStudentCertificates = async (studentId) => {
    try {
      console.log('Fetching certificates for student:', studentId);
      const certificates = await certificateAPI.getStudentCertificates(studentId);
      console.log('Certificates data received:', certificates);
      return certificates;
    } catch (error) {
      console.error('Error fetching student certificates:', error);
      return [];
    }
  };

  const loadAccomplishments = async () => {
    try {
      setLoading(true);
      setError('');

      // Load user profile from localStorage
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);

        // Load accomplishments if we have a studentId
        if (parsedUser.studentId) {
          try {
            console.log('Loading accomplishments for student:', parsedUser.studentId);

            // Fetch badges and certificates from the backend
            const [badgesData, certificatesData] = await Promise.all([
              fetchStudentBadges(parsedUser.studentId),
              fetchStudentCertificates(parsedUser.studentId)
            ]);

            console.log('Fetched data - Badges:', badgesData, 'Certificates:', certificatesData);

            // Process badges data
            if (badgesData && badgesData.length > 0) {
              // Transform badge data to match our UI needs
              const processedBadges = badgesData.map(badge => ({
                id: badge.userBadgeId || badge.badgeId,
                badgeName: badge.badgeName,
                badgeDescription: badge.badgeDescription,
                badgeIconUrl: badge.badgeIconUrl,
                earnedAt: badge.earnedAt,
                color: getBadgeColor(badge.badgeName)
              }));
              console.log('Processed badges:', processedBadges);
              setBadges(processedBadges);
            } else {
              console.log('No badges found');
              setBadges([]);
            }

            // Process certificates data
            if (certificatesData && certificatesData.length > 0) {
              // Transform certificate data to match our UI needs
              const processedCertificates = certificatesData.map(cert => ({
                id: cert.certificateId,
                courseId: cert.courseId,
                courseTitle: cert.courseTitle,
                issueDate: new Date(cert.issueDate).toLocaleDateString(),
                certId: cert.uniqueCode
              }));
              console.log('Processed certificates:', processedCertificates);
              setCertificates(processedCertificates);
            } else {
              console.log('No certificates found');
              setCertificates([]);
            }
          } catch (err) {
            console.error('Failed to fetch accomplishments:', err);
            // Fall back to localStorage if API fails
            const storedCertificates = localStorage.getItem('certificates');
            if (storedCertificates) {
              setCertificates(JSON.parse(storedCertificates));
            }
            throw new Error('Failed to fetch accomplishments from server. Please try again.');
          }
        } else {
          throw new Error('Student information not found. Please log in again.');
        }
      } else {
        // No user data found, redirect to login
        navigate('/student/signin');
      }
    } catch (err) {
      console.error('Error loading accomplishments:', err);
      setError(err.message || 'Failed to load your accomplishments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccomplishments();
  }, [navigate]);

  // Helper function to assign colors to badges based on name
  const getBadgeColor = (badgeName) => {
    if (!badgeName) return "var(--accent)"; // Default blue

    const name = badgeName.toLowerCase();
    if (name.includes('complete') || name.includes('finish')) return '#10b981'; // Green
    if (name.includes('master') || name.includes('expert')) return '#f59e0b'; // Orange
    if (name.includes('first') || name.includes('start')) return "var(--accent)"; // Blue
    if (name.includes('quiz') || name.includes('test')) return "#7b6b40"; // Purple

    // Generate a consistent color based on the badge name
    const hash = badgeName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colors = ["var(--accent)", '#0ea5a6', '#f59e0b', "#7b6b40", '#10b981', '#ef4444'];
    return colors[hash % colors.length];
  };


  const filteredCertificates = certificates.filter(cert => `${cert.courseTitle} ${cert.certId || ''}`.toLowerCase().includes(search.toLowerCase()));
  const filteredBadges = badges.filter(badge => `${badge.badgeName} ${badge.badgeDescription || ''}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ minHeight: '100vh', background: "var(--canvas)", paddingTop: 24 }}>
      <div className="container" style={{ paddingTop: 24, paddingBottom: 32 }}>
        <div className="row justify-content-center">
          <div className="col-12 col-lg-10">
            {/* Page Title */}
            <div className="page-heading mb-4">
              <div className="d-flex align-items-center">
                <div style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', borderRadius: 12, background: "var(--accent-soft)", color: "var(--accent)", fontSize: 24 }}><Icon name="award"/></div>
                <div className="ms-3">
                  <h2 className="mb-0" style={{ lineHeight: 1.2 }}>Accomplishments</h2>
                  <div style={{ color: "var(--muted)", fontSize: 14 }}>Your certificates and badges</div>
                </div>
              </div>
              <div className="d-flex gap-2">
                <Link to="/" className="btn btn-outline-secondary" style={{ borderRadius: 8 }}>
                  <span className="me-2"><Icon name="grid"/></span>
                  Back to Home
                </Link>
                <Link to="/my-courses" className="btn btn-outline-primary" style={{ borderRadius: 8 }}>
                  <span className="me-2"><Icon name="book"/></span>
                  My Courses
                </Link>
              </div>
            </div>

            {/* Loading state */}
            {loading && (
              <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            )}

            {/* Error state */}
            {!loading && error && (
              <div className="alert alert-danger" role="alert">
                <h4 className="alert-heading">Error!</h4>
                <p>{error}</p>
                <hr />
                <button
                  className="btn btn-warning"
                  onClick={() => {
                    setError('');
                    setLoading(true);
                    loadAccomplishments();
                  }}
                >
                  Try Again
                </button>
              </div>
            )}

            <div className="mb-4"><SearchField value={search} onChange={setSearch} label="Search achievements"/></div>
            {/* Certificates Section */}
            {!loading && !error && (
              <div className="card" style={{ borderRadius: 12, border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                <div className="card-body">
                  <h5 className="card-title mb-4">Certificates</h5>

                  {filteredCertificates.length === 0 ? (
                    <div className="text-center py-5" style={{ background: "var(--surface-muted)", borderRadius: 12 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem', color: "var(--border)" }}><Icon name="book"/></div>
                      <h4>{search ? "No matching certificates" : "No certificates yet"}</h4>
                      <p className="text-muted">Complete courses to earn certificates</p>
                    </div>
                  ) : (
                    <div className="row g-4">
                      <PaginatedList items={filteredCertificates} resetKey={search} pageSize={6} label="certificates">{cert => (
                        <div key={cert.id} className="col-12">
                          <div className="card" style={{ borderRadius: 12, border: "1px solid var(--border)" }}>
                            <div className="card-body">
                              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                                <div className="d-flex align-items-center gap-3">
                                  <div style={{ width: 60, height: 60, display: 'grid', placeItems: 'center', borderRadius: 8, background: "var(--accent-soft)", color: "var(--accent)", fontSize: 28 }}><Icon name="book"/></div>
                                  <div>
                                    <div className="fw-bold" style={{ fontSize: '1.1rem' }}>{cert.courseTitle}</div>
                                    <div style={{ color: "var(--muted)", fontSize: '0.85rem' }}>
                                      Issued on {cert.issueDate} • ID: {cert.certId}
                                    </div>
                                  </div>
                                </div>
                                  <div className="d-flex gap-2">
                                  <Link
                                    to={`/certificate/${cert.courseId}`}
                                    className="btn btn-outline-secondary"
                                    style={{ borderRadius: 8 }}
                                  >
                                    View
                                  </Link>
                                    {/* Download button removed. Only allow download from certificate view page. */}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}</PaginatedList>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Badges Section */}
            {!loading && !error && (
              <div className="card mt-4" style={{ borderRadius: 12, border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                <div className="card-body">
                  <h5 className="card-title mb-4">Badges</h5>
                  {filteredBadges.length === 0 ? (
                    <div className="text-center py-5" style={{ background: "var(--surface-muted)", borderRadius: 12 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem', color: "var(--border)" }}><Icon name="award"/></div>
                      <h4>{search ? "No matching badges" : "No badges yet"}</h4>
                      <p className="text-muted">Complete activities to earn badges</p>
                    </div>
                  ) : (
                    <div className="row g-4">
                      <PaginatedList items={filteredBadges} resetKey={search} pageSize={6} label="badges">{badge => (
                        <div key={badge.id} className="col-12 col-md-4">
                          <div className="card h-100" style={{ borderRadius: 12, border: "1px solid var(--border)" }}>
                            <div className="card-body text-center">
                              <div style={{
                                width: 80,
                                height: 80,
                                borderRadius: '50%',
                                background: badge.color,
                                color: badge.textDark ? "var(--text)" : 'white',
                                fontSize: '2.5rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 16px auto'
                              }}>
                                {badge.badgeIconUrl ? (
                                  <img
                                    src={badge.badgeIconUrl}
                                    alt={badge.badgeName}
                                    style={{ width: '60%', height: '60%', objectFit: 'contain' }}
                                  />
                                ) : (
                                  <span><Icon name="award"/></span>
                                )}
                              </div>
                              <h5 className="fw-bold">{badge.badgeName}</h5>
                              <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>
                                {badge.badgeDescription || 'Earned for your achievements'}
                              </p>
                              {badge.earnedAt && (
                                <div className="mt-2 small text-muted">
                                  Earned on {new Date(badge.earnedAt).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}</PaginatedList>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

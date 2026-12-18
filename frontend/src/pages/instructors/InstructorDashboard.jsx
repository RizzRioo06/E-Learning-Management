import WorkspaceSidebar from '../../components/WorkspaceSidebar';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/InstructorDashboard.css';
import CourseManagement from '../../components/CourseManagement';
import InstructorAnalytics from '../../components/InstructorAnalytics';
import Icon from '../../components/Icon';
import { readSession } from '../../utils/session';

export default function InstructorDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('courses');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, role } = readSession();
  const authenticated = Boolean(user && role === 'INSTRUCTOR');
  useEffect(() => { if (!authenticated) navigate('/instructor/signin', { replace: true }); }, [authenticated, navigate]);
  if (!authenticated) return null;
  return <div className="instructor-dashboard">
    <div className={`dashboard-container ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <WorkspaceSidebar title="Instructor workspace" active={activeTab} onSelect={setActiveTab} collapsed={sidebarCollapsed} onCollapse={setSidebarCollapsed} items={[{id:"courses",label:"My courses",icon:"book"},{id:"analytics",label:"Analytics",icon:"chart"}]}/>
      <main className="dashboard-main">{activeTab === 'courses' ? <CourseManagement/> : <InstructorAnalytics/>}</main>
    </div>
  </div>;
}

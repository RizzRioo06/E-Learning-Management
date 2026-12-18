import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import { AuthProvider } from "./state/AuthContext.jsx";
import { ToastProvider } from "./state/ToastContext.jsx";

import AppFrame from "./components/AppFrame";
import PageError from "./components/PageError";
import "./index.css";
import "./styles/workspace.css";
import "./styles/learning.css";

const router = createBrowserRouter([{ element: <AppFrame/>, errorElement: <PageError/>, children: [
  { path: "/", lazy: async () => ({ Component: (await import("./pages/students/StudentHome.jsx")).default }) },
  { path: "/admin/login", lazy: async () => ({ Component: (await import("./pages/admin/AdminLogin.jsx")).default }) },
  { path: "/student/signin", lazy: async () => ({ Component: (await import("./pages/students/StudentSignIn.jsx")).default }) },
  { path: "/student/signup", lazy: async () => ({ Component: (await import("./pages/students/StudentSignUp.jsx")).default }) },
  { path: "/instructor/signin", lazy: async () => ({ Component: (await import("./pages/instructors/InstructorSignIn.jsx")).default }) },
  { path: "/instructor/signup", lazy: async () => ({ Component: (await import("./pages/instructors/InstructorSignUp.jsx")).default }) },
  { path: "/instructor/dashboard", lazy: async () => ({ Component: (await import("./pages/instructors/InstructorDashboard.jsx")).default }) },
  { path: "/instructor/course/:courseId", lazy: async () => ({ Component: (await import("./pages/instructors/CourseManage.jsx")).default }) },
  {
    path: "/instructor/course/:courseId/module/:moduleId",
    lazy: async () => ({ Component: (await import("./pages/instructors/ModuleContentManage.jsx")).default }),
  },
  { path: "/admin", lazy: async () => ({ Component: (await import("./pages/admin/AdminDashboard.jsx")).default }) },
  { path: "/enroll/:id", lazy: async () => ({ Component: (await import("./pages/students/Enroll.jsx")).default }) },
  { path: "/course-player/:id", lazy: async () => ({ Component: (await import("./pages/instructors/CoursePlayer.jsx")).default }) },
  { path: "/my-courses", lazy: async () => ({ Component: (await import("./pages/students/MyCourses.jsx")).default }) },
  { path: "/accomplishments", lazy: async () => ({ Component: (await import("./pages/students/Accomplishments.jsx")).default }) },
  { path: "/student/settings", lazy: async () => ({ Component: (await import("./pages/students/StudentSettings.jsx")).default }) },
  { path: "/instructor/settings", lazy: async () => ({ Component: (await import("./pages/instructors/InstructorSettings.jsx")).default }) },
  { path: "/forgot-password", lazy: async () => ({ Component: (await import("./pages/ForgotPassword.jsx")).default }) },
  { path: "/reset-password", lazy: async () => ({ Component: (await import("./pages/ResetPassword.jsx")).default }) },
  { path: "/certificate/:id", lazy: async () => ({ Component: (await import("./pages/students/CertificateViewPage.jsx")).default }) },
  { path: "/verify-certificate/:code", lazy: async () => ({ Component: (await import("./pages/students/VerifyCertificate.jsx")).default }) },
  { path: "/verify-certificate", lazy: async () => ({ Component: (await import("./pages/students/VerifyCertificate.jsx")).default }) },
  { path: "/app", lazy: async () => ({ Component: (await import("./App.jsx")).default }) },
]}]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} future={{ v7_startTransition: true }} fallbackElement={<div className="route-loading" role="status"><span className="spinner-border spinner-border-sm"/>Loading LearnHub…</div>} />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>
);

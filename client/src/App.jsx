import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import LoginPage from './pages/LoginPage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentApplications from './pages/student/StudentApplications';
import StudentDocuments from './pages/student/StudentDocuments';
import NewApplication from './pages/student/NewApplication';
import ApplicationDetail from './pages/student/ApplicationDetail';
import DepartmentDashboard from './pages/department/DepartmentDashboard';
import DepartmentApplications from './pages/department/DepartmentApplications';
import ReviewApplication from './pages/department/ReviewApplication';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDepartments from './pages/admin/AdminDepartments';
import ProfilePage from './pages/ProfilePage';
import NotFound from './pages/NotFound';

const DEPT_ROLES = [
  // Level 1
  'medical', 'sports_officer', 'administration', 'placement',
  'lucs', 'library_staff', 'hostel', 'hod',
  // Level 2
  'library_librarian', 'nad_cell', 'store',
  // Level 3
  'accounts',
];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Student routes */}
          <Route
            path="/student"
            element={<ProtectedRoute allowedRoles={['student']} />}
          >
            <Route index element={<StudentDashboard />} />
            <Route path="applications" element={<StudentApplications />} />
            <Route path="applications/new" element={<NewApplication />} />
            <Route path="applications/:id" element={<ApplicationDetail />} />
            <Route path="documents" element={<StudentDocuments />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Department staff routes */}
          <Route
            path="/department"
            element={<ProtectedRoute allowedRoles={DEPT_ROLES} />}
          >
            <Route index element={<DepartmentDashboard />} />
            <Route path="applications" element={<DepartmentApplications />} />
            <Route path="applications/:id" element={<ReviewApplication />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Admin routes */}
          <Route
            path="/admin"
            element={<ProtectedRoute allowedRoles={['admin']} />}
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="applications" element={<DepartmentApplications />} />
            <Route path="applications/:id" element={<ReviewApplication />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Root redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

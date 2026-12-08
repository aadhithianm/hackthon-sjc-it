import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';

import DonorDashboard from './pages/donor/DonorDashboard';
import DonorRequests from './pages/donor/DonorRequests';
import RequesterDashboard from './pages/requester/RequesterDashboard';
import CreateRequest from './pages/requester/CreateRequest';
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';

function AppRoutes() {
  const { resolvedTheme } = useTheme();

  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Toaster position="top-right" theme={resolvedTheme} />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Shared /request dispatch route for requester & coordinator */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['requester', 'coordinator']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/request" element={<CreateRequest />} />
            </Route>

            {/* Donor routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/donor" element={<DonorDashboard />} />
              <Route path="/donor/requests" element={<DonorRequests />} />
              <Route path="/donor/profile" element={<Profile />} />
            </Route>

            {/* Requester routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['requester']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/requester" element={<RequesterDashboard />} />
              <Route path="/requester/create" element={<CreateRequest />} />
              <Route path="/requester/profile" element={<Profile />} />
            </Route>

            {/* Coordinator routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['coordinator']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/coordinator" element={<CoordinatorDashboard />} />
              <Route path="/coordinator/create" element={<CreateRequest />} />
              <Route path="/coordinator/profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppRoutes />
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;

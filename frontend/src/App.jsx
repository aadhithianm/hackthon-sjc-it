import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';

// Role pages
import DonorDashboard from './pages/donor/DonorDashboard';
import DonorRequests from './pages/donor/DonorRequests';
import RequesterDashboard from './pages/requester/RequesterDashboard';
import CreateRequest from './pages/requester/CreateRequest';
import HospitalDashboard from './pages/hospital/HospitalDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import HospitalApprovals from './pages/admin/HospitalApprovals';
import VerificationQueue from './pages/admin/VerificationQueue';
import BloodRequestsMonitor from './pages/admin/BloodRequestsMonitor';
import ReportsAnalytics from './pages/admin/ReportsAnalytics';
import SystemSettings from './pages/admin/SystemSettings';

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                borderRadius: '16px',
                padding: '16px',
              },
            }}
          />
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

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
              <Route path="/donor/history" element={<DonorDashboard />} />
              <Route path="/donor/verification" element={<Profile />} />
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
              <Route path="/requester/track" element={<RequesterDashboard />} />
              <Route path="/requester/history" element={<RequesterDashboard />} />
              <Route path="/requester/verification" element={<Profile />} />
              <Route path="/requester/profile" element={<Profile />} />
            </Route>

            {/* Hospital routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/hospital" element={<HospitalDashboard />} />
              <Route path="/hospital/create-request" element={<CreateRequest />} />
              <Route path="/hospital/active" element={<HospitalDashboard />} />
              <Route path="/hospital/verify-donors" element={<Profile />} />
              <Route path="/hospital/history" element={<HospitalDashboard />} />
              <Route path="/hospital/reports" element={<HospitalDashboard />} />
              <Route path="/hospital/profile" element={<Profile />} />
            </Route>

            {/* Admin routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<UserManagement />} />
              <Route path="/admin/hospitals" element={<HospitalApprovals />} />
              <Route path="/admin/verifications" element={<VerificationQueue />} />
              <Route path="/admin/requests" element={<BloodRequestsMonitor />} />
              <Route path="/admin/reports" element={<ReportsAnalytics />} />
              <Route path="/admin/settings" element={<SystemSettings />} />
            </Route>

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import QRApprovePage from './pages/auth/QRApprovePage';

// Dashboard Pages
import DashboardPage from './pages/dashboard/DashboardPage';
import AppointmentsPage from './pages/dashboard/AppointmentsPage';
import PatientsPage from './pages/dashboard/PatientsPage';
import PrescriptionsPage from './pages/dashboard/PrescriptionsPage';
import LabResultsPage from './pages/dashboard/LabResultsPage';
import ReportsPage from './pages/dashboard/ReportsPage';
import SettingsPage from './pages/dashboard/SettingsPage';
import StaffManagementPage from './pages/dashboard/StaffManagementPage';

import ProfilePage from './pages/dashboard/ProfilePage';

// All dashboard pages are now fully implemented

function App() {
    return (
        <ThemeProvider>
            <LanguageProvider>
                <BrowserRouter>
                    <Routes>
                        <Route element={<AuthLayout />}>
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />
                            <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
                        </Route>

                        {/* QR Approve Route (public but requires auth token) */}
                        <Route path="/qr-approve/:token" element={<QRApprovePage />} />

                        {/* Protected Routes - Dashboard Layout */}
                        <Route
                            element={
                                <ProtectedRoute>
                                    <DashboardLayout />
                                </ProtectedRoute>
                            }
                        >
                            <Route path="/" element={<DashboardPage />} />
                            <Route path="/profile" element={<ProfilePage />} />
                            <Route path="/patients" element={<PatientsPage />} />
                            <Route path="/appointments" element={<AppointmentsPage />} />
                            <Route path="/prescriptions" element={<PrescriptionsPage />} />
                            <Route path="/lab-results" element={<LabResultsPage />} />
                            <Route path="/reports" element={<ReportsPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="/staff" element={<StaffManagementPage />} />
                        </Route>

                        {/* Fallback */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </LanguageProvider>
        </ThemeProvider>
    );
}

export default App;

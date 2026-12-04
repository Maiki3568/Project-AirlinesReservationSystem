import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { BookingSearchPage } from './pages/BookingSearchPage';
import { FlightDetailsPage } from './pages/FlightDetailsPage';
import { HomePage } from './pages/HomePage';
import { LoginRegisterPage } from './pages/LoginRegisterPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { UserAccountPage } from './pages/UserAccountPage';
import { AdminBookingManagementPage } from './pages/admin/AdminBookingManagementPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminFlightManagementPage } from './pages/admin/AdminFlightManagementPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginRegisterPage />} />
              <Route path="/booking" element={<BookingSearchPage />} />
              <Route path="/flight-details" element={<FlightDetailsPage />} />
              <Route path="/flight-details/:scheduleId" element={<FlightDetailsPage />} />
              <Route
                path="/account"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <UserAccountPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['Administrator', 'Clerk']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/flights"
                element={
                  <ProtectedRoute allowedRoles={['Administrator', 'Clerk']}>
                    <AdminFlightManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <ProtectedRoute allowedRoles={['Administrator', 'Clerk']}>
                    <AdminBookingManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['Administrator']}>
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/policies"
                element={
                  <ProtectedRoute allowedRoles={['Administrator']}>
                    <AdminPoliciesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;

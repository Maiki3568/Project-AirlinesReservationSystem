/**
 * Root application shell defining motion configuration, providers, layout chrome, and role-gated routes.
 */
import React from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { GlobalAirplaneBackground } from './components/GlobalAirplaneBackground';
import { Navbar } from './components/Navbar';
import { TooltipProvider } from './components/ui/tooltip';
import { AuthProvider } from './context/AuthContext';
import { BookingSearchPage } from './pages/BookingSearchPage';
import { FlightDetailsPage } from './pages/FlightDetailsPage';
import { HomePage } from './pages/HomePage';
import { Contact } from './pages/Contact';
import { About } from './pages/About';
import { FAQs } from './pages/FAQs';
import { Gallery } from './pages/Gallery';
import { LoginRegisterPage } from './pages/LoginRegisterPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { UserAccountPage } from './pages/UserAccountPage';
import { AdminBookingManagementPage } from './pages/admin/AdminBookingManagementPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminFlightManagementPage } from './pages/admin/AdminFlightManagementPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={200}>
          <AuthProvider>
            <BrowserRouter>
              <GlobalAirplaneBackground />
              <div className="min-h-screen flex flex-col relative">
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginRegisterPage />} />
                    <Route path="/booking" element={<BookingSearchPage />} />
                    <Route path="/flight-details" element={<FlightDetailsPage />} />
                    <Route path="/flight-details/:scheduleId" element={<FlightDetailsPage />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/faqs" element={<FAQs />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/404" element={<NotFoundPage />} />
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
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </main>
                <Footer />
              </div>
              <Toaster position="top-right" richColors closeButton />
            </BrowserRouter>
          </AuthProvider>
        </TooltipProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
};

export default App;

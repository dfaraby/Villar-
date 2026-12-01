import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { VillaProvider } from './context/VillaContext';
import { ScrollToTop } from './components/common/ScrollToTop';
import { OwnerRoute, GuestRoute, AuthRoute } from './components/auth/ProtectedRoute';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { OwnerLayout } from './layouts/OwnerLayout';
import { GuestLayout } from './layouts/GuestLayout';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { VillasPage } from './pages/public/VillasPage';
import { VillaDetailPage } from './pages/public/VillaDetailPage';
import { DestinationsPage } from './pages/public/DestinationsPage';
import { DestinationDetailPage } from './pages/public/DestinationDetailPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { FAQPage } from './pages/public/FAQPage';
import { ContactPage } from './pages/public/ContactPage';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { OwnerInvitationRegisterPage } from './pages/auth/OwnerInvitationRegisterPage';
import { UnauthorizedPage } from './pages/common/UnauthorizedPage';
import { NotificationsPage } from './pages/common/NotificationsPage';
import { ProfileRedirect } from './pages/common/ProfileRedirect';

// Payment & Invoice Pages
import { PaymentPage } from './pages/payment/PaymentPage';
import { InvoicePage } from './pages/payment/InvoicePage';

// Owner Management Pages
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { OwnerProperties } from './pages/owner/OwnerProperties';
import { OwnerUnits } from './pages/owner/OwnerUnits';
import { OwnerBookings } from './pages/owner/OwnerBookings';
import { OwnerCalendar } from './pages/owner/OwnerCalendar';
import { OwnerGuests } from './pages/owner/OwnerGuests';
import { OwnerPayments } from './pages/owner/OwnerPayments';
import { OwnerReports } from './pages/owner/OwnerReports';
import { OwnerInvitations } from './pages/owner/OwnerInvitations';
import { OwnerSettings } from './pages/owner/OwnerSettings';

// Guest Portal Pages
import { GuestDashboard } from './pages/guest/GuestDashboard';
import { GuestBookings } from './pages/guest/GuestBookings';
import { GuestPayments } from './pages/guest/GuestPayments';
import { GuestProfile } from './pages/guest/GuestProfile';

export default function App() {
  return (
    <AuthProvider>
      <VillaProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Multi-Page Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/villas" element={<VillasPage />} />
              <Route path="/villas/:id" element={<VillaDetailPage />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/faq" element={<FAQPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Route>

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register/owner" element={<OwnerInvitationRegisterPage />} />
            <Route path="/invitations/accept" element={<OwnerInvitationRegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Common Authenticated Routes */}
            <Route path="/profile" element={<ProfileRedirect />} />
            <Route
              path="/notifications"
              element={
                <AuthRoute>
                  <NotificationsPage />
                </AuthRoute>
              }
            />

            {/* Payment & Invoice Routes */}
            <Route path="/payment/:bookingId" element={<PaymentPage />} />
            <Route path="/invoices/:id" element={<InvoicePage />} />

            {/* Strict Owner Management System (Owner Only) */}
            <Route
              path="/owner"
              element={
                <OwnerRoute>
                  <OwnerLayout />
                </OwnerRoute>
              }
            >
              <Route index element={<Navigate to="/owner/dashboard" replace />} />
              <Route path="dashboard" element={<OwnerDashboard />} />
              <Route path="properties" element={<OwnerProperties />} />
              <Route path="units" element={<OwnerUnits />} />
              <Route path="bookings" element={<OwnerBookings />} />
              <Route path="calendar" element={<OwnerCalendar />} />
              <Route path="guests" element={<OwnerGuests />} />
              <Route path="payments" element={<OwnerPayments />} />
              <Route path="reports" element={<OwnerReports />} />
              <Route path="invitations" element={<OwnerInvitations />} />
              <Route path="settings" element={<OwnerSettings />} />
            </Route>

            {/* Strict Guest Portal (Guest Only) */}
            <Route
              path="/guest"
              element={
                <GuestRoute>
                  <GuestLayout />
                </GuestRoute>
              }
            >
              <Route index element={<Navigate to="/guest/dashboard" replace />} />
              <Route path="dashboard" element={<GuestDashboard />} />
              <Route path="bookings" element={<GuestBookings />} />
              <Route path="payments" element={<GuestPayments />} />
              <Route path="profile" element={<GuestProfile />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </VillaProvider>
    </AuthProvider>
  );
}

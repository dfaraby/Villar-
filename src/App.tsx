import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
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

const TRANSIENT_CACHE_KEYS = [
  'villare_temp_cache',
  'villare_notifications',
  'villare_bookings',
  'villare_payments',
  'villare_properties',
  'villare_units',
  'villare_reviews',
  'villare_audit_logs',
];

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey?: string },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; resetKey?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: unknown) {
    console.error('Uncaught UI render error:', error);
  }

  private handleRecoverReload = () => {
    try {
      for (const key of TRANSIENT_CACHE_KEYS) {
        localStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBFBFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#EAE8E2] shadow-lg p-8 text-center space-y-4">
            <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
              Terjadi Kendala Tampilan
            </h1>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Halaman mengalami gangguan sementara. Silakan muat ulang halaman atau kembali ke beranda.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleRecoverReload}
                className="px-4 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl transition-colors"
              >
                Muat Ulang
              </button>
              <a
                href="/"
                className="px-4 py-2.5 border border-[#DDD7CC] hover:bg-[#FAF8F5] text-[#19201E] text-xs font-semibold rounded-xl transition-colors"
              >
                Ke Beranda
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const RouteErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  return <AppErrorBoundary resetKey={location.pathname}>{children}</AppErrorBoundary>;
};

export default function App() {
  return (
    <AuthProvider>
      <VillaProvider>
        <BrowserRouter>
          <ScrollToTop />
          <RouteErrorBoundary>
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
          </RouteErrorBoundary>
        </BrowserRouter>
      </VillaProvider>
    </AuthProvider>
  );
}

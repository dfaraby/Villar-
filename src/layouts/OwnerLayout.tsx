import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVilla } from '../context/VillaContext';
import { UserAvatar } from '../components/common/UserAvatar';
import {
  LayoutDashboard,
  Building2,
  Layers,
  CalendarDays,
  CalendarCheck,
  Users2,
  CreditCard,
  FileSpreadsheet,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  ExternalLink,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';

export const OwnerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { notifications, markNotificationAsRead, dbSyncError, clearDbSyncError } = useVilla();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifDropdown, setNotifDropdown] = useState(false);

  const safeNotifications = Array.isArray(notifications)
    ? notifications.filter((n) => Boolean(n && typeof n === 'object'))
    : [];
  const unreadCount = safeNotifications.filter((n) => !n.read).length;

  const sidebarLinks = [
    { name: 'Dashboard', path: '/owner/dashboard', icon: LayoutDashboard },
    { name: 'Properties', path: '/owner/properties', icon: Building2 },
    { name: 'Units', path: '/owner/units', icon: Layers },
    { name: 'Bookings', path: '/owner/bookings', icon: CalendarCheck },
    { name: 'Calendar', path: '/owner/calendar', icon: CalendarDays },
    { name: 'Guests', path: '/owner/guests', icon: Users2 },
    { name: 'Payments', path: '/owner/payments', icon: CreditCard },
    { name: 'Reports & Export', path: '/owner/reports', icon: FileSpreadsheet },
    { name: 'Undangan Owner', path: '/owner/invitations', icon: UserPlus },
    { name: 'Settings & Profil', path: '/owner/settings', icon: Settings },
    { name: 'Notifikasi', path: '/notifications', icon: Bell, badge: unreadCount },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar: Fixed on mobile drawer, STICKY & h-screen on desktop */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#141A18] text-[#D8D4C8] border-r border-[#242E2B] flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="h-20 px-6 flex items-center justify-between border-b border-[#242E2B] shrink-0 sticky top-0 bg-[#141A18] z-10">
            <Link to="/owner/dashboard" className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-wider text-white">
                Villaré
              </span>
              <span className="text-[9px] tracking-[0.25em] text-[#B8935A] uppercase font-sans font-medium">
                Owner Portal · Bogor
              </span>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-neutral-400 hover:text-white rounded-lg"
              aria-label="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1">
            {sidebarLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-[#B8935A] text-white font-semibold shadow-md'
                      : 'text-[#9E988A] hover:bg-[#1E2724] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && item.badge > 0 ? (
                    <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Info & Bottom Actions */}
        <div className="p-4 border-t border-[#242E2B] space-y-3 shrink-0 bg-[#141A18]">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 text-xs text-[#9E988A] hover:text-white hover:bg-[#1E2724] rounded-lg transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-[#B8935A]" />
              <span>Lihat Website Publik</span>
            </span>
          </Link>

          <div className="flex items-center justify-between pt-2 px-2 border-t border-[#242E2B]/60">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <UserAvatar
                name={user?.name || 'Owner'}
                avatar={user?.avatar}
                size="md"
                borderClassName="border border-[#B8935A]"
              />
              <div className="truncate">
                <p className="text-xs font-medium text-white truncate">{user?.name || 'Owner'}</p>
                <p className="text-[10px] text-[#8C8474]">OWNER</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 text-neutral-400 hover:text-rose-400 transition-colors"
              title="Keluar (Logout)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area: Independent scroll */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-[#EAE8E2] px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-neutral-600 hover:bg-neutral-100 rounded-lg"
              aria-label="Open Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs text-neutral-400">Wilayah Operasional:</span>{' '}
              <span className="text-xs font-semibold text-neutral-800">Bogor, Jawa Barat, ID</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifDropdown(!notifDropdown)}
                className="relative p-2 text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors"
                title="Notifikasi"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>

              {/* Notification Dropdown */}
              {notifDropdown && (
                <div
                  className="absolute right-0 mt-2 w-80 bg-white border border-[#EAE8E2] rounded-2xl shadow-xl py-3 z-50 animate-in fade-in zoom-in-95 duration-150"
                  onMouseLeave={() => setNotifDropdown(false)}
                >
                  <div className="px-4 pb-2 border-b border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-900">Notifikasi Masuk</span>
                    <span className="text-[10px] text-neutral-400">{unreadCount} belum dibaca</span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-50">
                    {safeNotifications.length === 0 ? (
                      <p className="p-4 text-xs text-center text-neutral-400">Tidak ada notifikasi</p>
                    ) : (
                      safeNotifications.slice(0, 5).map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            setNotifDropdown(false);
                            if (notif.link) navigate(notif.link);
                          }}
                          className={`p-3 text-xs hover:bg-neutral-50 cursor-pointer transition-colors ${
                            !notif.read ? 'bg-[#FAF8F5]' : ''
                          }`}
                        >
                          <p className="font-semibold text-neutral-900">{notif.title}</p>
                          <p className="text-neutral-600 text-[11px] mt-0.5 line-clamp-2">{notif.message}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="pt-2 px-3 border-t border-neutral-100">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifDropdown(false)}
                      className="block w-full py-1.5 text-center text-xs font-semibold text-[#B8935A] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                    >
                      Buka Semua Notifikasi →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-neutral-200" />

            <Link to="/owner/settings" className="flex items-center gap-2 group">
              <UserAvatar
                name={user?.name || 'Owner'}
                avatar={user?.avatar}
                size="sm"
                borderClassName="border border-[#DDD7CC]"
              />
              <span className="text-xs font-semibold text-neutral-800 hidden sm:inline group-hover:text-[#B8935A] transition-colors">
                {user?.name}
              </span>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold text-[#8C734B] bg-[#F7F2E7] rounded">
                Owner
              </span>
            </Link>
          </div>
        </header>

        {/* Routed Subpages */}
        <main className="p-4 sm:p-8 flex-1">
          {dbSyncError && (
            <div className="mb-6 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{typeof dbSyncError === 'string' ? dbSyncError : 'Koneksi sinkronisasi terganggu.'}</span>
              </div>
              <button
                type="button"
                onClick={clearDbSyncError}
                className="text-amber-700 hover:text-amber-900 shrink-0"
                aria-label="Tutup peringatan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVilla } from '../context/VillaContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { Home, Compass, CalendarCheck, CreditCard, User, LogOut, Bell, AlertTriangle, X } from 'lucide-react';

export const GuestLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { notifications, dbSyncError, clearDbSyncError } = useVilla();
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = Array.isArray(notifications)
    ? notifications.filter((n) => Boolean(n && typeof n === 'object' && !n.read)).length
    : 0;
  const firstName =
    (typeof user?.name === 'string' && user.name.trim() ? user.name.trim() : 'Tamu').split(' ')[0];

  const links = [
    { name: 'Dashboard', path: '/guest/dashboard', icon: Home },
    { name: 'Pemesanan Saya', path: '/guest/bookings', icon: CalendarCheck },
    { name: 'Riwayat Pembayaran', path: '/guest/payments', icon: CreditCard },
    { name: 'Notifikasi', path: '/notifications', icon: Bell, badge: unreadCount },
    { name: 'Profil Akun', path: '/guest/profile', icon: User },
    { name: 'Eksplorasi Villa', path: '/villas', icon: Compass },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#EAE8E2] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex flex-col">
            <span className="font-serif text-2xl font-bold tracking-wider text-[#19201E]">
              Villaré
            </span>
            <span className="text-[9px] tracking-[0.25em] text-[#B8935A] uppercase font-sans font-medium -mt-1">
              Guest Portal · Bogor
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-neutral-600">
            {links.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`py-1 flex items-center gap-1.5 transition-colors relative ${
                    active ? 'text-[#19201E] font-semibold border-b-2 border-[#B8935A]' : 'hover:text-[#19201E]'
                  }`}
                >
                  <span>{item.name}</span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-[#B8935A] text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/guest/profile" className="flex items-center gap-2 group">
              <UserAvatar
                name={user?.name || 'Guest'}
                avatar={user?.avatar}
                size="md"
                borderClassName="border border-[#DDD7CC]"
              />
              <span className="text-xs font-semibold text-neutral-800 hidden sm:inline group-hover:text-[#B8935A] transition-colors">
                Halo, {firstName}
              </span>
            </Link>

            <button
              onClick={handleLogout}
              className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors"
              title="Keluar (Logout)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Submenu Bar */}
        <div className="md:hidden flex items-center justify-around border-t border-neutral-100 py-2 bg-[#FAF9F6] text-[11px] overflow-x-auto px-2">
          {links.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1 ${
                location.pathname === item.path ? 'font-bold text-[#B8935A]' : 'text-neutral-600'
              }`}
            >
              <span>{item.name}</span>
              {item.badge !== undefined && item.badge > 0 ? (
                <span className="px-1 text-[8px] font-bold rounded-full bg-[#B8935A] text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">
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
  );
};

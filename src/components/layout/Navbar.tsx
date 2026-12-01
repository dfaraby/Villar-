import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../common/UserAvatar';
import {
  Menu,
  X,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Building2,
  CalendarCheck,
  CreditCard,
  Bell,
  Settings,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Villas', path: '/villas' },
    { name: 'Destinations', path: '/destinations' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'FAQ', path: '/faq' },
    { name: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Top Brand & Location Bar */}
      <div className="bg-[#141A18] text-[#D8D4C8] text-xs py-2 px-4 sm:px-8 border-b border-[#232C29] flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
          <span className="text-[#B8935A] font-semibold tracking-wider">VILLARÉ BOGOR</span>
          <span className="hidden sm:inline text-neutral-400">· “Stay Better, Live Beautifully.”</span>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-neutral-300">
          <span className="hidden md:inline text-neutral-400">Jl. Pajajaran No. 88, Bogor, Jawa Barat</span>
          <a href="tel:+62251888999" className="hover:text-[#B8935A] transition-colors font-medium">
            +62 251 888 999
          </a>
        </div>
      </div>

      {/* Main Luxury Navbar (3-zone Top Bar Contract) */}
      <header className="sticky top-0 z-40 bg-[#FBFBFA]/95 backdrop-blur-md border-b border-[#EAE8E2] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Zone 1: Single text element wordmark in display serif */}
          <Link
            to="/"
            className="flex flex-col group focus:outline-none"
          >
            <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-wider text-[#19201E] group-hover:text-[#B8935A] transition-colors">
              Villaré
            </span>
            <span className="text-[9px] tracking-[0.25em] text-[#8C827A] uppercase -mt-1 font-sans">
              Bogor · Indonesia
            </span>
          </Link>

          {/* Zone 2: Clean 4–6 text navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A5568]">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-1 transition-colors hover:text-[#19201E] ${
                  isActive(link.path)
                    ? 'text-[#19201E] font-semibold'
                    : 'text-[#64748B]'
                }`}
              >
                {link.name}
                {isActive(link.path) && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#B8935A] rounded-full" />
                )}
              </Link>
            ))}
          </nav>

          {/* Zone 3: 1-2 primary actions */}
          <div className="hidden sm:flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium text-[#19201E] bg-[#F2EFE9] hover:bg-[#EAE5DC] rounded-lg border border-[#DDD7CC] transition-colors"
                >
                  <UserAvatar
                    name={user.name}
                    avatar={user.avatar}
                    size="xs"
                    borderClassName="border border-[#B8935A]"
                  />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${
                    user.role === 'OWNER'
                      ? 'bg-[#19201E] text-white'
                      : 'text-[#8A7854] bg-[#F5EEDD]'
                  }`}>
                    {user.role}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
                </button>

                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-white border border-[#EAE8E2] rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2.5 border-b border-neutral-100 bg-[#FAF9F6] rounded-t-2xl flex items-center gap-3">
                      <UserAvatar
                        name={user.name}
                        avatar={user.avatar}
                        size="lg"
                        borderClassName="border border-[#B8935A]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase font-bold text-neutral-400">Masuk sebagai ({user.role})</p>
                        <p className="text-sm font-semibold text-neutral-900 truncate">{user.name}</p>
                        <p className="text-xs text-neutral-400 truncate">{user.email}</p>
                      </div>
                    </div>

                    {/* OWNER Dropdown Links */}
                    {user.role === 'OWNER' && (
                      <div className="py-1">
                        <Link
                          to="/owner/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#B8935A]" />
                          <span>Owner Dashboard</span>
                        </Link>

                        <Link
                          to="/owner/properties"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <Building2 className="w-4 h-4 text-[#B8935A]" />
                          <span>Kelola Properti & Unit</span>
                        </Link>

                        <Link
                          to="/owner/bookings"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <CalendarCheck className="w-4 h-4 text-[#B8935A]" />
                          <span>Daftar Pemesanan</span>
                        </Link>

                        <Link
                          to="/owner/settings"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <Settings className="w-4 h-4 text-[#B8935A]" />
                          <span>Pengaturan Bisnis</span>
                        </Link>
                      </div>
                    )}

                    {/* GUEST Dropdown Links */}
                    {user.role === 'GUEST' && (
                      <div className="py-1">
                        <Link
                          to="/guest/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#B8935A]" />
                          <span>Guest Dashboard</span>
                        </Link>

                        <Link
                          to="/guest/bookings"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <CalendarCheck className="w-4 h-4 text-[#B8935A]" />
                          <span>Pemesanan Saya</span>
                        </Link>

                        <Link
                          to="/guest/payments"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <CreditCard className="w-4 h-4 text-[#B8935A]" />
                          <span>Riwayat Pembayaran</span>
                        </Link>

                        <Link
                          to="/guest/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                        >
                          <UserIcon className="w-4 h-4 text-[#B8935A]" />
                          <span>Profil Akun Tamu</span>
                        </Link>
                      </div>
                    )}

                    {/* Common Authenticated Links */}
                    <div className="border-t border-neutral-100 py-1">
                      <Link
                        to="/notifications"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                      >
                        <Bell className="w-4 h-4 text-[#B8935A]" />
                        <span>Notifikasi</span>
                      </Link>
                    </div>

                    <div className="border-t border-neutral-100 mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors font-medium"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar (Logout)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-medium text-[#19201E] hover:text-[#B8935A] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#19201E] hover:bg-[#28322F] rounded-lg transition-colors shadow-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2.5">
            {user && (
              <Link
                to={user.role === 'OWNER' ? '/owner/settings' : '/guest/profile'}
                className="sm:hidden flex items-center"
                aria-label="Profil Akun"
              >
                <UserAvatar
                  name={user.name}
                  avatar={user.avatar}
                  size="sm"
                  borderClassName="border border-[#B8935A]"
                />
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#19201E] hover:bg-[#F2EFE9] rounded-lg transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#EAE8E2] bg-[#FBFBFA] px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top duration-200">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.path)
                    ? 'bg-[#EFECE6] text-[#19201E] font-semibold'
                    : 'text-[#4A5568] hover:bg-[#F5F3EE]'
                }`}
              >
                {link.name}
              </Link>
            ))}

            <div className="pt-4 border-t border-[#EAE8E2] flex flex-col gap-2">
              {user ? (
                <>
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE0CD] text-xs flex items-center gap-3">
                    <UserAvatar
                      name={user.name}
                      avatar={user.avatar}
                      size="lg"
                      borderClassName="border border-[#B8935A]"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-semibold text-neutral-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-neutral-500">Peran: <strong className="text-[#8C734B]">{user.role}</strong></p>
                    </div>
                  </div>

                  <Link
                    to={user.role === 'OWNER' ? '/owner/dashboard' : '/guest/dashboard'}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 px-4 text-xs font-semibold text-white bg-[#19201E] rounded-xl shadow-sm"
                  >
                    Buka {user.role === 'OWNER' ? 'Owner Dashboard' : 'Guest Dashboard'}
                  </Link>

                  {user.role === 'GUEST' && (
                    <>
                      <Link
                        to="/guest/bookings"
                        onClick={() => setMobileMenuOpen(false)}
                        className="w-full text-center py-2 text-xs font-medium border border-[#DDD7CC] rounded-xl text-[#19201E]"
                      >
                        Pemesanan Saya
                      </Link>
                      <Link
                        to="/guest/payments"
                        onClick={() => setMobileMenuOpen(false)}
                        className="w-full text-center py-2 text-xs font-medium border border-[#DDD7CC] rounded-xl text-[#19201E]"
                      >
                        Riwayat Pembayaran
                      </Link>
                    </>
                  )}

                  <Link
                    to="/notifications"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2 text-xs font-medium border border-[#DDD7CC] rounded-xl text-[#19201E]"
                  >
                    Notifikasi
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full text-center py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
                  >
                    Keluar (Logout)
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 text-xs font-medium border border-[#DDD7CC] rounded-lg text-[#19201E]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 text-xs font-medium bg-[#19201E] text-white rounded-lg"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};

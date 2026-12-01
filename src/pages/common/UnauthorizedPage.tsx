import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, ArrowLeft, LayoutDashboard, LogOut, KeyRound } from 'lucide-react';

export const UnauthorizedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requiredRole = searchParams.get('required');
  const currentRole = searchParams.get('current') || user?.role || 'Tidak Diketahui';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#EAE8E2] shadow-xl p-8 sm:p-10 text-center">
        {/* Shield Icon Badge */}
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <span className="font-serif text-3xl font-bold tracking-wider text-[#19201E]">
          Villaré
        </span>
        <p className="text-[10px] tracking-[0.25em] text-[#B8935A] uppercase mt-0.5 font-sans font-medium">
          Security & Access Isolation
        </p>

        <h1 className="mt-4 font-serif text-xl sm:text-2xl font-semibold text-[#19201E]">
          Akses Ditolak (403 Unauthorized)
        </h1>

        <p className="text-xs text-neutral-600 mt-3 leading-relaxed">
          {user ? (
            <>
              Anda saat ini masuk sebagai{' '}
              <strong className="text-neutral-900 font-semibold">{user.name}</strong> dengan jenis akun{' '}
              <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                {currentRole}
              </span>
              .
            </>
          ) : (
            'Anda belum memiliki sesi login aktif yang sah.'
          )}
        </p>

        <div className="mt-4 p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-left text-xs text-amber-900 space-y-1">
          <p className="font-semibold text-amber-950 flex items-center gap-1.5">
            <span>Kebijakan Hak Akses Villaré:</span>
          </p>
          {requiredRole === 'OWNER' && (
            <p className="text-[11px] text-amber-800 leading-normal">
              Halaman ini merupakan portal privat pengelolaan properti yang hanya dapat diakses oleh akun{' '}
              <strong>Owner (Pemilik Properti)</strong>. Akun Tamu (Guest) tidak diizinkan membuka data finansial, unit, maupun manajemen owner.
            </p>
          )}
          {requiredRole === 'GUEST' && (
            <p className="text-[11px] text-amber-800 leading-normal">
              Halaman ini dikhususkan bagi akun <strong>Guest (Tamu)</strong> untuk mengelola reservasi dan profil pribadi tamu.
            </p>
          )}
          {!requiredRole && (
            <p className="text-[11px] text-amber-800 leading-normal">
              Anda tidak memiliki wewenang hak akses untuk membuka halaman yang diminta.
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2.5">
          {/* Action 1: Return to own dashboard */}
          {user && (
            <Link
              to={user.role === 'OWNER' ? '/owner/dashboard' : '/guest/dashboard'}
              className="w-full py-3 px-4 bg-[#19201E] hover:bg-[#28322F] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-[#B8935A]" />
              <span>Buka Dashboard {user.role === 'OWNER' ? 'Owner' : 'Guest'} Saya</span>
            </Link>
          )}

          {/* Action 2: Login with another account */}
          <button
            onClick={handleLogout}
            className="w-full py-2.5 px-4 bg-[#FAF8F5] hover:bg-[#F2ECE1] border border-[#DDD7CC] text-neutral-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-[#B8935A]" />
            <span>Masuk dengan Akun Lain</span>
          </button>

          {/* Action 3: Logout */}
          {user && (
            <button
              onClick={handleLogout}
              className="w-full py-2.5 px-4 border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar (Logout)</span>
            </button>
          )}

          {/* Action 4: Home */}
          <Link
            to="/"
            className="block text-center pt-2 text-xs text-neutral-500 hover:text-neutral-900 transition-colors flex items-center justify-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda Villaré</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

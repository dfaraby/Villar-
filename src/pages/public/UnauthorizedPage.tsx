import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, ArrowLeft, Home, LayoutDashboard } from 'lucide-react';

export const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-3xl border border-[#EAE8E2] shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div>
          <span className="text-[10px] font-bold font-mono tracking-widest text-rose-600 uppercase bg-rose-50 px-2.5 py-1 rounded-md">
            403 — Forbidden Access
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E] mt-3">
            Akses Tidak Diizinkan
          </h1>
          <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
            Halaman yang Anda coba tuju memerlukan hak akses khusus. Akun Anda saat ini masuk dengan peran{' '}
            <strong className="text-neutral-800 uppercase font-mono">{user?.role || 'Anonim'}</strong>.
          </p>
        </div>

        <div className="p-4 bg-[#FAF9F6] rounded-2xl border border-[#EBE3D5] text-xs text-neutral-600 text-left space-y-1">
          <p className="font-semibold text-neutral-900">Kebijakan Keamanan Akun Villaré:</p>
          <p className="text-[11px] text-neutral-500 leading-relaxed">
            • Portal Owner hanya dapat diakses oleh pemilik properti terverifikasi.<br />
            • Tamu (Guest) dapat mengelola seluruh pemesanan melalui Guest Portal.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {user?.role === 'GUEST' && (
            <Link
              to="/guest/dashboard"
              className="w-full sm:w-auto px-5 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Ke Guest Dashboard</span>
            </Link>
          )}

          {user?.role === 'OWNER' && (
            <Link
              to="/owner/dashboard"
              className="w-full sm:w-auto px-5 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Ke Owner Dashboard</span>
            </Link>
          )}

          <Link
            to="/"
            className="w-full sm:w-auto px-4 py-2.5 border border-[#DDD7CC] hover:bg-[#F2EFE9] text-xs font-medium text-neutral-700 rounded-xl transition-colors flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

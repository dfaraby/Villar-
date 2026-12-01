import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Role } from '../../types';
import { Shield, User, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<Role>('GUEST');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const resolveSafeDestination = (userRole: Role, requestedRedirect?: string | null): string => {
    if (!requestedRedirect) {
      return userRole === 'OWNER' ? '/owner/dashboard' : '/guest/dashboard';
    }

    const decoded = decodeURIComponent(requestedRedirect);

    // Prevent cross-role redirect loops (e.g. Guest trying to go to /owner/dashboard)
    if (userRole === 'GUEST' && decoded.startsWith('/owner')) {
      return '/guest/dashboard';
    }
    if (userRole === 'OWNER' && decoded.startsWith('/guest')) {
      return '/owner/dashboard';
    }

    return decoded;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await login(email, password, selectedRole);
      setIsLoading(false);
      if (res.success && res.user) {
        const dest = resolveSafeDestination(res.user.role, redirect);
        navigate(dest);
      } else {
        setError(res.error || 'Email atau kata sandi tidak sesuai.');
      }
    } catch {
      setIsLoading(false);
      setError('Terjadi kendala saat proses autentikasi.');
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await loginWithGoogle(selectedRole);
      setIsLoading(false);
      if (res.success && res.user) {
        const dest = resolveSafeDestination(res.user.role, redirect);
        navigate(dest);
      } else if (res.error) {
        setError(res.error);
      }
    } catch {
      setIsLoading(false);
      setError('Terjadi kendala saat autentikasi Google.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block group">
          <span className="font-serif text-3xl sm:text-4xl font-semibold tracking-wider text-[#19201E] group-hover:text-[#B8935A] transition-colors">
            Villaré
          </span>
          <p className="text-[10px] tracking-[0.25em] text-[#B8935A] uppercase mt-0.5 font-sans font-medium">
            Stay Better, Live Beautifully.
          </p>
        </Link>
        <h2 className="mt-6 text-xl font-serif text-[#19201E]">
          Masuk ke Akun Anda
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Akses portal manajemen properti atau kelola pemesanan villa Anda.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-[#EAE8E2] shadow-xl">
          {/* Role Selector Tabs */}
          <div className="mb-6">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Pilih Jenis Akun:
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5F4F0] rounded-xl border border-[#EAE8E2]">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('GUEST');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                  selectedRole === 'GUEST'
                    ? 'bg-white text-[#19201E] shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#B8935A]" />
                <span>Guest (Tamu)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedRole('OWNER');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                  selectedRole === 'OWNER'
                    ? 'bg-white text-[#19201E] shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-[#B8935A]" />
                <span>Owner (Pemilik)</span>
              </button>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={selectedRole === 'OWNER' ? 'owner@example.com' : 'guest@example.com'}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-neutral-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-[#B8935A] focus:ring-[#B8935A]"
                />
                <span>Ingat Saya</span>
              </label>
              <Link
                to="/contact"
                className="text-[#B8935A] hover:underline font-medium"
              >
                Bantuan Akun
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#19201E] hover:bg-[#B8935A] text-white font-medium text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
            >
              <span>{isLoading ? 'Memverifikasi...' : 'Masuk Sekarang'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EAE8E2]" />
            <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-medium">atau</span>
            <div className="h-px flex-1 bg-[#EAE8E2]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-white hover:bg-[#F8F7F4] text-[#19201E] border border-[#EAE8E2] rounded-xl text-xs font-semibold flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            <span>Masuk dengan Google</span>
          </button>

          <div className="mt-6 text-center text-xs text-neutral-500 border-t border-neutral-100 pt-4">
            Belum memiliki akun?{' '}
            <Link to="/register" className="text-[#B8935A] font-semibold hover:underline">
              Daftar di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

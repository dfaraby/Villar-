import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Phone, Lock, ArrowRight, Eye, EyeOff, ShieldAlert, CheckSquare, Square } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { registerGuest, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!agreeTerms) {
      setError('Anda harus menyetujui Syarat & Ketentuan serta Kebijakan Privasi Villaré.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setIsLoading(true);
    try {
      // STRICT: Call registerGuest which hardcodes and guarantees GUEST role
      const res = await registerGuest(name, email, phone, password);
      setIsLoading(false);
      if (res.success && res.user) {
        // Guest always navigates to guest dashboard
        navigate('/guest/dashboard');
      } else {
        setError(res.error || 'Pendaftaran gagal.');
      }
    } catch {
      setIsLoading(false);
      setError('Terjadi kendala saat registrasi.');
    }
  };

  const handleGoogleRegister = async () => {
    setError(null);
    if (!agreeTerms) {
      setError('Anda harus menyetujui Syarat & Ketentuan serta Kebijakan Privasi Villaré.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await loginWithGoogle('GUEST');
      setIsLoading(false);
      if (res.success && res.user) {
        navigate('/guest/dashboard');
      } else if (res.error) {
        setError(res.error);
      }
    } catch {
      setIsLoading(false);
      setError('Terjadi kendala saat mendaftar dengan Google.');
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
        <h2 className="mt-6 text-xl sm:text-2xl font-serif text-[#19201E]">
          Pendaftaran Akun Tamu (Guest)
        </h2>
        <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
          Nikmati kemudahan reservasi villa eksklusif di Bogor dengan konfirmasi instan dan layanan concierge.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-[#EAE8E2] shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Anindya Larasati"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>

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
                  placeholder="nama@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08123456789"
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
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-neutral-400 hover:text-neutral-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>

            {/* Terms and Conditions Checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-600 leading-relaxed">
                <button
                  type="button"
                  onClick={() => setAgreeTerms(!agreeTerms)}
                  className="mt-0.5 text-[#B8935A] shrink-0"
                >
                  {agreeTerms ? (
                    <CheckSquare className="w-4 h-4 fill-[#B8935A] text-white" />
                  ) : (
                    <Square className="w-4 h-4 text-neutral-400" />
                  )}
                </button>
                <span>
                  Saya telah membaca dan menyetujui{' '}
                  <span className="text-[#19201E] font-medium underline">Syarat dan Ketentuan</span> serta{' '}
                  <span className="text-[#19201E] font-medium underline">Kebijakan Privasi</span> Villaré.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors shadow-md disabled:opacity-50"
            >
              {isLoading ? (
                <span>Memproses Akun...</span>
              ) : (
                <>
                  <span>Daftar Akun Guest</span>
                  <ArrowRight className="w-4 h-4 text-[#B8935A]" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EAE8E2]" />
            <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-medium">atau</span>
            <div className="h-px flex-1 bg-[#EAE8E2]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-white hover:bg-[#F8F7F4] text-[#19201E] border border-[#EAE8E2] rounded-xl text-xs font-semibold flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            <span>Daftar Guest dengan Google</span>
          </button>

          {/* Notice regarding Owner registration separation */}
          <div className="mt-6 pt-5 border-t border-neutral-100">
            <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE8E2] flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#B8935A] shrink-0 mt-0.5" />
              <div className="text-[11px] text-neutral-600 leading-relaxed">
                <span className="font-semibold text-[#19201E] block mb-0.5">
                  Pemilik Villa (Mitra Owner)?
                </span>
                Pendaftaran akun Owner hanya dapat dilakukan melalui tautan undangan resmi (*Owner Invitation*).
                Hubungi pengelola Villaré untuk proses verifikasi kemitraan.
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-neutral-500">
            Sudah memiliki akun?{' '}
            <Link to="/login" className="font-semibold text-[#B8935A] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

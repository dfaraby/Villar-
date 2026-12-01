import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { OwnerInvitation } from '../../types';
import { VerificationCode } from '../../services/invitationService';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  User,
  Phone,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock,
  CheckSquare,
  Square,
  AlertTriangle,
  XCircle,
  RefreshCw,
} from 'lucide-react';

export const OwnerInvitationRegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const { verifyInvitationToken, registerOwnerWithInvitation } = useAuth();
  const navigate = useNavigate();

  const [isVerifying, setIsVerifying] = useState(true);
  const [status, setStatus] = useState<VerificationCode>('VALID');
  const [invitation, setInvitation] = useState<OwnerInvitation | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checkToken = useCallback(async () => {
    if (!token) {
      setIsVerifying(false);
      setStatus('MISSING_TOKEN');
      setErrorMessage('Token undangan tidak ditemukan pada tautan.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const res = await verifyInvitationToken(token);
      setIsVerifying(false);
      setStatus(res.code);

      if (res.valid && res.invitation) {
        setInvitation(res.invitation);
      } else {
        setErrorMessage(res.error || 'Pemeriksaan undangan gagal.');
      }
    } catch {
      setIsVerifying(false);
      setStatus('SERVER_ERROR');
      setErrorMessage('Gagal menghubungi server untuk memvalidasi token undangan.');
    }
  }, [token, verifyInvitationToken]);

  useEffect(() => {
    checkToken();
  }, [checkToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!agreeTerms) {
      setFormError('Anda harus menyetujui Perjanjian Kemitraan Owner & Tata Kelola Villaré.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (password.length < 6) {
      setFormError('Kata sandi minimal 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerOwnerWithInvitation(token, name, phone, password);
      setIsSubmitting(false);

      if (res.success && res.user) {
        navigate('/owner/dashboard');
      } else {
        setFormError(res.error || 'Aktivasi akun Owner gagal.');
      }
    } catch {
      setIsSubmitting(false);
      setFormError('Terjadi kendala saat aktivasi akun Owner.');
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
          Aktivasi Akun Mitra Owner
        </h2>
        <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
          Sistem Registrasi Privat Berbasis Undangan Terotorisasi.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        {/* State 1: Verifying Loading */}
        {isVerifying ? (
          <div className="bg-white py-12 px-6 sm:px-10 rounded-3xl border border-[#EAE8E2] shadow-xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF8F5] border border-[#EAE8E2] flex items-center justify-center mx-auto">
              <RefreshCw className="w-6 h-6 text-[#B8935A] animate-spin" />
            </div>
            <h3 className="font-serif text-lg text-[#19201E]">Memeriksa Tautan Undangan...</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Sistem sedang memverifikasi token dan masa berlaku ke server Villaré.
            </p>
          </div>
        ) : status === 'EXPIRED' ? (
          /* State 2: Expired */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-amber-200 shadow-xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>

            <div className="text-center">
              <h3 className="font-serif text-lg font-semibold text-amber-900">
                Undangan Telah Kedaluwarsa
              </h3>
              <p className="text-xs text-amber-700 mt-2 leading-relaxed">
                Masa berlaku tautan undangan ini telah habis (melewati batas waktu yang ditetapkan).
              </p>
            </div>

            <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#EAE8E2] text-xs text-neutral-600 space-y-1">
              <p className="font-semibold text-[#19201E]">Langkah selanjutnya:</p>
              <p className="text-[11px] text-neutral-500 leading-relaxed">
                Silakan hubungi pengelola utama Villaré agar menerbitkan tautan undangan baru untuk alamat email Anda.
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-block w-full py-2.5 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          </div>
        ) : status === 'REVOKED' ? (
          /* State 3: Revoked */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-rose-200 shadow-xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
              <XCircle className="w-6 h-6 text-rose-600" />
            </div>

            <div className="text-center">
              <h3 className="font-serif text-lg font-semibold text-rose-900">
                Undangan Telah Dicabut
              </h3>
              <p className="text-xs text-rose-700 mt-2 leading-relaxed">
                Undangan ini telah ditarik atau dibatalkan oleh pengelola sistem Villaré dan tidak lagi dapat digunakan.
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-block w-full py-2.5 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          </div>
        ) : status === 'ALREADY_USED' ? (
          /* State 4: Already Used */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-blue-200 shadow-xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-blue-600" />
            </div>

            <div className="text-center">
              <h3 className="font-serif text-lg font-semibold text-blue-900">
                Undangan Sudah Pernah Digunakan
              </h3>
              <p className="text-xs text-blue-700 mt-2 leading-relaxed">
                Tautan undangan ini sudah berhasil diaktifkan sebelumnya. Silakan langsung masuk menggunakan akun Anda.
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-block w-full py-2.5 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Masuk ke Portal Owner
              </Link>
            </div>
          </div>
        ) : status === 'SERVER_ERROR' ? (
          /* State 5: Temporary Server Error */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-neutral-200 shadow-xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-neutral-600" />
            </div>

            <div className="text-center">
              <h3 className="font-serif text-lg font-semibold text-[#19201E]">
                Gangguan Pemeriksaan Sementara
              </h3>
              <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
                {errorMessage || 'Tidak dapat terhubung ke server untuk memvalidasi token undangan saat ini.'}
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={checkToken}
                className="flex-1 py-2.5 px-4 bg-[#B8935A] hover:bg-[#A3814D] text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Lagi (Retry)</span>
              </button>
              <Link
                to="/login"
                className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-semibold transition-colors"
              >
                Kembali
              </Link>
            </div>
          </div>
        ) : status !== 'VALID' || !invitation ? (
          /* State 6: Invalid Token */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-rose-200 shadow-xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6 text-rose-600" />
            </div>

            <div className="text-center">
              <h3 className="font-serif text-lg font-semibold text-rose-900">
                Tautan Undangan Tidak Valid
              </h3>
              <p className="text-xs text-rose-700 mt-2 leading-relaxed">
                {errorMessage || 'Token undangan tidak terdaftar atau format parameter tautan rusak.'}
              </p>
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-block w-full py-2.5 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          </div>
        ) : (
          /* State 7: Valid Invitation Form */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-[#EAE8E2] shadow-xl space-y-6">
            {/* Invitation Badge */}
            <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200/80 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Undangan Terverifikasi Aktif</span>
              </div>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                Undangan ini secara eksklusif diberikan kepada{' '}
                <strong className="font-semibold text-emerald-900">{invitation.email}</strong> untuk
                peran <strong className="font-semibold text-emerald-900">Owner (Pemilik Villa)</strong>.
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-mono">
                <Clock className="w-3 h-3" />
                <span>Berlaku hingga: {new Date(invitation.expiresAt).toLocaleString('id-ID')}</span>
              </div>
              {invitation.notes && (
                <p className="text-[10px] text-emerald-600 bg-emerald-100/60 p-2 rounded-lg italic">
                  Catatan pengelola: &ldquo;{invitation.notes}&rdquo;
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                  {formError}
                </div>
              )}

              {/* Verified Locked Email */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Alamat Email (Terkunci Sesuai Undangan)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="email"
                    disabled
                    value={invitation.email}
                    className="w-full pl-10 pr-4 py-2.5 bg-neutral-100 border border-neutral-200 rounded-xl text-xs sm:text-sm text-neutral-600 font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Nama Lengkap Pemilik / Pengelola
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Raden Bramantyo"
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
                    placeholder="081298765432"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-[#B8935A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                  Buat Kata Sandi Owner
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
                    className="absolute right-3.5 top-3 text-neutral-400 hover:text-neutral-600 cursor-pointer"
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

              {/* Agreement */}
              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-600 leading-relaxed">
                  <button
                    type="button"
                    onClick={() => setAgreeTerms(!agreeTerms)}
                    className="mt-0.5 text-[#B8935A] shrink-0 cursor-pointer"
                  >
                    {agreeTerms ? (
                      <CheckSquare className="w-4 h-4 fill-[#B8935A] text-white" />
                    ) : (
                      <Square className="w-4 h-4 text-neutral-400" />
                    )}
                  </button>
                  <span>
                    Saya menyatakan bersedia mematuhi{' '}
                    <span className="text-[#19201E] font-medium underline">
                      Perjanjian Kemitraan Owner & Manajemen Villa
                    </span>{' '}
                    serta standar pelayanan Villaré.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Mengaktifkan Akun Owner...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#B8935A]" />
                    <span>Aktivasi Akun Owner</span>
                    <ArrowRight className="w-4 h-4 text-[#B8935A]" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

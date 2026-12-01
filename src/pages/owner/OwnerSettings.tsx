import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/format';
import { User } from '../../types';
import {
  Save,
  CheckCircle2,
  ShieldCheck,
  Building,
  QrCode,
  Bell,
  Camera,
  AlertCircle,
  UserPlus,
  ArrowRight,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits + symbols;
  const bytes = new Uint32Array(12);
  window.crypto.getRandomValues(bytes);
  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < 12; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  return chars.join('');
}

export const OwnerSettings: React.FC = () => {
  const { user, token, updateProfile } = useAuth();

  const [ownerDetail, setOwnerDetail] = useState<User | null>(user);
  const [name, setName] = useState(user?.name || 'Bramantyo Danuartha');
  const [email, setEmail] = useState(user?.email || 'owner@example.com');
  const [phone, setPhone] = useState(user?.phone || '+62 812-9876-5432');
  const [avatar, setAvatar] = useState<string>(user?.avatar || '');
  const [avatarPreview, setAvatarPreview] = useState<string>(user?.avatar || '');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('PT Villaré Hospitality Indonesia');
  const [businessAddress, setBusinessAddress] = useState('Jl. Pajajaran No. 88, Baranangsiang, Kota Bogor, Jawa Barat');
  const [qrisMerchantId, setQrisMerchantId] = useState('VILLARE-BOGOR-98721');
  const [qrisNmid, setQrisNmid] = useState('ID1020039872100');
  const [bankName, setBankName] = useState('Bank Central Asia (BCA)');
  const [bankAccount, setBankAccount] = useState('8320 9182 73');
  const [bankHolder, setBankHolder] = useState('PT Villaré Hospitality Indonesia');
  const [emailNotif, setEmailNotif] = useState(true);
  const [waNotif, setWaNotif] = useState(true);
  const [saved, setSaved] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);

  // Password Management State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarPreview]);

  useEffect(() => {
    if (!user) return;
    setOwnerDetail((prev) => prev || user);
    setName(user.name || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    if (user.avatar) {
      setAvatar(user.avatar);
      setAvatarPreview(user.avatar);
    }
  }, [user?.id, user?.name, user?.email, user?.phone, user?.avatar]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch('/api/users/me', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return { ok: false, json: {} };
        return res.json().then((json) => ({ ok: res.ok, json }));
      })
      .then(({ ok, json }: { ok: boolean; json: any }) => {
        if (active && ok && json.success && json.user) {
          setOwnerDetail(json.user);
          setName(json.user.name || '');
          setEmail(json.user.email || '');
          setPhone(json.user.phone || '');
          if (json.user.avatar) {
            setAvatar(json.user.avatar);
            setAvatarPreview(json.user.avatar);
          }
        }
      })
      .catch(() => {
        // Fallback to AuthContext user
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleCopy = (value: string, key: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const allowedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (!allowedFormats.includes(file.type.toLowerCase())) {
      setPhotoError('Format file tidak didukung. Harap gunakan format JPG, JPEG, PNG, atau WEBP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Ukuran file melebihi batas maksimal 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const resultStr = event.target.result as string;
        setAvatarPreview(resultStr);
        setAvatar(resultStr);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setAvatar('');
    setAvatarPreview('');
    setPhotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaveError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const localUpdated = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      avatar: avatar || undefined,
    };

    if (token) {
      try {
        const res = await fetch('/api/users/me', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            avatar: avatar || '',
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const json = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {};

        if (res.ok && json.success && json.user) {
          setOwnerDetail(json.user);
          updateProfile(json.user);
        } else if (res.status === 404 || !contentType.includes('application/json')) {
          // Static host without /api backend: persist locally
          updateProfile(localUpdated);
          setOwnerDetail((prev) => (prev ? { ...prev, ...localUpdated } : prev));
        } else {
          setProfileSaveError(json.error || 'Gagal menyimpan pembaruan profil Owner.');
          return;
        }
      } catch {
        updateProfile(localUpdated);
        setOwnerDetail((prev) => (prev ? { ...prev, ...localUpdated } : prev));
      }
    } else {
      updateProfile(localUpdated);
      setOwnerDetail((prev) => (prev ? { ...prev, ...localUpdated } : prev));
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);

    if (!currentPassword.trim() || !newPassword.trim() || !confirmNewPassword.trim()) {
      setPwdError('Seluruh kolom password wajib diisi.');
      return;
    }

    if (newPassword.trim().length < 6) {
      setPwdError('Password baru minimal harus terdiri dari 6 karakter.');
      return;
    }

    if (newPassword.trim() !== confirmNewPassword.trim()) {
      setPwdError('Konfirmasi password baru tidak cocok.');
      return;
    }

    if (!token) {
      setPwdError('Sesi autentikasi tidak ditemukan. Silakan login ulang.');
      return;
    }

    setPwdSaving(true);
    try {
      const res = await fetch('/api/users/me/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currentPassword.trim(),
          newPassword: newPassword.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setPwdError(json.error || 'Gagal memperbarui kata sandi.');
      } else {
        if (json.user) {
          setOwnerDetail(json.user);
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setPwdSuccess(json.message || 'Kata sandi akun Owner berhasil diperbarui.');
      }
    } catch {
      setPwdError('Gagal terhubung ke server.');
    } finally {
      setPwdSaving(false);
    }
  };

  const passwordStrength =
    newPassword.length >= 10 && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword)
      ? { label: 'Kuat', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : newPassword.length >= 6
      ? { label: 'Sedang', color: 'text-amber-700 bg-amber-50 border-amber-200' }
      : { label: 'Lemah', color: 'text-rose-700 bg-rose-50 border-rose-200' };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#19201E]">
          Pengaturan Bisnis & Sistem
        </h1>
        <p className="text-xs text-neutral-500 mt-1">
          Kelola profil pemilik, rekening penampung, konfigurasi QRIS merchant, dan notifikasi.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Pengaturan berhasil disimpan ke sistem!</span>
        </div>
      )}

      {profileSaveError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          <span>{profileSaveError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <Building className="w-5 h-5 text-[#B8935A]" />
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">Informasi Bisnis & Profil Owner</h3>
          </div>

          {/* Photo Management */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-4 border-b border-neutral-100">
            <div className="relative group shrink-0">
              {avatarPreview && !avatarLoadError ? (
                <img
                  src={avatarPreview}
                  alt={name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadError(true)}
                  className="w-20 h-20 rounded-full object-cover border-2 border-[#B8935A] shadow-md"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[#FAF8F5] text-[#B8935A] border-2 border-[#EAE0CD] flex items-center justify-center font-bold font-serif text-2xl shadow-sm">
                  {name.charAt(0).toUpperCase() || 'B'}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-1.5 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-full shadow-md transition-colors"
                title="Ganti Foto"
                aria-label="Upload Foto Profil"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoSelect}
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                aria-label="Pilih foto profil"
              />
            </div>

            <div className="space-y-1.5 text-center sm:text-left">
              <p className="text-xs font-semibold text-neutral-800">Foto Profil Pemilik</p>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1 bg-[#FAF8F5] hover:bg-[#F2ECE1] border border-[#DDD7CC] rounded-lg text-xs font-medium text-neutral-700"
                >
                  {avatarPreview ? 'Ganti Foto' : 'Unggah Foto'}
                </button>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-1 border border-rose-200 hover:bg-rose-50 rounded-lg text-xs font-medium text-rose-600"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
              <p className="text-[11px] text-neutral-400">Maks. 5 MB (JPG, PNG, WEBP)</p>
              {photoError && (
                <p className="text-[11px] text-rose-600 font-medium">{photoError}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nama Pemilik / Penanggung Jawab
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Email Akun Owner
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nomor Telepon Operasional
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nama Entitas Perusahaan
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Alamat Kantor Representatif
            </label>
            <input
              type="text"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
            />
          </div>
        </div>

        {/* QRIS & Payment Methods Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <QrCode className="w-5 h-5 text-[#B8935A]" />
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">Konfigurasi QRIS & Rekening Bank</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Merchant ID QRIS
              </label>
              <input
                type="text"
                value={qrisMerchantId}
                onChange={(e) => setQrisMerchantId(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                NMID (National Merchant ID)
              </label>
              <input
                type="text"
                value={qrisNmid}
                onChange={(e) => setQrisNmid(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nama Bank Utama
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Nomor Rekening
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Atas Nama Pemilik Rekening
              </label>
              <input
                type="text"
                value={bankHolder}
                onChange={(e) => setBankHolder(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>
        </div>

        {/* Notifications & Preferences Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <Bell className="w-5 h-5 text-[#B8935A]" />
            <h3 className="font-serif text-lg font-semibold text-[#19201E]">Notifikasi Reservasi & Keamanan</h3>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotif}
                onChange={(e) => setEmailNotif(e.target.checked)}
                className="w-4 h-4 text-[#B8935A] rounded"
              />
              <span className="text-neutral-700">Kirim email otomatis setiap ada pesanan masuk & pembayaran baru</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={waNotif}
                onChange={(e) => setWaNotif(e.target.checked)}
                className="w-4 h-4 text-[#B8935A] rounded"
              />
              <span className="text-neutral-700">Kirim notifikasi WhatsApp instan ke admin operasional villa Bogor</span>
            </label>
          </div>
        </div>

        {/* Security & Owner Account Governance Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#B8935A]" />
              <h3 className="font-serif text-lg font-semibold text-[#19201E]">Otorisasi & Undangan Akun Owner</h3>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              Role: OWNER
            </span>
          </div>

          <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#EAE8E2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#19201E] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#B8935A]" />
                <span>Sistem Pendaftaran Tertutup (Owner Invitation System)</span>
              </p>
              <p className="text-[11px] text-neutral-500 leading-relaxed max-w-xl">
                Registrasi Owner publik ditutup total. Untuk menambahkan pemilik villa baru ke sistem,
                terbitkan token undangan resmi yang terlindungi hash SHA-256 dan berlaku maksimal 24 jam.
              </p>
            </div>

            <Link
              to="/owner/invitations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#19201E] hover:bg-[#25302D] text-white rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#B8935A]" />
              <span>Kelola Undangan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="pt-2 text-[11px] text-neutral-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Akun Owner Utama aktif & terverifikasi: <strong>{ownerDetail?.name || user?.name || name}</strong> ({ownerDetail?.email || user?.email || email}).
              Mekanisme bootstrap dinonaktifkan secara aman karena Owner awal sudah terdaftar.
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </form>

      {/* Owner Account Details & Password Management Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#B8935A]" />
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#19201E]">
                Detail Kredensial & Keamanan Password Owner
              </h3>
              <p className="text-[11px] text-neutral-500">
                Lihat detail informasi akun login Owner dan perbarui kata sandi secara berkala.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#EBE3D5] text-[#8C734B] text-[10px] font-bold uppercase tracking-wider self-start sm:self-auto">
            <Lock className="w-3 h-3" />
            <span>Terenkripsi (scrypt)</span>
          </span>
        </div>

        {/* Account Detail Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">ID Akun Owner</p>
              <p className="font-mono font-bold text-neutral-900 mt-0.5 truncate">
                {ownerDetail?.id || user?.id || 'usr-owner-01'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(ownerDetail?.id || user?.id || 'usr-owner-01', 'owner-id')}
              className="p-1.5 bg-white hover:bg-[#EAE8E2] border border-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
              title="Salin ID Akun"
            >
              {copiedKey === 'owner-id' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2]">
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Nama Lengkap</p>
            <p className="font-semibold text-neutral-900 mt-0.5 truncate">
              {ownerDetail?.name || user?.name || name}
            </p>
          </div>

          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">Email / Gmail Login</p>
              <p className="font-semibold text-neutral-900 mt-0.5 truncate">
                {ownerDetail?.email || user?.email || email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(ownerDetail?.email || user?.email || email, 'owner-email')}
              className="p-1.5 bg-white hover:bg-[#EAE8E2] border border-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
              title="Salin Email"
            >
              {copiedKey === 'owner-email' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">No. HP / Telepon</p>
              <p className="font-semibold text-neutral-900 mt-0.5 truncate">
                {ownerDetail?.phone || user?.phone || phone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(ownerDetail?.phone || user?.phone || phone, 'owner-phone')}
              className="p-1.5 bg-white hover:bg-[#EAE8E2] border border-[#EAE8E2] rounded-lg text-neutral-600 shrink-0"
              title="Salin Nomor HP"
            >
              {copiedKey === 'owner-phone' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2]">
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Terdaftar Sejak</p>
            <p className="font-semibold text-neutral-900 mt-0.5">
              {ownerDetail?.createdAt || user?.createdAt
                ? formatDateTime(ownerDetail?.createdAt || user?.createdAt || '')
                : '-'}
            </p>
          </div>

          <div className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-[#EAE8E2]">
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Status & Pembaruan Password</p>
            <p className="font-mono font-bold text-neutral-800 mt-0.5">••••••••••••</p>
            <p className="text-[10px] text-neutral-500 mt-0.5">
              {ownerDetail?.passwordUpdatedAt
                ? `Diperbarui: ${formatDateTime(ownerDetail.passwordUpdatedAt)}`
                : 'Terenkripsi aman di server'}
            </p>
          </div>
        </div>

        {/* Change Password Form */}
        <form onSubmit={handleChangePassword} className="pt-4 border-t border-neutral-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#19201E]">
                Ubah Kata Sandi (Password) Owner
              </h4>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Demi keamanan akun, kata sandi asli tidak ditampilkan dalam teks terbuka. Masukkan password saat ini untuk menetapkan password baru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const generated = generateStrongPassword();
                setNewPassword(generated);
                setConfirmNewPassword(generated);
                setShowNewPwd(true);
                setShowConfirmPwd(true);
              }}
              className="px-3 py-1.5 bg-[#FAF8F5] hover:bg-[#F2ECE1] border border-[#DDD7CC] text-[#8C734B] text-[11px] font-semibold rounded-xl flex items-center gap-1.5 self-start sm:self-auto shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Buat Password Kuat</span>
            </button>
          </div>

          {pwdError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{pwdError}</span>
            </div>
          )}

          {pwdSuccess && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{pwdSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Password Saat Ini
              </label>
              <div className="relative">
                <input
                  type={showCurrentPwd ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((v) => !v)}
                  className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-700"
                  title={showCurrentPwd ? 'Sembunyikan' : 'Lihat input'}
                >
                  {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Password Baru
                </label>
                {newPassword && (
                  <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${passwordStrength.color}`}>
                    {passwordStrength.label}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-3.5 pr-10 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-700"
                  title={showNewPwd ? 'Sembunyikan' : 'Lihat input'}
                >
                  {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <input
                  type={showConfirmPwd ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full pl-3.5 pr-10 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((v) => !v)}
                  className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-700"
                  title={showConfirmPwd ? 'Sembunyikan' : 'Lihat input'}
                >
                  {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={pwdSaving}
              className="px-5 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{pwdSaving ? 'Memperbarui...' : 'Perbarui Password Owner'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

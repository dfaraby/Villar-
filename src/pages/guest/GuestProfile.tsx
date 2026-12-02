import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Phone, Lock, Save, CheckCircle2, Camera, Trash2, AlertCircle } from 'lucide-react';

export const GuestProfile: React.FC = () => {
  const { user, token, updateProfile } = useAuth();

  const [name, setName] = useState(typeof user?.name === 'string' ? user.name : '');
  const [email, setEmail] = useState(typeof user?.email === 'string' ? user.email : '');
  const [phone, setPhone] = useState(typeof user?.phone === 'string' ? user.phone : '');
  const [avatar, setAvatar] = useState<string>(typeof user?.avatar === 'string' ? user.avatar : '');
  const [avatarPreview, setAvatarPreview] = useState<string>(typeof user?.avatar === 'string' ? user.avatar : '');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarPreview]);

  useEffect(() => {
    if (!user) return;
    setName(typeof user.name === 'string' ? user.name : '');
    setEmail(typeof user.email === 'string' ? user.email : '');
    setPhone(typeof user.phone === 'string' ? user.phone : '');
    setAvatar(typeof user.avatar === 'string' ? user.avatar : '');
    setAvatarPreview(typeof user.avatar === 'string' ? user.avatar : '');
  }, [user?.id, user?.name, user?.email, user?.phone, user?.avatar]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const allowedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    // 1. Format validation
    if (!allowedFormats.includes(file.type.toLowerCase())) {
      setPhotoError('Format file tidak didukung. Harap gunakan format JPG, JPEG, PNG, atau WEBP.');
      return;
    }

    // 2. Maximum file size validation (5MB)
    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setPhotoError('Ukuran file melebihi batas maksimal 5 MB.');
      return;
    }

    // 3. Read as persistent Base64 Data URL for preview and storage
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const resultStr = event.target.result as string;
        setAvatarPreview(resultStr);
        setAvatar(resultStr);
      }
    };
    reader.onerror = () => {
      setPhotoError('Gagal memproses file foto.');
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
    setProfileError(null);
    setSaved(false);

    const trimmedCurrent = currentPassword.trim();
    const trimmedNew = newPassword.trim();
    if ((trimmedCurrent && !trimmedNew) || (!trimmedCurrent && trimmedNew)) {
      setProfileError('Untuk mengubah kata sandi, harap isi Kata Sandi Lama dan Kata Sandi Baru.');
      return;
    }

    setSaving(true);
    try {
      let nextUserData = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        avatar: avatar || undefined,
      };

      if (token) {
        const res = await fetch('/api/users/me', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: nextUserData.name,
            email: nextUserData.email,
            phone: nextUserData.phone,
            avatar: avatar || '',
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const isStaticNoApi = res.status === 404 || !contentType.includes('application/json');
        const json = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {};

        if (!res.ok && !isStaticNoApi) {
          setProfileError(json.error || 'Gagal menyimpan pembaruan profil.');
          return;
        }
        if (res.ok && json.user && typeof json.user === 'object') {
          nextUserData = {
            name: typeof json.user.name === 'string' ? json.user.name : nextUserData.name,
            email: typeof json.user.email === 'string' ? json.user.email : nextUserData.email,
            phone: typeof json.user.phone === 'string' ? json.user.phone : nextUserData.phone,
            avatar: typeof json.user.avatar === 'string' && json.user.avatar.trim() ? json.user.avatar.trim() : undefined,
          };
        }

        if (trimmedCurrent && trimmedNew && !isStaticNoApi) {
          const pwdRes = await fetch('/api/users/me/change-password', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              currentPassword: trimmedCurrent,
              newPassword: trimmedNew,
            }),
          });
          const pwdContentType = pwdRes.headers.get('content-type') || '';
          const pwdJson = pwdContentType.includes('application/json')
            ? await pwdRes.json().catch(() => ({}))
            : {};
          if (!pwdRes.ok && pwdRes.status !== 404 && pwdContentType.includes('application/json')) {
            updateProfile(nextUserData);
            setProfileError(pwdJson.error || 'Profil tersimpan, namun gagal memperbarui kata sandi.');
            return;
          }
        }
      }

      updateProfile(nextUserData);
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setSaved(false), 3000);
    } catch {
      updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        avatar: avatar || undefined,
      });
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#19201E]">
          Profil Akun Tamu
        </h1>
        <p className="text-xs text-neutral-500 mt-1">
          Perbarui foto profil, informasi kontak pribadi, dan kata sandi akun Anda.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Profil & foto berhasil diperbarui dan tersimpan!</span>
        </div>
      )}

      {(photoError || profileError) && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{photoError || profileError}</span>
        </div>
      )}

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EAE8E2] shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Management Section */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-neutral-100">
            <div className="relative group shrink-0">
              {typeof avatarPreview === 'string' && avatarPreview.trim() && !avatarLoadError ? (
                <img
                  src={avatarPreview}
                  alt={name || 'Guest'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadError(true)}
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#B8935A] shadow-md"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#FAF8F5] text-[#B8935A] border-2 border-[#EAE0CD] flex items-center justify-center font-bold font-serif text-3xl shadow-sm">
                  {String(name || user?.name || 'G').trim().charAt(0).toUpperCase() || 'G'}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-[#19201E] hover:bg-[#B8935A] text-white rounded-full shadow-md transition-colors"
                title="Ganti Foto"
                aria-label="Upload Foto Profil"
              >
                <Camera className="w-4 h-4" />
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoSelect}
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                aria-label="Pilih file foto profil"
              />
            </div>

            <div className="text-center sm:text-left space-y-2 flex-1">
              <div>
                <h3 className="font-semibold text-base text-neutral-900">{name}</h3>
                <span className="inline-block mt-0.5 text-[10px] uppercase font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
                  Peran: {user?.role}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-[#FAF8F5] hover:bg-[#F2ECE1] border border-[#DDD7CC] rounded-xl text-xs font-medium text-neutral-800 transition-colors flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-[#B8935A]" />
                  <span>{avatarPreview ? 'Ganti Foto' : 'Unggah Foto'}</span>
                </button>

                {avatarPreview && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-1.5 border border-rose-200 hover:bg-rose-50 rounded-xl text-xs font-medium text-rose-600 transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-neutral-400">
                Format diperbolehkan: JPG, JPEG, PNG, WEBP. Maksimal ukuran: 5 MB.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Nama Lengkap
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
              Nomor WhatsApp / Telepon
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-4">
            <h4 className="text-xs font-semibold text-neutral-800">Ubah Kata Sandi (Opsional)</h4>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Kata Sandi Lama
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 w-4 h-4 text-neutral-400" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl focus:outline-none focus:border-[#B8935A]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Profil & Foto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, Instagram, MessageSquare } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Pertanyaan Umum',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      <section className="bg-[#19201E] text-white py-20 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Layanan Tamu
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide mb-3">
            Hubungi Tim Concierge Villaré
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
            Kami siap mendampingi kebutuhan liburan, reservasi rombongan, kemitraan villa, maupun pertanyaan seputar pengalaman Anda di Bogor.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Info Card (5 cols) */}
          <div className="lg:col-span-5 bg-white p-8 rounded-3xl border border-[#EAE8E2] shadow-xl space-y-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#B8935A]">
                Kantor Pusat & Hospitality Lounge
              </span>
              <h3 className="font-serif text-2xl text-[#19201E] mt-1 mb-3">
                Villaré Bogor Experience Center
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Silakan berkunjung atau hubungi kami melalui saluran komunikasi resmi di bawah ini.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F8F6F0] text-[#B8935A] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-800">Alamat</p>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Jl. Pajajaran No. 88, Baranangsiang, Kota Bogor, Jawa Barat 16143
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F8F6F0] text-[#B8935A] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-800">Telepon & WhatsApp Concierge</p>
                  <p className="text-xs text-neutral-500">+62 (251) 832-7788 / +62 812-9876-5432</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F8F6F0] text-[#B8935A] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-800">Email Korespondensi</p>
                  <p className="text-xs text-neutral-500">concierge@villare.id / partner@villare.id</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F8F6F0] text-[#B8935A] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-800">Jam Operasional Layanan</p>
                  <p className="text-xs text-neutral-500">Senin - Minggu: 07:00 - 23:00 WIB (Concierge 24/7)</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-100">
              <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">Media Sosial</p>
              <div className="flex items-center gap-3">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F4F0] hover:bg-[#EAE8E2] rounded-xl text-xs text-neutral-700 transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#B8935A]" />
                  <span>@villare.id</span>
                </a>
              </div>
            </div>
          </div>

          {/* Form (7 cols) */}
          <div className="lg:col-span-7 bg-white p-8 rounded-3xl border border-[#EAE8E2] shadow-xl">
            {submitted ? (
              <div className="py-16 text-center space-y-4">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-2xl text-neutral-900">Pesan Berhasil Terkirim</h3>
                <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
                  Terima kasih telah menghubungi Villaré. Tim concierge kami akan merespons pesan Anda dalam waktu maksimal 2 jam.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({ name: '', email: '', phone: '', subject: 'Pertanyaan Umum', message: '' });
                  }}
                  className="px-6 py-2.5 bg-[#19201E] text-white text-xs font-medium rounded-xl hover:bg-[#B8935A] transition-colors"
                >
                  Kirim Pesan Lain
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-serif text-2xl text-[#19201E] mb-1">Kirimkan Pertanyaan Anda</h3>
                <p className="text-xs text-neutral-500 mb-6">
                  Isi formulir di bawah ini dan representatif kami akan segera menghubungi Anda.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Contoh: Raden Wijaya"
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B8935A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Alamat Email
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="nama@email.com"
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B8935A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Nomor WhatsApp / Telepon
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+62 812-xxxx-xxxx"
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B8935A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                      Kategori Pertanyaan
                    </label>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B8935A] cursor-pointer"
                    >
                      <option value="Pertanyaan Umum">Pertanyaan Umum</option>
                      <option value="Reservasi Khusus / Rombongan">Reservasi Khusus / Rombongan</option>
                      <option value="Kemitraan Pemilik Villa (Owner)">Kemitraan Pemilik Villa (Owner)</option>
                      <option value="Konfirmasi Pembayaran">Konfirmasi Pembayaran</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Isi Pesan
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tuliskan pertanyaan atau kebutuhan spesifik Anda..."
                    className="w-full px-3.5 py-2.5 bg-[#F8F7F4] border border-[#EAE8E2] rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B8935A]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#19201E] hover:bg-[#B8935A] text-white font-medium text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Pesan Sekarang</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

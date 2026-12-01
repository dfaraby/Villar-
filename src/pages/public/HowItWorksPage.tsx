import React from 'react';
import { Link } from 'react-router-dom';
import { Search, Home, CalendarCheck, FileText, QrCode, Sparkles, ArrowRight } from 'lucide-react';

export const HowItWorksPage: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Explore (Eksplorasi)',
      desc: 'Jelajahi berbagai pilihan properti villa terkurasi kami di kawasan Bogor — mulai dari perbukitan teh Puncak hingga modern sanctuary di Sentul.',
      icon: Search,
    },
    {
      num: '02',
      title: 'Choose (Pilih Unit)',
      desc: 'Pilih tipe unit villa yang pas dengan jumlah tamu, kamar tidur, fasilitas kolam renang pribadi, dan pemandangan alam yang diinginkan.',
      icon: Home,
    },
    {
      num: '03',
      title: 'Check Availability (Cek Jadwal)',
      desc: 'Pilih tanggal check-in dan check-out. Sistem backend kami secara real-time memverifikasi ketersediaan dan mencegah double-booking.',
      icon: CalendarCheck,
    },
    {
      num: '04',
      title: 'Book (Buat Reservasi)',
      desc: 'Isi data tamu pemesan. Rincian kalkulasi harga dalam Rupiah (IDR) dihitung secara transparan tanpa biaya siluman.',
      icon: FileText,
    },
    {
      num: '05',
      title: 'Pay (Bayar Praktis)',
      desc: 'Gunakan QRIS instan, Virtual Account, Transfer Bank, atau E-Wallet terpercaya. Dapatkan konfirmasi dan invoice digital resmi.',
      icon: QrCode,
    },
    {
      num: '06',
      title: 'Enjoy (Nikmati Liburan)',
      desc: 'Tiba di villa, nikmati sambutan hangat dari hospitality host kami, dan nikmati waktu istirahat yang berkualitas dan bermakna.',
      icon: Sparkles,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      <section className="bg-[#19201E] text-white py-20 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Panduan Reservasi
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide mb-4">
            Cara Mudah Memesan di Villaré
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
            Hanya 6 langkah sederhana untuk merencanakan liburan impian Anda di dataran tinggi Bogor.
          </p>
        </div>
      </section>

      {/* Steps Visual Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white p-8 rounded-3xl border border-[#EAE8E2] shadow-sm hover:shadow-xl transition-all duration-300 relative group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="font-serif text-3xl font-light text-[#B8935A]">
                      {step.num}
                    </span>
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF8F5] text-[#19201E] group-hover:bg-[#B8935A] group-hover:text-white transition-colors flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>

                  <h3 className="font-serif text-xl font-medium text-[#19201E] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center text-[11px] font-semibold text-[#B8935A]">
                  <span>Villaré Smooth Booking</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA Banner */}
        <div className="mt-16 bg-[#19201E] rounded-3xl p-8 sm:p-12 text-white text-center">
          <h3 className="font-serif text-2xl sm:text-3xl font-light mb-3">
            Siap Menemukan Tempat Istirahat Anda?
          </h3>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-md mx-auto mb-6">
            Pilih villa yang sesuai dengan selera estetika dan kenyamanan Anda sekarang.
          </p>
          <Link
            to="/villas"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#B8935A] hover:bg-[#A37E47] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors shadow-md"
          >
            <span>Mulai Jelajahi Villa</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

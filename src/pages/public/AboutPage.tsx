import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Sparkles, Feather, ShieldCheck, Heart, TreePine } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FBFBFA]">
      {/* Editorial Header */}
      <section className="relative py-24 bg-[#19201E] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img
            src="/src/assets/images/dest_puncak_tea_1790733733540.jpg"
            alt="Bogor Landscape"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-3">
            The Villaré Narrative
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl font-light tracking-wide mb-6">
            Stay Better, Live Beautifully.
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 font-light leading-relaxed max-w-2xl mx-auto text-balance">
            Sebuah perwujudan dedikasi hospitality modern yang mengembalikan esensi berlibur: jeda yang tenang, ruang yang menginspirasi, dan keindahan alam Bogor.
          </p>
        </div>
      </section>

      {/* Brand Philosophy & Name Origin */}
      <section className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#B8935A]">
              01. Konsep Nama
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#19201E] leading-snug">
              Harmoni Villa & Nuansa "-ré"
            </h2>
            <div className="text-sm text-neutral-600 space-y-4 leading-relaxed">
              <p>
                Nama <strong>Villaré</strong> berakar dari kata <em>"Villa"</em> — sanctuary privat tempat kita melepaskan lelah — dipadukan dengan akhiran <strong>"-ré"</strong> yang merepresentasikan:
              </p>
              <ul className="grid grid-cols-2 gap-2 text-xs font-medium text-[#19201E]">
                <li className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#B8935A]" /> Refined Elegance</li>
                <li className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#B8935A]" /> Rejuvenating Soul</li>
                <li className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#B8935A]" /> Relaxing Sanctuary</li>
                <li className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#B8935A]" /> Remembered Moments</li>
              </ul>
              <blockquote className="border-l-2 border-[#B8935A] pl-4 italic text-neutral-700 py-1 font-serif text-base">
                “Villaré bukan sekadar tempat untuk menginap, tetapi sebuah pengalaman untuk beristirahat, menikmati suasana, dan menciptakan kenangan.”
              </blockquote>
            </div>
          </div>

          <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-xl border border-[#EAE8E2]">
            <img
              src="/src/assets/images/hero_bogor_luxury_villa_1790733690294.jpg"
              alt="Villaré Philosophy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Why Bogor */}
      <section className="py-20 bg-[#F5F4F0] border-y border-[#EAE8E2]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#B8935A]">
              02. Komitmen Wilayah
            </span>
            <h2 className="font-serif text-3xl text-[#19201E] mt-2 mb-4">
              Mengapa Bogor, Jawa Barat?
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Bogor adalah jantung peristirahatan Jawa Barat. Terberkahi dengan kontur pegunungan megah, hutan pinus berhawa sejuk, aliran sungai berbatu alami, dan akses yang dekat bagi pelancong metropolitan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#EAE8E2] shadow-sm">
              <TreePine className="w-8 h-8 text-[#B8935A] mb-4" />
              <h3 className="font-serif text-lg font-medium text-[#19201E] mb-2">Dataran Tinggi Berhawa Sejuk</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Dari Puncak Pass hingga lereng Cisarua, suhu sejuk alami 17–22°C menyuguhkan kesegaran pikiran yang tidak bisa didapatkan di hiruk-pikuk kota.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#EAE8E2] shadow-sm">
              <Compass className="w-8 h-8 text-[#B8935A] mb-4" />
              <h3 className="font-serif text-lg font-medium text-[#19201E] mb-2">Akses Cepat & Beragam Opsi</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Kawasan Sentul dan Ciawi memberikan alternatif santai bebas macet bagi liburan singkat akhir pekan maupun retreat bisnis yang privat.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#EAE8E2] shadow-sm">
              <Heart className="w-8 h-8 text-[#B8935A] mb-4" />
              <h3 className="font-serif text-lg font-medium text-[#19201E] mb-2">Keramahan Budaya Sunda</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Sentuhan hospitality Sunda yang hangat, sopan, dan bersahabat dirasakan di setiap senyuman staf villa yang menyambut kedatangan Anda.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="p-8 rounded-2xl bg-[#19201E] text-white">
            <span className="text-[10px] uppercase tracking-widest text-[#B8935A] font-semibold">Visi Kami</span>
            <h3 className="font-serif text-2xl font-light mt-2 mb-4">Mendefinisikan Ulang Pengalaman Menginap Mewah di Indonesia</h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Menjadi standar emas platform villa hospitality di Indonesia yang memadukan keindahan arsitektur autentik, sistem manajemen properti terpercaya, dan pelayanan tamu berkelas dunia.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-white border border-[#EAE8E2] shadow-sm text-[#19201E]">
            <span className="text-[10px] uppercase tracking-widest text-[#B8935A] font-semibold">Misi Kami</span>
            <h3 className="font-serif text-2xl font-medium mt-2 mb-4">Pilar Dedikasi Villaré</h3>
            <ul className="space-y-3 text-xs sm:text-sm text-neutral-600">
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#B8935A]">•</span>
                <span>Mengkurasi secara selektif properti villa dengan standar kebersihan, fasilitas, dan privasi terbaik.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#B8935A]">•</span>
                <span>Memberdayakan pemilik properti (Owners) dengan sistem manajemen operasional, kalender, dan analitik pendapatan yang transparan.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#B8935A]">•</span>
                <span>Menghadirkan proses reservasi dan pembayaran instan (QRIS, VA, Bank Transfer) yang aman dan bebas ribet.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 text-center">
          <Link
            to="/villas"
            className="inline-block px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white bg-[#19201E] hover:bg-[#B8935A] rounded-xl transition-colors shadow-md"
          >
            Temukan Sanctuary Anda Sekarang
          </Link>
        </div>
      </section>
    </div>
  );
};

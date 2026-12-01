import React, { useState } from 'react';
import { ChevronDown, HelpCircle, ShieldAlert, CreditCard, Clock, Home } from 'lucide-react';

interface FAQItem {
  category: string;
  question: string;
  answer: string;
}

export const FAQPage: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const faqs: FAQItem[] = [
    {
      category: 'booking',
      question: 'Bagaimana cara melakukan reservasi villa di Villaré?',
      answer:
        'Anda cukup memilih villa yang diinginkan di halaman Katalog, memilih tipe unit, menentukan tanggal check-in dan check-out, serta mengisi data tamu. Setelah itu, Anda akan diarahkan ke halaman pembayaran dengan kalkulasi harga transparan dalam mata uang Rupiah (IDR).',
    },
    {
      category: 'booking',
      question: 'Apakah jadwal ketersediaan di Villaré terjamin real-time?',
      answer:
        'Ya. Villaré menggunakan sistem kontrol konkurensi database terintegrasi yang secara otomatis mengunci tanggal yang telah dipesan, mencegah risiko double-booking pada unit yang sama.',
    },
    {
      category: 'payment',
      question: 'Metode pembayaran apa saja yang didukung?',
      answer:
        'Kami mendukung QRIS (dapat di-scan dengan GoPay, OVO, Dana, BCA Mobile, Livin Mandiri, BRImo, dll), Virtual Account (BCA, Mandiri, BNI, BRI), dan Transfer Bank Manual dengan unggah bukti transfer yang diverifikasi langsung oleh pengelola.',
    },
    {
      category: 'payment',
      question: 'Bagaimana cara membayar menggunakan QRIS?',
      answer:
        'Pada halaman pembayaran, pilih metode QRIS. Sistem akan menampilkan kode QRIS dinamis lengkap dengan nominal dalam Rupiah. Buka aplikasi m-Banking atau E-Wallet pilihan Anda, pilih fitur Scan QR, arahkan kamera ke layar, dan selesaikan pembayaran.',
    },
    {
      category: 'checkin',
      question: 'Pukul berapa waktu check-in dan check-out standar?',
      answer:
        'Waktu check-in standar adalah mulai pukul 14:00 WIB dan waktu check-out maksimal pukul 12:00 WIB. Hal ini memberi jeda bagi tim housekeeping profesional kami untuk membersihkan dan mensterilkan seluruh area villa sesuai standar sanitasi bintang lima.',
    },
    {
      category: 'cancellation',
      question: 'Bagaimana kebijakan pembatalan dan pengembalian dana (refund)?',
      answer:
        'Pembatalan yang diajukan lebih dari 7 hari sebelum tanggal check-in berhak atas pengembalian dana sebesar 100% (dikurangi biaya administrasi). Pembatalan 3–7 hari sebelum kedatangan berhak atas refund 50%. Pembatalan kurang dari 3 hari sebelum check-in bersifat non-refundable.',
    },
    {
      category: 'rules',
      question: 'Apakah diperbolehkan mengadakan pesta atau acara besar?',
      answer:
        'Untuk menjaga ketenangan kawasan alam Bogor dan menghormati lingkungan sekitar, pesta dengan volume suara keras (sound system luar) dilarang. Quiet hours dimulai pada pukul 22:00 WIB. Acara privat keluarga diperkenankan dengan konfirmasi terlebih dahulu.',
    },
    {
      category: 'rules',
      question: 'Apakah kapasitas tamu bisa melebihi batas yang tertera?',
      answer:
        'Setiap unit memiliki kapasitas maksimum demi kenyamanan dan keselamatan. Penambahan tamu di luar kapasitas maksimal memerlukan konfirmasi dan dapat dikenakan biaya tambahan (extra bed dan linen).',
    },
  ];

  const categories = [
    { id: 'all', label: 'Semua Topik' },
    { id: 'booking', label: 'Pemesanan' },
    { id: 'payment', label: 'Pembayaran & QRIS' },
    { id: 'checkin', label: 'Check-in & Check-out' },
    { id: 'cancellation', label: 'Pembatalan & Refund' },
    { id: 'rules', label: 'Tata Tertib Villa' },
  ];

  const filteredFaqs = faqs.filter((f) =>
    activeCategory === 'all' ? true : f.category === activeCategory
  );

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Header */}
      <section className="bg-[#19201E] text-white py-20 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Pusat Bantuan
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide mb-3">
            Pertanyaan yang Sering Diajukan
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
            Informasi lengkap seputar pemesanan, verifikasi pembayaran QRIS, check-in, dan kebijakan menginap di Villaré.
          </p>
        </div>
      </section>

      {/* Categories Bar */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-white p-2 rounded-2xl shadow-lg border border-[#EAE8E2] flex flex-wrap gap-1.5 justify-center">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                setOpenIndex(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                activeCategory === cat.id
                  ? 'bg-[#19201E] text-white'
                  : 'text-neutral-600 hover:bg-[#F5F4F0]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accordion List */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-3">
        {filteredFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#EAE8E2] overflow-hidden transition-all duration-200 shadow-sm"
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
              >
                <span className="font-serif text-base sm:text-lg font-medium text-[#19201E]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#B8935A] transition-transform duration-200 shrink-0 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-neutral-100">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Instagram, ShieldCheck, HeartHandshake } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#141A18] text-[#D8D4C8] border-t border-[#232C29]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#283330]">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-block">
              <span className="font-serif text-3xl font-semibold tracking-wider text-white">
                Villaré
              </span>
              <p className="text-[10px] tracking-[0.25em] text-[#B8935A] uppercase mt-0.5 font-sans">
                Stay Better, Live Beautifully.
              </p>
            </Link>

            <p className="text-xs text-[#9E988A] leading-relaxed max-w-sm">
              Platform kurasi penyewaan dan manajemen villa premium di Bogor, Jawa Barat. Menghubungkan pelancong terpilih dengan sanctuary privat di tengah kesejukan alam tropis Indonesia.
            </p>

            <div className="pt-2 flex items-center gap-4 text-[#8C8474]">
              <div className="flex items-center gap-1.5 text-xs text-[#B8935A]">
                <ShieldCheck className="w-4 h-4" />
                <span>Terverifikasi & Aman</span>
              </div>
              <span className="text-[#3A4542]">·</span>
              <div className="flex items-center gap-1.5 text-xs text-[#B8935A]">
                <HeartHandshake className="w-4 h-4" />
                <span>Hospitality Berstandar Tinggi</span>
              </div>
            </div>
          </div>

          {/* Destinasi Bogor */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Destinasi Bogor
            </h4>
            <ul className="space-y-2.5 text-xs text-[#9E988A]">
              <li>
                <Link to="/destinations/puncak" className="hover:text-[#B8935A] transition-colors">
                  Puncak Pass
                </Link>
              </li>
              <li>
                <Link to="/destinations/cisarua" className="hover:text-[#B8935A] transition-colors">
                  Cisarua & Lembah Pinus
                </Link>
              </li>
              <li>
                <Link to="/destinations/sentul" className="hover:text-[#B8935A] transition-colors">
                  Sentul Highlands
                </Link>
              </li>
              <li>
                <Link to="/destinations/megamendung" className="hover:text-[#B8935A] transition-colors">
                  Megamendung River
                </Link>
              </li>
              <li>
                <Link to="/destinations/ciawi" className="hover:text-[#B8935A] transition-colors">
                  Ciawi Foothills
                </Link>
              </li>
              <li>
                <Link to="/destinations" className="text-[#B8935A] hover:underline font-medium">
                  Lihat Semua Area →
                </Link>
              </li>
            </ul>
          </div>

          {/* Eksplorasi */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Eksplorasi
            </h4>
            <ul className="space-y-2.5 text-xs text-[#9E988A]">
              <li>
                <Link to="/villas" className="hover:text-[#B8935A] transition-colors">
                  Katalog Villa
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#B8935A] transition-colors">
                  Tentang Villaré
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-[#B8935A] transition-colors">
                  Cara Pemesanan
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#B8935A] transition-colors">
                  Tanya Jawab (FAQ)
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#B8935A] transition-colors">
                  Hubungi Kami
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#B8935A] transition-colors">
                  Owner & Partner Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Kontak & Lokasi */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Kantor Representatif
            </h4>
            <ul className="space-y-3 text-xs text-[#9E988A]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B8935A] shrink-0 mt-0.5" />
                <span>Jl. Pajajaran No. 88, Baranangsiang, Kota Bogor, Jawa Barat 16143</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#B8935A] shrink-0" />
                <span>+62 (251) 832-7788</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#B8935A] shrink-0" />
                <span>concierge@villare.id</span>
              </li>
              <li className="flex items-center gap-2.5 pt-2 text-white">
                <Instagram className="w-4 h-4 text-[#B8935A]" />
                <span>@villare.id</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright and legal */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#706B5F] gap-4">
          <p>© {new Date().getFullYear()} Villaré Hospitality Group. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/faq" className="hover:text-[#D8D4C8] transition-colors">Kebijakan Privasi</Link>
            <Link to="/faq" className="hover:text-[#D8D4C8] transition-colors">Syarat & Ketentuan</Link>
            <Link to="/how-it-works" className="hover:text-[#D8D4C8] transition-colors">Kebijakan Pembatalan</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { DESTINATIONS } from '../../data/mockData';
import { useVilla } from '../../context/VillaContext';
import { formatIDR } from '../../utils/format';
import { MapPin, Star, ArrowLeft, ArrowRight, Sparkles, CheckCircle } from 'lucide-react';

export const DestinationDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { properties, units } = useVilla();

  const dest = DESTINATIONS.find((d) => d.slug === slug) || DESTINATIONS[0];

  // Filter properties in this destination
  const matchedProperties = properties.filter((p) =>
    p.location.toLowerCase().includes(dest.name.toLowerCase()) ||
    dest.name.toLowerCase().includes(p.location.split(',')[0].toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Hero Banner */}
      <section className="relative min-h-[48vh] flex items-center justify-center overflow-hidden">
        <img
          src={dest.image}
          alt={dest.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141A18]/95 via-[#141A18]/60 to-transparent" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white py-16">
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1.5 text-xs text-[#E6C994] hover:underline mb-4 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Semua Destinasi Bogor</span>
          </Link>
          <span className="block text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Panduan Area Destinasi
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl font-light tracking-wide mb-3">
            {dest.name}, Bogor
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
            {dest.tagline}
          </p>
        </div>
      </section>

      {/* Overview Card */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#EAE8E2] space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                Karakteristik & Suasana
              </p>
              <p className="text-sm font-medium text-[#19201E]">{dest.vibe}</p>
            </div>
            <Link
              to={`/villas?area=${encodeURIComponent(dest.name)}`}
              className="px-5 py-2.5 bg-[#19201E] hover:bg-[#B8935A] text-white text-xs font-medium rounded-xl transition-colors shrink-0"
            >
              Lihat di Katalog Lengkap
            </Link>
          </div>

          <div>
            <h3 className="font-serif text-xl text-[#19201E] mb-2">Pesona & Daya Tarik Wilayah</h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {dest.description}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
              Highlight Kawasan Sekitar:
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {dest.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F7F4] text-xs text-neutral-700">
                  <CheckCircle className="w-3.5 h-3.5 text-[#B8935A] shrink-0" />
                  <span className="truncate">{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Available Villas in this Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#B8935A] font-semibold mb-1">
              Rekomendasi Akomodasi
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#19201E]">
              Villa Pilihan di {dest.name}
            </h2>
          </div>
          <span className="text-xs text-neutral-500">
            {matchedProperties.length} Villa Tersedia
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {matchedProperties.map((prop) => {
            const propUnits = units.filter((u) => u.propertyId === prop.id);
            const lowestPrice = propUnits.length > 0 ? Math.min(...propUnits.map((u) => u.price)) : 1500000;
            return (
              <div
                key={prop.id}
                className="bg-white rounded-2xl overflow-hidden border border-[#EAE8E2] hover:shadow-lg transition-all flex flex-col group"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                  <img
                    src={prop.images[0] || dest.image}
                    alt={prop.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1">
                    <Star className="w-3 h-3 fill-[#B8935A] text-[#B8935A]" />
                    <span>{prop.rating}</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-medium text-[#19201E] group-hover:text-[#B8935A] transition-colors line-clamp-1 mb-1">
                      {prop.name}
                    </h3>
                    <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed mb-3">
                      {prop.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-neutral-400">Mulai Dari</p>
                      <p className="text-sm font-semibold text-[#19201E] font-mono tabular-nums">
                        {formatIDR(lowestPrice)} <span className="text-[11px] font-normal text-neutral-500 font-sans">/ malam</span>
                      </p>
                    </div>

                    <Link
                      to={`/villas/${prop.id}`}
                      className="px-3.5 py-1.5 bg-[#19201E] group-hover:bg-[#B8935A] text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

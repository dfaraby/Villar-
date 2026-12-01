import React from 'react';
import { Link } from 'react-router-dom';
import { DESTINATIONS } from '../../data/mockData';
import { useVilla } from '../../context/VillaContext';
import { MapPin, ArrowRight, Sparkles } from 'lucide-react';

export const DestinationsPage: React.FC = () => {
  const { properties } = useVilla();

  return (
    <div className="min-h-screen bg-[#FBFBFA] pb-24">
      {/* Header */}
      <section className="bg-[#19201E] text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8935A] font-semibold mb-2">
            Panduan Wilayah Villaré
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide mb-3">
            Destinasi Villa Premium di Bogor
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-xl leading-relaxed">
            Bogor menyajikan kekayaan lanskap alam yang bervariasi. Temukan area yang paling selaras dengan nuansa liburan idaman Anda.
          </p>
        </div>
      </section>

      {/* Grid of Destinations */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {DESTINATIONS.map((dest) => {
            const areaProperties = properties.filter((p) =>
              p.location.toLowerCase().includes(dest.slug.replace('-', ' ').toLowerCase())
            );

            return (
              <div
                key={dest.slug}
                className="bg-white rounded-3xl overflow-hidden border border-[#EAE8E2] shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-neutral-100">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-[10px] uppercase tracking-wider text-[#E6C994] font-medium block">
                      {dest.vibe}
                    </span>
                    <h2 className="font-serif text-2xl font-light text-white">
                      {dest.name}
                    </h2>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-neutral-600 leading-relaxed mb-4">
                      {dest.description}
                    </p>

                    <div className="space-y-1.5 mb-6">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Atraksi Sekitar:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {dest.highlights.map((h, i) => (
                          <span
                            key={i}
                            className="text-[11px] text-neutral-700 bg-[#F5F4F0] px-2 py-0.5 rounded-md"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
                    <span className="text-xs text-neutral-500">
                      <strong className="text-neutral-900 font-semibold">{areaProperties.length || dest.villaCount}</strong> Villa Terkurasi
                    </span>

                    <Link
                      to={`/destinations/${dest.slug}`}
                      className="px-3.5 py-1.5 bg-[#19201E] group-hover:bg-[#B8935A] text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
                    >
                      <span>Lihat Wilayah</span>
                      <ArrowRight className="w-3 h-3" />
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

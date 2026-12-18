import React from 'react';
import { Car, ArrowRight, Fuel, ChevronRight } from 'lucide-react';
import { VEHICLE_MAKES } from '../data/mockData';

export default function FeaturedMakesSection({
  onNavigate = () => {},
  onSelectMake = () => {}
}) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs text-sky-700 font-bold mb-2 shadow-sm">
            <Car className="w-3.5 h-3.5" />
            <span>Dedicated Airport Fleet</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Choose Your <span className="text-sky-600">Preferred Vehicle</span>
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mt-1">
            Economical sedans, 7-seater airport MPVs with generous boot space, green EVs, or executive chauffeur rides.
          </p>
        </div>

        <button
          onClick={() => onNavigate('fleet-makes')}
          className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-sky-700 flex items-center space-x-1.5 transition cursor-pointer shadow-sm"
        >
          <span>View All Fleet Makes</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {VEHICLE_MAKES.slice(0, 3).map((make) => (
          <div
            key={make.id}
            className="group bg-white border border-slate-200 hover:border-sky-300 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
          >
            <div>
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img
                  src={make.image}
                  alt={`${make.brand} ${make.model}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-transparent to-transparent" />

                <div className="absolute top-3 left-3">
                  <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/95 text-slate-900 shadow-sm">
                    {make.badge}
                  </span>
                </div>

                <div className="absolute top-3 right-3 bg-white/95 px-2.5 py-0.5 rounded-lg text-xs font-bold text-slate-900 shadow-sm">
                  ₹{make.ratePerKm}/km
                </div>

                <div className="absolute bottom-2.5 left-4 right-4">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                    {make.brand}
                  </div>
                  <div className="text-base font-black text-white">
                    {make.model}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-xs text-slate-600 line-clamp-1">{make.tagline}</p>

                <div className="grid grid-cols-3 gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Seats</span>
                    <span className="font-bold text-slate-900">{make.seats}</span>
                  </div>
                  <div className="border-x border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase">Luggage</span>
                    <span className="font-bold text-slate-900">{make.luggageLarge}L + {make.luggageCabin}C</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Est. Split</span>
                    <span className="font-bold text-emerald-700">{make.estAirportSplitRate.split(' ')[0]}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                  <Fuel className="w-3 h-3 text-sky-600" />
                  <span className="truncate">{make.fuelType}</span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-0">
              <button
                onClick={() => {
                  if (onSelectMake) onSelectMake(make);
                  onNavigate('find-a-ride');
                }}
                className="w-full py-2.5 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 hover:border-sky-600 font-bold text-xs flex items-center justify-center space-x-1 transition cursor-pointer"
              >
                <span>Select & Book</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import {
  Car, Users, Luggage, Shield, Sparkles, ArrowRight, Check, Filter, Fuel
} from 'lucide-react';
import { VEHICLE_MAKES } from '../../data/mockData';

export default function FleetMakesPage({
  onNavigate = () => {},
  onSelectVehicleMake = () => {}
}) {
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const brands = ['All', 'Maruti Suzuki', 'Toyota', 'Hyundai', 'MG & Tata', 'Mercedes-Benz'];
  const categories = [
    { id: 'all', label: 'All Fleet Makes' },
    { id: 'xl', label: 'Airport MPVs / XL (6-7 Seaters)' },
    { id: 'sedan', label: 'City Sedans' },
    { id: 'electric', label: '100% Electric EVs' },
    { id: 'luxury', label: 'VIP Chauffeur & Luxury' }
  ];

  const filteredMakes = VEHICLE_MAKES.filter((mk) => {
    const matchesBrand = selectedBrand === 'All' || mk.brand.includes(selectedBrand);
    const matchesCat = selectedCategory === 'all' || mk.category === selectedCategory;
    return matchesBrand && matchesCat;
  });

  const handleBookMake = (make) => {
    onSelectVehicleMake(make);
    onNavigate('find-a-ride');
  };

  return (
    <div className="space-y-10 pb-16">
      <section className="pt-10 pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm">
            <Car className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-bold text-slate-700">Verified Airport Fleet Makes</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            Airport Cab <span className="text-sky-600">Makes & Models</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Choose from comfortable sedans, heavy-luggage MPVs, zero-emission EVs, or executive chauffeur vehicles.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] shrink-0 flex items-center space-x-1">
              <Filter className="w-3 h-3" />
              <span>Brand:</span>
            </span>
            {brands.map((brand) => (
              <button
                key={brand}
                onClick={() => setSelectedBrand(brand)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedBrand === brand
                    ? 'bg-sky-50 text-sky-700 border border-sky-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMakes.map((make) => (
            <div
              key={make.id}
              className="group bg-white border border-slate-200 hover:border-sky-300 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img
                    src={make.image}
                    alt={`${make.brand} ${make.model}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-slate-900 shadow-sm">
                      {make.badge}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-900 shadow-sm">
                    ₹{make.ratePerKm}/km
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">{make.brand}</div>
                    <div className="text-lg font-black text-white leading-tight">{make.model}</div>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs text-slate-600 font-medium">{make.tagline}</p>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-center text-xs">
                    <div className="border-r border-slate-200 pr-1">
                      <div className="text-slate-500 text-[10px] uppercase font-bold">Seats</div>
                      <div className="text-slate-900 font-extrabold flex items-center justify-center space-x-1 mt-0.5">
                        <Users className="w-3.5 h-3.5 text-sky-600" />
                        <span>{make.seats}</span>
                      </div>
                    </div>
                    <div className="border-r border-slate-200 px-1">
                      <div className="text-slate-500 text-[10px] uppercase font-bold">Luggage</div>
                      <div className="text-slate-900 font-extrabold flex items-center justify-center space-x-1 mt-0.5">
                        <Luggage className="w-3.5 h-3.5 text-amber-600" />
                        <span>{make.luggageLarge}L + {make.luggageCabin}C</span>
                      </div>
                    </div>
                    <div className="pl-1">
                      <div className="text-slate-500 text-[10px] uppercase font-bold">Boot</div>
                      <div className="text-emerald-700 font-extrabold text-[11px] mt-0.5">{make.bootSpace.split(' ')[0]} L</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center space-x-1"><Fuel className="w-3 h-3 text-sky-600" /><span>Powertrain:</span></span>
                      <span className="font-semibold text-slate-900">{make.fuelType}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center space-x-1"><Shield className="w-3 h-3 text-emerald-600" /><span>Safety:</span></span>
                      <span className="font-semibold text-emerald-700">{make.safetyRating}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center space-x-1"><Sparkles className="w-3 h-3 text-amber-500" /><span>Split Est:</span></span>
                      <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg">{make.estAirportSplitRate}</span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    {make.features.slice(0, 3).map((feat, i) => (
                      <div key={i} className="flex items-center space-x-2 text-[11px] text-slate-600">
                        <Check className="w-3 h-3 text-sky-600 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <button
                  onClick={() => handleBookMake(make)}
                  className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition cursor-pointer"
                >
                  <span>Select {make.model.split(' ')[0]} & Book Ride</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

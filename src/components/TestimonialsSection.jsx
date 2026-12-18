import React from 'react';
import { Star, Quote, Plane, UserCheck, MapPin, Sparkles } from 'lucide-react';

export default function TestimonialsSection() {
  const testimonials = [
    {
      id: 1,
      name: 'Ananya Sharma',
      role: 'Product Lead, Fintech',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      flight: 'IndiGo 6E 204 (DEL → BOM)',
      route: 'CSMIA T2 → Bandra West',
      soloFare: '₹680',
      splitFare: '₹360',
      savings: '₹320 Saved',
      stars: 5,
      comment: 'Landed at Mumbai T2 late at night. Instead of queuing for a surged cab, I shared an Ertiga from Pillar P7 with two fellow flyers and saved over ₹300!'
    },
    {
      id: 2,
      name: 'Rohan Mehra',
      role: 'Management Consultant',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      flight: 'Air India AI 805 (BLR → BOM)',
      route: 'CSMIA T2 → BKC Financial District',
      soloFare: '₹550',
      splitFare: '₹290',
      savings: '₹260 Saved',
      stars: 5,
      comment: 'I travel weekly for meetings in BKC. The fair split calculator and instant GST tax invoice download make corporate expense filing effortless.'
    },
    {
      id: 3,
      name: 'Priya Nair',
      role: 'Independent Architect',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      flight: 'Vistara UK 955 (DEL → BOM)',
      route: 'CSMIA T2 → Colaba / Fort',
      soloFare: '₹1,150',
      splitFare: '₹590',
      savings: '₹560 Saved',
      stars: 5,
      comment: 'The verified boarding pass check and Women-Only pool option made my late-night airport commute feel super safe, clean, and seamless.'
    }
  ];

  return (
    <section id="testimonials" className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Flyer Stories</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Trusted by Frequent Airport Travelers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition relative"
            >
              <Quote className="w-7 h-7 text-slate-200 absolute top-5 right-5" />

              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <img src={t.avatar} alt={t.name} className="w-12 h-12 rounded-2xl object-cover border border-slate-200" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                      <span>{t.name}</span>
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    </h4>
                    <p className="text-[11px] text-slate-500">{t.role}</p>
                    <div className="flex items-center space-x-0.5 mt-0.5">
                      {[...Array(t.stars)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-sky-700 font-semibold flex items-center space-x-1">
                      <Plane className="w-3 h-3 -rotate-45" />
                      <span>{t.flight}</span>
                    </span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded text-[10px]">
                      {t.savings}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                    <span className="truncate">{t.route}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed italic">"{t.comment}"</p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Solo: <span className="line-through text-slate-400">{t.soloFare}</span></span>
                <span className="text-emerald-700 font-bold">Split Paid: {t.splitFare}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

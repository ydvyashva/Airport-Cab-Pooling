import React from 'react';
import {
  TrendingDown, UserCheck, ShieldAlert, Zap,
  CheckCircle2, Sparkles
} from 'lucide-react';

export default function BenefitsSection() {
  const benefits = [
    {
      id: 'save-money',
      title: 'Save money',
      subtitle: 'Up to 42% Cheaper than Solo Cabs',
      description: 'Split the fare cleanly with verified co-flyers heading along your exact corridor. Zero surge multipliers and transparent GST billing.',
      icon: TrendingDown,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      stats: 'Save ₹250–₹550 per ride',
      points: [
        'Distance-proportional fair fare splitting',
        'Pre-calculated fixed fare before boarding',
        'Instant UPI, Card & NetBanking checkout'
      ]
    },
    {
      id: 'verified-passengers',
      title: 'Verified passengers',
      subtitle: 'Same-Flight PNR Verification',
      description: 'Every traveler is authenticated with an active account and flight PNR so you share your airport transfer only with verified co-flyers.',
      icon: UserCheck,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      borderColor: 'border-sky-200',
      stats: '100% Verified Flyers',
      points: [
        'Flight number & PNR verification',
        'Terminal arrival synchronization',
        'Co-passenger ratings & trust badges'
      ]
    },
    {
      id: 'safe-rides',
      title: 'Safe rides',
      subtitle: '24/7 SOS & Commercial Drivers',
      description: 'Airport-licensed vehicles with KYC-verified drivers, live route telemetry, Women-Only pool filters, and 1-tap emergency SOS.',
      icon: ShieldAlert,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      stats: '4.9/5 Safety Rating',
      points: [
        'One-touch SOS with live trip details',
        'Dedicated Women-Only pooling filter',
        'Share live trip summary with family'
      ]
    },
    {
      id: 'easy-booking',
      title: 'Easy booking',
      subtitle: 'Skip the 40-Min Taxi Queue',
      description: 'Walk directly from baggage reclaim to your designated SkyPool Pillar (Pillar P7 at T2) where your cab and boarding OTP are ready.',
      icon: Zap,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      stats: 'Zero Waiting Queue',
      points: [
        'Instant pool matching on booking',
        'Reserved terminal pickup zone',
        '4-digit boarding OTP security'
      ]
    }
  ];

  return (
    <section id="benefits" className="py-16 bg-slate-50/80 border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Why Travelers Choose SkyPool</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Built for Smart Airport Commuters
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Skip overpriced solo cabs and terminal bottlenecks with a neat, predictable airport ride-sharing experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.id}
                className="bg-white border border-slate-200 hover:border-sky-300 rounded-3xl p-7 flex flex-col justify-between transition-all hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-12 h-12 rounded-2xl ${b.bgColor} border ${b.borderColor} flex items-center justify-center ${b.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700">
                      {b.stats}
                    </span>
                  </div>

                  <div className="space-y-1 mb-3">
                    <h3 className="text-xl font-black text-slate-900">{b.title}</h3>
                    <p className={`text-xs font-bold ${b.color}`}>{b.subtitle}</p>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">{b.description}</p>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2">
                  {b.points.map((pt, i) => (
                    <div key={i} className="flex items-start space-x-2 text-xs text-slate-700">
                      <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${b.color}`} />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

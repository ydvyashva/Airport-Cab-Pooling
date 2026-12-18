import React, { useState, useEffect } from 'react';
import {
  BarChart3, Play, Download, Settings, Users, Car,
  TrendingDown, Leaf, Clock, DollarSign, CheckCircle2, ChevronRight
} from 'lucide-react';
import { runFlightCabSimulation } from '../../services/simulationEngine';
import { AIRPORTS } from '../../data/mockData';
import confetti from 'canvas-confetti';

export default function SimulatorView() {
  const [flightNumber, setFlightNumber] = useState('6E 204');
  const [passengerCount, setPassengerCount] = useState(180);
  const [airportCode, setAirportCode] = useState('BOM');
  const [poolOptInRate, setPoolOptInRate] = useState(0.65);
  const [maxSeats, setMaxSeats] = useState(3);
  const [maxDetour, setMaxDetour] = useState(15);
  const [isRunning, setIsRunning] = useState(false);
  const [simResults, setSimResults] = useState(null);
  const [selectedPool, setSelectedPool] = useState(null);

  // Run initial simulation on mount
  useEffect(() => {
    executeSimulation();
  }, []);

  const executeSimulation = () => {
    setIsRunning(true);
    setTimeout(() => {
      const results = runFlightCabSimulation(flightNumber, passengerCount, airportCode, {
        poolOptInRate,
        maxSeatsPerCab: maxSeats,
        maxDetourMinutes: maxDetour
      });
      setSimResults(results);
      if (results.pools && results.pools.length > 0) {
        setSelectedPool(results.pools[0]);
      }
      setIsRunning(false);
      confetti({
        particleCount: 50,
        spread: 50,
        origin: { y: 0.6 }
      });
    }, 600);
  };

  const handleExportJson = () => {
    if (!simResults) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(simResults, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `SkyPool_Simulation_${flightNumber}_${airportCode}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const kpis = simResults?.results;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Simulation Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white">SkyPool ML Matching & Congestion Simulator</h2>
                <span className="text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded font-semibold">
                  Viva & Evaluation Ready
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Monte Carlo simulation evaluating route detour, airport curb traffic, and fare economics on real flight arrival waves.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
            <button
              onClick={handleExportJson}
              disabled={!simResults}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Export Dataset (JSON)</span>
            </button>
            <button
              onClick={executeSimulation}
              disabled={isRunning}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Running Clustering...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Run Algorithmic Simulation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Simulator Tuning Parameters */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-slate-800">
          <Settings className="w-4 h-4 text-slate-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Simulation Parameters & Flight Variables
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Target Airport</label>
            <select
              value={airportCode}
              onChange={(e) => setAirportCode(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              {AIRPORTS.map(a => (
                <option key={a.code} value={a.code}>{a.city} ({a.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Flight Passenger Load</label>
            <select
              value={passengerCount}
              onChange={(e) => setPassengerCount(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value={150}>150 Passengers (B737-700)</option>
              <option value={180}>180 Passengers (A320neo - Standard)</option>
              <option value={220}>220 Passengers (A321neo High-Density)</option>
              <option value={300}>300 Passengers (B777 / Widebody)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">
              Pool Opt-in Adoption: <strong className="text-indigo-400">{Math.round(poolOptInRate * 100)}%</strong>
            </label>
            <input
              type="range"
              min="0.4"
              max="0.85"
              step="0.05"
              value={poolOptInRate}
              onChange={(e) => setPoolOptInRate(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer mt-1"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Max Seats per Cab</label>
            <div className="grid grid-cols-2 gap-2 mt-0.5">
              <button
                type="button"
                onClick={() => setMaxSeats(3)}
                className={`py-1.5 rounded-lg border font-semibold ${
                  maxSeats === 3 ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                3 Seats (Comfort)
              </button>
              <button
                type="button"
                onClick={() => setMaxSeats(4)}
                className={`py-1.5 rounded-lg border font-semibold ${
                  maxSeats === 4 ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                4 Seats (Max Fill)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Max Detour Tolerance</label>
            <select
              value={maxDetour}
              onChange={(e) => setMaxDetour(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value={10}>Max 10 mins (Strict)</option>
              <option value={15}>Max 15 mins (Standard SLA)</option>
              <option value={20}>Max 20 mins (Relaxed)</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards Showcase */}
      {kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-emerald-500/30 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Airport Cabs Needed</span>
              <Car className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-emerald-400 font-mono">
                {kpis.totalCabsNeededPooled} Cabs
              </span>
              <span className="text-xs line-through text-slate-500 font-mono">
                {kpis.totalCabsNeededSolo}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-emerald-300 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded inline-block">
              ↓ {kpis.carReductionPct}% Fewer Cabs at Terminal
            </div>
          </div>

          <div className="bg-slate-900 border border-blue-500/30 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Total Passenger Savings</span>
              <DollarSign className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-blue-400 font-mono">
                ₹{kpis.totalPassengerSavings.toLocaleString()}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-blue-300 font-bold bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded inline-block">
              {kpis.avgPassengerSavingsPct}% Avg Fare Reduction
            </div>
          </div>

          <div className="bg-slate-900 border border-purple-500/30 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Average Route Detour</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-purple-300 font-mono">
                {kpis.avgDetourMins} mins
              </span>
              <span className="text-xs text-slate-400">per passenger</span>
            </div>
            <div className="mt-2 text-[11px] text-purple-300 font-semibold bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded inline-block">
              Wait at Bay: {kpis.avgWaitMins} mins
            </div>
          </div>

          <div className="bg-slate-900 border border-teal-500/30 p-4 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Matching Success Rate</span>
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-teal-300 font-mono">
                {kpis.matchSuccessRate}%
              </span>
              <span className="text-xs text-slate-400">({kpis.matchedPoolCount} pools)</span>
            </div>
            <div className="mt-2 text-[11px] text-teal-300 font-bold bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded inline-block">
              {kpis.totalCarbonSavedKg} kg CO₂ Eliminated
            </div>
          </div>
        </div>
      )}

      {/* Visual Comparison: Zone Distribution & Pooled Inspector */}
      {simResults && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Zone Comparison Bar Chart (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center justify-between">
                <span>Passenger Distribution by Corridor</span>
                <span className="text-[10px] text-slate-400">{kpis?.poolOptInCount} Opted-In</span>
              </h3>

              <div className="space-y-3 pt-2">
                {Object.entries(simResults.zoneBreakdown || {}).map(([zone, count]) => {
                  const pct = Math.round((count / kpis.poolOptInCount) * 100);
                  const pooledCars = Math.ceil(count / maxSeats);
                  return (
                    <div key={zone} className="space-y-1 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span className="font-medium">{zone}</span>
                        <span className="text-slate-400">
                          <strong className="text-white">{count}</strong> riders ({pct}%) ➔ <strong className="text-emerald-400">{pooledCars}</strong> cabs
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          className="bg-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Research Thesis Statement Box (Directly matches Page 4 of PDF) */}
              <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3.5 space-y-1.5 text-xs">
                <span className="text-indigo-300 font-bold block">Final Year Thesis & Examiner Summary:</span>
                <p className="text-slate-300 italic leading-relaxed text-[11px]">
                  "Built a flight-based cab pooling platform with a route-optimisation matching engine; simulation showed <strong className="text-emerald-400 not-italic">{kpis?.avgPassengerSavingsPct}% fare reduction</strong> and <strong className="text-indigo-400 not-italic">{kpis?.carReductionPct}% fewer cars</strong> per flight at Mumbai CSMIA Airport."
                </p>
              </div>
            </div>
          </div>

          {/* Right: Pool Cluster Inspector (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Formed Pool Clusters ({simResults.pools.length} Cabs Dispatched)
                </h3>
                <span className="text-xs text-slate-400">Click a pool to inspect route</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                {simResults.pools.slice(0, 15).map((pool, i) => {
                  const isSelected = selectedPool?.id === pool.id;
                  return (
                    <button
                      key={pool.id}
                      onClick={() => setSelectedPool(pool)}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-white'
                          : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span>Cab #{i + 1}</span>
                        <span className="text-[10px] text-emerald-400 font-mono">
                          +{pool.detourMinutes}m
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 block truncate">
                        {pool.members.length} Riders ({pool.members.map(m => m.zone?.split(' ')[0] || 'Zone').join(', ')})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Pool Detailed Inspector */}
              {selectedPool && (
                <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/80 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                    <div>
                      <h4 className="font-bold text-white flex items-center space-x-2">
                        <span>{selectedPool.id}</span>
                        {selectedPool.isWomenOnly && (
                          <span className="text-[10px] bg-pink-500/20 text-pink-300 px-1.5 py-0.5 rounded">
                            Women-Only Pool
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Total Distance: {selectedPool.totalRouteKm} km • Detour: +{selectedPool.detourMinutes} mins
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">Driver Payout:</span>
                      <span className="font-bold text-emerald-400 font-mono text-sm">₹{selectedPool.driverPayout}</span>
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-300 block mb-1.5">
                      Matched Passengers & Drop Sequence:
                    </span>
                    <div className="space-y-1.5">
                      {selectedPool.members.map((m, idx) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between bg-slate-800 p-2 rounded-lg text-[11px]"
                        >
                          <div className="flex items-center space-x-2">
                            <span className="w-4 h-4 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center text-[10px]">
                              {idx + 1}
                            </span>
                            <span className="text-slate-200 font-medium">{m.name}</span>
                            <span className="text-slate-400">({m.destinationName || m.destination})</span>
                          </div>
                          <div className="text-right font-mono">
                            <span className="text-emerald-400 font-bold">₹{m.poolFare}</span>
                            <span className="text-[10px] text-slate-500 line-through ml-2">₹{m.soloFare}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

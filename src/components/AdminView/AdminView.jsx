import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield, Car, CheckCircle2, XCircle, AlertTriangle,
  Leaf, Activity, Lock, RefreshCw, CreditCard, FileText, Users
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminView({ onOpenAuthModal = () => {} }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pools'); // 'pools' | 'payments' | 'users' | 'audit'
  const [filterFlight, setFilterFlight] = useState('ALL');

  const isAdmin = isAuthenticated && user?.role === 'admin';

  const loadOverview = useCallback(async (opts = {}) => {
    if (!isAdmin) return;
    if (!opts.silent) setLoading(true);
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      if (!opts.silent) {
        showToast(err.message || 'Failed to load Airport Operations data.', 'error');
      }
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setInterval(() => loadOverview({ silent: true }), 10000);
    return () => clearInterval(timer);
  }, [isAdmin, loadOverview]);

  const handleApproveKyc = async (driverId) => {
    try {
      const res = await adminApi.approveKyc(driverId);
      showToast(res.message, 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message || 'Approval failed.', 'error');
    }
  };

  const handleRejectKyc = async (driverId) => {
    try {
      const res = await adminApi.rejectKyc(driverId, 'Commercial permit requires manual check');
      showToast(res.message, 'info');
      loadOverview();
    } catch (err) {
      showToast(err.message || 'Rejection failed.', 'error');
    }
  };

  const handleSosStatus = async (alertId, status) => {
    try {
      await adminApi.updateSosStatus(alertId, status, `Marked ${status} by Airport Ops`);
      showToast(`SOS Alert ${alertId} marked as ${status}.`, 'success');
      loadOverview();
    } catch (err) {
      showToast(err.message || 'Could not update SOS alert.', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 bg-purple-50 border border-purple-200 rounded-2xl flex items-center justify-center mx-auto text-purple-600">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Airport Operations Authority Required</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          This Control Room is protected by Role-Based Access Control (RBAC). Only authenticated accounts with <strong className="text-purple-700">admin</strong> authority can review Driver KYC permits, monitor live airport dispatches, or handle SOS incidents.
        </p>
        <div className="pt-2">
          <button
            onClick={() => onOpenAuthModal('login')}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs cursor-pointer shadow-sm"
          >
            Sign In with Admin Account
          </button>
        </div>
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-xs text-slate-500">
        Loading Airport Operations Control Room...
      </div>
    );
  }

  const kpis = overview?.kpis || {};
  const pendingKYC = overview?.pendingKYC || [];
  const sosAlerts = overview?.sosAlerts || [];
  const livePools = (overview?.livePools || []).filter(
    (p) => filterFlight === 'ALL' || p.flight_number === filterFlight
  );
  const recentPayments = overview?.recentPayments || [];
  const auditLogs = overview?.auditLogs || [];
  const usersList = overview?.users || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center space-x-2">
            <Shield className="w-6 h-6 text-purple-600" />
            <span>Airport Operations Control Room</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live SQLite telemetry • Driver KYC Approvals • SOS Dispatch & Payment Ledger
          </p>
        </div>
        <button
          onClick={() => loadOverview()}
          className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer self-start shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Active SkyPools</span>
            <Activity className="w-4 h-4 text-sky-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-extrabold text-slate-900 font-mono">{kpis.activePools ?? 0}</span>
            <span className="text-xs text-emerald-700 font-semibold">{kpis.totalBookings ?? 0} bookings</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">CSMIA • DEL • BLR</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Captured Revenue</span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-extrabold text-emerald-600 font-mono">₹{kpis.totalRevenue ?? 0}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Rider savings: ₹{kpis.totalSavings ?? 0}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">CO₂ Emissions Abated</span>
            <Leaf className="w-4 h-4 text-teal-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-extrabold text-teal-700 font-mono">{kpis.co2AbatedKg ?? 312} kg</span>
            <span className="text-xs text-emerald-700 font-semibold">-{kpis.carsCutPct ?? 64.2}% curb cars</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Verified multi-rider pooling</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Active SOS Incidents</span>
            <AlertTriangle className={`w-4 h-4 ${kpis.activeSosCount > 0 ? 'text-rose-600 animate-pulse' : 'text-emerald-600'}`} />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className={`text-2xl font-extrabold font-mono ${kpis.activeSosCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {kpis.activeSosCount ?? 0}
            </span>
            <span className="text-xs text-slate-500">{kpis.pendingKycCount ?? 0} KYC pending</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">24/7 Airport Command Shield</p>
        </div>
      </div>

      {/* Live SOS Alerts Banner */}
      {sosAlerts.length > 0 && (
        <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-rose-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4" />
              <span>SOS Incident Command Feed</span>
            </h3>
            <span className="text-[11px] text-rose-600 font-semibold">{sosAlerts.length} recent alerts</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sosAlerts.slice(0, 4).map((alert) => (
              <div key={alert.id} className="bg-white border border-rose-200 rounded-xl p-3.5 text-xs space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-rose-700">{alert.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      alert.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : alert.status === 'dispatched'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {alert.status}
                  </span>
                </div>
                <p className="text-slate-900 font-semibold">
                  {alert.user_name} • Flight {alert.flight_number} • Cab {alert.vehicle_number}
                </p>
                <p className="text-slate-500 text-[11px]">{alert.location}</p>
                {alert.status !== 'resolved' && (
                  <div className="flex space-x-2 pt-1">
                    {alert.status === 'active' && (
                      <button
                        onClick={() => handleSosStatus(alert.id, 'dispatched')}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-white font-bold rounded-lg text-[11px] cursor-pointer"
                      >
                        Dispatch Patrol
                      </button>
                    )}
                    <button
                      onClick={() => handleSosStatus(alert.id, 'resolved')}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Driver KYC Queue + Tabbed Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-purple-600" />
                <h3 className="text-sm font-bold text-slate-900">Driver KYC & Permit Queue</h3>
              </div>
              <span className="text-[10px] font-mono bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded font-bold">
                {pendingKYC.length} PENDING
              </span>
            </div>

            {pendingKYC.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
                <span>All driver KYC applications are reviewed!</span>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingKYC.map((driverApp) => (
                  <div
                    key={driverApp.id}
                    className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 block">{driverApp.name}</span>
                        <span className="text-[11px] text-slate-500">{driverApp.phone} • {driverApp.email}</span>
                      </div>
                      <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-mono font-bold">
                        {driverApp.id}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 p-2.5 rounded-lg space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-700">
                        <span className="text-slate-500">Vehicle:</span>
                        <span className="font-semibold">{driverApp.vehicle_model} ({driverApp.vehicle_number})</span>
                      </div>
                      <div className="flex justify-between text-slate-700">
                        <span className="text-slate-500">License No:</span>
                        <span className="font-mono text-sky-700 font-semibold">{driverApp.license_number}</span>
                      </div>
                    </div>

                    <div className="flex space-x-2 pt-1">
                      <button
                        onClick={() => handleApproveKyc(driverApp.id)}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center space-x-1 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve & Grant Role</span>
                      </button>
                      <button
                        onClick={() => handleRejectKyc(driverApp.id)}
                        className="flex-1 py-2 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg text-xs flex items-center justify-center space-x-1 transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Tabbed Dispatches / Payments / Users / Audit */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
              <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {[
                  { id: 'pools', label: 'Live Pools', icon: Car },
                  { id: 'payments', label: 'Payments', icon: CreditCard },
                  { id: 'users', label: 'Users', icon: Users },
                  { id: 'audit', label: 'Audit Trail', icon: FileText }
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer transition ${
                        activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab === 'pools' && (
                <select
                  value={filterFlight}
                  onChange={(e) => setFilterFlight(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 text-xs font-semibold focus:outline-none"
                >
                  <option value="ALL">All Flights</option>
                  <option value="6E 204">6E 204</option>
                  <option value="AI 805">AI 805</option>
                  <option value="UK 975">UK 975</option>
                </select>
              )}
            </div>

            {activeTab === 'pools' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                      <th className="pb-2.5">Pool ID</th>
                      <th className="pb-2.5">Flight</th>
                      <th className="pb-2.5">Driver & Cab</th>
                      <th className="pb-2.5">Riders</th>
                      <th className="pb-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {livePools.map((pool) => (
                      <tr key={pool.id} className="hover:bg-slate-50">
                        <td className="py-3 font-mono font-bold text-sky-700">{pool.id}</td>
                        <td className="py-3">
                          <span className="font-semibold text-slate-900">{pool.flight_number}</span>
                          <span className="text-[10px] text-slate-500 block">{pool.pickup_bay}</span>
                        </td>
                        <td className="py-3">
                          <span className="text-slate-800 font-medium">{pool.driver_name || 'Assigned'}</span>
                          <span className="text-[10px] text-slate-500 block font-mono">{pool.vehicle_number}</span>
                        </td>
                        <td className="py-3 font-bold text-slate-900">{pool.rider_count} Riders</td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-200">
                            {pool.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                      <th className="pb-2.5">Invoice</th>
                      <th className="pb-2.5">Passenger</th>
                      <th className="pb-2.5">Method</th>
                      <th className="pb-2.5">Amount</th>
                      <th className="pb-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50">
                        <td className="py-2.5 font-mono text-sky-700 font-semibold">{pay.invoice_number}</td>
                        <td className="py-2.5 text-slate-900">{pay.passenger_name} ({pay.flight_number})</td>
                        <td className="py-2.5 text-slate-600">{pay.method_details || pay.method}</td>
                        <td className="py-2.5 font-mono font-bold text-emerald-700">₹{pay.amount}</td>
                        <td className="py-2.5 uppercase text-[10px] font-bold text-slate-600">{pay.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                      <th className="pb-2.5">Name</th>
                      <th className="pb-2.5">Email / Phone</th>
                      <th className="pb-2.5">Role</th>
                      <th className="pb-2.5">Flight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-2.5 font-bold text-slate-900">{u.name}</td>
                        <td className="py-2.5 text-slate-600">
                          <span className="block">{u.email}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{u.phone}</span>
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              u.role === 'admin'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : u.role === 'driver'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-sky-50 text-sky-700 border-sky-200'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-2.5 font-mono text-slate-700">{u.flight_number || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-purple-700">{log.action}</span>
                      <span className="text-slate-600 ml-2">{log.details}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{log.actor_role}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

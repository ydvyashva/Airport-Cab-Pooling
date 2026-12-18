import React, { useEffect, useState } from 'react';
import { X, Download, FileText, ShieldCheck } from 'lucide-react';
import { paymentsApi } from '../services/api';

export default function InvoiceModal({ isOpen, onClose, paymentId }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !paymentId) return;
    setLoading(true);
    setError('');
    paymentsApi
      .getInvoice(paymentId)
      .then((res) => setInvoice(res.invoice))
      .catch((err) => setError(err.message || 'Could not load tax invoice.'))
      .finally(() => setLoading(false));
  }, [isOpen, paymentId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">Loading GST Tax Invoice...</div>
        ) : error ? (
          <div className="py-8 text-center text-xs text-rose-600">{error}</div>
        ) : invoice ? (
          <div className="space-y-4">
            <div className="flex items-center space-x-3 border-b border-slate-200 pb-3">
              <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl border border-sky-200">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">GST Tax Invoice</h3>
                <p className="text-xs text-sky-600 font-mono">{invoice.invoiceNumber}</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier:</span>
                <span className="font-semibold text-slate-900 text-right">{invoice.supplier.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">GSTIN / SAC:</span>
                <span className="font-mono text-slate-700">{invoice.supplier.gstin} • SAC {invoice.supplier.sacCode}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between">
                <span className="text-slate-500">Passenger:</span>
                <span className="text-slate-900 font-semibold">{invoice.customer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Flight & PNR:</span>
                <span className="font-mono text-sky-700 font-semibold">{invoice.trip.flightNumber} • {invoice.trip.pnr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Drop Location:</span>
                <span className="text-slate-800 text-right max-w-[230px]">{invoice.trip.destination}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 space-y-1">
                <div className="flex justify-between text-slate-500">
                  <span>Solo Reference Fare:</span>
                  <span className="line-through">₹{invoice.charges.soloReferenceFare}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>SkyPool Shared Fare:</span>
                  <span>₹{invoice.charges.pooledFareSubtotal}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>CGST (2.5%) + SGST (2.5%):</span>
                  <span>₹{invoice.charges.cgst} + ₹{invoice.charges.sgst}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm text-slate-900 border-t border-slate-200 pt-2">
                  <span>Total Paid:</span>
                  <span className="text-emerald-600">₹{invoice.charges.totalPaid}</span>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{invoice.transaction.methodDetails}</span>
                <span className="text-emerald-600 flex items-center space-x-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{invoice.transaction.status.toUpperCase()}</span>
                </span>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

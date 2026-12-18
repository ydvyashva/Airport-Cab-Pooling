import React, { useState, useEffect } from 'react';
import {
  CreditCard, CheckCircle2, ShieldCheck, Download, X, QrCode,
  Smartphone, Building2, Lock, AlertCircle, FileText, ArrowRight, KeyRound
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { paymentsApi } from '../services/api';
import { useToast } from '../context/ToastContext';

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'];

function loadRazorpaySdk() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentModal({
  isOpen,
  onClose,
  booking,
  user,
  onPaymentSuccess
}) {
  const { showToast } = useToast();

  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState(user?.name || '');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [order, setOrder] = useState(null);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  // Step 2: 3D-Secure / UPI Authorization Challenge
  const [authChallenge, setAuthChallenge] = useState(null);
  const [authOtpInput, setAuthOtpInput] = useState('');

  const [capturedPayment, setCapturedPayment] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);

  useEffect(() => {
    if (!isOpen || !booking?.id) {
      setOrder(null);
      setAuthChallenge(null);
      setAuthOtpInput('');
      setCapturedPayment(null);
      setInvoiceData(null);
      setError('');
      return;
    }

    if (booking.paymentStatus === 'paid' && booking.payment) {
      setCapturedPayment(booking.payment);
      return;
    }

    let cancelled = false;
    setCreatingOrder(true);
    setError('');
    paymentsApi
      .createOrder(booking.id)
      .then((res) => {
        if (!cancelled) setOrder(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to initialize payment gateway.');
      })
      .finally(() => {
        if (!cancelled) setCreatingOrder(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, booking?.id, booking?.paymentStatus]);

  if (!isOpen || !booking) return null;

  const soloFare = booking.soloFare || 620;
  const poolFare = booking.poolFare || 360;
  const savings = Math.max(0, soloFare - poolFare);
  const gst = booking.gstAmount ?? Math.round(poolFare * 0.05);
  const finalTotal = booking.totalAmount ?? poolFare + gst;

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleOpenLiveRazorpay = async () => {
    setIsProcessing(true);
    setError('');
    try {
      const loaded = await loadRazorpaySdk();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout SDK.');
      }

      const options = {
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'SkyPool Airport Cabs',
        description: `Flight ${booking.flightNumber} • ${booking.destinationName}`,
        order_id: order.orderId,
        prefill: order.prefill || {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        theme: { color: '#0284c7' },
        handler: async (response) => {
          try {
            const verified = await paymentsApi.verifyPayment({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              method: 'razorpay',
              methodDetails: 'Razorpay Checkout'
            });
            setCapturedPayment(verified.payment);
            showToast(`Payment of ₹${finalTotal} captured!`, 'success');
            try {
              confetti({ particleCount: 75, spread: 65, origin: { y: 0.6 } });
            } catch {}
            if (onPaymentSuccess) onPaymentSuccess(verified.payment);
          } catch (err) {
            setError(err.message || 'Payment verification failed.');
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setIsProcessing(false)
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed.');
        setIsProcessing(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
      setIsProcessing(false);
    }
  };

  const handleInitiateAuth = async (e) => {
    e.preventDefault();
    if (!order?.orderId) return;

    if (order.mode === 'razorpay_live') {
      await handleOpenLiveRazorpay();
      return;
    }

    setError('');
    setIsProcessing(true);
    try {
      const challenge = await paymentsApi.initiateAuth({
        orderId: order.orderId,
        method: selectedMethod,
        upiId: selectedMethod === 'upi' ? upiId : '',
        card:
          selectedMethod === 'card'
            ? { number: cardNumber, expiry: cardExpiry, cvv: cardCvv, name: cardName }
            : {},
        bank: selectedMethod === 'netbanking' ? selectedBank : ''
      });
      setAuthChallenge(challenge);
      setAuthOtpInput('');
    } catch (err) {
      setError(err.message || 'Please verify your payment details.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAuth = async (e) => {
    e.preventDefault();
    if (!authChallenge) return;

    setError('');
    setIsProcessing(true);
    try {
      const authResult = await paymentsApi.confirmAuth({
        orderId: authChallenge.orderId,
        otp: authOtpInput
      });

      const verifyResult = await paymentsApi.verifyPayment({
        orderId: authResult.orderId,
        paymentId: authResult.paymentId,
        signature: authResult.signature,
        method: authResult.method,
        methodDetails: authResult.methodDetails
      });

      setCapturedPayment(verifyResult.payment);
      setAuthChallenge(null);
      showToast(`Payment of ₹${finalTotal} verified & captured!`, 'success');

      try {
        confetti({ particleCount: 75, spread: 65, origin: { y: 0.6 } });
      } catch {}

      if (onPaymentSuccess) {
        onPaymentSuccess(verifyResult.payment);
      }
    } catch (err) {
      setError(err.message || 'Authorization failed. Check your 6-digit code.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadInvoice = async () => {
    if (!capturedPayment?.id) return;
    try {
      const data = await paymentsApi.getInvoice(capturedPayment.id);
      setInvoiceData(data.invoice);
    } catch (err) {
      showToast(err.message || 'Could not load invoice.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {invoiceData ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Tax Invoice (GST)</h3>
                <p className="text-xs text-sky-600 font-mono">{invoiceData.invoiceNumber}</p>
              </div>
              <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                PAID
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier:</span>
                <span className="text-slate-900 font-semibold text-right">{invoiceData.supplier.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">GSTIN / SAC:</span>
                <span className="font-mono text-slate-700">{invoiceData.supplier.gstin} • {invoiceData.supplier.sacCode}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between">
                <span className="text-slate-500">Passenger:</span>
                <span className="text-slate-900 font-semibold">{invoiceData.customer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Flight & PNR:</span>
                <span className="font-mono text-sky-700 font-semibold">{invoiceData.trip.flightNumber} ({invoiceData.trip.pnr})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Destination:</span>
                <span className="text-slate-800 text-right max-w-[230px]">{invoiceData.trip.destination}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 space-y-1">
                <div className="flex justify-between text-slate-700">
                  <span>Pooled Ride Fare:</span>
                  <span>₹{invoiceData.charges.pooledFareSubtotal}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>CGST (2.5%) + SGST (2.5%):</span>
                  <span>₹{invoiceData.charges.cgst} + ₹{invoiceData.charges.sgst}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 text-sm pt-1">
                  <span>Total Paid ({invoiceData.transaction.methodDetails}):</span>
                  <span className="text-emerald-600">₹{invoiceData.charges.totalPaid}</span>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-500 font-mono">
                Order: {invoiceData.transaction.orderId} • Pay ID: {invoiceData.transaction.paymentId}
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
                onClick={() => setInvoiceData(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Back to Receipt
              </button>
            </div>
          </div>
        ) : authChallenge ? (
          /* STEP 2: AUTHENTICATED 3DS / UPI APPROVAL */
          <form onSubmit={handleConfirmAuth} className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl border border-sky-200">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Authorize Payment</h3>
                <p className="text-xs text-slate-500">
                  {authChallenge.methodDetails} • ₹{finalTotal}
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs text-sky-900 space-y-2">
              <p className="font-semibold">
                One-Time Verification Code issued to {authChallenge.maskedTarget}:
              </p>
              <div className="bg-white border border-sky-200 rounded-xl px-3 py-2 font-mono text-base font-black text-sky-700 tracking-widest text-center">
                {authChallenge.verificationOtp}
              </div>
              <p className="text-[11px] text-sky-700">
                Enter this 6-digit authorization code below to confirm your payment of <strong>₹{finalTotal}</strong>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Enter 6-Digit Authorization Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={authOtpInput}
                onChange={(e) => setAuthOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-center text-lg font-mono font-bold tracking-widest text-slate-900 focus:bg-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex space-x-2.5">
              <button
                type="button"
                onClick={() => { setAuthChallenge(null); setError(''); }}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isProcessing || authOtpInput.length !== 6}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isProcessing ? 'Verifying & Capturing...' : `Confirm & Pay ₹${finalTotal}`}</span>
              </button>
            </div>
          </form>
        ) : !capturedPayment ? (
          <form onSubmit={handleInitiateAuth} className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl border border-sky-200">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">SkyPool Checkout</h3>
                <p className="text-xs text-slate-500 flex items-center space-x-1">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>256-Bit Authenticated Payment Gateway</span>
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Savings Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800">
                You save <strong className="text-emerald-700">₹{savings}</strong> vs solo airport cab
              </span>
              <span className="text-[10px] font-mono font-bold uppercase bg-white text-emerald-700 px-2 py-0.5 rounded border border-emerald-200">
                {order?.orderId || 'Loading...'}
              </span>
            </div>

            {/* Fare Breakdown */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Standard Solo Cab Fare:</span>
                <span className="line-through">₹{soloFare}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>SkyPool Shared Fare:</span>
                <span className="font-semibold text-slate-900">₹{poolFare}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>GST (5% CGST + SGST):</span>
                <span className="text-slate-700">₹{gst}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-sm font-extrabold">
                <span className="text-slate-900">Total Amount Due:</span>
                <span className="text-lg text-sky-600">₹{finalTotal}</span>
              </div>
            </div>

            {order?.mode !== 'razorpay_live' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">Select Payment Method</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: 'upi', label: 'UPI / QR', icon: Smartphone },
                      { id: 'card', label: 'Card', icon: CreditCard },
                      { id: 'netbanking', label: 'NetBanking', icon: Building2 }
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => { setSelectedMethod(m.id); setError(''); }}
                          className={`p-3 rounded-xl border flex flex-col items-center justify-center space-y-1 transition cursor-pointer ${
                            selectedMethod === m.id
                              ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="text-xs font-bold">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedMethod === 'upi' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">Pay with any UPI App</span>
                        <span className="text-[11px] text-slate-500">Google Pay, PhonePe, Paytm, BHIM</span>
                      </div>
                      <div className="p-2 bg-white border border-slate-200 rounded-xl text-slate-900">
                        <QrCode className="w-9 h-9" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Enter Your UPI ID
                      </label>
                      <input
                        type="text"
                        required
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@okaxis"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}

                {selectedMethod === 'card' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Cardholder Name</label>
                      <input
                        type="text"
                        required
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Name printed on card"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Card Number</label>
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="XXXX XXXX XXXX XXXX"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Expiry (MM/YY)</label>
                        <input
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          placeholder="MM/YY"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">CVV</label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="•••"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {selectedMethod === 'netbanking' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                    <label className="block text-[11px] font-bold text-slate-700">Select Your Bank</label>
                    <div className="grid grid-cols-2 gap-2">
                      {BANKS.map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => setSelectedBank(bank)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border text-left transition cursor-pointer ${
                            selectedBank === bank
                              ? 'bg-sky-50 border-sky-500 text-sky-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={creatingOrder || isProcessing || !order}
              className="w-full py-3.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-sm shadow-lg shadow-sky-600/20 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
            >
              {creatingOrder ? (
                <span>Preparing Checkout...</span>
              ) : isProcessing ? (
                <span>Connecting to Bank...</span>
              ) : (
                <>
                  <span>PROCEED TO PAY ₹{finalTotal}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 bg-emerald-50 border-2 border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">Payment Successful!</h3>
              <p className="text-xs text-slate-500 mt-1 font-mono">
                Ref: {capturedPayment.payment_id || capturedPayment.paymentId}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-left space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Number:</span>
                <span className="font-mono text-sky-700 font-bold">
                  {capturedPayment.invoice_number || capturedPayment.invoiceNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method:</span>
                <span className="text-slate-900 font-semibold">
                  {capturedPayment.method_details || capturedPayment.methodDetails || 'UPI'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Flight & PNR:</span>
                <span className="font-mono text-slate-800">{booking.flightNumber} ({booking.pnr})</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                <span>Amount Paid:</span>
                <span className="text-emerald-600">₹{capturedPayment.amount || finalTotal}</span>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleLoadInvoice}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 flex items-center justify-center space-x-1.5 transition cursor-pointer"
              >
                <FileText className="w-4 h-4 text-sky-600" />
                <span>View GST Invoice</span>
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

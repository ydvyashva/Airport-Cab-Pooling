const API_BASE = '/api';

async function request(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const config = {
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    ...rest
  };

  if (body !== undefined) {
    config.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, config);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/me') && !path.startsWith('/auth/login') && !path.startsWith('/auth/register') && !path.startsWith('/auth/reset-password')) {
      window.dispatchEvent(new CustomEvent('skypool:session-expired'));
    }
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const authApi = {
  me: () => request('/auth/me'),
  login: (identifier, password) => request('/auth/login', { method: 'POST', body: { identifier, password } }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: payload }),
  changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: payload }),
  forgotPassword: (identifier) => request('/auth/forgot-password', { method: 'POST', body: { identifier } }),
  resetPassword: (payload) => request('/auth/reset-password', { method: 'POST', body: payload }),
  getSessions: () => request('/auth/sessions'),
  revokeSession: (sessionId) => request(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),
  logoutAll: (keepCurrent = true) => request('/auth/logout-all', { method: 'POST', body: { keepCurrent } }),
  getActivity: () => request('/auth/activity')
};

export const ridesApi = {
  getFlights: (airportCode) => request(`/flights${airportCode ? `?airportCode=${encodeURIComponent(airportCode)}` : ''}`),
  getPoolPreview: (flightNumber) => request(`/pools/preview?flightNumber=${encodeURIComponent(flightNumber)}`),
  getBookings: () => request('/bookings'),
  createBooking: (payload) => request('/bookings', { method: 'POST', body: payload }),
  cancelBooking: (id) => request(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
  submitRating: (id, payload) => request(`/bookings/${encodeURIComponent(id)}/rating`, { method: 'POST', body: payload }),
  getPoolMessages: (poolId) => request(`/pools/${encodeURIComponent(poolId)}/messages`),
  sendPoolMessage: (poolId, message) => request(`/pools/${encodeURIComponent(poolId)}/messages`, { method: 'POST', body: { message } })
};

export const paymentsApi = {
  createOrder: (bookingId) => request('/payments/create-order', { method: 'POST', body: { bookingId } }),
  initiateAuth: (payload) => request('/payments/initiate-auth', { method: 'POST', body: payload }),
  confirmAuth: (payload) => request('/payments/confirm-auth', { method: 'POST', body: payload }),
  verifyPayment: (payload) => request('/payments/verify', { method: 'POST', body: payload }),
  getMyPayments: () => request('/payments/my'),
  getInvoice: (paymentId) => request(`/payments/${encodeURIComponent(paymentId)}/invoice`)
};

export const driverApi = {
  applyKyc: (payload) => request('/driver/apply', { method: 'POST', body: payload }),
  getDashboard: () => request('/driver/dashboard'),
  toggleStatus: (isOnline) => request('/driver/status', { method: 'POST', body: { isOnline } }),
  verifyOtp: (poolId, otp) => request(`/driver/pools/${encodeURIComponent(poolId)}/verify-otp`, { method: 'POST', body: { otp } }),
  advanceTrip: (poolId) => request(`/driver/pools/${encodeURIComponent(poolId)}/advance`, { method: 'POST' }),
  updateLocation: (lat, lng) => request('/driver/location', { method: 'POST', body: { lat, lng } })
};

export const adminApi = {
  getOverview: () => request('/admin/overview'),
  approveKyc: (driverId) => request(`/admin/kyc/${encodeURIComponent(driverId)}/approve`, { method: 'POST' }),
  rejectKyc: (driverId, reason) => request(`/admin/kyc/${encodeURIComponent(driverId)}/reject`, { method: 'POST', body: { reason } }),
  updateSosStatus: (alertId, status, notes) =>
    request(`/admin/sos/${encodeURIComponent(alertId)}/status`, { method: 'POST', body: { status, notes } })
};

export const sosApi = {
  trigger: (payload) => request('/sos', { method: 'POST', body: payload }),
  getMy: () => request('/sos/my')
};

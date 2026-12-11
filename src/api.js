// API helper with cookie credentials and structured Vietnamese error handling

async function request(url, options = {}) {
  const opts = {
    credentials: 'include',
    ...options,
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      ...(options.headers || {}),
    },
  };
  if (opts.body && !(opts.body instanceof FormData)) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(url, opts);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const err = new Error((data && data.error) || `Lỗi hệ thống (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  me: () => request('/api/auth/me'),
  login: (username, password) => request('/api/auth/login', { method: 'POST', body: { username, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword, newPassword) =>
    request('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),

  // Users
  listUsers: () => request('/api/users'),
  createUser: (payload) => request('/api/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) => request(`/api/users/${id}`, { method: 'PUT', body: payload }),
  deleteUser: (id) => request(`/api/users/${id}`, { method: 'DELETE' }),

  // Stats
  getStats: (year) => request(`/api/stats?year=${encodeURIComponent(year)}`),

  // Households
  listHouseholds: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/households?${qs.toString()}`);
  },
  checkHouseholdDuplicate: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/households/check-duplicate?${qs.toString()}`);
  },
  listDuplicateHouseholds: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/households/duplicates?${qs.toString()}`);
  },
  mergeHouseholds: (targetId, sourceIds) =>
    request('/api/households/merge', { method: 'POST', body: { targetId, sourceIds } }),
  getHousehold: (id, year) => request(`/api/households/${id}?year=${encodeURIComponent(year)}`),
  createHousehold: (payload) => request('/api/households', { method: 'POST', body: payload }),
  updateHousehold: (id, payload) => request(`/api/households/${id}`, { method: 'PUT', body: payload }),
  deleteHousehold: (id) => request(`/api/households/${id}`, { method: 'DELETE' }),

  // Buddhists
  listBuddhists: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/buddhists?${qs.toString()}`);
  },
  createBuddhist: (payload) => request('/api/buddhists', { method: 'POST', body: payload }),
  updateBuddhist: (id, payload) => request(`/api/buddhists/${id}`, { method: 'PUT', body: payload }),
  deleteBuddhist: (id) => request(`/api/buddhists/${id}`, { method: 'DELETE' }),

  // Cầu Siêu
  listCauSieu: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/cau-sieu?${qs.toString()}`);
  },
  createCauSieu: (payload) => request('/api/cau-sieu', { method: 'POST', body: payload }),
  updateCauSieu: (id, payload) => request(`/api/cau-sieu/${id}`, { method: 'PUT', body: payload }),
  deleteCauSieu: (id) => request(`/api/cau-sieu/${id}`, { method: 'DELETE' }),

  // Sao Han
  getSaoHan: (year) => request(`/api/sao-han?year=${encodeURIComponent(year)}`),
  generateSaoHanYear: (year) => request('/api/sao-han/generate', { method: 'POST', body: { year } }),
  updateSaoHanRule: (id, payload) => request(`/api/sao-han/${id}`, { method: 'PUT', body: payload }),

  // Tử Vi
  getTuVi: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/tuvi?${qs.toString()}`);
  },

  // Feature 1: Batch Print & Sớ theo Sao
  printBatchHouseholds: (householdIds, year, markPrinted = true) =>
    request('/api/print/batch-households', { method: 'POST', body: { householdIds, year, markPrinted } }),
  printBySao: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/print/by-sao?${qs.toString()}`);
  },

  // Feature 2: Donations & Household Year Status
  updateHouseholdYearStatus: (id, payload) =>
    request(`/api/households/${id}/year-status`, { method: 'PUT', body: payload }),
  listDonations: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/donations?${qs.toString()}`);
  },
  createDonation: (payload) => request('/api/donations', { method: 'POST', body: payload }),
  updateDonation: (id, payload) => request(`/api/donations/${id}`, { method: 'PUT', body: payload }),
  deleteDonation: (id) => request(`/api/donations/${id}`, { method: 'DELETE' }),

  // Feature 3: QR Code & Public Lookup + Update Requests
  getHouseholdQr: (id) => request(`/api/households/${id}/qr`),
  getPublicHousehold: (token, year) => request(`/api/public/household/${encodeURIComponent(token)}?year=${encodeURIComponent(year)}`),
  submitPublicQrRequest: (token, payload) =>
    request(`/api/public/household/${encodeURIComponent(token)}/request`, { method: 'POST', body: payload }),
  listQrRequests: (status = '') => request(`/api/qr-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  updateQrRequest: (id, status) => request(`/api/qr-requests/${id}`, { method: 'PUT', body: { status } }),

  // Feature 4: Lunar Calendar & Upcoming Reminders
  getLunarMonth: (year, month) => request(`/api/lunar/month?year=${year}&month=${month}`),
  getLunarUpcoming: (days = 40) => request(`/api/lunar/upcoming?days=${days}`),

  // Feature 6: Quy Y & Mừng Thọ
  getLongevity: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/longevity?${qs.toString()}`);
  },
  listQuyY: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/quy-y?${qs.toString()}`);
  },
  updateQuyY: (buddhistId, payload) => request(`/api/quy-y/${buddhistId}`, { method: 'PUT', body: payload }),

  // Feature 7: Backups
  listBackups: () => request('/api/backups'),
  createBackup: () => request('/api/backups', { method: 'POST' }),
  deleteBackup: (filename) => request(`/api/backups/${encodeURIComponent(filename)}`, { method: 'DELETE' }),

  // Feature 8: Audit Logs & Trash
  listAuditLogs: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    return request(`/api/audit-logs?${qs.toString()}`);
  },
  listTrash: () => request('/api/trash'),
  restoreTrash: (type, id) => request('/api/trash/restore', { method: 'POST', body: { type, id } }),
  purgeTrash: (type, id) => request(`/api/trash/purge?type=${encodeURIComponent(type)}&id=${id}`, { method: 'DELETE' }),

  // Import
  importMdb: (file, sourceYear, sourceTag) => {
    const fd = new FormData();
    fd.append('file', file);
    if (sourceYear) fd.append('sourceYear', String(sourceYear));
    if (sourceTag) fd.append('sourceTag', sourceTag);
    return request('/api/import/mdb', { method: 'POST', body: fd });
  },
  getImportLogs: () => request('/api/import/logs'),
};

export function saoBadgeClass(level) {
  switch (level) {
    case 'bad':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'good':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'cungcan':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'medium':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-stone-100 text-stone-600 border-stone-200';
  }
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('vi-VN');
}

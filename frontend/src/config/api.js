const rawBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const API_BASE_URL = rawBase.replace(/\/+$/, '');

// Keep access tokens in memory (refresh token lives in HttpOnly cookie)
let adminAccessToken = null;
let customerAccessToken = null;
let adminRefreshPromise = null;
let customerRefreshPromise = null;

export function setAdminToken(token) {
  adminAccessToken = token || null;
}

export function getAdminToken() {
  return adminAccessToken;
}

export function setCustomerToken(token) {
  customerAccessToken = token || null;
}

export function getCustomerToken() {
  return customerAccessToken;
}

export function resolveImageUrl(url) {
  if (!url) return '';
  const str = String(url).trim();
  if (/^(https?:\/\/|data:|blob:)/i.test(str)) return str;
  if (str.startsWith('/uploads/')) return `${API_BASE_URL}${str}`;
  return str;
}

export function normalizeProduct(p) {
  const numericPrice = (() => {
    if (typeof p.effectivePrice === 'number' && Number.isFinite(p.effectivePrice)) {
      return p.effectivePrice;
    }
    if (typeof p.discountPrice === 'number' && p.discountPrice >= 0 && p.discountPrice < Number(p.price)) {
      return p.discountPrice;
    }
    if (typeof p.price === 'number' && Number.isFinite(p.price)) return p.price;
    const match = String(p.price || '').match(/\d+(\.\d+)?/);
    return match ? Number(match[0]) : 0;
  })();

  const regularPrice =
    typeof p.price === 'number' && Number.isFinite(p.price)
      ? p.price
      : numericPrice;

  const displayOriginalPrice =
    typeof p.discountPrice === 'number' && p.discountPrice >= 0 && p.discountPrice < regularPrice
      ? regularPrice
      : p.originalPrice || null;

  return {
    ...p,
    id: p.id || p.legacyId || String(p._id),
    _id: p._id ? String(p._id) : undefined,
    category: p.category || p.categorySlug || 'personalized',
    categorySlug: p.categorySlug || p.category || 'personalized',
    price: numericPrice,
    regularPrice,
    originalPrice: displayOriginalPrice,
    image: resolveImageUrl(p.image || (Array.isArray(p.images) ? p.images[0] : '')),
    images: Array.isArray(p.images) ? p.images.map(resolveImageUrl) : [],
    priceNote: p.priceNote || (typeof p.price === 'string' && /each/i.test(p.price) ? 'Per card' : ''),
    stockQuantity: p.stockQuantity ?? 50,
    isAvailable: p.isAvailable !== false
  };
}

export async function refreshAdminToken() {
  if (!adminRefreshPromise) {
    adminRefreshPromise = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    })
      .then(async (res) => {
        if (!res.ok) {
          setAdminToken(null);
          return null;
        }
        const data = await res.json();
        setAdminToken(data.accessToken);
        return data;
      })
      .catch(() => {
        setAdminToken(null);
        return null;
      })
      .finally(() => {
        adminRefreshPromise = null;
      });
  }
  return adminRefreshPromise;
}

export async function refreshCustomerToken() {
  if (!customerRefreshPromise) {
    customerRefreshPromise = fetch(`${API_BASE_URL}/api/customer-auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    })
      .then(async (res) => {
        if (!res.ok) {
          setCustomerToken(null);
          return null;
        }
        const data = await res.json();
        setCustomerToken(data.accessToken);
        return data;
      })
      .catch(() => {
        setCustomerToken(null);
        return null;
      })
      .finally(() => {
        customerRefreshPromise = null;
      });
  }
  return customerRefreshPromise;
}

export async function apiFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  });

  let data = null;
  try {
    data = await response.json();
  } catch (_err) {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export async function adminFetch(path, options = {}, retried = false) {
  const token = getAdminToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  });

  if (response.status === 401 && !retried && !path.startsWith('/api/auth/login')) {
    const refreshed = await refreshAdminToken();
    if (refreshed?.accessToken) {
      return adminFetch(path, options, true);
    }
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_err) {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export async function customerFetch(path, options = {}, retried = false) {
  const token = getCustomerToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  });

  if (response.status === 401 && !retried) {
    const refreshed = await refreshCustomerToken();
    if (refreshed?.accessToken) {
      return customerFetch(path, options, true);
    }
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_err) {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

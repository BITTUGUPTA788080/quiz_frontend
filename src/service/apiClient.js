
import { store, persistor } from '../store/store';
import { logout } from '../store/slices/authSlice';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

let isRedirectingToLogin = false;

/**
 * Handle 401 Unauthorized
 */
async function handleUnauthorized() {
    if (isRedirectingToLogin) return;
    isRedirectingToLogin = true;

    // Clear Redux auth state
    store.dispatch(logout());

    // Clear persisted storage
    await persistor.purge();

    // Remove token manually (important)
    localStorage.removeItem("token");

    // Redirect to login
    window.location.href = '/login';
}

/**
 * Main API request function
 */
async function makeRequest(url, options = {}) {
    try {
        // 🔥 Get token
        const token = localStorage.getItem("token");

        // 🔥 Headers with token
        const headers = {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }), // IMPORTANT
            ...options.headers,
        };

        const response = await fetch(url, {
            ...options,
            headers,
            credentials: 'include', // optional (cookie support)
        });

        const data = await response.json();

        // 🔥 Handle unauthorized
        if (response.status === 401) {
            await handleUnauthorized();
            throw new Error('Session expired. Please log in again.');
        }

        // 🔥 Handle other errors
        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }

        return data;

    } catch (error) {
        console.error('API Error:', error.message);
        throw error;
    }
}

/**
 * Build URL with query params
 */
function buildUrl(baseUrl, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

export { makeRequest, buildUrl, BASE_URL };


'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'nappier_admin_key';

export default function AdminDashboard() {
  const [adminKey, setAdminKey] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeRequest, setActiveRequest] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  const fetchPendingRequests = useCallback(async (key) => {
    if (!key) return false;

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(
        `/api/admin/approve?key=${encodeURIComponent(key)}`,
        {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !Array.isArray(data)) {
        setRequests([]);
        showMessage(
          data?.error || 'Unable to verify admin access.',
          'error'
        );
        return false;
      }

      setRequests(data);
      setIsLoggedIn(true);
      return true;
    } catch {
      setRequests([]);
      showMessage('Connection failed. Please try again.', 'error');
      return false;
    } finally {
      setLoading(false);
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    const savedKey = sessionStorage.getItem(STORAGE_KEY);
    if (savedKey) {
      setAdminKey(savedKey);
      fetchPendingRequests(savedKey);
    } else {
      setCheckingSession(false);
    }
  }, [fetchPendingRequests]);

  const handleLogin = async (event) => {
    event.preventDefault();
    const key = adminKey.trim();

    if (key.length < 4) {
      showMessage('Please enter a valid admin key.', 'error');
      return;
    }

    const authenticated = await fetchPendingRequests(key);
    if (authenticated) {
      sessionStorage.setItem(STORAGE_KEY, key);
      setAdminKey(key);
      showMessage('Admin access verified successfully.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAdminKey('');
    setIsLoggedIn(false);
    setRequests([]);
    setMessage('');
    setActiveRequest(null);
  };

  const handleRequestAction = async (username, action = 'approve') => {
    if (!username || loading) return;

    if (
      action === 'reject' &&
      !window.confirm(`Are you sure you want to reject ${username}?`)
    ) {
      return;
    }

    setLoading(true);
    setActiveRequest(username);
    setMessage('');

    try {
      const response = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          username,
          adminKey: adminKey.trim(),
          ...(action === 'reject' ? { action: 'reject' } : {}),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        showMessage(
          data?.error || `Failed to ${action} this request.`,
          'error'
        );
        return;
      }

      showMessage(
        action === 'approve'
          ? `${username} has been approved for premium access.`
          : `${username}'s request has been rejected.`
      );

      await fetchPendingRequests(adminKey.trim());
    } catch {
      showMessage(
        `Unable to ${action} this request. Check your connection.`,
        'error'
      );
    } finally {
      setLoading(false);
      setActiveRequest(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime()) ? 'Date unavailable' : parsedDate.toLocaleString();
  };

  // 1. Session verification screen
  if (checkingSession) {
    return (
      <main className="min-h-screen bg-[#07050a] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-pink-500/20 border-t-pink-500" />
          <p className="text-gray-400">Verifying admin session...</p>
          <p className="mt-2 text-xs text-pink-400">DEMON AI · Nappier Girl</p>
        </div>
      </main>
    );
  }

  // 2. Admin login screen
  if (!isLoggedIn) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07050a] px-5 py-12">
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-pink-600/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-fuchsia-700/10 blur-[100px]" />

        <section className="relative w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-pink-500/30 bg-pink-500/10 text-4xl shadow-[0_0_45px_rgba(236,72,153,0.15)]">
              ♛
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-pink-400">
              Nappier Girl Presents
            </p>
            <h1 className="text-4xl font-black tracking-tight text-white">
              DEMON <span className="text-pink-500">AI</span>
            </h1>
            <p className="mt-2 text-sm text-gray-400">Administrator Access</p>
          </div>

          <form
            onSubmit={handleLogin}
            className="rounded-3xl border border-pink-500/20 bg-[#100b13]/90 p-7 shadow-2xl shadow-pink-950/20 backdrop-blur-xl"
          >
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white">Welcome, Administrator</h2>
              <p className="mt-1 text-sm text-gray-500">Enter your administrator key to continue.</p>
            </div>

            <label htmlFor="admin-key" className="mb-2 block text-sm font-medium text-gray-300">
              Administrator key
            </label>

            <input
              id="admin-key"
              type="password"
              value={adminKey}
              onChange={(event) => setAdminKey(event.target.value)}
              placeholder="Enter your admin key"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-4 text-white outline-none transition placeholder:text-gray-600 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />

            {message && (
              <div
                role="alert"
                className={`mt-4 rounded-xl border p-3 text-sm ${
                  messageType === 'error'
                    ? 'border-red-500/30 bg-red-500/10 text-red-300'
                    : 'border-pink-500/30 bg-pink-500/10 text-pink-300'
                }`}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-pink-600 to-fuchsia-600 py-4 font-bold text-white shadow-lg shadow-pink-950/30 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Verifying access...' : 'Enter Admin Dashboard →'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-600">DEMON AI · Built by Nappier Girl</p>
        </section>
      </main>
    );
  }

  // 3. Administrator dashboard panel
  return (
    <main className="min-h-screen bg-[#07050a] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-pink-400">
              Nappier Girl · Control Center
            </p>
            <h1 className="mt-2 text-3xl font-black">
              DEMON <span className="text-pink-500">AI</span>
              <span className="ml-2 text-lg font-medium text-gray-400">Admin</span>
            </h1>
            <p className="mt-1 text-sm text-gray-500">Premium request management</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => fetchPendingRequests(adminKey)}
              disabled={loading}
              className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-4 py-2.5 text-sm font-semibold text-pink-300 transition hover:bg-pink-500/20 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
            <button
              onClick={handleLogout}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/10"
            >
              Logout
            </button>
          </div>
        </header>

        {message && (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border p-4 text-sm ${
              messageType === 'error'
                ? 'border-red-500/30 bg-red-500/10 text-red-300'
                : 'border-pink-500/30 bg-pink-500/10 text-pink-300'
            }`}
          >
            {message}
          </div>
        )}

        {requests.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#100b13]/60 p-12 text-center backdrop-blur-xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-purple-400">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-white">No requests found</h3>
            <p className="mt-1 text-sm text-purple-200/60">New requests will appear here when submitted.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

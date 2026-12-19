import React, { useState } from 'react';
import { ArrowRight, Fuel, ShieldCheck, User } from 'lucide-react';
import { useFuelVend } from '../context/FuelVendContext';
import {
  MOCK_ADMIN_ACCOUNTS,
  getAuthProviderConfig,
  signInAdminWithGoogle,
} from '../config/authConfig';

interface LoginPortalProps {
  onNavigateUser: () => void;
  onNavigateAdmin: () => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/fuelvend_station_hero_1797654972107.jpg';

export function LoginPortal({ onNavigateUser, onNavigateAdmin }: LoginPortalProps) {
  const { loginUser, loginAdmin, pushToast, stations } = useFuelVend();
  const [activeTab, setActiveTab] = useState<'user' | 'admin'>('user');

  // User login form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userError, setUserError] = useState('');

  // Admin login state
  const authConfig = getAuthProviderConfig();
  const [useMockFallback, setUseMockFallback] = useState<boolean>(!authConfig.hasRealConfig);
  const [selectedMockIndex, setSelectedMockIndex] = useState<number>(0);
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const activeUnits = stations.filter((s) => s.status !== 'Offline').length;

  function handleUserSubmit(e: React.FormEvent) {
    e.preventDefault();
    const f = firstName.trim();
    const l = lastName.trim();
    if (!f || !l) {
      setUserError('Please enter both your first name and last name to continue.');
      return;
    }
    setUserError('');
    loginUser(f, l);
    onNavigateUser();
  }

  async function handleAdminGoogleSignIn() {
    setAdminError('');
    setAdminLoading(true);
    try {
      const session = await signInAdminWithGoogle({
        useMockFallback,
        mockAccount: MOCK_ADMIN_ACCOUNTS[selectedMockIndex],
      });
      await loginAdmin(session);
      onNavigateAdmin();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.';
      setAdminError(message);
      pushToast({ title: 'Admin sign-in unavailable', description: message, tone: 'error' });
    } finally {
      setAdminLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Clean Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
            <Fuel className="w-4 h-4 text-amber-400" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900">
            FuelVend
          </span>
        </div>

        <nav className="flex items-center gap-6 text-sm text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('user')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeTab === 'user'
                ? 'border-amber-500 text-slate-900 font-medium'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Driver Pass
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeTab === 'admin'
                ? 'border-amber-500 text-slate-900 font-medium'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Admin Console
          </button>
        </nav>

        <div className="hidden sm:flex items-center text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
          {activeUnits} of {stations.length} stations online
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 lg:px-10 py-10 lg:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Visual Panel */}
          <section className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4 max-w-xl">
              <p className="text-xs font-medium text-amber-700 tracking-wide">
                Smart Fuel Vending Network
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                Automated dispensing, QR pass access, and live station telemetry.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                Sign in with your name for an instant PWD-friendly QR fuel pass, or access the
                operations console with Google to monitor dispensing volume and tank alerts.
              </p>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/10] w-full">
              {!imageFailed ? (
                <img
                  src={HERO_IMAGE_SRC}
                  alt="Modern automated FuelVend smart fuel vending station canopy at golden hour"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-8 text-center">
                  <Fuel className="w-12 h-12 text-amber-400 mb-3" aria-hidden="true" />
                  <p className="text-white font-display font-semibold text-lg">
                    FuelVend Automated Canopy
                  </p>
                  <p className="text-slate-300 text-sm mt-1">
                    Petrol · Diesel · EV/CNG dispensing network
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-white">
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  <span>{stations.length} vending hubs</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span>Petrol / Diesel / EV·CNG</span>
                </div>
                <span className="text-xs font-medium text-amber-300">
                  PWD QR Pass Ready
                </span>
              </div>
            </div>
          </section>

          {/* Right Auth Card */}
          <section className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col gap-6">
              {/* Role Segmented Switch */}
              <div
                role="tablist"
                aria-label="Choose login type"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'user'}
                  onClick={() => {
                    setActiveTab('user');
                    setAdminError('');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'user'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>User Login</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'admin'}
                  onClick={() => {
                    setActiveTab('admin');
                    setUserError('');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'admin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Admin Login</span>
                </button>
              </div>

              {activeTab === 'user' ? (
                <form onSubmit={handleUserSubmit} className="flex flex-col gap-4" noValidate>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      Driver &amp; User Access
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Enter your first and last name to open your FuelVend dashboard and generate
                      a scannable PWD QR pass. No password required.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="fv-first-name" className="text-sm font-medium text-slate-700">
                      First Name
                    </label>
                    <input
                      id="fv-first-name"
                      type="text"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (userError) setUserError('');
                      }}
                      placeholder="e.g. Elena"
                      className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="fv-last-name" className="text-sm font-medium text-slate-700">
                      Last Name
                    </label>
                    <input
                      id="fv-last-name"
                      type="text"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => {
                        setLastName(e.target.value);
                        if (userError) setUserError('');
                      }}
                      placeholder="e.g. Rostova"
                      className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>

                  {userError && (
                    <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                      {userError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mt-1 h-11 w-full rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Continue to User Dashboard</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Session stored locally in browser</span>
                    <button
                      type="button"
                      onClick={() => {
                        setFirstName('Elena');
                        setLastName('Rostova');
                        setUserError('');
                      }}
                      className="font-medium text-amber-700 hover:text-amber-800 whitespace-nowrap"
                    >
                      Fill sample name
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      Administrator Sign-In
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Restricted KPI console for station telemetry, QR verification, and email
                      alert management. Requires a Google account.
                    </p>
                  </div>

                  {/* OAuth Readiness Metadata */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600 space-y-1">
                    <p className="font-medium text-slate-800">
                      Google OAuth / Firebase Auth configuration:{' '}
                      <span className={authConfig.hasRealConfig ? 'text-emerald-700' : 'text-amber-700'}>
                        {authConfig.hasRealConfig ? 'Keys detected' : 'Preview fallback mode'}
                      </span>
                    </p>
                    <p className="leading-relaxed">
                      Set <code className="font-mono text-[11px] bg-slate-200/70 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> or{' '}
                      <code className="font-mono text-[11px] bg-slate-200/70 px-1 rounded">VITE_FIREBASE_*</code> in <code className="font-mono text-[11px] bg-slate-200/70 px-1 rounded">.env</code> to connect live Google OAuth.
                    </p>
                  </div>

                  {/* Clearly labeled mockGoogleSignIn toggle */}
                  <label className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-3 cursor-pointer">
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold text-slate-900 font-mono">
                        mockGoogleSignIn
                      </span>{' '}
                      <span className="text-slate-700">fallback toggle</span>
                      <p className="text-slate-600 mt-0.5">
                        Allows immediate preview login using a simulated Google Workspace admin session.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={useMockFallback}
                      onChange={(e) => {
                        setUseMockFallback(e.target.checked);
                        setAdminError('');
                      }}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 shrink-0"
                    />
                  </label>

                  {useMockFallback && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="mock-admin-select" className="text-xs font-medium text-slate-700">
                        Preview Google Account
                      </label>
                      <select
                        id="mock-admin-select"
                        value={selectedMockIndex}
                        onChange={(e) => setSelectedMockIndex(Number(e.target.value))}
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      >
                        {MOCK_ADMIN_ACCOUNTS.map((acct, idx) => (
                          <option key={acct.email} value={idx}>
                            {acct.name} ({acct.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {adminError && (
                    <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                      {adminError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={adminLoading}
                    onClick={handleAdminGoogleSignIn}
                    className="h-11 w-full rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
                      />
                    </svg>
                    <span>
                      {adminLoading
                        ? 'Signing in…'
                        : useMockFallback
                          ? 'Sign in with Google (Mock Preview)'
                          : 'Sign in with Google'}
                    </span>
                  </button>

                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                    Admin session is stored separately from user sessions and restricts KPI access.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

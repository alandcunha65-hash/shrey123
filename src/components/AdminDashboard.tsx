import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Fuel,
  LayoutDashboard,
  LogOut,
  Menu,
  Power,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useFuelVend } from '../context/FuelVendContext';
import { DAILY_BASELINE_VOLUME, WEEKLY_BASELINE_VOLUME } from '../data/seedData';
import { FuelType } from '../types';
import { EmailAlertsPanel } from './EmailAlertsPanel';
import { QrVerifyContent, QrVerifyModal } from './QrVerifyModal';

type AdminSection = 'overview' | 'verify' | 'stations' | 'records' | 'alerts';

interface AdminDashboardProps {
  onLogout: () => void;
  onSwitchToUser: () => void;
}

const FUEL_COLORS: Record<FuelType, string> = {
  Petrol: '#F59E0B',
  Diesel: '#0F172A',
  'EV/CNG': '#10B981',
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminDashboard({ onLogout, onSwitchToUser }: AdminDashboardProps) {
  const {
    adminSession,
    stations,
    users,
    transactions,
    alertLogs,
    toggleStationStatus,
    refillStation,
    resetDemoData,
    pushToast,
  } = useFuelVend();

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);

  // Chart view controls
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly'>('daily');
  const [distChartMode, setDistChartMode] = useState<'bar' | 'pie'>('bar');

  // Records search & filter
  const [recordTab, setRecordTab] = useState<'transactions' | 'users'>('transactions');
  const [searchQuery, setSearchQuery] = useState('');
  const [fuelFilter, setFuelFilter] = useState<'All' | FuelType>('All');

  const kpis = useMemo(() => {
    const txnVolume = transactions.reduce((sum, t) => sum + t.volumeLiters, 0);
    const txnRevenue = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const activeUnits = stations.filter((s) => s.status !== 'Offline').length;
    const openAlerts = stations.filter((s) => s.status === 'Low Fuel' || s.status === 'Offline').length;
    return {
      totalVolume: Math.round(txnVolume + 11420),
      totalRevenue: Math.round(txnRevenue + 16280),
      activeUnits,
      totalUnits: stations.length,
      activeUsers: users.length,
      openAlerts,
    };
  }, [stations, transactions, users]);

  const timeSeriesData = useMemo(() => {
    const base = timeframe === 'daily' ? DAILY_BASELINE_VOLUME : WEEKLY_BASELINE_VOLUME;
    const extraPetrol = transactions
      .filter((t) => t.fuelType === 'Petrol' && t.id.startsWith('TXN-90'))
      .reduce((sum, t) => sum + t.volumeLiters, 0);
    const extraDiesel = transactions
      .filter((t) => t.fuelType === 'Diesel' && t.id.startsWith('TXN-90'))
      .reduce((sum, t) => sum + t.volumeLiters, 0);
    const extraEv = transactions
      .filter((t) => t.fuelType === 'EV/CNG' && t.id.startsWith('TXN-90'))
      .reduce((sum, t) => sum + t.volumeLiters, 0);

    return base.map((point, idx) => {
      if (idx === base.length - 1) {
        const petrol = Math.round(point.petrol + extraPetrol * 0.25);
        const diesel = Math.round(point.diesel + extraDiesel * 0.25);
        const evCng = Math.round(point.evCng + extraEv * 0.25);
        return { ...point, petrol, diesel, evCng, total: petrol + diesel + evCng };
      }
      return { ...point, total: point.petrol + point.diesel + point.evCng };
    });
  }, [timeframe, transactions]);

  const fuelDistribution = useMemo(() => {
    const totals: Record<FuelType, number> = { Petrol: 0, Diesel: 0, 'EV/CNG': 0 };
    for (const t of transactions) {
      totals[t.fuelType] += t.volumeLiters;
    }
    return (['Petrol', 'Diesel', 'EV/CNG'] as FuelType[]).map((name) => ({
      name,
      liters: Number(totals[name].toFixed(1)),
      color: FUEL_COLORS[name],
    }));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesFuel = fuelFilter === 'All' || t.fuelType === fuelFilter;
      const matchesQuery =
        !q ||
        t.userName.toLowerCase().includes(q) ||
        t.userId.toLowerCase().includes(q) ||
        t.stationName.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.pwdToken.toLowerCase().includes(q);
      return matchesFuel && matchesQuery;
    });
  }, [transactions, searchQuery, fuelFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q) ||
        u.activePwdToken.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery]);

  if (!adminSession) return null;

  const navItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'verify', label: 'Verify QR / PWD', icon: QrCode },
    { id: 'stations', label: 'Vending Units', icon: Fuel },
    { id: 'records', label: 'Users & Logs', icon: Users },
    { id: 'alerts', label: 'Email Alerts', icon: Bell },
  ];

  const sectionTitle: Record<AdminSection, string> = {
    overview: 'Operations Overview',
    verify: 'QR / PWD Verification Tool',
    stations: 'Vending Units',
    records: 'Users & Dispensing Logs',
    alerts: 'Email Alerts Center',
  };

  function handleCopyPayload(payload: string, name: string) {
    navigator.clipboard
      ?.writeText(payload)
      .then(() => pushToast({ title: `Copied pass for ${name}`, tone: 'success' }))
      .catch(() => pushToast({ title: 'Copy unavailable', tone: 'warning' }));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-slate-900 text-slate-200 flex-col border-r border-slate-800">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-800">
          <span className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center">
            <Fuel className="w-4 h-4 text-slate-950" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-lg text-white tracking-tight">
            FuelVend
          </span>
        </div>

        <nav aria-label="Admin sections" className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-800 text-amber-400'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'alerts' && kpis.openAlerts > 0 && (
                  <span className="font-mono text-xs text-amber-300 tabular-nums">
                    {kpis.openAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <p className="text-sm font-medium text-white truncate">{adminSession.name}</p>
            <p className="text-xs text-slate-400 font-mono truncate">{adminSession.email}</p>
            <p className="text-[11px] text-amber-400 mt-1">
              {adminSession.authMode === 'mock_google' ? 'mockGoogleSignIn preview' : 'Google OAuth'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onSwitchToUser}
              className="w-full h-9 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Open User View
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout Admin</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-slate-900 text-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-md bg-amber-500 flex items-center justify-center">
                  <Fuel className="w-4 h-4 text-slate-950" aria-hidden="true" />
                </span>
                <span className="font-display font-bold text-white">FuelVend</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-2">
              <p className="text-xs text-slate-400 truncate font-mono">{adminSession.email}</p>
              <button
                type="button"
                onClick={onLogout}
                className="w-full h-10 rounded-lg bg-slate-800 text-white text-sm font-medium flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Logout Admin</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 hidden sm:block">
                FuelVend Admin <span className="mx-1">/</span> {sectionTitle[activeSection]}
              </p>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate sm:leading-tight">
                {sectionTitle[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setVerifyModalOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Verify QR / PWD</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex lg:hidden h-9 px-3 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {activeSection === 'overview' && (
            <>
              {/* 5 KPI Metric Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                <article className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Volume Dispensed</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {kpis.totalVolume.toLocaleString()} L
                  </p>
                  <p className="text-xs text-emerald-700 mt-1.5 font-medium tabular-nums">
                    +8.4% vs last week
                  </p>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Revenue</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    ${kpis.totalRevenue.toLocaleString()}
                  </p>
                  <p className="text-xs text-emerald-700 mt-1.5 font-medium tabular-nums">
                    +6.2% vs last week
                  </p>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Active Vending Units</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {kpis.activeUnits} / {kpis.totalUnits}
                  </p>
                  <p className="text-xs text-slate-600 mt-1.5">
                    {kpis.totalUnits - kpis.activeUnits} offline unit
                  </p>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Active Users</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {kpis.activeUsers}
                  </p>
                  <p className="text-xs text-slate-600 mt-1.5">
                    PWD passes issued
                  </p>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Open Alerts</p>
                  <p className={`font-display text-2xl font-bold mt-1.5 tabular-nums ${kpis.openAlerts > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                    {kpis.openAlerts}
                  </p>
                  <p className="text-xs text-slate-600 mt-1.5 tabular-nums">
                    {alertLogs.length} logged notifications
                  </p>
                </article>
              </section>

              {/* Charts Row */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Daily / Weekly Fuel Dispensed AreaChart */}
                <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Fuel Dispensed ({timeframe === 'daily' ? 'Daily' : 'Weekly'})
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Combined dispensing volume across Petrol, Diesel, and EV/CNG (liters)
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setTimeframe('daily')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          timeframe === 'daily'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Daily
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeframe('weekly')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          timeframe === 'weekly'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Weekly
                      </button>
                    </div>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timeSeriesData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                        <defs>
                          <linearGradient id="fvAmberFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: '#64748B' }}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            fontSize: '12px',
                            backgroundColor: '#FFFFFF',
                          }}
                          formatter={(value: unknown) => [`${Number(value).toLocaleString()} L`, 'Dispensed']}
                        />
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke="#D97706"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#fvAmberFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </article>

                {/* Fuel Type Distribution Chart */}
                <article className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Fuel Type Distribution
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Recorded volume share by fuel class
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setDistChartMode('bar')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          distChartMode === 'bar'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Bar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDistChartMode('pie')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          distChartMode === 'pie'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Pie
                      </button>
                    </div>
                  </div>

                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      {distChartMode === 'bar' ? (
                        <BarChart data={fuelDistribution} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 12, fill: '#475569' }}
                            axisLine={{ stroke: '#E2E8F0' }}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 12, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: '10px',
                              border: '1px solid #E2E8F0',
                              fontSize: '12px',
                            }}
                            formatter={(value: unknown) => [`${Number(value).toFixed(1)} L`, 'Volume']}
                          />
                          <Bar dataKey="liters" radius={[6, 6, 0, 0]} maxBarSize={56}>
                            {fuelDistribution.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      ) : (
                        <PieChart>
                          <Pie
                            data={fuelDistribution}
                            dataKey="liters"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={54}
                            outerRadius={86}
                            paddingAngle={3}
                          >
                            {fuelDistribution.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: '10px',
                              border: '1px solid #E2E8F0',
                              fontSize: '12px',
                            }}
                            formatter={(value: unknown) => [`${Number(value).toFixed(1)} L`, 'Volume']}
                          />
                        </PieChart>
                      )}
                    </ResponsiveContainer>
                  </div>

                  {/* Clean legend */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    {fuelDistribution.map((entry) => (
                      <div key={entry.name} className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: entry.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{entry.name}</span>
                        </div>
                        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {entry.liters.toFixed(1)} L
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              {/* Station Health Snapshot + Recent Transactions */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <article className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Tank Reserves
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('stations')}
                      className="text-xs font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
                    >
                      Manage units
                    </button>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {stations.map((stn) => {
                      const pct = Math.round((stn.currentLiters / stn.capacityLiters) * 100);
                      return (
                        <li key={stn.id} className="px-6 py-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-medium text-slate-900 truncate">{stn.name}</span>
                            <span
                              className={`text-xs font-medium whitespace-nowrap ${
                                stn.status === 'Offline'
                                  ? 'text-red-600'
                                  : stn.status === 'Low Fuel'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {stn.status} · <span className="font-mono tabular-nums">{pct}%</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                stn.status === 'Offline'
                                  ? 'bg-slate-400'
                                  : stn.status === 'Low Fuel'
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </article>

                <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Latest Dispensing Logs
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('records')}
                      className="text-xs font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
                    >
                      View all logs
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                          <th className="py-2.5 px-6 whitespace-nowrap">User</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">Station</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">Fuel</th>
                          <th className="py-2.5 px-4 text-right whitespace-nowrap">Volume</th>
                          <th className="py-2.5 px-6 text-right whitespace-nowrap">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {transactions.slice(0, 6).map((txn) => (
                          <tr key={txn.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-6 whitespace-nowrap">
                              <p className="font-medium text-slate-900">{txn.userName}</p>
                              <p className="text-xs font-mono text-slate-500">{txn.userId}</p>
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{txn.stationName}</td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{txn.fuelType}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                              {txn.volumeLiters.toFixed(1)} L
                            </td>
                            <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                              ${txn.totalAmount.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              </section>
            </>
          )}

          {activeSection === 'verify' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
                  Verify User QR / PWD Pass
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Decode a structured payload, confirm access, and record a live dispensing event.
                </p>
                <QrVerifyContent />
              </section>

              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Active Pass Directory
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any driver to copy their QR payload for testing.
                  </p>
                </div>
                <ul className="divide-y divide-slate-100">
                  {users.slice(0, 6).map((u) => (
                    <li key={u.userId} className="px-6 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {u.firstName} {u.lastName}
                        </p>
                        <p className="text-xs font-mono text-slate-500 truncate tabular-nums">
                          {u.userId} · {u.activePwdToken}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyPayload(u.qrPayload, `${u.firstName} ${u.lastName}`)}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Copy QR
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {activeSection === 'stations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Monitor reserve capacity, toggle unit availability, or simulate tank refills.
                </p>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Sample Data</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {stations.map((stn) => {
                  const pct = Math.round((stn.currentLiters / stn.capacityLiters) * 100);
                  return (
                    <article
                      key={stn.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-mono text-slate-500">{stn.code}</p>
                            <h2 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                              {stn.name}
                            </h2>
                          </div>
                          <span
                            className={`text-xs font-semibold whitespace-nowrap ${
                              stn.status === 'Offline'
                                ? 'text-red-600'
                                : stn.status === 'Low Fuel'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {stn.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{stn.location}</p>
                        <p className="text-xs text-slate-500">
                          {stn.supportedFuels.join(' · ')}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-slate-600">Tank level</span>
                          <span className="font-semibold text-slate-900">
                            {stn.currentLiters.toLocaleString()} / {stn.capacityLiters.toLocaleString()} L ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              stn.status === 'Offline'
                                ? 'bg-slate-400'
                                : stn.status === 'Low Fuel'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Dispensed today: {stn.dispensedTodayLiters.toLocaleString()} L · Serviced {stn.lastServiceDate}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => refillStation(stn.id)}
                          className="flex-1 h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Refill Tank</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStationStatus(stn.id)}
                          className={`flex-1 h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            stn.status === 'Offline'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-white'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{stn.status === 'Offline' ? 'Bring Online' : 'Set Offline'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'records' && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setRecordTab('transactions')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      recordTab === 'transactions'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Transactions ({transactions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordTab('users')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      recordTab === 'users'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Registered Users ({users.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, ID, PWD token…"
                      className="h-9 w-full sm:w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>

                  {recordTab === 'transactions' && (
                    <select
                      aria-label="Filter by fuel type"
                      value={fuelFilter}
                      onChange={(e) => setFuelFilter(e.target.value as 'All' | FuelType)}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="All">All fuels</option>
                      <option value="Petrol">Petrol</option>
                      <option value="Diesel">Diesel</option>
                      <option value="EV/CNG">EV/CNG</option>
                    </select>
                  )}
                </div>
              </div>

              {recordTab === 'transactions' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                        <th className="py-3 px-6 whitespace-nowrap">Txn ID</th>
                        <th className="py-3 px-4 whitespace-nowrap">User</th>
                        <th className="py-3 px-4 whitespace-nowrap">PWD Token</th>
                        <th className="py-3 px-4 whitespace-nowrap">Station</th>
                        <th className="py-3 px-4 whitespace-nowrap">Fuel</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Volume</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                        <th className="py-3 px-6 text-right whitespace-nowrap">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                            No transactions match your current filter.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map((txn) => (
                          <tr key={txn.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-6 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                              {txn.id}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-medium text-slate-900">{txn.userName}</span>
                              <span className="ml-2 font-mono text-xs text-slate-400">{txn.userId}</span>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                              {txn.pwdToken}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{txn.stationName}</td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{txn.fuelType}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                              {txn.volumeLiters.toFixed(1)} L
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                              ${txn.totalAmount.toFixed(2)}
                            </td>
                            <td className="py-3 px-6 text-right font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {formatShortDate(txn.timestamp)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                        <th className="py-3 px-6 whitespace-nowrap">First &amp; Last Name</th>
                        <th className="py-3 px-4 whitespace-nowrap">User ID</th>
                        <th className="py-3 px-4 whitespace-nowrap">Active PWD Token</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Visits</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Total Volume</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Total Spend</th>
                        <th className="py-3 px-6 text-right whitespace-nowrap">Last Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                            No registered users match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.userId} className="hover:bg-slate-50/70">
                            <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">
                              {u.firstName} {u.lastName}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                              {u.userId}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-amber-800 whitespace-nowrap tabular-nums">
                              {u.activePwdToken}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-800 whitespace-nowrap tabular-nums">
                              {u.visitCount}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                              {u.totalVolumeLiters.toFixed(1)} L
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                              ${u.totalSpend.toFixed(2)}
                            </td>
                            <td className="py-3 px-6 text-right font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {formatShortDate(u.lastVisit)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeSection === 'alerts' && <EmailAlertsPanel />}
        </main>
      </div>

      <QrVerifyModal open={verifyModalOpen} onClose={() => setVerifyModalOpen(false)} />
    </div>
  );
}

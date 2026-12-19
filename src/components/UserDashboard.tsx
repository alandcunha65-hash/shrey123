import { useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Fuel,
  LogOut,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { useFuelVend } from '../context/FuelVendContext';

interface UserDashboardProps {
  onLogout: () => void;
  onSwitchToAdmin: () => void;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function UserDashboard({ onLogout, onSwitchToAdmin }: UserDashboardProps) {
  const {
    userSession,
    transactions,
    accessibleMode,
    toggleAccessibleMode,
    regeneratePwdPass,
    pushToast,
  } = useFuelVend();

  const [copiedField, setCopiedField] = useState<'pwd' | 'payload' | null>(null);
  const passCanvasContainerRef = useRef<HTMLDivElement | null>(null);

  const userTransactions = useMemo(() => {
    if (!userSession) return [];
    return transactions.filter((t) => t.userId === userSession.userId);
  }, [transactions, userSession]);

  const totalVolume = useMemo(
    () => userTransactions.reduce((acc, t) => acc + t.volumeLiters, 0),
    [userTransactions]
  );

  const totalSpend = useMemo(
    () => userTransactions.reduce((acc, t) => acc + t.totalAmount, 0),
    [userTransactions]
  );

  if (!userSession) return null;

  async function copyText(text: string, field: 'pwd' | 'payload') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      pushToast({
        title: field === 'pwd' ? 'PWD token copied' : 'Full QR payload copied',
        description: text,
        tone: 'success',
      });
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      pushToast({
        title: 'Copy unavailable',
        description: 'Select and copy the code manually from the pass card.',
        tone: 'warning',
      });
    }
  }

  function handleDownloadPng() {
    const canvas = passCanvasContainerRef.current?.querySelector('canvas');
    if (!canvas) {
      pushToast({ title: 'QR image not ready', tone: 'error' });
      return;
    }

    // Compose a crisp downloadable PNG card containing the QR code + user metadata
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 720;
    exportCanvas.height = 920;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Header band
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, exportCanvas.width, 136);

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FUELVEND', 48, 62);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 20px "DM Sans", sans-serif';
    ctx.fillText('PWD Priority Fuel Access Pass', 48, 98);

    // User details
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${userSession!.firstName} ${userSession!.lastName}`, 48, 206);

    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText(`ID: ${userSession!.userId}   ·   PWD: ${userSession!.pwdToken}`, 48, 246);

    // QR Code centered
    ctx.drawImage(canvas, 180, 290, 360, 360);

    // Border around QR
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 270, 400, 400);

    // Payload footer
    ctx.fillStyle = '#334155';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    const truncatedPayload =
      userSession!.qrPayload.length > 56
        ? userSession!.qrPayload.slice(0, 56) + '…'
        : userSession!.qrPayload;
    ctx.fillText(truncatedPayload, 48, 740);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 16px "DM Sans", sans-serif';
    ctx.fillText(`Issued: ${new Date(userSession!.issuedAt).toUTCString()}`, 48, 780);
    ctx.fillText('Present at any FuelVend automated station scanner.', 48, 816);

    const link = document.createElement('a');
    link.download = `FuelVend-Pass-${userSession!.userId}-${userSession!.pwdToken}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();

    pushToast({
      title: 'QR pass downloaded',
      description: `${userSession!.userId}-${userSession!.pwdToken}.png saved.`,
      tone: 'success',
    });
  }

  function handlePrintPass() {
    window.print();
  }

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 ${accessibleMode ? 'pwd-accessible' : ''}`}>
      {/* Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
            <Fuel className="w-4 h-4 text-amber-400" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900">
            FuelVend
          </span>
        </div>

        <nav className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={toggleAccessibleMode}
            aria-pressed={accessibleMode}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              accessibleMode
                ? 'bg-slate-900 text-amber-300 border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {accessibleMode ? 'High Contrast: On' : 'PWD High Contrast'}
            </span>
            <span className="sm:hidden">{accessibleMode ? 'A+ On' : 'A+'}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="hidden md:inline-flex text-sm text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            Admin Portal
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-8">
        {/* Greeting Header */}
        <section className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-amber-700">Driver Dashboard</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-0.5">
              Welcome, {userSession.firstName} {userSession.lastName}
            </h1>
            <p className="muted-copy text-sm text-slate-600 mt-1">
              User ID <span className="font-mono font-medium text-slate-800">{userSession.userId}</span>
              <span className="mx-2 text-slate-400">·</span>
              Active pass issued {formatDateTime(userSession.issuedAt)}
            </p>
          </div>
          <p className="muted-copy text-xs sm:text-sm text-slate-600 font-mono tabular-nums">
            Accessibility Mode: {accessibleMode ? 'High Contrast / Large Text' : 'Standard'}
          </p>
        </section>

        {/* Primary Grid: QR Pass Card + Stats & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* PWD / QR Code Generator Pass */}
          <section className="lg:col-span-5">
            <div
              id="fuelvend-printable-pass"
              className="surface-card bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-amber-700">
                    PWD / QR Access Pass
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                    {userSession.firstName} {userSession.lastName}
                  </h2>
                  <p className="muted-copy text-xs font-mono text-slate-600 mt-1 tabular-nums">
                    {userSession.userId} · {userSession.pwdToken}
                  </p>
                </div>
                <span className="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
                  <Fuel className="w-4 h-4 text-amber-400" aria-hidden="true" />
                </span>
              </div>

              {/* Scannable QR Canvas */}
              <div
                ref={passCanvasContainerRef}
                className="flex items-center justify-center bg-white border border-slate-200 rounded-xl p-6"
              >
                <QRCodeCanvas
                  value={userSession.qrPayload}
                  size={accessibleMode ? 228 : 204}
                  level="M"
                  includeMargin={true}
                  bgColor="#FFFFFF"
                  fgColor="#0F172A"
                />
              </div>

              {/* Structured Payload Display */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="muted-copy font-medium text-slate-600">
                    Encoded QR Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(userSession.qrPayload, 'payload')}
                    className="no-print inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
                  >
                    {copiedField === 'payload' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy payload</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 font-mono text-xs text-slate-800 break-all leading-relaxed tabular-nums">
                  {userSession.qrPayload}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="no-print grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => copyText(userSession.pwdToken, 'pwd')}
                  className="btn-amber h-11 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedField === 'pwd' ? (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{copiedField === 'pwd' ? 'Copied' : 'Copy PWD Code'}</span>
                </button>

                <button
                  type="button"
                  onClick={regeneratePwdPass}
                  className="h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Regenerate QR</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download Pass</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPass}
                  className="h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Print Pass</span>
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Account Summary + Recent Dispensing Activity */}
          <section className="no-print lg:col-span-7 flex flex-col gap-6">
            {/* Compact KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="surface-card bg-white border border-slate-200 rounded-xl p-5">
                <p className="muted-copy text-xs font-medium text-slate-500">Total Volume</p>
                <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {totalVolume.toFixed(1)} L
                </p>
                <p className="muted-copy text-xs text-slate-500 mt-1">
                  Across recorded visits
                </p>
              </div>

              <div className="surface-card bg-white border border-slate-200 rounded-xl p-5">
                <p className="muted-copy text-xs font-medium text-slate-500">Total Spend</p>
                <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  ${totalSpend.toFixed(2)}
                </p>
                <p className="muted-copy text-xs text-slate-500 mt-1">
                  Standard station tariff
                </p>
              </div>

              <div className="surface-card bg-white border border-slate-200 rounded-xl p-5">
                <p className="muted-copy text-xs font-medium text-slate-500">Completed Visits</p>
                <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {userTransactions.length}
                </p>
                <p className="muted-copy text-xs text-slate-500 mt-1">
                  PWD token verified
                </p>
              </div>
            </div>

            {/* Recent Dispensing Activity Table */}
            <div className="surface-card bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Recent Dispensing Activity
                  </h2>
                  <p className="muted-copy text-xs text-slate-500 mt-0.5">
                    History linked to {userSession.userId}
                  </p>
                </div>
                <span className="muted-copy text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
                  {userTransactions.length} record{userTransactions.length === 1 ? '' : 's'}
                </span>
              </div>

              {userTransactions.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-800">
                    No dispensing transactions yet for {userSession.firstName} {userSession.lastName}
                  </p>
                  <p className="muted-copy text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Present or copy your QR pass payload above and verify it in the Admin Portal
                    QR Verification Tool to log a dispensing transaction here immediately.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                        <th className="py-3 px-6 whitespace-nowrap">Date</th>
                        <th className="py-3 px-4 whitespace-nowrap">Station</th>
                        <th className="py-3 px-4 whitespace-nowrap">Fuel</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Volume</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                        <th className="py-3 px-6 text-right whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {userTransactions.map((txn) => (
                        <tr key={txn.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-6 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {formatDateTime(txn.timestamp)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-900 font-medium whitespace-nowrap">
                            {txn.stationName}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                            {txn.fuelType}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                            {txn.volumeLiters.toFixed(1)} L
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                            ${txn.totalAmount.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <span className="text-xs font-medium text-emerald-700">
                              {txn.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

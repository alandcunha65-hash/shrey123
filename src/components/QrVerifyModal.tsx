import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, QrCode, X } from 'lucide-react';
import { useFuelVend } from '../context/FuelVendContext';
import { DecodedPayload, FuelType } from '../types';
import { FUEL_UNIT_PRICES } from '../data/seedData';

interface QrVerifyContentProps {
  onComplete?: () => void;
}

export function QrVerifyContent({ onComplete }: QrVerifyContentProps) {
  const {
    users,
    stations,
    userSession,
    verifyQrPayload,
    recordDispensingTransaction,
    pushToast,
  } = useFuelVend();

  const [payloadInput, setPayloadInput] = useState(
    userSession?.qrPayload || users[0]?.qrPayload || ''
  );
  const [verification, setVerification] = useState<DecodedPayload | null>(null);
  const [stationId, setStationId] = useState<string>(stations[0]?.id || 'stn-01');
  const [fuelType, setFuelType] = useState<FuelType>('Petrol');
  const [volumeLiters, setVolumeLiters] = useState<string>('38');
  const [submitting, setSubmitting] = useState(false);

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === stationId) || stations[0],
    [stations, stationId]
  );

  const estimatedTotal = useMemo(() => {
    const vol = Number(volumeLiters);
    if (!Number.isFinite(vol) || vol <= 0) return 0;
    return vol * FUEL_UNIT_PRICES[fuelType];
  }, [volumeLiters, fuelType]);

  function handleVerify(e?: React.FormEvent) {
    e?.preventDefault();
    const result = verifyQrPayload(payloadInput);
    setVerification(result);
    if (result.valid) {
      pushToast({
        title: 'PWD pass verified',
        description: `${result.userName} (${result.userId}) cleared for dispensing.`,
        tone: 'success',
      });
    } else {
      pushToast({
        title: 'Verification failed',
        description: result.error,
        tone: 'error',
      });
    }
  }

  async function handleLogDispense() {
    if (!verification?.valid || !verification.userId || !verification.pwdToken) return;
    const vol = Number(volumeLiters);
    if (!Number.isFinite(vol) || vol <= 0 || vol > 500) {
      pushToast({
        title: 'Enter a valid fuel volume',
        description: 'Volume must be between 1 and 500 liters.',
        tone: 'error',
      });
      return;
    }

    setSubmitting(true);
    try {
      await recordDispensingTransaction({
        userId: verification.userId,
        userName: verification.userName || 'FuelVend User',
        pwdToken: verification.pwdToken,
        stationId: selectedStation.id,
        fuelType,
        volumeLiters: vol,
      });
      onComplete?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleVerify} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="qr-payload-input" className="text-sm font-medium text-slate-800">
            QR Payload or PWD Token
          </label>
          <span className="text-xs text-slate-500">
            Format: <code className="font-mono">FUELVEND|USR-XXXX|PWD-XXXXXX|NAME|TS</code>
          </span>
        </div>

        <textarea
          id="qr-payload-input"
          rows={3}
          value={payloadInput}
          onChange={(e) => {
            setPayloadInput(e.target.value);
            if (verification) setVerification(null);
          }}
          placeholder="Paste scanned QR payload or PWD-XXXXXX token…"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
        />

        {/* Quick-load sample passes */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Load pass:</span>
          {users.slice(0, 4).map((u) => (
            <button
              key={u.userId}
              type="button"
              onClick={() => {
                setPayloadInput(u.qrPayload);
                setVerification(null);
              }}
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors cursor-pointer"
            >
              {u.firstName} {u.lastName}
            </button>
          ))}
        </div>

        <button
          type="submit"
          className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          <span>Verify Pass Access</span>
        </button>
      </form>

      {verification && (
        <div
          className={`rounded-xl border p-4 space-y-4 ${
            verification.valid
              ? 'border-emerald-200 bg-emerald-50/50'
              : 'border-red-200 bg-red-50/60'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {verification.valid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                {verification.valid ? 'Access Verified — Ready to Dispense' : 'Invalid QR / PWD Payload'}
              </p>
              {verification.valid ? (
                <p className="text-xs text-slate-700 font-mono mt-1 tabular-nums">
                  {verification.userName} · {verification.userId} · {verification.pwdToken}
                  {verification.timestamp ? ` · ${verification.timestamp}` : ''}
                </p>
              ) : (
                <p className="text-xs text-red-700 mt-0.5">{verification.error}</p>
              )}
            </div>
          </div>

          {verification.valid && (
            <div className="pt-3 border-t border-emerald-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="verify-station" className="text-xs font-medium text-slate-700">
                  Vending Unit
                </label>
                <select
                  id="verify-station"
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                >
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="verify-fuel" className="text-xs font-medium text-slate-700">
                  Fuel Type
                </label>
                <select
                  id="verify-fuel"
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                >
                  <option value="Petrol">Petrol (${FUEL_UNIT_PRICES.Petrol.toFixed(2)}/L)</option>
                  <option value="Diesel">Diesel (${FUEL_UNIT_PRICES.Diesel.toFixed(2)}/L)</option>
                  <option value="EV/CNG">EV/CNG (${FUEL_UNIT_PRICES['EV/CNG'].toFixed(2)}/L)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="verify-volume" className="text-xs font-medium text-slate-700">
                  Volume (L)
                </label>
                <input
                  id="verify-volume"
                  type="number"
                  min={1}
                  max={500}
                  step="0.5"
                  value={volumeLiters}
                  onChange={(e) => setVolumeLiters(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-700 font-mono tabular-nums">
                  Estimated charge:{' '}
                  <strong className="text-slate-900">${estimatedTotal.toFixed(2)}</strong>
                  <span className="mx-2 text-slate-400">·</span>
                  Tip: Try 130 L to test the Abnormal Dispense Spike alert
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleLogDispense}
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Logging…' : 'Log Dispensing Transaction'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface QrVerifyModalProps {
  open: boolean;
  onClose: () => void;
}

export function QrVerifyModal({ open, onClose }: QrVerifyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="qr-modal-title" className="font-display text-lg font-bold text-slate-900">
              QR / PWD Verification Tool
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Validate a user pass payload and log an authorized dispensing transaction.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <QrVerifyContent onComplete={onClose} />
      </div>
    </div>
  );
}

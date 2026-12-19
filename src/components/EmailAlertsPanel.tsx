import React, { useState } from 'react';
import { Mail, Plus, Send, Trash2 } from 'lucide-react';
import { useFuelVend } from '../context/FuelVendContext';
import { AlertRuleId, EmailAlertPayload } from '../types';

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EmailAlertsPanel() {
  const {
    alertRules,
    recipients,
    alertLogs,
    toggleAlertRule,
    updateRuleThreshold,
    addRecipient,
    removeRecipient,
    sendTestAlert,
  } = useFuelVend();

  const [newEmail, setNewEmail] = useState('');
  const [testTemplate, setTestTemplate] = useState<AlertRuleId | 'manual_test'>('low_fuel');
  const [sendingTest, setSendingTest] = useState(false);
  const [lastPayload, setLastPayload] = useState<EmailAlertPayload | null>(alertLogs[0] ?? null);

  function handleAddRecipient(e: React.FormEvent) {
    e.preventDefault();
    if (addRecipient(newEmail)) {
      setNewEmail('');
    }
  }

  async function handleSendTest() {
    setSendingTest(true);
    try {
      const receipt = await sendTestAlert(testTemplate);
      setLastPayload(receipt);
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Alert Trigger Rules */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Alert Trigger Rules
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated email alerts fire when operational thresholds or unit events occur.
            </p>
          </div>

          <ul className="divide-y divide-slate-100">
            {alertRules.map((rule) => (
              <li key={rule.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{rule.title}</span>
                    <span
                      className={`text-xs font-medium ${
                        rule.severity === 'Critical'
                          ? 'text-red-600'
                          : rule.severity === 'Warning'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      · {rule.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {typeof rule.threshold === 'number' && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <span>Limit</span>
                      <input
                        type="number"
                        min={1}
                        max={rule.thresholdUnit === '%' ? 95 : 500}
                        value={rule.threshold}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val) && val > 0) {
                            updateRuleThreshold(rule.id, val);
                          }
                        }}
                        className="w-16 h-8 rounded-md border border-slate-300 bg-white px-2 text-xs font-mono tabular-nums text-slate-900 text-right focus:border-amber-500 focus:outline-none"
                      />
                      <span className="font-mono text-slate-500">{rule.thresholdUnit}</span>
                    </label>
                  )}

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle ${rule.title}`}
                    onClick={() => toggleAlertRule(rule.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      rule.enabled ? 'bg-amber-500' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Recipients & Test Dispatch */}
        <section className="lg:col-span-5 space-y-6">
          {/* Recipients Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recipient Email Addresses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All active alert rules route to this distribution list.
              </p>
            </div>

            <form onSubmit={handleAddRecipient} className="flex gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="ops@company.com"
                aria-label="New recipient email address"
                className="flex-1 min-w-0 h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>

            {recipients.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No recipients configured yet. Add an email above to receive alerts.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {recipients.map((email) => (
                  <li key={email} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-sm text-slate-800 font-mono truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{email}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRecipient(email)}
                      aria-label={`Remove ${email}`}
                      className="text-slate-400 hover:text-red-600 p-1 rounded transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Send Test Email Alert Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Send Test Email Alert
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Formats and logs a payload via <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">src/services/emailService.ts</code> (ready for EmailJS, Resend, or SMTP).
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="test-alert-template" className="text-xs font-medium text-slate-700">
                Alert Template
              </label>
              <select
                id="test-alert-template"
                value={testTemplate}
                onChange={(e) => setTestTemplate(e.target.value as AlertRuleId | 'manual_test')}
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                <option value="low_fuel">Low Fuel Level (&lt; 20%)</option>
                <option value="dispense_spike">Abnormal Dispense Spike</option>
                <option value="unit_offline">Offline Vending Unit</option>
                <option value="admin_login">New Admin Login</option>
                <option value="manual_test">General Pipeline Test</option>
              </select>
            </div>

            <button
              type="button"
              disabled={sendingTest}
              onClick={handleSendTest}
              className="h-10 w-full rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sendingTest ? 'Dispatching…' : 'Send Test Email Alert'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Formatted Payload Inspector */}
      {lastPayload && (
        <section className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-amber-400">Latest Formatted Alert Payload</span>
            <span className="font-mono text-slate-400 tabular-nums">
              {lastPayload.id} · {lastPayload.provider} · {lastPayload.deliveryStatus}
            </span>
          </div>
          <pre className="text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {JSON.stringify(lastPayload, null, 2)}
          </pre>
        </section>
      )}

      {/* Delivery Log Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Alert Delivery Log
          </h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {alertLogs.length} events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                <th className="py-3 px-6 whitespace-nowrap">Timestamp</th>
                <th className="py-3 px-4 whitespace-nowrap">Severity</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4 whitespace-nowrap">Recipients</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alertLogs.map((log) => (
                <tr
                  key={log.id}
                  onClick={() => setLastPayload(log)}
                  className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-6 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {formatTimestamp(log.sentAt)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-medium ${
                        log.severity === 'Critical'
                          ? 'text-red-600'
                          : log.severity === 'Warning'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {log.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-900 font-medium">{log.subject}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {log.recipients.length} recipient{log.recipients.length === 1 ? '' : 's'}
                  </td>
                  <td className="py-3 px-6 text-right text-xs font-medium text-emerald-700 whitespace-nowrap">
                    {log.deliveryStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

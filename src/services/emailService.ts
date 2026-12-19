import { AlertRuleId, AlertSeverity, EmailAlertPayload } from '../types';

export interface SendAlertInput {
  ruleId: AlertRuleId | 'manual_test';
  subject: string;
  severity: AlertSeverity;
  message: string;
  recipients: string[];
  metadata?: Record<string, string | number>;
}

/**
 * Email alert delivery service stub.
 *
 * Ready to connect to:
 * - EmailJS: emailjs.send(serviceId, templateId, templateParams, publicKey)
 * - Resend / Backend SMTP: fetch('/api/alerts/email', { method: 'POST', body: JSON.stringify(payload) })
 * - Firebase Cloud Functions: httpsCallable(functions, 'sendFuelVendAlert')(payload)
 */
export async function sendEmailAlert(
  input: SendAlertInput
): Promise<EmailAlertPayload> {
  const configuredProvider = import.meta.env.VITE_EMAIL_PROVIDER || '';
  const webhookUrl = import.meta.env.VITE_ALERT_WEBHOOK_URL || '';

  const payload: EmailAlertPayload = {
    id: `ALR-${Math.floor(3100 + Math.random() * 6800)}`,
    ruleId: input.ruleId,
    subject: input.subject,
    severity: input.severity,
    message: input.message,
    recipients: input.recipients.length > 0 ? input.recipients : ['ops-alerts@fuelvend.io'],
    provider: configuredProvider
      ? `${configuredProvider.toUpperCase()} (Ready)`
      : 'Service Stub (Local Log)',
    sentAt: new Date().toISOString(),
    deliveryStatus: webhookUrl ? 'Queued' : 'Simulated',
    metadata: input.metadata ?? {},
  };

  console.info('[FuelVend EmailAlertService] Formatted alert payload:', payload);

  // Simulate slight network latency for realistic delivery feedback
  await new Promise((resolve) => setTimeout(resolve, 260));

  return payload;
}

export function buildTestAlertTemplate(
  ruleId: AlertRuleId | 'manual_test',
  recipients: string[]
): SendAlertInput {
  switch (ruleId) {
    case 'low_fuel':
      return {
        ruleId: 'low_fuel',
        subject: '[FuelVend Test] Low fuel reserve threshold breached (< 20%)',
        severity: 'Critical',
        message:
          'Test notification: Harborview Depot (FV-HARBOR-02) reported 16.8% fuel reserve remaining (1,680 L of 10,000 L capacity).',
        recipients,
        metadata: { stationCode: 'FV-HARBOR-02', levelPercent: 16.8, trigger: 'manual_test' },
      };
    case 'dispense_spike':
      return {
        ruleId: 'dispense_spike',
        subject: '[FuelVend Test] Abnormal dispense spike detected (> 120 L)',
        severity: 'Warning',
        message:
          'Test notification: Single dispensing session recorded 142.0 L Diesel at Eastside Industrial Park (FV-EAST-04).',
        recipients,
        metadata: { stationCode: 'FV-EAST-04', volumeLiters: 142, trigger: 'manual_test' },
      };
    case 'unit_offline':
      return {
        ruleId: 'unit_offline',
        subject: '[FuelVend Test] Vending unit heartbeat offline',
        severity: 'Critical',
        message:
          'Test notification: Westbridge Mobility Bay (FV-WEST-06) stopped responding to status polling.',
        recipients,
        metadata: { stationCode: 'FV-WEST-06', status: 'Offline', trigger: 'manual_test' },
      };
    case 'admin_login':
      return {
        ruleId: 'admin_login',
        subject: '[FuelVend Test] New administrator sign-in',
        severity: 'Info',
        message:
          'Test notification: An administrator authenticated into the FuelVend KPI Dashboard.',
        recipients,
        metadata: { authMethod: 'Google Sign-In', trigger: 'manual_test' },
      };
    default:
      return {
        ruleId: 'manual_test',
        subject: '[FuelVend Test] Email alert pipeline verification',
        severity: 'Info',
        message:
          'Test alert confirmed. Alert routing is formatted and ready to connect to EmailJS, Resend, or backend SMTP.',
        recipients,
        metadata: { source: 'Admin Email Alerts Center', trigger: 'manual_test' },
      };
  }
}

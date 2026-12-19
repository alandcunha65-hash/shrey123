export type FuelType = 'Petrol' | 'Diesel' | 'EV/CNG';

export type StationStatus = 'Active' | 'Low Fuel' | 'Offline';

export type AlertRuleId =
  | 'low_fuel'
  | 'dispense_spike'
  | 'unit_offline'
  | 'admin_login';

export type AlertSeverity = 'Critical' | 'Warning' | 'Info';

export interface UserSession {
  userId: string;
  firstName: string;
  lastName: string;
  pwdToken: string;
  qrPayload: string;
  issuedAt: string;
  loginAt: string;
}

export interface AdminSession {
  adminId: string;
  name: string;
  email: string;
  authMode: 'google_oauth' | 'mock_google';
  loginAt: string;
}

export interface Station {
  id: string;
  code: string;
  name: string;
  location: string;
  supportedFuels: FuelType[];
  capacityLiters: number;
  currentLiters: number;
  status: StationStatus;
  dispensedTodayLiters: number;
  lastServiceDate: string;
}

export interface RegisteredUser {
  userId: string;
  firstName: string;
  lastName: string;
  activePwdToken: string;
  qrPayload: string;
  lastIssuedAt: string;
  lastVisit: string;
  totalVolumeLiters: number;
  totalSpend: number;
  visitCount: number;
}

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  stationId: string;
  stationName: string;
  fuelType: FuelType;
  volumeLiters: number;
  unitPrice: number;
  totalAmount: number;
  pwdToken: string;
  timestamp: string;
  status: 'Completed' | 'Verified';
}

export interface AlertRule {
  id: AlertRuleId;
  title: string;
  description: string;
  enabled: boolean;
  threshold?: number;
  thresholdUnit?: string;
  severity: AlertSeverity;
}

export interface EmailAlertPayload {
  id: string;
  ruleId: AlertRuleId | 'manual_test';
  subject: string;
  severity: AlertSeverity;
  message: string;
  recipients: string[];
  provider: string;
  sentAt: string;
  deliveryStatus: 'Simulated' | 'Queued' | 'Sent';
  metadata: Record<string, string | number>;
}

export interface DecodedPayload {
  valid: boolean;
  error?: string;
  raw: string;
  userId?: string;
  pwdToken?: string;
  userName?: string;
  timestamp?: string;
  matchedUser?: RegisteredUser;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminSession,
  AlertRule,
  AlertRuleId,
  DecodedPayload,
  EmailAlertPayload,
  FuelType,
  RegisteredUser,
  Station,
  ToastMessage,
  Transaction,
  UserSession,
} from '../types';
import {
  FUEL_UNIT_PRICES,
  INITIAL_RECIPIENTS,
  buildQrPayload,
  createInitialAlertLogs,
  createInitialAlertRules,
  createInitialStations,
  createInitialTransactions,
  createInitialUsers,
  generatePwdToken,
  generateUserId,
} from '../data/seedData';
import { buildTestAlertTemplate, sendEmailAlert } from '../services/emailService';

const STORAGE_KEYS = {
  userSession: 'fuelvend_user_session',
  adminSession: 'fuelvend_admin_session',
  stations: 'fuelvend_stations',
  users: 'fuelvend_users',
  transactions: 'fuelvend_transactions',
  alertRules: 'fuelvend_alert_rules',
  recipients: 'fuelvend_alert_recipients',
  alertLogs: 'fuelvend_alert_logs',
  accessibleMode: 'fuelvend_pwd_mode',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota issues in restricted preview environments
  }
}

interface FuelVendContextValue {
  userSession: UserSession | null;
  adminSession: AdminSession | null;
  stations: Station[];
  users: RegisteredUser[];
  transactions: Transaction[];
  alertRules: AlertRule[];
  recipients: string[];
  alertLogs: EmailAlertPayload[];
  accessibleMode: boolean;
  toasts: ToastMessage[];
  toggleAccessibleMode: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  loginUser: (firstName: string, lastName: string) => UserSession;
  logoutUser: () => void;
  regeneratePwdPass: () => UserSession | null;
  loginAdmin: (session: AdminSession) => Promise<void>;
  logoutAdmin: () => void;
  verifyQrPayload: (rawInput: string) => DecodedPayload;
  recordDispensingTransaction: (params: {
    userId: string;
    userName: string;
    pwdToken: string;
    stationId: string;
    fuelType: FuelType;
    volumeLiters: number;
  }) => Promise<Transaction>;
  toggleStationStatus: (stationId: string) => Promise<void>;
  refillStation: (stationId: string) => void;
  toggleAlertRule: (ruleId: AlertRuleId) => void;
  updateRuleThreshold: (ruleId: AlertRuleId, threshold: number) => void;
  addRecipient: (email: string) => boolean;
  removeRecipient: (email: string) => void;
  sendTestAlert: (ruleId: AlertRuleId | 'manual_test') => Promise<EmailAlertPayload>;
  resetDemoData: () => void;
}

const FuelVendContext = createContext<FuelVendContextValue | undefined>(undefined);

export function FuelVendProvider({ children }: { children: React.ReactNode }) {
  const [userSession, setUserSession] = useState<UserSession | null>(() =>
    readStorage<UserSession | null>(STORAGE_KEYS.userSession, null)
  );
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)
  );
  const [stations, setStations] = useState<Station[]>(() =>
    readStorage<Station[]>(STORAGE_KEYS.stations, createInitialStations())
  );
  const [users, setUsers] = useState<RegisteredUser[]>(() =>
    readStorage<RegisteredUser[]>(STORAGE_KEYS.users, createInitialUsers())
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const initialUsers = readStorage<RegisteredUser[]>(STORAGE_KEYS.users, createInitialUsers());
    return readStorage<Transaction[]>(
      STORAGE_KEYS.transactions,
      createInitialTransactions(initialUsers)
    );
  });
  const [alertRules, setAlertRules] = useState<AlertRule[]>(() =>
    readStorage<AlertRule[]>(STORAGE_KEYS.alertRules, createInitialAlertRules())
  );
  const [recipients, setRecipients] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recipients, INITIAL_RECIPIENTS)
  );
  const [alertLogs, setAlertLogs] = useState<EmailAlertPayload[]>(() =>
    readStorage<EmailAlertPayload[]>(STORAGE_KEYS.alertLogs, createInitialAlertLogs())
  );
  const [accessibleMode, setAccessibleMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.accessibleMode, false)
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => writeStorage(STORAGE_KEYS.userSession, userSession), [userSession]);
  useEffect(() => writeStorage(STORAGE_KEYS.adminSession, adminSession), [adminSession]);
  useEffect(() => writeStorage(STORAGE_KEYS.stations, stations), [stations]);
  useEffect(() => writeStorage(STORAGE_KEYS.users, users), [users]);
  useEffect(() => writeStorage(STORAGE_KEYS.transactions, transactions), [transactions]);
  useEffect(() => writeStorage(STORAGE_KEYS.alertRules, alertRules), [alertRules]);
  useEffect(() => writeStorage(STORAGE_KEYS.recipients, recipients), [recipients]);
  useEffect(() => writeStorage(STORAGE_KEYS.alertLogs, alertLogs), [alertLogs]);
  useEffect(() => writeStorage(STORAGE_KEYS.accessibleMode, accessibleMode), [accessibleMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  const toggleAccessibleMode = useCallback(() => {
    setAccessibleMode((prev) => {
      const next = !prev;
      pushToast({
        title: next ? 'High-contrast accessible mode on' : 'Standard display mode restored',
        description: next
          ? 'Larger typography, stronger contrast borders, and expanded hit targets enabled.'
          : undefined,
        tone: 'info',
      });
      return next;
    });
  }, [pushToast]);

  const dispatchRuleAlert = useCallback(
    async (
      ruleId: AlertRuleId,
      subject: string,
      message: string,
      metadata: Record<string, string | number>
    ) => {
      const rule = alertRules.find((r) => r.id === ruleId);
      if (!rule || !rule.enabled) return;
      const receipt = await sendEmailAlert({
        ruleId,
        subject,
        severity: rule.severity,
        message,
        recipients,
        metadata,
      });
      setAlertLogs((prev) => [receipt, ...prev].slice(0, 50));
      pushToast({
        title: `Alert sent: ${rule.title}`,
        description: `Logged to ${receipt.recipients.length} recipient(s).`,
        tone: rule.severity === 'Critical' ? 'warning' : 'info',
      });
    },
    [alertRules, recipients, pushToast]
  );

  const loginUser = useCallback(
    (rawFirst: string, rawLast: string): UserSession => {
      const firstName = rawFirst.trim();
      const lastName = rawLast.trim();
      const nowIso = new Date().toISOString();
      const userId = generateUserId(firstName, lastName);
      const pwdToken = generatePwdToken();
      const qrPayload = buildQrPayload(userId, pwdToken, firstName, lastName, nowIso);

      const session: UserSession = {
        userId,
        firstName,
        lastName,
        pwdToken,
        qrPayload,
        issuedAt: nowIso,
        loginAt: nowIso,
      };

      setUserSession(session);

      setUsers((prev) => {
        const existing = prev.find((u) => u.userId === userId);
        if (existing) {
          return prev.map((u) =>
            u.userId === userId
              ? {
                  ...u,
                  firstName,
                  lastName,
                  activePwdToken: pwdToken,
                  qrPayload,
                  lastIssuedAt: nowIso,
                  lastVisit: nowIso,
                }
              : u
          );
        }
        return [
          {
            userId,
            firstName,
            lastName,
            activePwdToken: pwdToken,
            qrPayload,
            lastIssuedAt: nowIso,
            lastVisit: nowIso,
            totalVolumeLiters: 0,
            totalSpend: 0,
            visitCount: 0,
          },
          ...prev,
        ];
      });

      pushToast({
        title: `Signed in as ${firstName} ${lastName}`,
        description: `Active pass ${pwdToken} generated.`,
        tone: 'success',
      });
      return session;
    },
    [pushToast]
  );

  const logoutUser = useCallback(() => {
    setUserSession(null);
    pushToast({ title: 'User signed out', tone: 'info' });
  }, [pushToast]);

  const regeneratePwdPass = useCallback((): UserSession | null => {
    if (!userSession) return null;
    const nowIso = new Date().toISOString();
    const pwdToken = generatePwdToken();
    const qrPayload = buildQrPayload(
      userSession.userId,
      pwdToken,
      userSession.firstName,
      userSession.lastName,
      nowIso
    );
    const updated: UserSession = {
      ...userSession,
      pwdToken,
      qrPayload,
      issuedAt: nowIso,
    };
    setUserSession(updated);
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === updated.userId
          ? { ...u, activePwdToken: pwdToken, qrPayload, lastIssuedAt: nowIso }
          : u
      )
    );
    pushToast({
      title: 'QR pass regenerated',
      description: `New PWD token: ${pwdToken}`,
      tone: 'success',
    });
    return updated;
  }, [userSession, pushToast]);

  const loginAdmin = useCallback(
    async (session: AdminSession) => {
      setAdminSession(session);
      pushToast({
        title: `Admin access granted`,
        description: `${session.email} (${session.authMode === 'mock_google' ? 'mockGoogleSignIn preview' : 'Google OAuth'})`,
        tone: 'success',
      });
      await dispatchRuleAlert(
        'admin_login',
        `[FuelVend Info] Admin login — ${session.name}`,
        `Administrator ${session.name} (${session.email}) signed in via ${session.authMode === 'mock_google' ? 'mockGoogleSignIn fallback' : 'Google OAuth'}.`,
        { adminEmail: session.email, authMode: session.authMode }
      );
    },
    [dispatchRuleAlert, pushToast]
  );

  const logoutAdmin = useCallback(() => {
    setAdminSession(null);
    pushToast({ title: 'Admin signed out', tone: 'info' });
  }, [pushToast]);

  const verifyQrPayload = useCallback(
    (rawInput: string): DecodedPayload => {
      const raw = rawInput.trim();
      if (!raw) {
        return { valid: false, raw, error: 'Paste a QR payload string or PWD code to verify.' };
      }

      const parts = raw.split('|').map((p) => p.trim());
      if (parts.length >= 4 && parts[0].toUpperCase() === 'FUELVEND') {
        const userId = parts[1];
        const pwdToken = parts[2];
        const hasName = parts.length >= 5;
        const payloadName = hasName ? parts[3] : undefined;
        const timestamp = hasName ? parts[4] : parts[3];

        if (!/^USR-\d{3,6}$/i.test(userId)) {
          return { valid: false, raw, error: `Invalid User ID format: "${userId}". Expected USR-XXXX.` };
        }
        if (!/^PWD-[A-Z0-9]{4,10}$/i.test(pwdToken)) {
          return { valid: false, raw, error: `Invalid PWD token format: "${pwdToken}". Expected PWD-XXXXXX.` };
        }

        const matchedUser = users.find((u) => u.userId.toUpperCase() === userId.toUpperCase());
        return {
          valid: true,
          raw,
          userId: userId.toUpperCase(),
          pwdToken: pwdToken.toUpperCase(),
          userName: matchedUser
            ? `${matchedUser.firstName} ${matchedUser.lastName}`
            : payloadName || 'Registered Driver',
          timestamp,
          matchedUser,
        };
      }

      // Allow quick verification by raw PWD token alone (e.g. PWD-8K4M2P)
      if (/^PWD-[A-Z0-9]{4,10}$/i.test(raw)) {
        const matchedUser = users.find(
          (u) => u.activePwdToken.toUpperCase() === raw.toUpperCase()
        );
        if (!matchedUser) {
          return {
            valid: false,
            raw,
            error: `Token "${raw.toUpperCase()}" does not match an active user pass.`,
          };
        }
        return {
          valid: true,
          raw,
          userId: matchedUser.userId,
          pwdToken: matchedUser.activePwdToken,
          userName: `${matchedUser.firstName} ${matchedUser.lastName}`,
          timestamp: matchedUser.lastIssuedAt,
          matchedUser,
        };
      }

      return {
        valid: false,
        raw,
        error:
          'Unrecognized format. Expected FUELVEND|USR-XXXX|PWD-XXXXXX|NAME|TIMESTAMP or PWD-XXXXXX.',
      };
    },
    [users]
  );

  const recordDispensingTransaction = useCallback(
    async ({
      userId,
      userName,
      pwdToken,
      stationId,
      fuelType,
      volumeLiters,
    }: {
      userId: string;
      userName: string;
      pwdToken: string;
      stationId: string;
      fuelType: FuelType;
      volumeLiters: number;
    }): Promise<Transaction> => {
      const station = stations.find((s) => s.id === stationId) || stations[0];
      const unitPrice = FUEL_UNIT_PRICES[fuelType];
      const totalAmount = Number((volumeLiters * unitPrice).toFixed(2));
      const nowIso = new Date().toISOString();

      const txn: Transaction = {
        id: `TXN-${9050 + transactions.length + Math.floor(Math.random() * 90)}`,
        userId,
        userName,
        stationId: station.id,
        stationName: station.name,
        fuelType,
        volumeLiters: Number(volumeLiters.toFixed(1)),
        unitPrice,
        totalAmount,
        pwdToken,
        timestamp: nowIso,
        status: 'Verified',
      };

      setTransactions((prev) => [txn, ...prev]);

      setUsers((prev) => {
        const exists = prev.some((u) => u.userId === userId);
        if (exists) {
          return prev.map((u) =>
            u.userId === userId
              ? {
                  ...u,
                  lastVisit: nowIso,
                  totalVolumeLiters: Number((u.totalVolumeLiters + txn.volumeLiters).toFixed(1)),
                  totalSpend: Number((u.totalSpend + txn.totalAmount).toFixed(2)),
                  visitCount: u.visitCount + 1,
                }
              : u
          );
        }
        const [firstName = 'FuelVend', ...rest] = userName.split(' ');
        const lastName = rest.join(' ') || 'User';
        return [
          {
            userId,
            firstName,
            lastName,
            activePwdToken: pwdToken,
            qrPayload: buildQrPayload(userId, pwdToken, firstName, lastName, nowIso),
            lastIssuedAt: nowIso,
            lastVisit: nowIso,
            totalVolumeLiters: txn.volumeLiters,
            totalSpend: txn.totalAmount,
            visitCount: 1,
          },
          ...prev,
        ];
      });

      const lowFuelRule = alertRules.find((r) => r.id === 'low_fuel');
      const lowThreshold = lowFuelRule?.threshold ?? 20;
      const nextLiters = Math.max(0, station.currentLiters - txn.volumeLiters);
      const nextPct = (nextLiters / station.capacityLiters) * 100;

      setStations((prev) =>
        prev.map((s) =>
          s.id === station.id
            ? {
                ...s,
                currentLiters: Math.round(nextLiters),
                dispensedTodayLiters: Number((s.dispensedTodayLiters + txn.volumeLiters).toFixed(1)),
                status:
                  s.status === 'Offline'
                    ? 'Offline'
                    : nextPct < lowThreshold
                      ? 'Low Fuel'
                      : 'Active',
              }
            : s
        )
      );

      pushToast({
        title: `Dispensed ${txn.volumeLiters.toFixed(1)} L ${fuelType}`,
        description: `${txn.id} verified for ${userName} at ${station.name}.`,
        tone: 'success',
      });

      const spikeRule = alertRules.find((r) => r.id === 'dispense_spike');
      if (spikeRule?.enabled && txn.volumeLiters >= (spikeRule.threshold ?? 120)) {
        await dispatchRuleAlert(
          'dispense_spike',
          `[FuelVend Warning] Abnormal dispense spike (${txn.volumeLiters} L)`,
          `${userName} (${userId}) dispensed ${txn.volumeLiters} L of ${fuelType} at ${station.name}, exceeding the ${spikeRule.threshold ?? 120} L threshold.`,
          { txnId: txn.id, volumeLiters: txn.volumeLiters, stationCode: station.code }
        );
      }

      if (nextPct < lowThreshold && station.status !== 'Low Fuel') {
        await dispatchRuleAlert(
          'low_fuel',
          `[FuelVend Critical] Low fuel reserve at ${station.name}`,
          `${station.name} (${station.code}) dropped to ${nextPct.toFixed(1)}% capacity (${Math.round(nextLiters)} L remaining).`,
          { stationCode: station.code, levelPercent: Number(nextPct.toFixed(1)) }
        );
      }

      return txn;
    },
    [alertRules, dispatchRuleAlert, pushToast, stations, transactions.length]
  );

  const toggleStationStatus = useCallback(
    async (stationId: string) => {
      const target = stations.find((s) => s.id === stationId);
      if (!target) return;
      const goingOffline = target.status !== 'Offline';
      const lowThreshold = alertRules.find((r) => r.id === 'low_fuel')?.threshold ?? 20;
      const pct = (target.currentLiters / target.capacityLiters) * 100;
      const nextStatus = goingOffline ? 'Offline' : pct < lowThreshold ? 'Low Fuel' : 'Active';

      setStations((prev) =>
        prev.map((s) => (s.id === stationId ? { ...s, status: nextStatus } : s))
      );

      if (goingOffline) {
        await dispatchRuleAlert(
          'unit_offline',
          `[FuelVend Critical] ${target.name} went offline`,
          `Vending unit ${target.code} (${target.location}) was marked Offline by operations.`,
          { stationCode: target.code, status: 'Offline' }
        );
      } else {
        pushToast({
          title: `${target.name} restored`,
          description: `Unit ${target.code} is now ${nextStatus}.`,
          tone: 'success',
        });
      }
    },
    [alertRules, dispatchRuleAlert, pushToast, stations]
  );

  const refillStation = useCallback(
    (stationId: string) => {
      const target = stations.find((s) => s.id === stationId);
      if (!target) return;
      setStations((prev) =>
        prev.map((s) =>
          s.id === stationId
            ? {
                ...s,
                currentLiters: s.capacityLiters,
                status: s.status === 'Offline' ? 'Offline' : 'Active',
                lastServiceDate: new Date().toISOString().slice(0, 10),
              }
            : s
        )
      );
      pushToast({
        title: `${target.name} refilled`,
        description: `Tank restored to ${target.capacityLiters.toLocaleString()} L (100%).`,
        tone: 'success',
      });
    },
    [pushToast, stations]
  );

  const toggleAlertRule = useCallback((ruleId: AlertRuleId) => {
    setAlertRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const updateRuleThreshold = useCallback((ruleId: AlertRuleId, threshold: number) => {
    setAlertRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, threshold } : r))
    );
  }, []);

  const addRecipient = useCallback(
    (rawEmail: string): boolean => {
      const email = rawEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        pushToast({ title: 'Enter a valid email address', tone: 'error' });
        return false;
      }
      if (recipients.includes(email)) {
        pushToast({ title: 'Recipient already on alert list', tone: 'warning' });
        return false;
      }
      setRecipients((prev) => [...prev, email]);
      pushToast({ title: 'Recipient added', description: email, tone: 'success' });
      return true;
    },
    [pushToast, recipients]
  );

  const removeRecipient = useCallback(
    (email: string) => {
      setRecipients((prev) => prev.filter((item) => item !== email));
      pushToast({ title: 'Recipient removed', description: email, tone: 'info' });
    },
    [pushToast]
  );

  const sendTestAlert = useCallback(
    async (ruleId: AlertRuleId | 'manual_test'): Promise<EmailAlertPayload> => {
      const template = buildTestAlertTemplate(ruleId, recipients);
      const receipt = await sendEmailAlert(template);
      setAlertLogs((prev) => [receipt, ...prev].slice(0, 50));
      pushToast({
        title: 'Test email alert logged',
        description: `Dispatched to ${receipt.recipients.length} recipient(s) via ${receipt.provider}.`,
        tone: 'success',
      });
      return receipt;
    },
    [pushToast, recipients]
  );

  const resetDemoData = useCallback(() => {
    const initialUsers = createInitialUsers();
    setStations(createInitialStations());
    setUsers(initialUsers);
    setTransactions(createInitialTransactions(initialUsers));
    setAlertRules(createInitialAlertRules());
    setRecipients(INITIAL_RECIPIENTS);
    setAlertLogs(createInitialAlertLogs());
    pushToast({ title: 'Sample data reset', tone: 'info' });
  }, [pushToast]);

  return (
    <FuelVendContext.Provider
      value={{
        userSession,
        adminSession,
        stations,
        users,
        transactions,
        alertRules,
        recipients,
        alertLogs,
        accessibleMode,
        toasts,
        toggleAccessibleMode,
        pushToast,
        dismissToast,
        loginUser,
        logoutUser,
        regeneratePwdPass,
        loginAdmin,
        logoutAdmin,
        verifyQrPayload,
        recordDispensingTransaction,
        toggleStationStatus,
        refillStation,
        toggleAlertRule,
        updateRuleThreshold,
        addRecipient,
        removeRecipient,
        sendTestAlert,
        resetDemoData,
      }}
    >
      {children}
    </FuelVendContext.Provider>
  );
}

export function useFuelVend(): FuelVendContextValue {
  const ctx = useContext(FuelVendContext);
  if (!ctx) throw new Error('useFuelVend must be used inside FuelVendProvider');
  return ctx;
}

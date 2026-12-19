import {
  AlertRule,
  EmailAlertPayload,
  FuelType,
  RegisteredUser,
  Station,
  Transaction,
} from '../types';

export const FUEL_UNIT_PRICES: Record<FuelType, number> = {
  Petrol: 1.62,
  Diesel: 1.48,
  'EV/CNG': 0.89,
};

export function generateUserId(firstName: string, lastName: string): string {
  const seed = `${firstName.trim().toUpperCase()}${lastName.trim().toUpperCase()}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 9000) + 1000;
  return `USR-${num}`;
}

export function generatePwdToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < 6; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `PWD-${token}`;
}

export function buildQrPayload(
  userId: string,
  pwdToken: string,
  firstName: string,
  lastName: string,
  timestampIso: string
): string {
  const compactTime = timestampIso.replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const cleanName = `${firstName.trim()} ${lastName.trim()}`.replace(/\|/g, ' ');
  return `FUELVEND|${userId}|${pwdToken}|${cleanName}|${compactTime}`;
}

export function createInitialStations(): Station[] {
  return [
    {
      id: 'stn-01',
      code: 'FV-NORTH-01',
      name: 'Northgate Transit Hub',
      location: '1420 Northgate Blvd',
      supportedFuels: ['Petrol', 'Diesel', 'EV/CNG'],
      capacityLiters: 12000,
      currentLiters: 9420,
      status: 'Active',
      dispensedTodayLiters: 1840,
      lastServiceDate: '2026-12-12',
    },
    {
      id: 'stn-02',
      code: 'FV-HARBOR-02',
      name: 'Harborview Depot',
      location: '88 Pier Logistics Way',
      supportedFuels: ['Diesel', 'EV/CNG'],
      capacityLiters: 10000,
      currentLiters: 1680,
      status: 'Low Fuel',
      dispensedTodayLiters: 1425,
      lastServiceDate: '2026-12-10',
    },
    {
      id: 'stn-03',
      code: 'FV-CENTRAL-03',
      name: 'Central Civic Plaza',
      location: '305 Market Street',
      supportedFuels: ['Petrol', 'EV/CNG'],
      capacityLiters: 8000,
      currentLiters: 6120,
      status: 'Active',
      dispensedTodayLiters: 1190,
      lastServiceDate: '2026-12-15',
    },
    {
      id: 'stn-04',
      code: 'FV-EAST-04',
      name: 'Eastside Industrial Park',
      location: '590 Commerce Drive',
      supportedFuels: ['Petrol', 'Diesel'],
      capacityLiters: 15000,
      currentLiters: 11250,
      status: 'Active',
      dispensedTodayLiters: 2110,
      lastServiceDate: '2026-12-14',
    },
    {
      id: 'stn-05',
      code: 'FV-AIR-05',
      name: 'Airport Perimeter Unit',
      location: '21 Terminal Loop Rd',
      supportedFuels: ['Petrol', 'Diesel', 'EV/CNG'],
      capacityLiters: 10000,
      currentLiters: 1820,
      status: 'Low Fuel',
      dispensedTodayLiters: 960,
      lastServiceDate: '2026-12-09',
    },
    {
      id: 'stn-06',
      code: 'FV-WEST-06',
      name: 'Westbridge Mobility Bay',
      location: '774 Oakwood Avenue',
      supportedFuels: ['EV/CNG', 'Petrol'],
      capacityLiters: 9000,
      currentLiters: 4950,
      status: 'Offline',
      dispensedTodayLiters: 310,
      lastServiceDate: '2026-12-03',
    },
  ];
}

export function createInitialUsers(): RegisteredUser[] {
  const iso = '2026-12-18T08:15:00.000Z';
  const roster = [
    { firstName: 'Elena', lastName: 'Rostova', pwd: 'PWD-8K4M2P', visits: 14, vol: 492.5, last: '2026-12-18T09:12:00.000Z' },
    { firstName: 'Marcus', lastName: 'Vance', pwd: 'PWD-3R9T7W', visits: 11, vol: 418.0, last: '2026-12-18T08:40:00.000Z' },
    { firstName: 'Priya', lastName: 'Nair', pwd: 'PWD-6H2N5Q', visits: 9, vol: 286.4, last: '2026-12-17T18:22:00.000Z' },
    { firstName: 'David', lastName: 'Okafor', pwd: 'PWD-4L7X9B', visits: 16, vol: 615.2, last: '2026-12-17T14:05:00.000Z' },
    { firstName: 'Sofia', lastName: 'Mendes', pwd: 'PWD-2C5V8J', visits: 7, vol: 214.8, last: '2026-12-16T16:48:00.000Z' },
    { firstName: 'Liam', lastName: 'Callahan', pwd: 'PWD-9D4F3K', visits: 12, vol: 389.0, last: '2026-12-16T11:30:00.000Z' },
    { firstName: 'Hannah', lastName: 'Kowalski', pwd: 'PWD-7G6Y2N', visits: 8, vol: 254.6, last: '2026-12-15T19:15:00.000Z' },
    { firstName: 'Noah', lastName: 'Takahashi', pwd: 'PWD-5P8Z4M', visits: 10, vol: 332.1, last: '2026-12-15T07:55:00.000Z' },
  ];

  return roster.map((entry) => {
    const userId = generateUserId(entry.firstName, entry.lastName);
    return {
      userId,
      firstName: entry.firstName,
      lastName: entry.lastName,
      activePwdToken: entry.pwd,
      qrPayload: buildQrPayload(userId, entry.pwd, entry.firstName, entry.lastName, iso),
      lastIssuedAt: iso,
      lastVisit: entry.last,
      totalVolumeLiters: entry.vol,
      totalSpend: Number((entry.vol * 1.44).toFixed(2)),
      visitCount: entry.visits,
    };
  });
}

export function createInitialTransactions(users: RegisteredUser[]): Transaction[] {
  const entries: Array<{
    uIdx: number;
    stationId: string;
    stationName: string;
    fuelType: FuelType;
    vol: number;
    ts: string;
  }> = [
    { uIdx: 0, stationId: 'stn-01', stationName: 'Northgate Transit Hub', fuelType: 'Petrol', vol: 42.5, ts: '2026-12-18T09:12:00.000Z' },
    { uIdx: 1, stationId: 'stn-04', stationName: 'Eastside Industrial Park', fuelType: 'Diesel', vol: 68.0, ts: '2026-12-18T08:40:00.000Z' },
    { uIdx: 2, stationId: 'stn-03', stationName: 'Central Civic Plaza', fuelType: 'EV/CNG', vol: 26.4, ts: '2026-12-18T07:50:00.000Z' },
    { uIdx: 3, stationId: 'stn-02', stationName: 'Harborview Depot', fuelType: 'Diesel', vol: 84.2, ts: '2026-12-17T18:22:00.000Z' },
    { uIdx: 4, stationId: 'stn-01', stationName: 'Northgate Transit Hub', fuelType: 'Petrol', vol: 36.8, ts: '2026-12-17T16:10:00.000Z' },
    { uIdx: 5, stationId: 'stn-05', stationName: 'Airport Perimeter Unit', fuelType: 'Petrol', vol: 49.0, ts: '2026-12-17T14:05:00.000Z' },
    { uIdx: 6, stationId: 'stn-03', stationName: 'Central Civic Plaza', fuelType: 'EV/CNG', vol: 29.6, ts: '2026-12-16T19:48:00.000Z' },
    { uIdx: 7, stationId: 'stn-04', stationName: 'Eastside Industrial Park', fuelType: 'Diesel', vol: 71.1, ts: '2026-12-16T15:30:00.000Z' },
    { uIdx: 0, stationId: 'stn-03', stationName: 'Central Civic Plaza', fuelType: 'Petrol', vol: 38.0, ts: '2026-12-16T11:15:00.000Z' },
    { uIdx: 1, stationId: 'stn-02', stationName: 'Harborview Depot', fuelType: 'Diesel', vol: 62.5, ts: '2026-12-15T17:42:00.000Z' },
    { uIdx: 3, stationId: 'stn-04', stationName: 'Eastside Industrial Park', fuelType: 'Diesel', vol: 91.0, ts: '2026-12-15T12:08:00.000Z' },
    { uIdx: 2, stationId: 'stn-01', stationName: 'Northgate Transit Hub', fuelType: 'EV/CNG', vol: 24.0, ts: '2026-12-14T18:55:00.000Z' },
    { uIdx: 5, stationId: 'stn-01', stationName: 'Northgate Transit Hub', fuelType: 'Petrol', vol: 45.2, ts: '2026-12-14T10:25:00.000Z' },
    { uIdx: 4, stationId: 'stn-05', stationName: 'Airport Perimeter Unit', fuelType: 'Petrol', vol: 41.0, ts: '2026-12-13T16:40:00.000Z' },
    { uIdx: 7, stationId: 'stn-02', stationName: 'Harborview Depot', fuelType: 'EV/CNG', vol: 33.4, ts: '2026-12-13T09:18:00.000Z' },
    { uIdx: 6, stationId: 'stn-03', stationName: 'Central Civic Plaza', fuelType: 'Petrol', vol: 35.0, ts: '2026-12-12T14:50:00.000Z' },
    { uIdx: 0, stationId: 'stn-05', stationName: 'Airport Perimeter Unit', fuelType: 'Petrol', vol: 44.0, ts: '2026-12-12T08:05:00.000Z' },
  ];

  return entries.map((item, idx) => {
    const user = users[item.uIdx] || users[0];
    const unitPrice = FUEL_UNIT_PRICES[item.fuelType];
    return {
      id: `TXN-${9042 - idx}`,
      userId: user.userId,
      userName: `${user.firstName} ${user.lastName}`,
      stationId: item.stationId,
      stationName: item.stationName,
      fuelType: item.fuelType,
      volumeLiters: item.vol,
      unitPrice,
      totalAmount: Number((item.vol * unitPrice).toFixed(2)),
      pwdToken: user.activePwdToken,
      timestamp: item.ts,
      status: idx < 4 ? 'Verified' : 'Completed',
    };
  });
}

export function createInitialAlertRules(): AlertRule[] {
  return [
    {
      id: 'low_fuel',
      title: 'Low Fuel Level',
      description: 'Notify operators when any vending unit tank drops below the reserve threshold.',
      enabled: true,
      threshold: 20,
      thresholdUnit: '%',
      severity: 'Critical',
    },
    {
      id: 'dispense_spike',
      title: 'Abnormal Dispense Spike',
      description: 'Flag single dispensing transactions exceeding the expected per-visit volume.',
      enabled: true,
      threshold: 120,
      thresholdUnit: 'L',
      severity: 'Warning',
    },
    {
      id: 'unit_offline',
      title: 'Offline Vending Unit',
      description: 'Send immediate email notice if a station unit stops reporting online status.',
      enabled: true,
      severity: 'Critical',
    },
    {
      id: 'admin_login',
      title: 'New Admin Login',
      description: 'Audit alert dispatched whenever an administrator signs into the KPI dashboard.',
      enabled: false,
      severity: 'Info',
    },
  ];
}

export const INITIAL_RECIPIENTS = [
  'ops-alerts@fuelvend.io',
  'fleet-manager@fuelvend.io',
];

export function createInitialAlertLogs(): EmailAlertPayload[] {
  return [
    {
      id: 'ALR-3019',
      ruleId: 'low_fuel',
      subject: '[FuelVend Critical] Low fuel reserve at Harborview Depot',
      severity: 'Critical',
      message: 'Harborview Depot (FV-HARBOR-02) is at 16.8% capacity (1,680 L remaining of 10,000 L). Schedule replenishment dispatch.',
      recipients: ['ops-alerts@fuelvend.io', 'fleet-manager@fuelvend.io'],
      provider: 'Service Stub (Local Log)',
      sentAt: '2026-12-18T08:15:00.000Z',
      deliveryStatus: 'Simulated',
      metadata: { stationCode: 'FV-HARBOR-02', levelPercent: 16.8, remainingLiters: 1680 },
    },
    {
      id: 'ALR-3018',
      ruleId: 'unit_offline',
      subject: '[FuelVend Critical] Westbridge Mobility Bay offline',
      severity: 'Critical',
      message: 'Unit FV-WEST-06 transitioned to Offline status during routine diagnostic polling.',
      recipients: ['ops-alerts@fuelvend.io'],
      provider: 'Service Stub (Local Log)',
      sentAt: '2026-12-17T22:40:00.000Z',
      deliveryStatus: 'Simulated',
      metadata: { stationCode: 'FV-WEST-06', previousStatus: 'Active' },
    },
  ];
}

export const DAILY_BASELINE_VOLUME = [
  { label: 'Dec 12', petrol: 540, diesel: 620, evCng: 280 },
  { label: 'Dec 13', petrol: 610, diesel: 590, evCng: 310 },
  { label: 'Dec 14', petrol: 580, diesel: 680, evCng: 340 },
  { label: 'Dec 15', petrol: 690, diesel: 740, evCng: 390 },
  { label: 'Dec 16', petrol: 645, diesel: 710, evCng: 420 },
  { label: 'Dec 17', petrol: 720, diesel: 790, evCng: 445 },
  { label: 'Dec 18', petrol: 760, diesel: 825, evCng: 480 },
];

export const WEEKLY_BASELINE_VOLUME = [
  { label: 'Wk 44', petrol: 3820, diesel: 4190, evCng: 1940 },
  { label: 'Wk 45', petrol: 4050, diesel: 4320, evCng: 2110 },
  { label: 'Wk 46', petrol: 3940, diesel: 4480, evCng: 2290 },
  { label: 'Wk 47', petrol: 4310, diesel: 4610, evCng: 2450 },
  { label: 'Wk 48', petrol: 4490, diesel: 4830, evCng: 2680 },
  { label: 'Wk 49', petrol: 4620, diesel: 5010, evCng: 2890 },
];

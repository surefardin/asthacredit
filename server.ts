import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const USER_COOKIE = 'astha_user_session';
const ADMIN_COOKIE = 'astha_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type VerificationStatus = 'NotSubmitted' | 'Pending' | 'Verified' | 'Rejected';
type LoanStatus = 'Pending' | 'Active' | 'Completed' | 'Rejected';
type InstallmentStatus = 'Paid' | 'Upcoming' | 'Overdue';
type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Bank Transfer';
type PaymentStatus = 'Pending' | 'Confirmed' | 'Rejected';
type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

interface StoredUser {
  id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  avatarUrl: string | null;
  passwordSalt: string;
  passwordHash: string;
  loanLimit: number;
  joinedAt: string;
  identityVerification: {
    status: VerificationStatus;
    fullName: string;
    nidMasked: string;
    nidHash: string;
    dateOfBirth: string;
    presentAddress: string;
    consentAccepted: boolean;
    consentAt: string | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    reviewNote: string;
  };
}

interface StoredSession {
  tokenHash: string;
  role: 'user' | 'admin';
  userId: string | null;
  expiresAt: string;
}

interface StoredLoan {
  id: string;
  userId: string;
  principalAmount: number;
  approvedAmount: number | null;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  totalPayable: number;
  paidAmount: number;
  remainingAmount: number;
  tenureDays: number;
  installmentCount: number;
  installmentAmount: number;
  status: LoanStatus;
  purpose: string;
  appliedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  completedAt: string | null;
  rejectionReason: string;
  dueDate: string | null;
  consentAccepted: boolean;
}

interface StoredInstallment {
  id: string;
  loanId: string;
  userId: string;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  status: 'Paid' | 'Unpaid';
  paidAt: string | null;
  paymentId: string | null;
}

interface StoredPayment {
  id: string;
  transactionRef: string;
  loanId: string;
  installmentId: string | null;
  installmentNumber: number | null;
  userId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  note: string;
  adminNote: string;
  createdAt: string;
  verifiedAt: string | null;
}

interface StoredNotification {
  id: string;
  userId: string | null;
  type:
    | 'Loan Application Received'
    | 'Application Approved'
    | 'Application Rejected'
    | 'Payment Confirmed'
    | 'Payment Rejected'
    | 'Installment Reminder'
    | 'Identity Verification'
    | 'Important Announcement';
  title: string;
  message: string;
  createdAt: string;
  readBy: string[];
  linkPage?: string;
  relatedId?: string;
}

interface StoredActivity {
  id: string;
  userId: string;
  title: string;
  description: string;
  createdAt: string;
  category: 'loan' | 'payment' | 'verification' | 'support' | 'account';
}

interface StoredTicket {
  id: string;
  userId: string;
  category: string;
  subject: string;
  message: string;
  status: TicketStatus;
  adminReply: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredSettings {
  brandName: string;
  brandNameBn: string;
  defaultLoanLimit: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  serviceChargePercent: number;
  requireIdentityVerification: boolean;
  allowedTenures: number[];
  allowedInstallments: number[];
  supportPhone: string;
  supportEmail: string;
  supportHours: string;
  supportAddress: string;
  paymentAccounts: {
    bKash: string;
    Nagad: string;
    Rocket: string;
    bankName: string;
    bankAccount: string;
    bankBranch: string;
  };
  updatedAt: string;
}

interface DataStore {
  adminAuth: {
    salt: string;
    hash: string;
    claimedAt: string;
  } | null;
  settings: StoredSettings;
  users: StoredUser[];
  sessions: StoredSession[];
  loans: StoredLoan[];
  installments: StoredInstallment[];
  payments: StoredPayment[];
  notifications: StoredNotification[];
  activities: StoredActivity[];
  tickets: StoredTicket[];
  counters: {
    member: number;
    loan: number;
    payment: number;
    ticket: number;
  };
}

function defaultStore(): DataStore {
  const now = new Date().toISOString();
  return {
    adminAuth: null,
    settings: {
      brandName: 'Astha Credit',
      brandNameBn: 'আস্থা ক্রেডিট',
      defaultLoanLimit: 100000,
      minLoanAmount: 5000,
      maxLoanAmount: 100000,
      serviceChargePercent: 4.5,
      requireIdentityVerification: true,
      allowedTenures: [30, 60, 90, 120, 180, 365],
      allowedInstallments: [1, 2, 3, 4, 6, 12],
      supportPhone: '+880 1700-000000',
      supportEmail: 'support@asthacredit.local',
      supportHours: 'রবি – বৃহঃ, সকাল ৯:০০ – সন্ধ্যা ৬:০০',
      supportAddress: 'Level 6, Gulshan-1, Dhaka 1212',
      paymentAccounts: {
        bKash: '01700-000001 (Merchant)',
        Nagad: '01800-000002 (Merchant)',
        Rocket: '01900-000003-4 (Merchant)',
        bankName: 'Astha Commercial Bank',
        bankAccount: '1025-4401-8890-01',
        bankBranch: 'Gulshan Corporate Branch',
      },
      updatedAt: now,
    },
    users: [],
    sessions: [],
    loans: [],
    installments: [],
    payments: [],
    notifications: [
      {
        id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
        userId: null,
        type: 'Important Announcement',
        title: 'আস্থা ক্রেডিট পোর্টালে স্বাগতম',
        message:
          'স্বচ্ছ সার্ভিস চার্জ ও নিরাপদ পরিচয় যাচাইয়ের মাধ্যমে আপনার ঋণের আবেদন ও কিস্তি পরিচালনা করুন। যেকোনো সহায়তায় Help & Support সেকশনে যোগাযোগ করুন।',
        createdAt: now,
        readBy: [],
        linkPage: 'apply',
      },
    ],
    activities: [],
    tickets: [],
    counters: {
      member: 1000,
      loan: 5000,
      payment: 8000,
      ticket: 2000,
    },
  };
}

function loadStore(): DataStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = defaultStore();
      saveStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    const fallback = defaultStore();
    return {
      ...fallback,
      ...parsed,
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
        paymentAccounts: {
          ...fallback.settings.paymentAccounts,
          ...(parsed.settings?.paymentAccounts || {}),
        },
      },
      counters: {
        ...fallback.counters,
        ...(parsed.counters || {}),
      },
    };
  } catch (err) {
    console.error('Failed to read store, initializing clean store:', err);
    const initial = defaultStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(data: DataStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const store = loadStore();

// Cleanup expired sessions periodically
function pruneSessions() {
  const nowMs = Date.now();
  const before = store.sessions.length;
  store.sessions = store.sessions.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
  if (store.sessions.length !== before) {
    saveStore(store);
  }
}

// Crypto helpers
function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const finalSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, finalSalt, 64).toString('hex');
  return { salt: finalSalt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function safeStringCompare(a: string, b: string): boolean {
  const ah = crypto.createHash('sha256').update(a).digest();
  const bh = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ah, bh);
}

function maskNid(nid: string): string {
  const digits = nid.replace(/\D/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`.replace(
    /(.{4})(?=.)/g,
    '$1 '
  );
}

function sanitizeAvatarDataUrl(input: unknown): string | null {
  if (input === null || input === '') return null;
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (trimmed.length > 350000) return null; // ~250KB binary max
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function calculateLoanBreakdown(
  principalAmount: number,
  tenureDays: number,
  installmentCount: number,
  serviceChargePercent: number
) {
  const cleanPrincipal = Math.max(0, Math.round(principalAmount));
  const cleanCount = Math.max(1, Math.round(installmentCount));
  const cleanTenure = Math.max(1, Math.round(tenureDays));
  const cleanRate = Math.max(0, serviceChargePercent);
  const effectivePercent = Number(((cleanRate * cleanTenure) / 90).toFixed(2));
  const serviceChargeAmount = Math.round((cleanPrincipal * effectivePercent) / 100);
  const totalPayable = cleanPrincipal + serviceChargeAmount;
  const installmentAmount = Math.ceil(totalPayable / cleanCount);

  return {
    principalAmount: cleanPrincipal,
    serviceChargePercent: effectivePercent,
    serviceChargeAmount,
    totalPayable,
    installmentCount: cleanCount,
    installmentAmount,
    tenureDays: cleanTenure,
  };
}

function getEffectiveInstallmentStatus(inst: StoredInstallment): InstallmentStatus {
  if (inst.status === 'Paid') return 'Paid';
  const dueMs = new Date(inst.dueDate).getTime();
  if (!Number.isNaN(dueMs) && dueMs < Date.now()) {
    return 'Overdue';
  }
  return 'Upcoming';
}

function publicUser(u: StoredUser) {
  return {
    id: u.id,
    memberId: u.memberId,
    fullName: u.fullName,
    mobile: u.mobile,
    email: u.email,
    address: u.address,
    avatarUrl: u.avatarUrl,
    loanLimit: u.loanLimit,
    joinedAt: u.joinedAt,
    identityVerification: {
      status: u.identityVerification.status,
      fullName: u.identityVerification.fullName,
      nidMasked: u.identityVerification.nidMasked,
      dateOfBirth: u.identityVerification.dateOfBirth,
      presentAddress: u.identityVerification.presentAddress,
      consentAccepted: u.identityVerification.consentAccepted,
      consentAt: u.identityVerification.consentAt,
      submittedAt: u.identityVerification.submittedAt,
      reviewedAt: u.identityVerification.reviewedAt,
      reviewNote: u.identityVerification.reviewNote,
    },
  };
}

function buildLoanResponse(loan: StoredLoan, includeUser = false) {
  const userInstallments = store.installments
    .filter((i) => i.loanId === loan.id)
    .sort((a, b) => a.installmentNumber - b.installmentNumber);
  const nextUnpaid = userInstallments.find((i) => i.status !== 'Paid');
  const owner = includeUser ? store.users.find((u) => u.id === loan.userId) : undefined;

  return {
    ...loan,
    ...(includeUser && owner ? { userName: owner.fullName, userEmail: owner.email } : {}),
    nextInstallmentDate: nextUnpaid ? nextUnpaid.dueDate : null,
  };
}

function computeUserAvailableLimit(user: StoredUser): number {
  const committed = store.loans
    .filter((l) => l.userId === user.id && (l.status === 'Active' || l.status === 'Pending'))
    .reduce((sum, l) => sum + l.principalAmount, 0);
  return Math.max(0, user.loanLimit - committed);
}

function pushNotification(params: {
  userId: string | null;
  type: StoredNotification['type'];
  title: string;
  message: string;
  linkPage?: string;
  relatedId?: string;
}) {
  store.notifications.unshift({
    id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    createdAt: new Date().toISOString(),
    readBy: [],
    linkPage: params.linkPage,
    relatedId: params.relatedId,
  });
  // Keep list bounded
  if (store.notifications.length > 500) {
    store.notifications = store.notifications.slice(0, 500);
  }
}

function pushActivity(params: {
  userId: string;
  title: string;
  description: string;
  category: StoredActivity['category'];
}) {
  store.activities.unshift({
    id: `act-${crypto.randomBytes(6).toString('hex')}`,
    userId: params.userId,
    title: params.title,
    description: params.description,
    createdAt: new Date().toISOString(),
    category: params.category,
  });
  if (store.activities.length > 1000) {
    store.activities = store.activities.slice(0, 1000);
  }
}

function buildUserBootstrap(user: StoredUser) {
  const userLoans = store.loans
    .filter((l) => l.userId === user.id)
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .map((l) => buildLoanResponse(l));

  const userInstallments = store.installments
    .filter((i) => i.userId === user.id)
    .sort((a, b) => {
      if (a.loanId !== b.loanId) return a.loanId.localeCompare(b.loanId);
      return a.installmentNumber - b.installmentNumber;
    })
    .map((i) => ({
      id: i.id,
      loanId: i.loanId,
      userId: i.userId,
      installmentNumber: i.installmentNumber,
      amount: i.amount,
      dueDate: i.dueDate,
      status: getEffectiveInstallmentStatus(i),
      paidAt: i.paidAt,
      paymentId: i.paymentId,
    }));

  const userPayments = store.payments
    .filter((p) => p.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const userNotifications = store.notifications
    .filter((n) => n.userId === user.id || n.userId === null)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 60)
    .map((n) => ({
      id: n.id,
      userId: n.userId,
      type: n.type,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
      read: n.readBy.includes(user.id),
      linkPage: n.linkPage,
      relatedId: n.relatedId,
    }));

  const announcements = userNotifications.filter((n) => n.userId === null).slice(0, 5);
  const unreadNotifications = userNotifications.filter((n) => !n.read).length;

  const userActivities = store.activities
    .filter((a) => a.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20);

  const userTickets = store.tickets
    .filter((t) => t.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const activeLoans = userLoans.filter((l) => l.status === 'Active');
  const activeLoan = activeLoans[0] || null;
  const activeLoanAmount = activeLoans.reduce((s, l) => s + (l.approvedAmount ?? l.principalAmount), 0);
  const remainingAmount = activeLoans.reduce((s, l) => s + l.remainingAmount, 0);
  const totalPaidAmount = userPayments
    .filter((p) => p.status === 'Confirmed')
    .reduce((s, p) => s + p.amount, 0);

  const summary = {
    availableLoanLimit: computeUserAvailableLimit(user),
    totalLoanLimit: user.loanLimit,
    activeLoanAmount,
    totalPaidAmount,
    remainingAmount,
    activeLoan,
    pendingLoanCount: userLoans.filter((l) => l.status === 'Pending').length,
    unreadNotifications,
  };

  return {
    user: publicUser(user),
    settings: store.settings,
    summary,
    loans: userLoans,
    installments: userInstallments,
    payments: userPayments,
    notifications: userNotifications,
    announcements,
    activities: userActivities,
    tickets: userTickets,
  };
}

function buildAdminBootstrap() {
  const users = store.users.map((u) => publicUser(u));
  const loans = store.loans
    .slice()
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .map((l) => buildLoanResponse(l, true));
  const installments = store.installments.map((i) => ({
    id: i.id,
    loanId: i.loanId,
    userId: i.userId,
    installmentNumber: i.installmentNumber,
    amount: i.amount,
    dueDate: i.dueDate,
    status: getEffectiveInstallmentStatus(i),
    paidAt: i.paidAt,
    paymentId: i.paymentId,
  }));
  const payments = store.payments
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((p) => {
      const owner = store.users.find((u) => u.id === p.userId);
      return {
        ...p,
        userName: owner?.fullName || 'Unknown',
      };
    });
  const announcements = store.notifications
    .filter((n) => n.userId === null)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 30)
    .map((n) => ({
      id: n.id,
      userId: null,
      type: n.type,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
      read: true,
      linkPage: n.linkPage,
      relatedId: n.relatedId,
    }));
  const tickets = store.tickets
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((t) => {
      const owner = store.users.find((u) => u.id === t.userId);
      return {
        ...t,
        userName: owner?.fullName || 'Unknown',
        userEmail: owner?.email || '',
      };
    });

  const stats = {
    totalUsers: store.users.length,
    pendingLoans: store.loans.filter((l) => l.status === 'Pending').length,
    activeLoans: store.loans.filter((l) => l.status === 'Active').length,
    completedLoans: store.loans.filter((l) => l.status === 'Completed').length,
    pendingVerifications: store.users.filter((u) => u.identityVerification.status === 'Pending')
      .length,
    pendingPayments: store.payments.filter((p) => p.status === 'Pending').length,
    openTickets: store.tickets.filter((t) => t.status !== 'Resolved').length,
    totalDisbursed: store.loans
      .filter((l) => l.status === 'Active' || l.status === 'Completed')
      .reduce((s, l) => s + (l.approvedAmount ?? l.principalAmount), 0),
    totalCollected: store.payments
      .filter((p) => p.status === 'Confirmed')
      .reduce((s, p) => s + p.amount, 0),
  };

  return {
    settings: store.settings,
    users,
    loans,
    installments,
    payments,
    announcements,
    tickets,
    stats,
  };
}

// SSE client registry for real-time updates
interface SseClient {
  id: string;
  role: 'user' | 'admin';
  userId: string | null;
  res: Response;
}
const sseClients: SseClient[] = [];

function broadcastEvent(target: { role?: 'user' | 'admin' | 'all'; userId?: string | null }) {
  const payload = `data: ${JSON.stringify({ type: 'refresh', ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    if (target.role === 'all') {
      client.res.write(payload);
    } else if (target.role === 'admin' && client.role === 'admin') {
      client.res.write(payload);
    } else if (
      target.role === 'user' &&
      client.role === 'user' &&
      (!target.userId || client.userId === target.userId)
    ) {
      client.res.write(payload);
    }
  }
}

// Cookie helpers
function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') return proto.split(',')[0].trim() === 'https';
  return req.secure;
}

function setSessionCookie(req: Request, res: Response, name: string, token: string) {
  const attrs = [
    `${name}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.append('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response, name: string) {
  const attrs = [`${name}=`, 'HttpOnly', 'Path=/', 'Max-Age=0'];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.append('Set-Cookie', attrs.join('; '));
}

function createSession(role: 'user' | 'admin', userId: string | null): string {
  pruneSessions();
  const token = crypto.randomBytes(32).toString('hex');
  store.sessions.push({
    tokenHash: sha256(token),
    role,
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  });
  saveStore(store);
  return token;
}

function extractToken(req: Request, cookieName: string): { token: string | null; viaCookie: boolean } {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return { token: t, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[cookieName]) {
    return { token: cookies[cookieName], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function verifyCsrfIfCookie(req: Request, viaCookie: boolean): boolean {
  if (!viaCookie) return true;
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  if (req.headers['x-requested-with'] === 'AsthaCredit') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host.split(',')[0].trim()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function findSession(token: string | null, role: 'user' | 'admin'): StoredSession | null {
  if (!token) return null;
  const hash = sha256(token);
  const s = store.sessions.find((x) => x.tokenHash === hash && x.role === role);
  if (!s) return null;
  if (new Date(s.expiresAt).getTime() <= Date.now()) {
    store.sessions = store.sessions.filter((x) => x.tokenHash !== hash);
    saveStore(store);
    return null;
  }
  return s;
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authTokenHash?: string;
}

function requireUser(req: AuthedRequest, res: Response, next: NextFunction) {
  const { token, viaCookie } = extractToken(req, USER_COOKIE);
  if (!verifyCsrfIfCookie(req, viaCookie)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  const session = findSession(token, 'user');
  if (!session || !session.userId) {
    res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন।' });
    return;
  }
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি।' });
    return;
  }
  req.authUser = user;
  req.authTokenHash = session.tokenHash;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const { token, viaCookie } = extractToken(req, ADMIN_COOKIE);
  if (!verifyCsrfIfCookie(req, viaCookie)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  const session = findSession(token, 'admin');
  if (!session) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  req.authTokenHash = session.tokenHash;
  next();
}

// Express App
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public Settings
app.get('/api/public/settings', (_req, res) => {
  res.json({ settings: store.settings });
});

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth routes
app.post('/api/auth/register', (req, res) => {
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const mobile = typeof req.body?.mobile === 'string' ? req.body.mobile.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ error: 'সঠিক পুরো নাম লিখুন (২–৮০ অক্ষর)।' });
    return;
  }
  if (!/^[0-9+\-\s]{7,18}$/.test(mobile)) {
    res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন।' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'সঠিক Gmail / ইমেইল ঠিকানা দিন।' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    return;
  }
  if (store.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'এই ইমেইল দিয়ে ইতোমধ্যে একটি অ্যাকাউন্ট আছে।' });
    return;
  }

  store.counters.member += 1;
  const { salt, hash } = hashPassword(password);
  const now = new Date().toISOString();
  const user: StoredUser = {
    id: `usr-${crypto.randomBytes(6).toString('hex')}`,
    memberId: `AC-${store.counters.member}`,
    fullName,
    mobile,
    email,
    address: address.slice(0, 240),
    avatarUrl: null,
    passwordSalt: salt,
    passwordHash: hash,
    loanLimit: store.settings.defaultLoanLimit,
    joinedAt: now,
    identityVerification: {
      status: 'NotSubmitted',
      fullName: '',
      nidMasked: '',
      nidHash: '',
      dateOfBirth: '',
      presentAddress: '',
      consentAccepted: false,
      consentAt: null,
      submittedAt: null,
      reviewedAt: null,
      reviewNote: '',
    },
  };

  store.users.push(user);
  pushActivity({
    userId: user.id,
    title: 'অ্যাকাউন্ট তৈরি সম্পন্ন',
    description: `সদস্য আইডি ${user.memberId} সফলভাবে নিবন্ধিত হয়েছে।`,
    category: 'account',
  });
  pushNotification({
    userId: user.id,
    type: 'Important Announcement',
    title: 'অ্যাকাউন্ট নিবন্ধন সফল হয়েছে',
    message: `স্বাগতম ${user.fullName}! আপনার প্রাথমিক ঋণ সীমা ৳${user.loanLimit.toLocaleString('en-US')}। আবেদন করার আগে পরিচয় যাচাই সম্পন্ন করুন।`,
    linkPage: 'apply',
  });
  saveStore(store);

  const token = createSession('user', user.id);
  setSessionCookie(req, res, USER_COOKIE, token);
  broadcastEvent({ role: 'admin' });
  res.status(201).json({ token, data: buildUserBootstrap(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
    return;
  }
  const token = createSession('user', user.id);
  setSessionCookie(req, res, USER_COOKIE, token);
  res.json({ token, data: buildUserBootstrap(user) });
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  const { token } = extractToken(req, USER_COOKIE);
  if (token) {
    const hash = sha256(token);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
    saveStore(store);
  }
  clearSessionCookie(req, res, USER_COOKIE);
  res.json({ ok: true });
});

app.get('/api/bootstrap', requireUser, (req: AuthedRequest, res) => {
  res.json(buildUserBootstrap(req.authUser!));
});

// Profile Update
app.put('/api/profile', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : user.fullName;
  const mobile = typeof req.body?.mobile === 'string' ? req.body.mobile.trim() : user.mobile;
  const address = typeof req.body?.address === 'string' ? req.body.address.trim() : user.address;

  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ error: 'সঠিক নাম দিন (২–৮০ অক্ষর)।' });
    return;
  }
  if (!/^[0-9+\-\s]{7,18}$/.test(mobile)) {
    res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন।' });
    return;
  }

  user.fullName = fullName;
  user.mobile = mobile;
  user.address = address.slice(0, 240);

  if (req.body && 'avatarUrl' in req.body) {
    if (req.body.avatarUrl === null || req.body.avatarUrl === '') {
      user.avatarUrl = null;
    } else {
      const safeAvatar = sanitizeAvatarDataUrl(req.body.avatarUrl);
      if (!safeAvatar) {
        res.status(400).json({ error: 'অবৈধ প্রোফাইল ছবি। PNG/JPG/WEBP এবং সর্বোচ্চ ২৫০KB দিন।' });
        return;
      }
      user.avatarUrl = safeAvatar;
    }
  }

  pushActivity({
    userId: user.id,
    title: 'প্রোফাইল তথ্য আপডেট',
    description: 'ব্যক্তিগত তথ্য সফলভাবে সংরক্ষণ করা হয়েছে।',
    category: 'account',
  });
  saveStore(store);
  broadcastEvent({ role: 'admin' });
  res.json({ user: publicUser(user) });
});

app.post('/api/auth/change-password', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
    res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
    return;
  }
  if (newPassword.length < 6) {
    res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    return;
  }
  const { salt, hash } = hashPassword(newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  pushActivity({
    userId: user.id,
    title: 'পাসওয়ার্ড পরিবর্তন',
    description: 'অ্যাকাউন্টের পাসওয়ার্ড নিরাপদভাবে হালনাগাদ করা হয়েছে।',
    category: 'account',
  });
  saveStore(store);
  res.json({ ok: true });
});

// Identity Verification
app.post('/api/identity-verification', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const nidNumber = typeof req.body?.nidNumber === 'string' ? req.body.nidNumber.replace(/\D/g, '') : '';
  const dateOfBirth = typeof req.body?.dateOfBirth === 'string' ? req.body.dateOfBirth.trim() : '';
  const presentAddress =
    typeof req.body?.presentAddress === 'string' ? req.body.presentAddress.trim() : '';
  const consentAccepted = req.body?.consentAccepted === true;

  if (!consentAccepted) {
    res.status(400).json({ error: 'তথ্য যাচাইয়ের জন্য আপনার সম্মতি প্রদান করা বাধ্যতামূলক।' });
    return;
  }
  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ error: 'NID অনুযায়ী সঠিক পুরো নাম দিন।' });
    return;
  }
  if (![10, 13, 17].includes(nidNumber.length)) {
    res.status(400).json({ error: 'সঠিক NID নম্বর দিন (১০, ১৩ অথবা ১৭ সংখ্যা)।' });
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    res.status(400).json({ error: 'সঠিক জন্ম তারিখ নির্বাচন করুন।' });
    return;
  }
  if (presentAddress.length < 5) {
    res.status(400).json({ error: 'বর্তমান ঠিকানা সঠিকভাবে লিখুন।' });
    return;
  }

  const now = new Date().toISOString();
  const nidHash = sha256(nidNumber);
  const duplicate = store.users.find(
    (u) =>
      u.id !== user.id &&
      u.identityVerification.nidHash === nidHash &&
      u.identityVerification.status === 'Verified'
  );
  if (duplicate) {
    res.status(409).json({ error: 'এই NID নম্বরটি ইতোমধ্যে অন্য একটি যাচাইকৃত অ্যাকাউন্টে ব্যবহৃত।' });
    return;
  }

  user.identityVerification = {
    status: 'Pending',
    fullName,
    nidMasked: maskNid(nidNumber),
    nidHash,
    dateOfBirth,
    presentAddress: presentAddress.slice(0, 240),
    consentAccepted: true,
    consentAt: now,
    submittedAt: now,
    reviewedAt: null,
    reviewNote: '',
  };

  pushNotification({
    userId: user.id,
    type: 'Identity Verification',
    title: 'পরিচয় যাচাইয়ের আবেদন গৃহীত',
    message: 'আপনার NID তথ্য নিরাপদভাবে জমা হয়েছে এবং Admin যাচাইয়ের জন্য Pending অবস্থায় আছে।',
    linkPage: 'profile',
  });
  pushActivity({
    userId: user.id,
    title: 'পরিচয় যাচাই জমা দেওয়া হয়েছে',
    description: `NID ${maskNid(nidNumber)} — যাচাইয়ের অপেক্ষায়।`,
    category: 'verification',
  });
  saveStore(store);
  broadcastEvent({ role: 'admin' });
  broadcastEvent({ role: 'user', userId: user.id });
  res.json({ data: buildUserBootstrap(user) });
});

// Loan Application (authoritative server-side calculation)
app.post('/api/loans/apply', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const amount = Number(req.body?.amount);
  const tenureDays = Number(req.body?.tenureDays);
  const installmentCount = Number(req.body?.installmentCount);
  const purpose = typeof req.body?.purpose === 'string' ? req.body.purpose.trim().slice(0, 200) : '';
  const consentAccepted = req.body?.consentAccepted === true;

  if (!consentAccepted) {
    res.status(400).json({ error: 'ঋণের শর্তাবলি ও হিসাব মেনে নিয়ে সম্মতি দিন।' });
    return;
  }
  if (!Number.isFinite(amount) || amount < store.settings.minLoanAmount) {
    res.status(400).json({
      error: `সর্বনিম্ন ঋণের পরিমাণ ৳${store.settings.minLoanAmount.toLocaleString('en-US')}।`,
    });
    return;
  }

  const availableLimit = computeUserAvailableLimit(user);
  if (amount > availableLimit || amount > store.settings.maxLoanAmount) {
    res.status(400).json({
      error: `আপনার বর্তমান প্রাপ্য সীমা ৳${Math.min(availableLimit, store.settings.maxLoanAmount).toLocaleString('en-US')}।`,
    });
    return;
  }
  if (!store.settings.allowedTenures.includes(tenureDays)) {
    res.status(400).json({ error: 'অবৈধ পরিশোধ সময়সীমা নির্বাচন করা হয়েছে।' });
    return;
  }
  if (!store.settings.allowedInstallments.includes(installmentCount)) {
    res.status(400).json({ error: 'অবৈধ কিস্তির সংখ্যা নির্বাচন করা হয়েছে।' });
    return;
  }

  const calc = calculateLoanBreakdown(
    amount,
    tenureDays,
    installmentCount,
    store.settings.serviceChargePercent
  );

  store.counters.loan += 1;
  const year = new Date().getFullYear();
  const loanId = `LN-${year}-${store.counters.loan}`;
  const now = new Date().toISOString();

  const loan: StoredLoan = {
    id: loanId,
    userId: user.id,
    principalAmount: calc.principalAmount,
    approvedAmount: null,
    serviceChargePercent: calc.serviceChargePercent,
    serviceChargeAmount: calc.serviceChargeAmount,
    totalPayable: calc.totalPayable,
    paidAmount: 0,
    remainingAmount: calc.totalPayable,
    tenureDays: calc.tenureDays,
    installmentCount: calc.installmentCount,
    installmentAmount: calc.installmentAmount,
    status: 'Pending',
    purpose: purpose || 'Personal Requirement',
    appliedAt: now,
    approvedAt: null,
    rejectedAt: null,
    completedAt: null,
    rejectionReason: '',
    dueDate: null,
    consentAccepted: true,
  };

  store.loans.unshift(loan);
  pushNotification({
    userId: user.id,
    type: 'Loan Application Received',
    title: `ঋণের আবেদন গৃহীত (${loanId})`,
    message: `৳${loan.principalAmount.toLocaleString('en-US')} টাকার আবেদন জমা হয়েছে (${loan.installmentCount} কিস্তি)। পর্যালোচনার পর আপনাকে জানানো হবে।`,
    linkPage: 'myloan',
    relatedId: loanId,
  });
  pushActivity({
    userId: user.id,
    title: `নতুন ঋণের আবেদন ${loanId}`,
    description: `৳${loan.principalAmount.toLocaleString('en-US')} · ${loan.tenureDays} দিন · ${loan.installmentCount} কিস্তি (Pending)`,
    category: 'loan',
  });
  saveStore(store);
  broadcastEvent({ role: 'admin' });
  broadcastEvent({ role: 'user', userId: user.id });

  res.status(201).json({ loan: buildLoanResponse(loan), data: buildUserBootstrap(user) });
});

// Submit Payment (pending admin verification for secure financial control)
app.post('/api/payments', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const loanId = typeof req.body?.loanId === 'string' ? req.body.loanId.trim() : '';
  const installmentId =
    typeof req.body?.installmentId === 'string' ? req.body.installmentId.trim() : null;
  const method = req.body?.method as PaymentMethod;
  const transactionRef =
    typeof req.body?.transactionRef === 'string' ? req.body.transactionRef.trim().toUpperCase() : '';
  const amount = Math.round(Number(req.body?.amount));
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

  const validMethods: PaymentMethod[] = ['bKash', 'Nagad', 'Rocket', 'Bank Transfer'];
  if (!validMethods.includes(method)) {
    res.status(400).json({ error: 'সঠিক পেমেন্ট মেথড নির্বাচন করুন।' });
    return;
  }
  if (transactionRef.length < 4 || transactionRef.length > 48) {
    res.status(400).json({ error: 'সঠিক Transaction ID / Reference দিন।' });
    return;
  }
  const loan = store.loans.find((l) => l.id === loanId && l.userId === user.id);
  if (!loan || loan.status !== 'Active') {
    res.status(404).json({ error: 'সক্রিয় ঋণ পাওয়া যায়নি।' });
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > loan.remainingAmount) {
    res.status(400).json({
      error: `সঠিক পরিমাণ দিন (সর্বোচ্চ ৳${loan.remainingAmount.toLocaleString('en-US')})।`,
    });
    return;
  }

  let linkedInstallment: StoredInstallment | undefined;
  if (installmentId) {
    linkedInstallment = store.installments.find(
      (i) => i.id === installmentId && i.loanId === loan.id && i.userId === user.id
    );
    if (!linkedInstallment) {
      res.status(404).json({ error: 'কিস্তি পাওয়া যায়নি।' });
      return;
    }
    if (linkedInstallment.status === 'Paid') {
      res.status(400).json({ error: 'এই কিস্তি ইতোমধ্যে পরিশোধ হয়েছে।' });
      return;
    }
  }

  if (store.payments.some((p) => p.transactionRef === transactionRef && p.status !== 'Rejected')) {
    res.status(409).json({ error: 'এই Transaction Reference ইতোমধ্যে জমা দেওয়া হয়েছে।' });
    return;
  }

  store.counters.payment += 1;
  const payment: StoredPayment = {
    id: `TXN-${new Date().getFullYear()}-${store.counters.payment}`,
    transactionRef,
    loanId: loan.id,
    installmentId: linkedInstallment ? linkedInstallment.id : null,
    installmentNumber: linkedInstallment ? linkedInstallment.installmentNumber : null,
    userId: user.id,
    amount,
    method,
    status: 'Pending',
    note,
    adminNote: '',
    createdAt: new Date().toISOString(),
    verifiedAt: null,
  };

  store.payments.unshift(payment);
  pushActivity({
    userId: user.id,
    title: `পেমেন্ট জমা (${payment.id})`,
    description: `${method} · ৳${amount.toLocaleString('en-US')} — যাচাইয়ের অপেক্ষায়`,
    category: 'payment',
  });
  saveStore(store);
  broadcastEvent({ role: 'admin' });
  broadcastEvent({ role: 'user', userId: user.id });

  res.status(201).json({ payment, data: buildUserBootstrap(user) });
});

// Mark notification read
app.post('/api/notifications/read', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const id = typeof req.body?.id === 'string' ? req.body.id : null;
  if (id === 'all') {
    for (const n of store.notifications) {
      if ((n.userId === user.id || n.userId === null) && !n.readBy.includes(user.id)) {
        n.readBy.push(user.id);
      }
    }
  } else if (id) {
    const n = store.notifications.find((x) => x.id === id && (x.userId === user.id || x.userId === null));
    if (n && !n.readBy.includes(user.id)) {
      n.readBy.push(user.id);
    }
  }
  saveStore(store);
  res.json({ data: buildUserBootstrap(user) });
});

// Support Tickets
app.post('/api/tickets', requireUser, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : 'General';
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (subject.length < 3 || subject.length > 120) {
    res.status(400).json({ error: 'সঠিক বিষয় লিখুন (৩–১২০ অক্ষর)।' });
    return;
  }
  if (message.length < 10 || message.length > 1000) {
    res.status(400).json({ error: 'বিস্তারিত বার্তা লিখুন (১০–১০০০ অক্ষর)।' });
    return;
  }

  store.counters.ticket += 1;
  const now = new Date().toISOString();
  const ticket: StoredTicket = {
    id: `SUP-${store.counters.ticket}`,
    userId: user.id,
    category,
    subject,
    message,
    status: 'Open',
    adminReply: '',
    createdAt: now,
    updatedAt: now,
  };

  store.tickets.unshift(ticket);
  pushActivity({
    userId: user.id,
    title: `সাপোর্ট অভিযোগ জমা (${ticket.id})`,
    description: subject,
    category: 'support',
  });
  saveStore(store);
  broadcastEvent({ role: 'admin' });
  broadcastEvent({ role: 'user', userId: user.id });

  res.status(201).json({ ticket, data: buildUserBootstrap(user) });
});

// Real-time SSE endpoint (User & Admin scoped)
app.get('/api/events', (req: Request, res: Response) => {
  const requestedScope = req.query.scope === 'admin' ? 'admin' : 'user';
  let role: 'user' | 'admin' = 'user';
  let userId: string | null = null;

  if (requestedScope === 'admin') {
    const { token } = extractToken(req, ADMIN_COOKIE);
    const s = findSession(token, 'admin');
    if (!s) {
      res.status(401).end();
      return;
    }
    role = 'admin';
  } else {
    const { token } = extractToken(req, USER_COOKIE);
    const s = findSession(token, 'user');
    if (!s || !s.userId) {
      res.status(401).end();
      return;
    }
    role = 'user';
    userId = s.userId;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

  const client: SseClient = {
    id: crypto.randomBytes(6).toString('hex'),
    role,
    userId,
    res,
  };
  sseClients.push(client);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    const idx = sseClients.findIndex((c) => c.id === client.id);
    if (idx !== -1) sseClients.splice(idx, 1);
  });
});

// Admin Authentication & First-Run Setup
app.get('/api/admin/status', (_req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  res.json({
    envConfigured: envPasscode.length > 0,
    claimed: Boolean(store.adminAuth),
    needsSetup: envPasscode.length === 0 && !store.adminAuth,
  });
});

app.post('/api/admin/setup', (req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0 || store.adminAuth) {
    res.status(403).json({ error: 'Admin password is already configured.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }
  const { salt, hash } = hashPassword(password);
  store.adminAuth = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  saveStore(store);

  const token = createSession('admin', null);
  setSessionCookie(req, res, ADMIN_COOKIE, token);
  res.status(201).json({ token, data: buildAdminBootstrap() });
});

app.post('/api/admin/login', (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

  let valid = false;
  if (envPasscode.length > 0) {
    valid = safeStringCompare(password, envPasscode);
  } else if (store.adminAuth) {
    valid = verifyPassword(password, store.adminAuth.salt, store.adminAuth.hash);
  } else {
    res.status(400).json({ error: 'Please complete first-run Admin setup first.' });
    return;
  }

  if (!valid) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }

  const token = createSession('admin', null);
  setSessionCookie(req, res, ADMIN_COOKIE, token);
  res.json({ token, data: buildAdminBootstrap() });
});

app.post('/api/admin/logout', (req, res) => {
  const { token } = extractToken(req, ADMIN_COOKIE);
  if (token) {
    const hash = sha256(token);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
    saveStore(store);
  }
  clearSessionCookie(req, res, ADMIN_COOKIE);
  res.json({ ok: true });
});

app.get('/api/admin/bootstrap', requireAdmin, (_req, res) => {
  res.json(buildAdminBootstrap());
});

// Admin: Approve / Reject Loan
app.post('/api/admin/loans/:id/decision', requireAdmin, (req, res) => {
  const loan = store.loans.find((l) => l.id === req.params.id);
  if (!loan) {
    res.status(404).json({ error: 'Loan not found.' });
    return;
  }
  if (loan.status !== 'Pending') {
    res.status(400).json({ error: 'Only pending loans can be reviewed.' });
    return;
  }
  const decision = req.body?.decision === 'approve' ? 'approve' : 'reject';
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : '';
  const approvedAmountRaw = Number(req.body?.approvedAmount);
  const now = new Date();
  const nowIso = now.toISOString();

  if (decision === 'approve') {
    const approvedAmount =
      Number.isFinite(approvedAmountRaw) && approvedAmountRaw > 0
        ? Math.min(Math.round(approvedAmountRaw), loan.principalAmount)
        : loan.principalAmount;
    const calc = calculateLoanBreakdown(
      approvedAmount,
      loan.tenureDays,
      loan.installmentCount,
      store.settings.serviceChargePercent
    );

    loan.status = 'Active';
    loan.approvedAmount = approvedAmount;
    loan.serviceChargePercent = calc.serviceChargePercent;
    loan.serviceChargeAmount = calc.serviceChargeAmount;
    loan.totalPayable = calc.totalPayable;
    loan.remainingAmount = calc.totalPayable;
    loan.installmentAmount = calc.installmentAmount;
    loan.approvedAt = nowIso;
    loan.dueDate = new Date(now.getTime() + loan.tenureDays * 86400000).toISOString();

    // Generate installment schedule cleanly with exact remainder on final installment
    const intervalDays = loan.tenureDays / loan.installmentCount;
    let allocated = 0;
    for (let i = 1; i <= loan.installmentCount; i++) {
      const amount =
        i === loan.installmentCount
          ? Math.max(0, calc.totalPayable - allocated)
          : Math.min(calc.installmentAmount, Math.max(0, calc.totalPayable - allocated));
      allocated += amount;
      const due = new Date(now.getTime() + Math.round(intervalDays * i) * 86400000);
      store.installments.push({
        id: `inst-${loan.id}-${i}`,
        loanId: loan.id,
        userId: loan.userId,
        installmentNumber: i,
        amount,
        dueDate: due.toISOString(),
        status: 'Unpaid',
        paidAt: null,
        paymentId: null,
      });
    }

    pushNotification({
      userId: loan.userId,
      type: 'Application Approved',
      title: `ঋণ অনুমোদিত হয়েছে (${loan.id})`,
      message: `অভিনন্দন! আপনার ৳${approvedAmount.toLocaleString('en-US')} টাকার ঋণ অনুমোদিত হয়েছে এবং ${loan.installmentCount}টি কিস্তির সময়সূচি তৈরি করা হয়েছে।`,
      linkPage: 'myloan',
      relatedId: loan.id,
    });
    pushActivity({
      userId: loan.userId,
      title: `ঋণ অনুমোদিত (${loan.id})`,
      description: `অনুমোদিত অর্থ ৳${approvedAmount.toLocaleString('en-US')} · কিস্তির তালিকা সক্রিয়।`,
      category: 'loan',
    });
  } else {
    loan.status = 'Rejected';
    loan.rejectedAt = nowIso;
    loan.rejectionReason = reason || 'বর্তমান যাচাই নীতিমালা অনুযায়ী আবেদনটি অনুমোদন করা সম্ভব হয়নি।';
    pushNotification({
      userId: loan.userId,
      type: 'Application Rejected',
      title: `ঋণের আবেদন বাতিল (${loan.id})`,
      message: `দুঃখিত, আপনার আবেদনটি অনুমোদিত হয়নি। কারণ: ${loan.rejectionReason}`,
      linkPage: 'myloan',
      relatedId: loan.id,
    });
    pushActivity({
      userId: loan.userId,
      title: `ঋণের আবেদন বাতিল (${loan.id})`,
      description: loan.rejectionReason,
      category: 'loan',
    });
  }

  saveStore(store);
  broadcastEvent({ role: 'user', userId: loan.userId });
  res.json(buildAdminBootstrap());
});

// Admin: Verify / Reject Identity
app.post('/api/admin/users/:id/verification', requireAdmin, (req, res) => {
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const decision = req.body?.decision === 'verify' ? 'Verified' : 'Rejected';
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : '';
  user.identityVerification.status = decision;
  user.identityVerification.reviewedAt = new Date().toISOString();
  user.identityVerification.reviewNote = note;

  pushNotification({
    userId: user.id,
    type: 'Identity Verification',
    title:
      decision === 'Verified' ? 'পরিচয় যাচাই সম্পন্ন (Verified)' : 'পরিচয় যাচাই প্রত্যাখ্যাত (Rejected)',
    message:
      decision === 'Verified'
        ? 'আপনার পরিচয় সফলভাবে যাচাই হয়েছে। এখন আপনি ঋণের আবেদন করতে পারবেন।'
        : `আপনার পরিচয় তথ্য যাচাই হয়নি। কারণ: ${note || 'তথ্য অস্পষ্ট বা অসম্পূর্ণ।'} পুনরায় জমা দিন।`,
    linkPage: 'profile',
  });
  pushActivity({
    userId: user.id,
    title: `পরিচয় যাচাই: ${decision}`,
    description: note || (decision === 'Verified' ? 'NID সফলভাবে অনুমোদিত।' : 'পুনরায় জমা দিন।'),
    category: 'verification',
  });

  saveStore(store);
  broadcastEvent({ role: 'user', userId: user.id });
  res.json(buildAdminBootstrap());
});

// Admin: Confirm / Reject Payment
app.post('/api/admin/payments/:id/verify', requireAdmin, (req, res) => {
  const payment = store.payments.find((p) => p.id === req.params.id);
  if (!payment) {
    res.status(404).json({ error: 'Payment not found.' });
    return;
  }
  if (payment.status !== 'Pending') {
    res.status(400).json({ error: 'Payment already reviewed.' });
    return;
  }
  const decision = req.body?.decision === 'confirm' ? 'Confirmed' : 'Rejected';
  const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 240) : '';
  const loan = store.loans.find((l) => l.id === payment.loanId);
  const nowIso = new Date().toISOString();

  payment.status = decision;
  payment.adminNote = adminNote;
  payment.verifiedAt = nowIso;

  if (decision === 'Confirmed' && loan) {
    // Recompute loan totals authoritatively from all Confirmed payments
    const totalConfirmed = store.payments
      .filter((p) => p.loanId === loan.id && p.status === 'Confirmed')
      .reduce((s, p) => s + p.amount, 0);

    loan.paidAmount = Math.min(loan.totalPayable, totalConfirmed);
    loan.remainingAmount = Math.max(0, loan.totalPayable - loan.paidAmount);

    if (payment.installmentId) {
      const inst = store.installments.find((i) => i.id === payment.installmentId);
      if (inst) {
        inst.status = 'Paid';
        inst.paidAt = nowIso;
        inst.paymentId = payment.id;
      }
    } else {
      // Automatically mark earliest unpaid installments covered by cumulative paid amount
      const loanInsts = store.installments
        .filter((i) => i.loanId === loan.id)
        .sort((a, b) => a.installmentNumber - b.installmentNumber);
      let remainingCoverage = loan.paidAmount;
      for (const inst of loanInsts) {
        if (remainingCoverage >= inst.amount && inst.amount > 0) {
          remainingCoverage -= inst.amount;
          if (inst.status !== 'Paid') {
            inst.status = 'Paid';
            inst.paidAt = nowIso;
            inst.paymentId = payment.id;
          }
        }
      }
    }

    if (loan.remainingAmount === 0) {
      loan.status = 'Completed';
      loan.completedAt = nowIso;
      for (const inst of store.installments.filter((i) => i.loanId === loan.id)) {
        inst.status = 'Paid';
        if (!inst.paidAt) inst.paidAt = nowIso;
      }
    }

    pushNotification({
      userId: payment.userId,
      type: 'Payment Confirmed',
      title: `পেমেন্ট নিশ্চিত হয়েছে (${payment.id})`,
      message: `৳${payment.amount.toLocaleString('en-US')} টাকার পেমেন্ট যাচাই সম্পন্ন। বাকি পরিমাণ ৳${loan.remainingAmount.toLocaleString('en-US')}।`,
      linkPage: 'history',
      relatedId: payment.id,
    });
    pushActivity({
      userId: payment.userId,
      title: `পেমেন্ট নিশ্চিত (${payment.id})`,
      description: `৳${payment.amount.toLocaleString('en-US')} · ঋণ ${loan.id} বাকি ৳${loan.remainingAmount.toLocaleString('en-US')}`,
      category: 'payment',
    });
  } else if (decision === 'Rejected') {
    pushNotification({
      userId: payment.userId,
      type: 'Payment Rejected',
      title: `পেমেন্ট যাচাই হয়নি (${payment.id})`,
      message: `Transaction ${payment.transactionRef} যাচাই করা যায়নি। কারণ: ${adminNote || 'রেফারেন্স মেলেনি।'}`,
      linkPage: 'history',
      relatedId: payment.id,
    });
  }

  saveStore(store);
  broadcastEvent({ role: 'user', userId: payment.userId });
  res.json(buildAdminBootstrap());
});

// Admin: Send Announcement or Targeted Notification
app.post('/api/admin/notifications', requireAdmin, (req, res) => {
  const userId = typeof req.body?.userId === 'string' && req.body.userId.trim() ? req.body.userId.trim() : null;
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const typeRaw = req.body?.type as StoredNotification['type'];
  const allowedTypes: StoredNotification['type'][] = [
    'Important Announcement',
    'Installment Reminder',
    'Loan Application Received',
    'Application Approved',
    'Application Rejected',
    'Payment Confirmed',
  ];
  const type = allowedTypes.includes(typeRaw) ? typeRaw : 'Important Announcement';

  if (title.length < 3 || message.length < 5) {
    res.status(400).json({ error: 'Title and message are required.' });
    return;
  }

  pushNotification({ userId, type, title, message, linkPage: 'notifications' });
  saveStore(store);
  broadcastEvent({ role: 'user', userId });
  res.status(201).json(buildAdminBootstrap());
});

// Admin: Reply / Update Support Ticket
app.post('/api/admin/tickets/:id', requireAdmin, (req, res) => {
  const ticket = store.tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Ticket not found.' });
    return;
  }
  const status = (['Open', 'In Progress', 'Resolved'] as TicketStatus[]).includes(req.body?.status)
    ? (req.body.status as TicketStatus)
    : ticket.status;
  const adminReply = typeof req.body?.adminReply === 'string' ? req.body.adminReply.trim().slice(0, 1000) : ticket.adminReply;

  ticket.status = status;
  ticket.adminReply = adminReply;
  ticket.updatedAt = new Date().toISOString();

  pushNotification({
    userId: ticket.userId,
    type: 'Important Announcement',
    title: `সাপোর্ট আপডেট (${ticket.id})`,
    message: `অবস্থা: ${status}${adminReply ? ` — ${adminReply}` : ''}`,
    linkPage: 'support',
    relatedId: ticket.id,
  });

  saveStore(store);
  broadcastEvent({ role: 'user', userId: ticket.userId });
  res.json(buildAdminBootstrap());
});

// Admin: Update Settings
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  const minLoan = Number(b.minLoanAmount);
  const maxLoan = Number(b.maxLoanAmount);
  const defaultLimit = Number(b.defaultLoanLimit);
  const rate = Number(b.serviceChargePercent);

  if (Number.isFinite(minLoan) && minLoan >= 1000) store.settings.minLoanAmount = Math.round(minLoan);
  if (Number.isFinite(maxLoan) && maxLoan >= store.settings.minLoanAmount)
    store.settings.maxLoanAmount = Math.round(maxLoan);
  if (Number.isFinite(defaultLimit) && defaultLimit >= store.settings.minLoanAmount)
    store.settings.defaultLoanLimit = Math.round(defaultLimit);
  if (Number.isFinite(rate) && rate >= 0 && rate <= 50)
    store.settings.serviceChargePercent = Number(rate.toFixed(2));
  if (typeof b.requireIdentityVerification === 'boolean')
    store.settings.requireIdentityVerification = b.requireIdentityVerification;
  if (typeof b.supportPhone === 'string') store.settings.supportPhone = b.supportPhone.trim().slice(0, 60);
  if (typeof b.supportEmail === 'string') store.settings.supportEmail = b.supportEmail.trim().slice(0, 100);
  if (typeof b.supportHours === 'string') store.settings.supportHours = b.supportHours.trim().slice(0, 120);
  if (typeof b.supportAddress === 'string') store.settings.supportAddress = b.supportAddress.trim().slice(0, 200);
  store.settings.updatedAt = new Date().toISOString();

  saveStore(store);
  broadcastEvent({ role: 'all' });
  res.json(buildAdminBootstrap());
});

// Admin: Update User Loan Limit
app.put('/api/admin/users/:id/limit', requireAdmin, (req, res) => {
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const loanLimit = Math.round(Number(req.body?.loanLimit));
  if (!Number.isFinite(loanLimit) || loanLimit < 0 || loanLimit > 5000000) {
    res.status(400).json({ error: 'Invalid loan limit.' });
    return;
  }
  user.loanLimit = loanLimit;
  pushNotification({
    userId: user.id,
    type: 'Important Announcement',
    title: 'ঋণ সীমা আপডেট হয়েছে',
    message: `আপনার নতুন সর্বোচ্চ ঋণ সীমা ৳${loanLimit.toLocaleString('en-US')}।`,
    linkPage: 'home',
  });
  saveStore(store);
  broadcastEvent({ role: 'user', userId: user.id });
  res.json(buildAdminBootstrap());
});

// Unknown API routes -> 404 JSON
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Astha Credit server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});

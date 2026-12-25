import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  LogOut,
  Settings,
  Shield,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { apiRequest, setAdminToken } from '../lib/api';
import { formatBDT, formatDate, formatDateTime } from '../lib/format';
import { AdminBootstrapData } from '../types';
import { Logo } from './Logo';
import { StatusLabel } from './StatusLabel';

interface AdminPanelProps {
  onExit: () => void;
}

type AdminTab = 'loans' | 'kyc' | 'payments' | 'notices' | 'tickets' | 'settings';

export function AdminPanel({ onExit }: AdminPanelProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [data, setData] = useState<AdminBootstrapData | null>(null);
  const [tab, setTab] = useState<AdminTab>('loans');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeType, setNoticeType] = useState('Important Announcement');
  const [noticeUserId, setNoticeUserId] = useState('');
  const [toast, setToast] = useState('');

  const [settingsDraft, setSettingsDraft] = useState({
    defaultLoanLimit: 100000,
    minLoanAmount: 5000,
    maxLoanAmount: 100000,
    serviceChargePercent: 4.5,
    requireIdentityVerification: true,
    supportPhone: '',
    supportEmail: '',
    supportHours: '',
  });

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  const syncSettingsDraft = useCallback((d: AdminBootstrapData) => {
    setSettingsDraft({
      defaultLoanLimit: d.settings.defaultLoanLimit,
      minLoanAmount: d.settings.minLoanAmount,
      maxLoanAmount: d.settings.maxLoanAmount,
      serviceChargePercent: d.settings.serviceChargePercent,
      requireIdentityVerification: d.settings.requireIdentityVerification,
      supportPhone: d.settings.supportPhone,
      supportEmail: d.settings.supportEmail,
      supportHours: d.settings.supportHours,
    });
  }, []);

  const loadAdmin = useCallback(async () => {
    try {
      const d = await apiRequest<AdminBootstrapData>('/api/admin/bootstrap', {}, 'admin');
      setData(d);
      syncSettingsDraft(d);
      return true;
    } catch {
      return false;
    }
  }, [syncSettingsDraft]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const st = await apiRequest<{ needsSetup: boolean }>('/api/admin/status', {}, 'public');
        if (!mounted) return;
        setNeedsSetup(st.needsSetup);
        if (!st.needsSetup) {
          await loadAdmin();
        }
      } finally {
        if (mounted) setStatusLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadAdmin]);

  // Real-time SSE updates while logged into Admin
  useEffect(() => {
    if (!data) return;
    const es = new EventSource('/api/events?scope=admin', { withCredentials: true });
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.type === 'refresh') {
          loadAdmin();
        }
      } catch {
        // Ignore keepalive
      }
    };
    return () => es.close();
  }, [Boolean(data), loadAdmin]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (needsSetup && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await apiRequest<{ token: string; data: AdminBootstrapData }>(
        endpoint,
        { method: 'POST', body: JSON.stringify({ password }) },
        'public'
      );
      setAdminToken(res.token);
      setData(res.data);
      setNeedsSetup(false);
      syncSettingsDraft(res.data);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiRequest('/api/admin/logout', { method: 'POST' }, 'admin').catch(() => null);
    setAdminToken(null);
    setData(null);
  }

  async function handleLoanDecision(loanId: string, decision: 'approve' | 'reject') {
    const reason = decision === 'reject' ? 'আবেদন তথ্য নীতিমালা অনুযায়ী পূর্ণ নয়।' : '';
    const d = await apiRequest<AdminBootstrapData>(
      `/api/admin/loans/${loanId}/decision`,
      { method: 'POST', body: JSON.stringify({ decision, reason }) },
      'admin'
    );
    setData(d);
    flash(decision === 'approve' ? `Loan ${loanId} approved & installments generated.` : `Loan ${loanId} rejected.`);
  }

  async function handleKycDecision(userId: string, decision: 'verify' | 'reject') {
    const note = decision === 'reject' ? 'NID তথ্য অস্পষ্ট বা অমিল।' : 'সফলভাবে যাচাইকৃত।';
    const d = await apiRequest<AdminBootstrapData>(
      `/api/admin/users/${userId}/verification`,
      { method: 'POST', body: JSON.stringify({ decision, note }) },
      'admin'
    );
    setData(d);
    flash(`Identity status updated to ${decision === 'verify' ? 'Verified' : 'Rejected'}.`);
  }

  async function handlePaymentDecision(paymentId: string, decision: 'confirm' | 'reject') {
    const adminNote =
      decision === 'confirm' ? 'পেমেন্ট যাচাই সম্পন্ন ও কিস্তি আপডেট।' : 'ট্রানজেকশন রেফারেন্স পাওয়া যায়নি।';
    const d = await apiRequest<AdminBootstrapData>(
      `/api/admin/payments/${paymentId}/verify`,
      { method: 'POST', body: JSON.stringify({ decision, adminNote }) },
      'admin'
    );
    setData(d);
    flash(decision === 'confirm' ? `Payment ${paymentId} confirmed.` : `Payment ${paymentId} rejected.`);
  }

  async function handleSendNotice(e: FormEvent) {
    e.preventDefault();
    const d = await apiRequest<AdminBootstrapData>(
      '/api/admin/notifications',
      {
        method: 'POST',
        body: JSON.stringify({
          userId: noticeUserId || null,
          type: noticeType,
          title: noticeTitle,
          message: noticeMessage,
        }),
      },
      'admin'
    );
    setData(d);
    setNoticeTitle('');
    setNoticeMessage('');
    flash('Notice sent and pushed live to users.');
  }

  async function handleTicketReply(ticketId: string, status: string, reply: string) {
    const d = await apiRequest<AdminBootstrapData>(
      `/api/admin/tickets/${ticketId}`,
      { method: 'POST', body: JSON.stringify({ status, adminReply: reply }) },
      'admin'
    );
    setData(d);
    flash(`Ticket ${ticketId} updated.`);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    const d = await apiRequest<AdminBootstrapData>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(settingsDraft) },
      'admin'
    );
    setData(d);
    syncSettingsDraft(d);
    flash('Settings saved and synced to User Panel.');
  }

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Loading Admin Panel...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-[0_12px_36px_rgba(16,43,80,0.08)]">
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <div>
              <h1 className="text-lg font-bold text-[#102B50]">Astha Credit Admin</h1>
              <p className="text-xs text-slate-500">
                {needsSetup ? 'First-run Admin Setup' : 'Protected Management Console'}
              </p>
            </div>
          </div>

          {needsSetup && (
            <p className="mt-4 rounded-xl bg-blue-50 p-3 text-xs leading-relaxed text-[#102B50]">
              No admin passcode is configured yet. Create your Admin password (minimum 8 characters) to claim ownership of this Admin Panel. This setup locks permanently once submitted.
            </p>
          )}

          {authError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Admin Password
              </label>
              <input
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'At least 8 characters' : 'Enter admin password'}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-[#102B50] focus:outline-none"
              />
            </div>

            {needsSetup && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-[#102B50] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="h-11 w-full rounded-xl bg-[#102B50] text-sm font-semibold text-white hover:bg-[#183D6F] disabled:opacity-50 cursor-pointer"
            >
              {authSubmitting
                ? 'Please wait...'
                : needsSetup
                  ? 'Set Admin Password & Enter'
                  : 'Login to Admin Panel'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#102B50] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to User Panel</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo size={32} />
            <span className="text-base font-bold text-[#102B50] whitespace-nowrap">
              Admin Panel
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              User Panel
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {toast}
          </div>
        )}

        {/* Overview KPIs */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Pending Loans</p>
            <p className="mt-1 text-2xl font-bold text-[#102B50] tabular-nums">
              {data.stats.pendingLoans}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Pending Payments</p>
            <p className="mt-1 text-2xl font-bold text-[#16A36A] tabular-nums">
              {data.stats.pendingPayments}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Pending NID KYC</p>
            <p className="mt-1 text-2xl font-bold text-[#102B50] tabular-nums">
              {data.stats.pendingVerifications}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Open Complaints</p>
            <p className="mt-1 text-2xl font-bold text-[#102B50] tabular-nums">
              {data.stats.openTickets}
            </p>
          </div>
        </section>

        {/* Tab Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-200/70 p-1">
          {[
            { id: 'loans' as AdminTab, label: 'Loans', Icon: Wallet },
            { id: 'kyc' as AdminTab, label: 'Identity KYC', Icon: Shield },
            { id: 'payments' as AdminTab, label: 'Payments', Icon: CheckCircle2 },
            { id: 'notices' as AdminTab, label: 'Notices', Icon: Bell },
            { id: 'tickets' as AdminTab, label: 'Support', Icon: Users },
            { id: 'settings' as AdminTab, label: 'Settings', Icon: Settings },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-white text-[#102B50] shadow-xs'
                  : 'text-slate-600 hover:text-[#102B50]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* LOANS */}
        {tab === 'loans' && (
          <section className="space-y-3">
            {data.loans.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No loan applications yet.
              </div>
            ) : (
              data.loans.map((loan) => (
                <article
                  key={loan.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#102B50]">{loan.id}</span>
                      <span>·</span>
                      <span>{loan.userName || loan.userId}</span>
                      <span>·</span>
                      <span>{formatDate(loan.appliedAt)}</span>
                    </div>
                    <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
                      {formatBDT(loan.principalAmount)}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        (Payable {formatBDT(loan.totalPayable)} · {loan.installmentCount} কিস্তি ·{' '}
                        {loan.tenureDays} দিন)
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusLabel status={loan.status} />
                    {loan.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLoanDecision(loan.id, 'approve')}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#16A36A] px-3 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoanDecision(loan.id, 'reject')}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* KYC */}
        {tab === 'kyc' && (
          <section className="space-y-3">
            {data.users.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No registered users yet.
              </div>
            ) : (
              data.users.map((u) => (
                <article
                  key={u.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-[#102B50]">
                      {u.fullName}{' '}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        ({u.memberId})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      {u.email} · {u.mobile}
                    </p>
                    {u.identityVerification.nidMasked && (
                      <p className="mt-1 font-mono text-xs text-slate-700">
                        NID: {u.identityVerification.nidMasked} · DOB:{' '}
                        {u.identityVerification.dateOfBirth}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusLabel status={u.identityVerification.status} />
                    {u.identityVerification.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleKycDecision(u.id, 'verify')}
                          className="h-9 rounded-lg bg-[#16A36A] px-3 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleKycDecision(u.id, 'reject')}
                          className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          <section className="space-y-3">
            {data.payments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No payment submissions yet.
              </div>
            ) : (
              data.payments.map((p) => (
                <article
                  key={p.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {p.id} · Loan {p.loanId} · Ref: {p.transactionRef}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
                      {formatBDT(p.amount)}{' '}
                      <span className="text-xs font-normal text-slate-600">
                        · {p.method} · {p.userName} · {formatDateTime(p.createdAt)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusLabel status={p.status} />
                    {p.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handlePaymentDecision(p.id, 'confirm')}
                          className="h-9 rounded-lg bg-[#16A36A] px-3 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
                        >
                          Confirm Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePaymentDecision(p.id, 'reject')}
                          className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* NOTICES */}
        {tab === 'notices' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#102B50]">Send Notice / Announcement</h2>
            <form onSubmit={handleSendNotice} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <select
                  value={noticeType}
                  onChange={(e) => setNoticeType(e.target.value)}
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="Important Announcement">Important Announcement</option>
                  <option value="Installment Reminder">Installment Reminder</option>
                  <option value="Application Approved">Application Approved</option>
                  <option value="Payment Confirmed">Payment Confirmed</option>
                </select>
                <select
                  value={noticeUserId}
                  onChange={(e) => setNoticeUserId(e.target.value)}
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="">All Users (Global Announcement)</option>
                  {data.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.memberId})
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Notice Title"
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <textarea
                rows={3}
                required
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Write announcement or reminder message..."
                className="w-full rounded-xl border border-slate-300 p-3.5 text-sm"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-[#16A36A] px-5 text-sm font-semibold text-white hover:bg-[#118455] cursor-pointer"
              >
                Send Notice Live
              </button>
            </form>
          </section>
        )}

        {/* SUPPORT TICKETS */}
        {tab === 'tickets' && (
          <section className="space-y-3">
            {data.tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No support complaints yet.
              </div>
            ) : (
              data.tickets.map((t) => (
                <TicketRow key={t.id} ticket={t} onUpdate={handleTicketReply} />
              ))
            )}
          </section>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#102B50]">Loan & Support Settings</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Default Loan Limit (৳)
                </label>
                <input
                  type="number"
                  value={settingsDraft.defaultLoanLimit}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, defaultLoanLimit: Number(e.target.value) }))
                  }
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Service Charge % (per 90 days)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={settingsDraft.serviceChargePercent}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, serviceChargePercent: Number(e.target.value) }))
                  }
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Support Phone
                </label>
                <input
                  type="text"
                  value={settingsDraft.supportPhone}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, supportPhone: e.target.value }))
                  }
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Support Email
                </label>
                <input
                  type="email"
                  value={settingsDraft.supportEmail}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, supportEmail: e.target.value }))
                  }
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#102B50] px-5 text-sm font-semibold text-white hover:bg-[#183D6F] cursor-pointer"
            >
              Save & Sync Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

function TicketRow({
  ticket,
  onUpdate,
}: {
  ticket: AdminBootstrapData['tickets'][number];
  onUpdate: (id: string, status: string, reply: string) => void;
}) {
  const [status, setStatus] = useState(ticket.status);
  const [reply, setReply] = useState(ticket.adminReply);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-mono text-slate-500">
          {ticket.id} · {ticket.userName} · {ticket.category}
        </p>
        <StatusLabel status={ticket.status} />
      </div>
      <h3 className="text-sm font-bold text-[#102B50]">{ticket.subject}</h3>
      <p className="text-xs text-slate-600">{ticket.message}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs"
        >
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Write reply to user..."
          className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
        />
        <button
          type="button"
          onClick={() => onUpdate(ticket.id, status, reply)}
          className="h-10 rounded-xl bg-[#16A36A] px-4 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
        >
          Save Reply
        </button>
      </div>
    </article>
  );
}

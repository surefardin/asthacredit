import { useState } from 'react';
import { Download, FileText, Printer, Receipt, X } from 'lucide-react';
import { escapeHtml, formatBDT, formatDateTime } from '../lib/format';
import { PaymentRecord, UserProfile } from '../types';
import { StatusLabel } from './StatusLabel';

interface PaymentHistoryPageProps {
  payments: PaymentRecord[];
  user: UserProfile;
}

export function PaymentHistoryPage({ payments, user }: PaymentHistoryPageProps) {
  const [selected, setSelected] = useState<PaymentRecord | null>(null);

  function downloadReceiptHtml(payment: PaymentRecord) {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Receipt ${escapeHtml(payment.id)}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#F4F7FB;padding:32px;color:#0f172a}
  .card{max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px}
  .brand{color:#102B50;font-size:22px;font-weight:700;margin:0}
  .sub{color:#64748b;font-size:13px;margin:4px 0 24px}
  .amount{background:#102B50;color:#fff;border-radius:12px;padding:20px;margin-bottom:24px}
  .amount small{color:#cbd5e1;font-size:12px}
  .amount div{font-size:28px;font-weight:700;margin-top:4px}
  table{width:100%;border-collapse:collapse;font-size:14px}
  td{padding:10px 0;border-bottom:1px solid #f1f5f9}
  td:last-child{text-align:right;font-weight:600}
  .foot{margin-top:24px;font-size:12px;color:#64748b;text-align:center}
</style>
</head>
<body>
  <div class="card">
    <h1 class="brand">Astha Credit · পেমেন্ট রসিদ</h1>
    <p class="sub">Official Payment Receipt</p>
    <div class="amount">
      <small>Payment Amount</small>
      <div>${escapeHtml(formatBDT(payment.amount))}</div>
    </div>
    <table>
      <tr><td>Receipt / Transaction ID</td><td>${escapeHtml(payment.id)}</td></tr>
      <tr><td>Reference No.</td><td>${escapeHtml(payment.transactionRef)}</td></tr>
      <tr><td>Loan ID</td><td>${escapeHtml(payment.loanId)}</td></tr>
      <tr><td>Installment</td><td>${payment.installmentNumber ? `#${payment.installmentNumber}` : 'General'}</td></tr>
      <tr><td>Account Holder</td><td>${escapeHtml(user.fullName)} (${escapeHtml(user.memberId)})</td></tr>
      <tr><td>Payment Method</td><td>${escapeHtml(payment.method)}</td></tr>
      <tr><td>Payment Date</td><td>${escapeHtml(formatDateTime(payment.createdAt))}</td></tr>
      <tr><td>Status</td><td>${escapeHtml(payment.status)}</td></tr>
    </table>
    <p class="foot">This is an electronically generated receipt from Astha Credit.</p>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AsthaCredit-Receipt-${payment.id}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B50]">
          Payment History · পেমেন্ট ইতিহাস
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          আপনার আগের সব পেমেন্টের তালিকা ও প্রতিটি পেমেন্টের ডাউনলোডযোগ্য রসিদ।
        </p>
      </div>

      {payments.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-[#102B50]">কোনো পেমেন্ট ইতিহাস নেই</h2>
          <p className="mt-1 text-sm text-slate-500">
            কিস্তি পরিশোধ করার পর প্রতিটি লেনদেনের রসিদ এখানে দেখা যাবে।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(16,43,80,0.03)]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#102B50]">{p.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Loan: {p.loanId}</span>
                    {p.installmentNumber && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>কিস্তি #{p.installmentNumber}</span>
                      </>
                    )}
                  </div>
                  <p className="text-xl font-bold text-[#102B50] tabular-nums">
                    {formatBDT(p.amount)}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {p.method} · Ref: <span className="font-mono">{p.transactionRef}</span> ·{' '}
                    {formatDateTime(p.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <StatusLabel status={p.status} />
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>রসিদ দেখুন</span>
                  </button>
                </div>
              </div>
              {p.adminNote && (
                <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <strong>মন্তব্য:</strong> {p.adminNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Receipt Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="no-print flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-[#102B50]">Payment Receipt · পেমেন্ট রসিদ</h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close receipt"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div id="printable-receipt" className="rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-base font-bold text-[#102B50]">Astha Credit</p>
                  <p className="text-xs text-slate-500">Official Payment Receipt</p>
                </div>
                <StatusLabel status={selected.status} />
              </div>

              <div className="mt-4 rounded-xl bg-[#102B50] p-4 text-white">
                <p className="text-xs text-slate-300">Payment Amount</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{formatBDT(selected.amount)}</p>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Transaction ID</dt>
                  <dd className="font-mono font-semibold text-slate-900">{selected.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Reference No.</dt>
                  <dd className="font-mono font-semibold text-slate-900">{selected.transactionRef}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Loan ID</dt>
                  <dd className="font-mono font-semibold text-slate-900">{selected.loanId}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Account Holder</dt>
                  <dd className="font-semibold text-slate-900">{user.fullName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Payment Method</dt>
                  <dd className="font-semibold text-slate-900">{selected.method}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Payment Date</dt>
                  <dd className="font-semibold text-slate-900 tabular-nums">
                    {formatDateTime(selected.createdAt)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="no-print mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => downloadReceiptHtml(selected)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#16A36A] text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

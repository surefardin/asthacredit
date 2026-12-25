import { LoanCalculation } from '../types';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateLoanBreakdown(
  principalAmount: number,
  tenureDays: number,
  installmentCount: number,
  serviceChargePercent: number
): LoanCalculation {
  const cleanPrincipal = Math.max(0, Math.round(principalAmount));
  const cleanCount = Math.max(1, Math.round(installmentCount));
  const cleanTenure = Math.max(1, Math.round(tenureDays));
  const cleanRate = Math.max(0, serviceChargePercent);
  // Transparent flat service charge prorated fairly by tenure (base rate is per 90 days)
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

export function escapeHtml(str: string): string {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

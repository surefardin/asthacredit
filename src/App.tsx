import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ApplyLoanPage } from './components/ApplyLoanPage';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { HelpSupportPage } from './components/HelpSupportPage';
import { HomeDashboard } from './components/HomeDashboard';
import { InstallmentsPage } from './components/InstallmentsPage';
import { LoanDetailsPage } from './components/LoanDetailsPage';
import { MyLoanPage } from './components/MyLoanPage';
import { NotificationsPage } from './components/NotificationsPage';
import { PaymentHistoryPage } from './components/PaymentHistoryPage';
import { ProfilePage } from './components/ProfilePage';
import { apiRequest, setAuthToken } from './lib/api';
import { PageRoute, SystemSettings, UserBootstrapData, UserProfile } from './types';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [data, setData] = useState<UserBootstrapData | null>(null);
  const [publicSettings, setPublicSettings] = useState<{
    serviceChargePercent: number;
    defaultLoanLimit: number;
  }>({ serviceChargePercent: 4.5, defaultLoanLimit: 100000 });

  const [page, setPage] = useState<PageRoute>('home');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => window.location.pathname === '/admin' || window.location.hash === '#admin'
  );

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await apiRequest<UserBootstrapData>('/api/bootstrap');
      setData(res);
    } catch {
      setData(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [pub] = await Promise.allSettled([
          apiRequest<{ settings: SystemSettings }>('/api/public/settings', {}, 'public'),
        ]);
        if (active && pub.status === 'fulfilled') {
          setPublicSettings({
            serviceChargePercent: pub.value.settings.serviceChargePercent,
            defaultLoanLimit: pub.value.settings.defaultLoanLimit,
          });
        }
        try {
          const boot = await apiRequest<UserBootstrapData>('/api/bootstrap');
          if (active) setData(boot);
        } catch {
          if (active) setData(null);
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Real-time Server-Sent Events sync for logged-in users
  useEffect(() => {
    if (!data) return;
    const es = new EventSource('/api/events?scope=user', { withCredentials: true });
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.type === 'refresh') {
          fetchBootstrap();
        }
      } catch {
        // Ignore heartbeat comments
      }
    };
    return () => es.close();
  }, [Boolean(data), fetchBootstrap]);

  function handleNavigate(next: PageRoute, loanId?: string) {
    if (next === 'admin') {
      setShowAdmin(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setShowAdmin(false);
    if (loanId) setSelectedLoanId(loanId);
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => null);
    setAuthToken(null);
    setData(null);
    setPage('home');
    setSelectedLoanId(null);
  }

  function handleUserPatched(user: UserProfile) {
    setData((prev) => (prev ? { ...prev, user } : prev));
  }

  if (showAdmin) {
    return (
      <AdminPanel
        onExit={() => {
          setShowAdmin(false);
          if (data) fetchBootstrap();
        }}
      />
    );
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#102B50]/20 border-t-[#16A36A]" />
          <p className="text-sm font-medium text-[#102B50]">Astha Credit লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <AuthScreen
        onAuthenticated={(boot) => {
          setData(boot);
          setPage('home');
        }}
        onOpenAdmin={() => setShowAdmin(true)}
        serviceChargePercent={publicSettings.serviceChargePercent}
        defaultLoanLimit={publicSettings.defaultLoanLimit}
      />
    );
  }

  const selectedLoan =
    data.loans.find((l) => l.id === selectedLoanId) ||
    data.summary.activeLoan ||
    data.loans[0] ||
    null;

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      <Header
        currentPage={page}
        onNavigate={handleNavigate}
        user={data.user}
        unreadCount={data.summary.unreadNotifications}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12">
        {page === 'home' && <HomeDashboard data={data} onNavigate={handleNavigate} />}

        {page === 'apply' && (
          <ApplyLoanPage
            data={data}
            onUpdated={setData}
            onNavigate={(p) => handleNavigate(p)}
          />
        )}

        {page === 'myloan' && (
          <MyLoanPage
            loans={data.loans}
            onSelectLoan={(id) => handleNavigate('loan-details', id)}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'loan-details' &&
          (selectedLoan ? (
            <LoanDetailsPage
              loan={selectedLoan}
              installments={data.installments}
              onBack={() => handleNavigate('myloan')}
              onViewInstallments={(id) => handleNavigate('installments', id)}
            />
          ) : (
            <MyLoanPage
              loans={data.loans}
              onSelectLoan={(id) => handleNavigate('loan-details', id)}
              onNavigate={handleNavigate}
            />
          ))}

        {page === 'installments' &&
          (selectedLoan ? (
            <InstallmentsPage
              loan={selectedLoan}
              installments={data.installments}
              settings={data.settings}
              onBack={() => handleNavigate('loan-details', selectedLoan.id)}
              onUpdated={setData}
            />
          ) : (
            <MyLoanPage
              loans={data.loans}
              onSelectLoan={(id) => handleNavigate('loan-details', id)}
              onNavigate={handleNavigate}
            />
          ))}

        {page === 'history' && (
          <PaymentHistoryPage payments={data.payments} user={data.user} />
        )}

        {page === 'notifications' && (
          <NotificationsPage
            notifications={data.notifications}
            onUpdated={setData}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'profile' && (
          <ProfilePage
            user={data.user}
            onUpdated={setData}
            onUserPatched={handleUserPatched}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'support' && (
          <HelpSupportPage
            settings={data.settings}
            tickets={data.tickets}
            onUpdated={setData}
          />
        )}
      </main>

      <footer className="no-print hidden border-t border-slate-200/80 bg-white md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Astha Credit · ডিজিটাল ঋণ ও কিস্তি ম্যানেজমেন্ট</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('support')}
              className="hover:text-[#102B50] cursor-pointer"
            >
              Help & Support
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-[#102B50] cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </footer>

      <BottomNav currentPage={page} onNavigate={handleNavigate} />
    </div>
  );
}

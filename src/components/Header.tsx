import { Bell, User } from 'lucide-react';
import { PageRoute, UserProfile } from '../types';
import { getInitials } from '../lib/format';
import { Logo } from './Logo';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  user: UserProfile;
  unreadCount: number;
}

const DESKTOP_NAV: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'apply', label: 'Apply Loan' },
  { id: 'myloan', label: 'My Loan' },
  { id: 'history', label: 'History' },
  { id: 'support', label: 'Support' },
];

export function Header({ currentPage, onNavigate, user, unreadCount }: HeaderProps) {
  const isActive = (id: PageRoute) => {
    if (id === 'myloan') {
      return currentPage === 'myloan' || currentPage === 'loan-details' || currentPage === 'installments';
    }
    return currentPage === id;
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex min-h-[44px] items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Logo size={32} />
          <span className="text-base font-bold tracking-tight text-[#102B50] sm:text-lg">
            Astha Credit
          </span>
        </button>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {DESKTOP_NAV.map((item) => {
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#102B50]' : 'text-slate-600 hover:text-[#102B50]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute right-0 -bottom-[21px] left-0 h-0.5 bg-[#16A36A]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors cursor-pointer ${
              currentPage === 'notifications'
                ? 'bg-[#102B50]/10 text-[#102B50]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#102B50]'
            }`}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#16A36A] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Open profile"
            className={`flex min-h-[44px] items-center gap-2 rounded-xl px-1.5 transition-colors cursor-pointer ${
              currentPage === 'profile' ? 'bg-[#102B50]/10' : 'hover:bg-slate-100'
            }`}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-8 w-8 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#102B50] text-xs font-semibold text-white">
                {getInitials(user.fullName) || <User className="h-4 w-4" />}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

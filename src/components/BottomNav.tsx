import { FilePlus2, History, Home, User, Wallet } from 'lucide-react';
import { PageRoute } from '../types';

interface BottomNavProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

const ITEMS: { id: PageRoute; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'apply', label: 'Apply', Icon: FilePlus2 },
  { id: 'myloan', label: 'My Loan', Icon: Wallet },
  { id: 'history', label: 'History', Icon: History },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function BottomNav({ currentPage, onNavigate }: BottomNavProps) {
  const isActive = (id: PageRoute) => {
    if (id === 'myloan') {
      return currentPage === 'myloan' || currentPage === 'loan-details' || currentPage === 'installments';
    }
    if (id === 'profile') {
      return currentPage === 'profile' || currentPage === 'support';
    }
    return currentPage === id;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center">
        {ITEMS.map(({ id, label, Icon }) => {
          const active = isActive(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[#102B50]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${active ? 'text-[#16A36A]' : ''}`}
                strokeWidth={active ? 2.4 : 1.9}
              />
              <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

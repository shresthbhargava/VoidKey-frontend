import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { VoidKeyLogo } from './VoidKeyLogo';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const isFormsActive =
    location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/builder');

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-ink-plain">
      <div className="h-14 px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/dashboard" className="hover:opacity-85 transition-opacity">
          <VoidKeyLogo size={20} variant="full" color="light" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="md:hidden p-1.5 rounded-[6px] text-[#A9B7CB] hover:text-white hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 p-3 space-y-4">
        <div className="space-y-1">
          <div className="px-2.5 pt-1 pb-1 text-[11px] font-medium uppercase tracking-wider text-[#8796AE]">
            Workspace
          </div>
          <nav aria-label="Main navigation" className="space-y-0.5">
            <Link
              to="/dashboard"
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[14px] font-medium transition-all ${
                isFormsActive
                  ? 'bg-white/12 text-white'
                  : 'text-[#B8C4D5] hover:text-white hover:bg-white/8'
              }`}
            >
              <FileText
                size={15}
                className={isFormsActive ? 'text-[#F49A86]' : 'text-[#8796AE]'}
              />
              <span>My forms</span>
            </Link>
          </nav>
        </div>
      </div>

      <div className="p-3 border-t border-white/10 space-y-2.5">
        {user && (
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-8 h-8 rounded-full bg-[#F49A86] flex items-center justify-center text-[12px] font-semibold text-[#0E1A2B] shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-white truncate leading-tight">
                {user.name || 'Account'}
              </div>
              <div className="text-[12px] text-[#A2B0C5] truncate leading-tight mt-0.5">
                {user.email}
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 h-8 px-3 rounded-[6px] text-[13px] font-medium text-[#B8C4D5] hover:text-white hover:bg-white/10 border border-white/15 transition-colors cursor-pointer"
        >
          <LogOut size={14} />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-[#18181B] flex">
      {/* Desktop 240px left sidebar */}
      <aside className="hidden md:block w-[240px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#18181B]/25"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[240px] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area on the right */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header bar */}
        <div className="md:hidden h-12 px-4 bg-ink-plain flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex items-center gap-2 text-[14px] font-medium text-white p-1.5 -ml-1.5 rounded-[6px] hover:bg-white/10"
          >
            <Menu size={18} />
            <span>Menu</span>
          </button>
          <VoidKeyLogo size={18} variant="full" color="light" />
        </div>

        <main className="flex-1 flex flex-col min-w-0">{children}</main>
      </div>
    </div>
  );
};

interface PageTopBarProps {
  title: string;
  leftExtra?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageTopBar: React.FC<PageTopBarProps> = ({ title, leftExtra, actions }) => (
  <header className="bg-white/95 border-b border-[#E4E2DA] px-6 h-14 flex items-center justify-between gap-4 sticky top-0 z-20">
    <div className="flex items-center gap-3 min-w-0">
      <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#18181B] truncate">
        {title}
      </h1>
      {leftExtra}
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </header>
);

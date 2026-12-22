import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, Calendar, LogIn, Menu, Moon, Plus, Receipt, Search, Shield, Sun, UserPlus,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { ROLE_LIST, ROLES, type RoleId } from '@/config/roles';
import { NAV_GROUPS, QUICK_CREATE_ITEMS } from '@/config/navigation';
import { formatDate } from '@/utils/format';
import { LeoLogo } from '@/components/ui/primitives';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    theme,
    setTheme,
    setMobileNavOpen,
    activeRoleId,
    setActiveRoleId,
    setSearchOpen,
  } = useAppStore();

  const [quickOpen, setQuickOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const quickRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  const unreadCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.isRead && n.status === 'Active').count(),
    []
  ) ?? 0;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) setQuickOpen(false);
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) setRoleOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Derive breadcrumb label
  let groupLabel = 'LEO ERP';
  let pageLabel = 'Command Centre';
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => location.pathname === i.path || location.pathname.startsWith(i.path + '/'));
    if (found) {
      groupLabel = g.label;
      pageLabel = found.label;
      break;
    }
  }

  const role = ROLES[activeRoleId];

  const handleRoleSwitch = (id: RoleId) => {
    setActiveRoleId(id);
    setRoleOpen(false);
    navigate(ROLES[id].defaultRoute);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 sm:px-6 backdrop-blur">
      {/* Left: Mobile Menu + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={() => setMobileNavOpen(true)}
          className="rounded-btn p-2 text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="md:hidden">
          <LeoLogo size={30} />
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-sm min-w-0">
          <span className="text-muted-foreground truncate">{groupLabel}</span>
          <span className="text-muted-foreground">/</span>
          <span className="font-semibold text-foreground truncate">{pageLabel}</span>
        </div>
      </div>

      {/* Center: Global Search trigger */}
      <button
        onClick={() => setSearchOpen(true)}
        className="hidden lg:flex h-9 w-72 items-center justify-between rounded-input border border-border bg-background px-3 text-xs text-muted-foreground hover:border-primary/50"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          Search members, plans, invoices...
        </span>
        <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl+K
        </kbd>
      </button>

      {/* Right: Operational Quick Actions + Theme + Notifications + Role */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => setSearchOpen(true)}
          className="rounded-btn p-2 text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden"
          aria-label="Global search"
        >
          <Search className="h-4 w-4" />
        </button>

        <div className="hidden xl:flex items-center gap-1.5 rounded-input bg-secondary/70 px-2.5 py-1.5 text-xs text-muted-foreground tabular-nums">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          {formatDate(new Date())}
        </div>

        <button
          onClick={() => navigate('/attendance/check-in')}
          className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-btn border border-border bg-secondary/60 px-2.5 text-xs font-medium text-foreground hover:border-primary/60"
          title="Quick Check-In"
        >
          <LogIn className="h-3.5 w-3.5 text-emerald-500" />
          <span className="hidden xl:inline">Check-In</span>
        </button>

        <button
          onClick={() => navigate('/billing/pos')}
          className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-btn border border-border bg-secondary/60 px-2.5 text-xs font-medium text-foreground hover:border-primary/60"
          title="Point of Sale"
        >
          <Receipt className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden xl:inline">POS</span>
        </button>

        {/* Quick Create Menu */}
        <div className="relative" ref={quickRef}>
          <button
            onClick={() => setQuickOpen((o) => !o)}
            className="inline-flex h-8 items-center gap-1 rounded-btn bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            aria-label="Quick create menu"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick</span>
          </button>
          {quickOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-card border border-border bg-card p-1.5 shadow-xl z-50">
              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Quick Actions
              </div>
              {QUICK_CREATE_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setQuickOpen(false);
                    navigate(item.path);
                  }}
                  className="flex w-full items-center gap-2 rounded-btn px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-secondary"
                >
                  <UserPlus className="h-3.5 w-3.5 text-primary" />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          onClick={() => navigate('/notifications')}
          className="relative rounded-btn p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Theme Switch */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-btn p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Role Switcher */}
        <div className="relative" ref={roleRef}>
          <button
            onClick={() => setRoleOpen((o) => !o)}
            className="flex h-8 items-center gap-1.5 rounded-btn border border-border bg-secondary/60 px-2 text-xs hover:border-primary/60"
            title="Switch Demo Role"
          >
            <Shield className="h-3.5 w-3.5 text-primary" />
            <span className="hidden md:inline max-w-[115px] truncate font-medium text-foreground">
              {role.label}
            </span>
          </button>
          {roleOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-card border border-border bg-card p-1.5 shadow-xl z-50 max-h-[70vh] overflow-y-auto">
              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Demo Role Switcher (Simulated)
              </div>
              {ROLE_LIST.map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`flex w-full flex-col rounded-btn px-2.5 py-2 text-left text-xs transition-colors ${
                    r.id === activeRoleId
                      ? 'bg-primary/15 text-foreground font-semibold'
                      : 'text-foreground hover:bg-secondary'
                  }`}
                >
                  <span>{r.label}</span>
                  <span className="text-[10px] font-normal text-muted-foreground line-clamp-1">
                    {r.description}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

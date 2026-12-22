import React, { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Info } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearchModal } from './GlobalSearchModal';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/format';

export function AppShell() {
  const tableDensity = useAppStore((s) => s.tableDensity);
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div
      className={cn(
        'flex h-screen h-[100dvh] w-full overflow-hidden bg-background text-foreground',
        tableDensity === 'compact' && 'density-compact'
      )}
    >
      <Sidebar />
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        {/* Demo Environment Notice Bar */}
        <div className="no-print flex shrink-0 items-center justify-center gap-1.5 border-b border-border bg-secondary/40 px-4 py-1 text-[11px] text-muted-foreground">
          <Info className="h-3 w-3 shrink-0 text-primary" />
          <span className="truncate">{BRAND.demoNotice}</span>
        </div>
        <main ref={mainRef} className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-5 lg:p-7">
          <Outlet />
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
}

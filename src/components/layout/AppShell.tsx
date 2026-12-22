import React from 'react';
import { Outlet } from 'react-router-dom';
import { Info } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearchModal } from './GlobalSearchModal';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/format';

export function AppShell() {
  const tableDensity = useAppStore((s) => s.tableDensity);
  return (
    <div className={cn('flex min-h-screen w-full bg-background text-foreground', tableDensity === 'compact' && 'density-compact')}>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        {/* Demo Environment Notice Bar */}
        <div className="no-print flex items-center justify-center gap-1.5 border-b border-border bg-secondary/40 px-4 py-1 text-[11px] text-muted-foreground">
          <Info className="h-3 w-3 shrink-0 text-primary" />
          <span className="truncate">{BRAND.demoNotice}</span>
        </div>
        <main className="flex-1 p-3 sm:p-5 lg:p-7 min-w-0 max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
}

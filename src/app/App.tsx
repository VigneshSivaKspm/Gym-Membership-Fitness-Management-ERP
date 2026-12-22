import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabase } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { AppRouter } from './router';
import { BRAND } from '@/config/brand';
import { LeoLogo } from '@/components/ui/primitives';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#101513] p-6 text-center text-[#F4F7F5]">
          <LeoLogo size={56} />
          <h1 className="mt-4 text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 max-w-md text-xs text-[#91A098]">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-btn bg-[#C5F563] px-4 py-2 text-xs font-semibold text-[#18220C]"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const { theme, setDbReady } = useAppStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => {
      root.classList.toggle('dark', dark);
    };
    if (theme === 'system') {
      apply(window.matchMedia('(prefers-color-scheme: dark)').matches);
    } else {
      apply(theme === 'dark');
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    seedDatabase(false)
      .catch((err) => console.error('Seed error:', err))
      .finally(() => {
        if (active) {
          setDbReady(true);
          setReady(true);
        }
      });
    return () => { active = false; };
  }, [setDbReady]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#101513] text-[#F4F7F5]">
        <LeoLogo size={64} className="mb-4" />
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[#C5F563]">
          {BRAND.shortName}
        </h1>
        <p className="mt-1 text-xs text-[#B7C4BD]">Initializing Fitness Performance Command Centre...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRouter />
        <Toaster richColors position="bottom-right" theme={theme === 'light' ? 'light' : 'dark'} />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

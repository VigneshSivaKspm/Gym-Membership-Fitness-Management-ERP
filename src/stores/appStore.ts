import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'dark' | 'light' | 'system';
export type TableDensity = 'comfortable' | 'compact';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  activeRoleId: RoleId;
  tableDensity: TableDensity;
  searchOpen: boolean;
  dbReady: boolean;

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setMobileNavOpen: (v: boolean) => void;
  setSelectedBranchId: (id: string) => void;
  setActiveRoleId: (roleId: RoleId) => void;
  setTableDensity: (d: TableDensity) => void;
  setSearchOpen: (v: boolean) => void;
  setDbReady: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      selectedBranchId: 'all',
      activeRoleId: 'super_admin',
      tableDensity: 'comfortable',
      searchOpen: false,
      dbReady: false,

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setDbReady: (dbReady) => set({ dbReady }),
    }),
    {
      name: 'leo-gym-erp-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        selectedBranchId: s.selectedBranchId,
        activeRoleId: s.activeRoleId,
        tableDensity: s.tableDensity,
      }),
    }
  )
);

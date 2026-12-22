import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Settings, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { NAV_GROUPS } from '@/config/navigation';
import { BRAND } from '@/config/brand';
import { ROLES } from '@/config/roles';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { LeoLogo, LegendaryAttribution } from '@/components/ui/primitives';
import { cn } from '@/utils/format';

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] || Icons.Circle;
  return <Icon className={className} />;
}

export function Sidebar() {
  const location = useLocation();
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRoleId,
  } = useAppStore();

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const role = ROLES[activeRoleId];

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    sales: true,
    access: false,
    fitness: false,
    pt: false,
    classes: false,
    facilities: false,
    workforce: false,
    billing: false,
    inventory: false,
    intelligence: false,
    admin: false,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleGroups = NAV_GROUPS.filter((g) => role.allowedGroups.includes(g.id));

  const renderContent = (isMobile = false) => {
    const collapsed = isMobile ? false : sidebarCollapsed;
    return (
      <div className="flex h-full min-h-0 flex-col bg-[var(--bg-sidebar)] text-[var(--sidebar-text)]">
        {/* Top Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--sidebar-border)] px-3.5">
          <NavLink
            to="/dashboard"
            className="flex items-center gap-2.5 min-w-0"
            onClick={() => isMobile && setMobileNavOpen(false)}
          >
            <LeoLogo size={36} />
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-heading text-base font-bold leading-tight text-white">
                  {BRAND.shortName}
                </div>
                <div className="truncate text-[10px] font-medium text-[#C5F563]">
                  Command Centre
                </div>
              </div>
            )}
          </NavLink>
          {isMobile && (
            <button
              onClick={() => setMobileNavOpen(false)}
              className="rounded-lg p-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Branch Selector */}
        {!collapsed && (
          <div className="border-b border-[var(--sidebar-border)] px-3 py-2.5">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)]">
              Active Branch
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full rounded-input border border-[var(--sidebar-border)] bg-black/25 px-2.5 py-1.5 text-xs text-white focus:border-[#C5F563] focus:outline-none"
            >
              {role.canViewAllBranches && <option value="all" className="bg-[#18231D]">All Branches ({branches.length})</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#18231D]">
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-2 space-y-1">
          {visibleGroups.map((group) => {
            const isOpen = openGroups[group.id] || group.items.some((i) => location.pathname === i.path);
            if (collapsed) {
              const first = group.items[0];
              return (
                <NavLink
                  key={group.id}
                  to={first.path}
                  title={group.label}
                  className={({ isActive }) =>
                    cn(
                      'flex h-10 w-full items-center justify-center rounded-btn transition-colors',
                      isActive || group.items.some((i) => location.pathname === i.path)
                        ? 'bg-[#C5F563]/15 text-[#C5F563]'
                        : 'text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white'
                    )
                  }
                >
                  <DynamicIcon name={group.icon} className="h-4.5 w-4.5" />
                </NavLink>
              );
            }
            return (
              <div key={group.id} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-btn px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
                >
                  <span className="flex items-center gap-2 truncate">
                    <DynamicIcon name={group.icon} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="mt-0.5 space-y-0.5 pl-2">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => isMobile && setMobileNavOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-btn px-2.5 py-1.5 text-[13px] transition-colors',
                            isActive
                              ? 'bg-[var(--sidebar-active)] font-semibold text-[#C5F563] border-l-2 border-[#C5F563]'
                              : 'text-[#C8D4CC] hover:bg-[var(--sidebar-hover)] hover:text-white'
                          )
                        }
                      >
                        <DynamicIcon name={item.icon} className="h-3.5 w-3.5 shrink-0 opacity-85" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--sidebar-border)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            {!collapsed && role.canEditSettings && (
              <NavLink
                to="/settings"
                onClick={() => isMobile && setMobileNavOpen(false)}
                className="flex flex-1 items-center gap-2 rounded-btn px-2 py-1.5 text-xs text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
              >
                <Settings className="h-3.5 w-3.5" />
                Settings
              </NavLink>
            )}
            {!isMobile && (
              <button
                onClick={toggleSidebar}
                className={cn(
                  'rounded-btn p-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white',
                  collapsed && 'mx-auto'
                )}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            )}
          </div>
          {!collapsed && (
            <LegendaryAttribution className="px-2 text-[11px] text-[var(--sidebar-muted)] [&_a]:text-[#C5F563]" />
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex h-full shrink-0 flex-col border-r border-[var(--sidebar-border)] transition-all duration-200',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex h-[100dvh] md:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { StatusBadge } from '@/components/ui/primitives';

interface SearchResult {
  group: string;
  label: string;
  sub: string;
  status: string;
  path: string;
}

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const results = useLiveQuery(async (): Promise<SearchResult[]> => {
    if (!searchOpen) return [];
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    const members = await db.members.toArray();
    members
      .filter((m) => !q || m.fullName.toLowerCase().includes(q) || m.refNo.toLowerCase().includes(q))
      .slice(0, 6)
      .forEach((m) => out.push({ group: 'Members', label: m.fullName, sub: `${m.refNo} · ${m.city}`, status: m.status, path: `/members/${m.id}` }));

    const enquiries = await db.enquiries.toArray();
    enquiries
      .filter((e) => !q || e.customerName.toLowerCase().includes(q) || e.refNo.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((e) => out.push({ group: 'Enquiries', label: e.customerName, sub: `${e.refNo} · ${e.planInterestName}`, status: e.status, path: '/sales/enquiries' }));

    const trainers = await db.trainers.toArray();
    trainers
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((t) => out.push({ group: 'Trainers', label: t.name, sub: `${t.refNo} · ${t.category}`, status: t.status, path: '/personal-training/trainers' }));

    const equipment = await db.equipment.toArray();
    equipment
      .filter((eq) => !q || eq.name.toLowerCase().includes(q) || eq.assetTag.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((eq) => out.push({ group: 'Equipment', label: eq.name, sub: `${eq.assetTag} · ${eq.category}`, status: eq.status, path: '/facilities/equipment' }));

    const invoices = await db.invoices.toArray();
    invoices
      .filter((inv) => !q || inv.refNo.toLowerCase().includes(q) || inv.customerName.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((inv) => out.push({ group: 'Invoices', label: inv.refNo, sub: `${inv.customerName} · ${inv.invoiceType}`, status: inv.status, path: '/billing/invoices' }));

    const products = await db.products.toArray();
    products
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) => out.push({ group: 'Products', label: p.name, sub: `${p.sku} · ${p.category}`, status: p.status, path: '/inventory/products' }));

    return out;
  }, [searchOpen, query]) || [];

  if (!searchOpen) return null;

  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    acc[r.group] = acc[r.group] || [];
    acc[r.group].push(r);
    return acc;
  }, {});

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-[10vh] px-4 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setSearchOpen(false)}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-card border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search members, enquiries, trainers, equipment, invoices, products..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {Object.keys(grouped).length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No records match "{query}".
            </div>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group} className="mb-3">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </div>
                {items.map((item, idx) => (
                  <button
                    key={`${group}-${idx}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery('');
                      navigate(item.path);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-btn px-2.5 py-2 text-left hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">{item.label}</div>
                      <div className="truncate text-[11px] text-muted-foreground font-mono">{item.sub}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={item.status} />
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

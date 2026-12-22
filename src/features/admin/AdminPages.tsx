import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Bell, CheckCheck, Download, ExternalLink, FolderPlus, RotateCcw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db, getStorageSummary, nextRef } from '@/database/db';
import { exportDatabaseBackup, restoreDatabaseBackup, resetDemoData } from '@/database/backup/backupService';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Input, Label, LeoLogo, LegendaryAttribution, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import type { ActivityLog, AppDocument } from '@/types/models';
import { formatDateTime, nowISO, uid } from '@/utils/format';

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.toArray(), []) || [];
  const unread = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ isRead: true });
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications Centre"
        description={`${unread} unread local operational alerts (no external SMS, WhatsApp, or email sent).`}
        actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <div className="space-y-2">
        {notifications.map((n) => (
          <Card key={n.id} className={`p-4 flex flex-wrap items-center justify-between gap-3 ${!n.isRead ? 'border-primary/50' : 'opacity-80'}`}>
            <div className="flex items-start gap-3 min-w-0">
              <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${!n.isRead ? 'text-primary' : 'text-muted-foreground'}`} />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground">{n.title} <span className="ml-2 font-mono text-[10px] text-muted-foreground">{n.category}</span></div>
                <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={n.priority} />
              {n.linkPath && <Button size="sm" variant="outline" onClick={() => navigate(n.linkPath!)}>Open</Button>}
              {!n.isRead && (
                <Button size="sm" variant="ghost" onClick={() => db.notifications.update(n.id, { isRead: true })}>Read</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DocumentsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const docs = useLiveQuery(() => db.documents.toArray(), []) || [];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('File exceeds 5 MB demonstration limit.');
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'text/csv', 'text/plain'];
    if (!allowed.includes(file.type)) return toast.error('Unsupported file type. Upload PDF, PNG, JPG, CSV, or TXT.');
    const refNo = await nextRef('DOC');
    const now = nowISO();
    await db.documents.add({
      id: uid(), refNo, branchId: 'all', title: file.name, category: 'Uploaded Document',
      version: 1, fileSizeBytes: file.size, mimeType: file.type, blob: file,
      status: 'Active', createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });
    toast.success(`Saved ${file.name} locally in IndexedDB.`);
    e.target.value = '';
  };

  const columns: ColumnDef<AppDocument>[] = [
    { accessorKey: 'refNo', header: 'Doc #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'fileSizeBytes', header: 'Size', cell: (c) => `${Math.max(1, Math.round((c.getValue() as number) / 1024))} KB` },
    { accessorKey: 'createdAt', header: 'Uploaded', cell: (c) => formatDateTime(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents Library"
        description="Safe local IndexedDB Blob document storage (PDF, PNG, JPG, CSV, TXT up to 5 MB)."
        actions={
          <>
            <input ref={fileRef} type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.csv,.txt" onChange={handleUpload} />
            <Button onClick={() => fileRef.current?.click()}><FolderPlus className="h-4 w-4" /> Upload Local File</Button>
          </>
        }
      />
      <DataTable data={docs} columns={columns} title="Documents" emptyMessage="No local documents uploaded yet." />
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(250).toArray(), []) || [];
  const columns: ColumnDef<ActivityLog>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: (c) => <span className="font-mono text-xs">{formatDateTime(c.getValue() as string)}</span> },
    { accessorKey: 'demoUser', header: 'Demo User' },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'recordRef', header: 'Reference', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'actionType', header: 'Action' },
    { accessorKey: 'summary', header: 'Summary' },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" description="Local demonstration activity log (not a tamper-proof production audit system)." />
      <DataTable data={logs} columns={columns} title="Activity History" />
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const [resetText, setResetText] = useState('');
  const restoreRef = useRef<HTMLInputElement>(null);
  const storage = useLiveQuery(() => getStorageSummary(), []) || [];
  const totalRecords = storage.reduce((s, r) => s + r.count, 0);

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await restoreDatabaseBackup(parsed);
      toast.success(`Restored ${res.restoredRecords} records across ${res.restoredTables} tables.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetText !== 'RESET') return toast.error('Type RESET in uppercase to confirm.');
    await resetDemoData();
    setResetText('');
    toast.success('Demonstration data has been reset cleanly.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title="Settings & Data Management" description="Configure appearance, preferences, local backups, restore, and demonstration reset." />

      <Card className="p-5 space-y-4">
        <h3 className="text-base font-bold text-foreground">Appearance</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Theme Mode</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
              <option value="dark">Dark Mode (Default Command Centre)</option>
              <option value="light">Light Mode</option>
              <option value="system">System Preference</option>
            </Select>
          </div>
          <div>
            <Label>Table Density</Label>
            <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)}>
              <option value="comfortable">Comfortable (50px rows)</option>
              <option value="compact">Compact (40px rows)</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h3 className="text-base font-bold text-foreground">Local Browser Storage & Backups</h3>
        <p className="text-xs text-muted-foreground">
          Currently storing <strong className="text-foreground tabular-nums">{totalRecords.toLocaleString()}</strong> records across{' '}
          <strong className="text-foreground">{storage.length}</strong> IndexedDB tables. Data persists only in this browser.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => { await exportDatabaseBackup(); toast.success('Backup JSON downloaded.'); }}>
            <Download className="h-4 w-4" /> Export JSON Backup
          </Button>
          <input ref={restoreRef} type="file" accept=".json" className="hidden" onChange={handleRestore} />
          <Button variant="outline" onClick={() => restoreRef.current?.click()}>
            <Upload className="h-4 w-4" /> Restore from Backup
          </Button>
        </div>
      </Card>

      <Card className="p-5 space-y-3 border-rose-500/40">
        <h3 className="text-base font-bold text-rose-500">Reset Demonstration Data</h3>
        <p className="text-xs text-muted-foreground">
          This clears all local edits and reloads the initial fictional dataset. Type <strong>RESET</strong> to confirm.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input className="w-48 font-mono" value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
          <Button variant="danger" onClick={handleReset}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
        </div>
      </Card>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Help & About Software" description="Official product identity, attributions, and frontend demonstration limitations." />
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-4">
          <LeoLogo size={64} />
          <div>
            <h2 className="text-xl font-bold text-foreground">{BRAND.fullName}</h2>
            <p className="text-sm text-primary font-medium">{BRAND.tagline}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Version {BRAND.version} · {BRAND.currency} · {BRAND.timezone}</p>
          </div>
        </div>
        <div className="rounded-lg bg-secondary/50 p-4 text-xs space-y-2 text-muted-foreground">
          <p><strong className="text-foreground">Developer:</strong> {BRAND.developer} — {BRAND.companyTagline}</p>
          <p>
            <strong className="text-foreground">Official Website:</strong>{' '}
            <a href={BRAND.website} target="_blank" rel="noopener noreferrer" className="text-primary underline inline-flex items-center gap-1">
              {BRAND.website} <ExternalLink className="h-3 w-3" />
            </a>
          </p>
          <p><strong className="text-foreground">Notice:</strong> {BRAND.demoNotice}</p>
          <p><strong className="text-foreground">Health & Safety Disclaimer:</strong> {BRAND.healthDisclaimer}</p>
        </div>
        <LegendaryAttribution />
      </Card>
    </div>
  );
}

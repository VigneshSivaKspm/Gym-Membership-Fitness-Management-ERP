import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { DataTable } from '@/components/tables/DataTable';
import { Button, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { computeAllocatedPtValue } from '@/domain/calculations';
import type { Trainer, PtPackage, PtCreditTransaction } from '@/types/models';
import { formatDate, formatINR, nowISO } from '@/utils/format';

export function TrainersPage() {
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) || [];
  const columns: ColumnDef<Trainer>[] = [
    { accessorKey: 'refNo', header: 'Trainer ID', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Trainer Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'employmentType', header: 'Type' },
    { accessorKey: 'workingHours', header: 'Working Hours' },
    { accessorKey: 'assignedMembersCount', header: 'Members' },
    { accessorKey: 'ptRatePaise', header: 'PT Rate', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'commissionPercent', header: 'Comm %', cell: (c) => `${c.getValue() as number}%` },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Personal Trainers" description="Fictional demonstration trainer roster. Credentials are illustrative only." />
      <DataTable data={trainers} columns={columns} title="Personal Trainers" />
    </div>
  );
}

export function PtPackagesPage() {
  const pkgs = useLiveQuery(() => db.ptPackages.toArray(), []) || [];
  const columns: ColumnDef<PtPackage>[] = [
    { accessorKey: 'refNo', header: 'Code', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Package Name' },
    { accessorKey: 'sessionCount', header: 'Sessions' },
    { accessorKey: 'sessionDurationMinutes', header: 'Min / Session' },
    { accessorKey: 'pricePaise', header: 'Demo Price', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'validityDays', header: 'Validity (Days)' },
    { accessorKey: 'commissionPercent', header: 'Comm %', cell: (c) => `${c.getValue() as number}%` },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Personal Training Packages" description="Configurable prepaid PT session packages." />
      <DataTable data={pkgs} columns={columns} title="PT Packages" />
    </div>
  );
}

export function PtWalletsPage() {
  const data = useLiveQuery(async () => {
    const [wallets, txns, members] = await Promise.all([
      db.memberPtPackages.toArray(),
      db.ptCreditTransactions.toArray(),
      db.members.toArray(),
    ]);
    return { wallets, txns, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);

  const summary = computeAllocatedPtValue(data?.wallets || []);
  const rows = (data?.txns || []).map((t) => ({ ...t, memberName: data?.memberMap.get(t.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Txn #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'transactionDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'type', header: 'Transaction Type' },
    { accessorKey: 'quantity', header: 'Credits', cell: (c) => {
      const v = c.getValue() as number;
      return <span className={`font-mono font-bold tabular-nums ${v >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>{v >= 0 ? `+${v}` : v}</span>;
    }},
    { accessorKey: 'notes', header: 'Notes' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="PT Session Wallets" description="Credit ledger separating prepaid package sales from completed session value." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Total Package Purchases" value={formatINR(summary.totalPurchasedPaise)} accent="cyan" />
        <KpiCard label="Allocated Completed Value" value={formatINR(summary.allocatedCompletedPaise)} accent="lime" />
        <KpiCard label="Remaining Prepaid Balance" value={formatINR(summary.remainingPrepaidPaise)} accent="amber" />
      </div>
      <DataTable data={rows} columns={columns} title="PT Credit Ledger" />
    </div>
  );
}

export function PtSchedulePage() {
  const data = useLiveQuery(async () => {
    const [sessions, members, trainers] = await Promise.all([db.ptSessions.toArray(), db.members.toArray(), db.trainers.toArray()]);
    return { sessions, memberMap: new Map(members.map((m) => [m.id, m.fullName])), trainerMap: new Map(trainers.map((t) => [t.id, t.name])) };
  }, []);

  const rows = (data?.sessions || []).map((s) => ({
    ...s,
    memberName: data?.memberMap.get(s.memberId) || 'Member',
    trainerName: data?.trainerMap.get(s.trainerId) || 'Trainer',
  }));

  const handleComplete = async (s: (typeof rows)[0]) => {
    if (s.status === 'Completed') return;
    await db.transaction('rw', [db.ptSessions, db.memberPtPackages], async () => {
      await db.ptSessions.update(s.id, { status: 'Completed', updatedAt: nowISO() });
      const pkg = await db.memberPtPackages.get(s.memberPtPackageId);
      if (pkg && pkg.availableSessions > 0) {
        const nextAvail = Math.max(0, pkg.availableSessions - 1);
        await db.memberPtPackages.update(pkg.id, {
          availableSessions: nextAvail,
          completedSessions: pkg.completedSessions + 1,
          status: nextAvail === 0 && pkg.reservedSessions === 0 ? 'Exhausted' : 'Active',
          updatedAt: nowISO(),
        });
      }
    });
    await logActivity({ module: 'PT', recordRef: s.refNo, actionType: 'Complete Session', summary: `Completed PT session for ${s.memberName}`, branchId: s.branchId });
    toast.success(`Session ${s.refNo} completed & 1 credit redeemed.`);
  };

  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Session #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'sessionDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { id: 'time', header: 'Time', accessorFn: (r) => `${r.startTime}–${r.endTime}` },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'trainerName', header: 'Trainer' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => !['Completed', 'Cancelled'].includes(row.original.status) ? (
        <Button variant="outline" size="sm" onClick={() => handleComplete(row.original)}>
          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
        </Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Personal Training Schedule" description="Manage appointments and redeem session credits atomically upon completion." />
      <DataTable data={rows} columns={columns} title="PT Schedule" />
    </div>
  );
}

export function TrainerPerformancePage() {
  const data = useLiveQuery(async () => {
    const [trainers, sessions] = await Promise.all([db.trainers.toArray(), db.ptSessions.toArray()]);
    return trainers.map((t) => {
      const own = sessions.filter((s) => s.trainerId === t.id);
      const completed = own.filter((s) => s.status === 'Completed').length;
      const hours = completed;
      const utilization = Math.min(100, Math.round((hours / 40) * 100));
      return {
        ...t,
        completedSessions: completed,
        trainingHours: hours,
        utilization,
        estimatedServiceValue: completed * t.ptRatePaise,
      };
    });
  }, []) || [];

  const columns: ColumnDef<(typeof data)[0]>[] = [
    { accessorKey: 'name', header: 'Trainer' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'assignedMembersCount', header: 'Assigned Members' },
    { accessorKey: 'completedSessions', header: 'Completed PT' },
    { accessorKey: 'trainingHours', header: 'Hours' },
    { accessorKey: 'utilization', header: 'Utilization', cell: (c) => <span className="font-semibold tabular-nums">{c.getValue() as number}%</span> },
    { accessorKey: 'estimatedServiceValue', header: 'Service Value', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'rating', header: 'Demo Feedback' },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Trainer Performance & Utilization" description="Operational utilization metrics based on completed training hours. No appearance or weight-loss rankings." />
      <DataTable data={data} columns={columns} title="Trainer Performance" />
    </div>
  );
}

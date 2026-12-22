import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, CheckCircle2, LogIn, LogOut, Printer, Search } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Input, LeoLogo, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { validateCheckInEligibility } from '@/domain/calculations';
import { BRAND } from '@/config/brand';
import type { MemberVisit, AccessException } from '@/types/models';
import { formatDate, formatDateTime, formatDurationMinutes, nowISO, uid } from '@/utils/format';

export function MemberCheckInPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const [query, setQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [lockerId, setLockerId] = useState('');

  const data = useLiveQuery(async () => {
    const [members, memberships, visits, branches, lockers] = await Promise.all([
      db.members.toArray(), db.memberships.toArray(), db.memberVisits.toArray(), db.branches.toArray(), db.lockers.toArray(),
    ]);
    return { members, memberships, visits, branches, lockers };
  }, []);

  const branchId = selectedBranchId !== 'all' ? selectedBranchId : data?.branches[0]?.id || '';
  const branch = data?.branches.find((b) => b.id === branchId);

  const matches = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.members
      .filter((m) => !q || m.fullName.toLowerCase().includes(q) || m.refNo.toLowerCase().includes(q) || m.phone.toLowerCase().includes(q))
      .slice(0, 12);
  }, [data, query]);

  const selectedMember = data?.members.find((m) => m.id === selectedMemberId) || matches[0];
  const memberMembership = data?.memberships.find((ms) => ms.memberId === selectedMember?.id && ms.status === 'Active')
    || data?.memberships.find((ms) => ms.memberId === selectedMember?.id);
  const hasOpenVisit = !!data?.visits.find((v) => v.memberId === selectedMember?.id && v.status === 'Checked In');
  const currentOcc = data?.visits.filter((v) => v.branchId === branchId && v.status === 'Checked In').length || 0;
  const availLockers = data?.lockers.filter((l) => l.branchId === branchId && l.status === 'Available') || [];

  const eligibility = validateCheckInEligibility({
    membership: memberMembership,
    branchId,
    currentBranchOccupancy: currentOcc,
    branchCapacity: branch?.capacity || 120,
    hasOpenVisit,
  });

  const handleCheckIn = async () => {
    if (!selectedMember || !eligibility.allowed) return;
    const refNo = await nextRef('VST');
    const now = nowISO();
    await db.memberVisits.add({
      id: uid(), refNo, branchId, memberId: selectedMember.id, membershipId: memberMembership?.id,
      visitType: 'Regular Gym Visit', checkInTime: now, lockerId: lockerId || undefined,
      recordedBy: 'Reception Demo', status: 'Checked In',
      createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });
    if (lockerId) {
      await db.lockers.update(lockerId, { status: 'Occupied', currentMemberId: selectedMember.id, allocatedAt: now, updatedAt: now });
    }
    await logActivity({ module: 'Access', recordRef: refNo, actionType: 'Check-In', summary: `${selectedMember.fullName} checked in.`, branchId });
    toast.success(`${selectedMember.fullName} checked in (${refNo}).`);
    setLockerId('');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Member Check-In" description="Validate membership status, branch eligibility, access hours, capacity, and duplicate visits locally." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Member ID, name, or masked phone..." />
          </div>
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
            {matches.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMemberId(m.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${selectedMember?.id === m.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-secondary/60'}`}
              >
                <div>
                  <div className="font-semibold text-foreground">{m.fullName}</div>
                  <div className="font-mono text-muted-foreground">{m.refNo} · {m.phone}</div>
                </div>
                <StatusBadge status={m.status} />
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          {selectedMember ? (
            <>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-foreground">{selectedMember.fullName}</h2>
                  <p className="text-xs font-mono text-muted-foreground">{selectedMember.refNo} · {selectedMember.city}</p>
                </div>
                <StatusBadge status={memberMembership?.status || 'None'} />
              </div>
              <div className="rounded-lg bg-secondary/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Plan</span><strong>{memberMembership?.planSnapshot.name || 'No membership'}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Expiry</span><strong>{formatDate(memberMembership?.endDate)}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Access Hours</span><strong>{memberMembership?.planSnapshot.accessHours || '—'}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Current Occupancy</span><strong className="tabular-nums">{currentOcc} / {branch?.capacity || 120}</strong></div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Optional Locker Allocation</label>
                <Select value={lockerId} onChange={(e) => setLockerId(e.target.value)}>
                  <option value="">No locker assigned</option>
                  {availLockers.slice(0, 15).map((l) => <option key={l.id} value={l.id}>{l.lockerNumber} ({l.size})</option>)}
                </Select>
              </div>
              {eligibility.allowed ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-[#7BDCA1]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> Eligible for local check-in.
                </div>
              ) : (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-[#F87171] space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold"><AlertCircle className="h-4 w-4" /> Check-In Blocked</div>
                  {eligibility.reasons.map((r) => <div key={r}>• {r}</div>)}
                </div>
              )}
              <Button className="w-full" disabled={!eligibility.allowed} onClick={handleCheckIn}>
                <LogIn className="h-4 w-4" /> Confirm Member Check-In
              </Button>
            </>
          ) : (
            <p className="py-8 text-center text-xs text-muted-foreground">Select a member to validate access.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

export function MemberCheckOutPage() {
  const data = useLiveQuery(async () => {
    const [visits, members] = await Promise.all([db.memberVisits.toArray(), db.members.toArray()]);
    return { open: visits.filter((v) => v.status === 'Checked In'), memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);

  const rows = (data?.open || []).map((v) => ({ ...v, memberName: data?.memberMap.get(v.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Visit #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'checkInTime', header: 'Checked In', cell: (c) => formatDateTime(c.getValue() as string) },
    { id: 'elapsed', header: 'Duration', accessorFn: (r) => formatDurationMinutes(r.checkInTime) },
    { accessorKey: 'visitType', header: 'Type' },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={async () => {
          const out = nowISO();
          await db.memberVisits.update(row.original.id, { status: 'Checked Out', checkOutTime: out, updatedAt: out });
          if (row.original.lockerId) {
            await db.lockers.update(row.original.lockerId, { status: 'Cleaning', currentMemberId: undefined, updatedAt: out });
          }
          toast.success(`${row.original.memberName} checked out.`);
        }}><LogOut className="h-3.5 w-3.5" /> Check Out</Button>
      ),
    },
  ];
  return <div className="space-y-5"><PageHeader title="Member Check-Out" description="Close open gym visits, calculate duration, and release assigned lockers." /><DataTable data={rows} columns={columns} title="Open Visits" emptyMessage="No gym members are currently checked in." /></div>;
}

export function AttendanceRegisterPage() {
  const data = useLiveQuery(async () => {
    const [visits, members] = await Promise.all([db.memberVisits.toArray(), db.members.toArray()]);
    return { visits, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.visits || []).map((v) => ({ ...v, memberName: data?.memberMap.get(v.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Visit #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'visitType', header: 'Visit Type' },
    { accessorKey: 'checkInTime', header: 'Check-In', cell: (c) => formatDateTime(c.getValue() as string) },
    { accessorKey: 'checkOutTime', header: 'Check-Out', cell: (c) => c.getValue() ? formatDateTime(c.getValue() as string) : 'Open' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Attendance Register" description="Complete historical log of member gym visits." /><DataTable data={rows} columns={columns} title="Attendance Register" /></div>;
}

export function DigitalMembershipCardsPage() {
  const data = useLiveQuery(async () => {
    const [members, memberships, branches] = await Promise.all([db.members.toArray(), db.memberships.toArray(), db.branches.toArray()]);
    return { members: members.slice(0, 12), memberships, branchMap: new Map(branches.map((b) => [b.id, b.name])) };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Digital Membership Cards"
        description="Demonstration membership cards with non-sensitive fictional reference QR codes. Not a real access-control credential."
        actions={<Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Cards</Button>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(data?.members || []).map((m) => {
          const ms = data?.memberships.find((x) => x.memberId === m.id);
          return (
            <div key={m.id} className="print-card rounded-card border border-[#34423A] bg-gradient-to-br from-[#151D19] to-[#203026] p-5 text-[#F4F7F5] shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <LeoLogo size={40} />
                  <div>
                    <div className="font-heading text-base font-bold text-[#C5F563]">{BRAND.shortName}</div>
                    <div className="text-[10px] text-[#B7C4BD]">{data?.branchMap.get(m.branchId) || 'LEO Fitness'}</div>
                  </div>
                </div>
                <StatusBadge status={ms?.status || m.status} />
              </div>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="text-lg font-bold text-white">{m.fullName}</div>
                  <div className="font-mono text-[#C5F563]">{m.refNo}</div>
                  <div className="text-[#B7C4BD]">{ms?.planSnapshot.name || 'Standard Plan'}</div>
                  <div className="text-[11px] text-[#91A098]">Valid until: {formatDate(ms?.endDate)}</div>
                </div>
                <div className="rounded-lg bg-white p-2">
                  <QRCodeSVG value={m.refNo} size={64} />
                </div>
              </div>
              <div className="mt-4 border-t border-white/10 pt-2 text-[9px] text-[#91A098] flex justify-between">
                <span>Demo Card — Non-Sensitive Ref</span>
                <span>Powered by Legendary One</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OccupancyHistoryPage() {
  const visits = useLiveQuery(() => db.memberVisits.toArray(), []) || [];
  const total = visits.length;
  const open = visits.filter((v) => v.status === 'Checked In').length;
  const avgDur = Math.round(visits.reduce((s, v) => s + (v.durationMinutes || 60), 0) / Math.max(1, total));
  return (
    <div className="space-y-5">
      <PageHeader title="Occupancy History" description="Recorded visit summaries and average session durations." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5"><div className="text-xs text-muted-foreground">Total Recorded Visits</div><div className="mt-1 text-3xl font-bold tabular-nums">{total}</div></Card>
        <Card className="p-5"><div className="text-xs text-muted-foreground">Currently Open Sessions</div><div className="mt-1 text-3xl font-bold tabular-nums text-primary">{open}</div></Card>
        <Card className="p-5"><div className="text-xs text-muted-foreground">Avg Recorded Duration</div><div className="mt-1 text-3xl font-bold tabular-nums text-[#38BDA7]">{avgDur} min</div></Card>
      </div>
    </div>
  );
}

export function AccessExceptionsPage() {
  const data = useLiveQuery(async () => {
    const [exc, members] = await Promise.all([db.accessExceptions.toArray(), db.members.toArray()]);
    return { exc, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.exc || []).map((e) => ({ ...e, memberName: data?.memberMap.get(e.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'exceptionType', header: 'Exception Type' },
    { accessorKey: 'approvedBy', header: 'Approved By' },
    { accessorKey: 'timestamp', header: 'Timestamp', cell: (c) => formatDateTime(c.getValue() as string) },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Access Exceptions" description="Recorded supervisor overrides and grace entries." /><DataTable data={rows} columns={columns} title="Access Exceptions" /></div>;
}

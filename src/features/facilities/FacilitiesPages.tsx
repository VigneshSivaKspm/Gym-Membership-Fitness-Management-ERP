import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import type { Equipment, MaintenanceRecord, Locker, CleaningTask } from '@/types/models';
import { formatDate, formatINR, nowISO } from '@/utils/format';

export function BranchesPage() {
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Gym Branches" description="Multi-branch configuration across 5 fictional Tamil Nadu locations." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {branches.map((b) => (
          <Card key={b.id} className="p-5 space-y-2 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground">{b.name}</h3>
                <p className="text-muted-foreground">{b.location}, {b.city}</p>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <div className="pt-2 space-y-1 border-t border-border">
              <div><span className="text-muted-foreground">Manager:</span> <strong>{b.managerName}</strong></div>
              <div><span className="text-muted-foreground">Hours:</span> {b.openingTime} – {b.closingTime}</div>
              <div><span className="text-muted-foreground">Configured Capacity:</span> <strong>{b.capacity}</strong> members</div>
              <div><span className="text-muted-foreground">Lockers:</span> {b.lockerCount}</div>
              <div className="font-mono text-muted-foreground">{b.phone} · {b.email}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function WorkoutZonesPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const zones = useLiveQuery(() => db.workoutZones.toArray(), []) || [];
  const filtered = zones.filter((z) => selectedBranchId === 'all' || z.branchId === selectedBranchId);
  const columns: ColumnDef<(typeof filtered)[0]>[] = [
    { accessorKey: 'refNo', header: 'Code', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Zone Name' },
    { accessorKey: 'zoneType', header: 'Type' },
    { id: 'occ', header: 'Occ / Cap', accessorFn: (z) => `${z.currentOccupancy} / ${z.capacity}` },
    { accessorKey: 'supervisorName', header: 'Supervisor' },
    { accessorKey: 'openingHours', header: 'Hours' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Workout Zones" description="Configured operational zone capacities (not certified building limits)." /><DataTable data={filtered} columns={columns} title="Workout Zones" /></div>;
}

export function EquipmentPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const items = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const filtered = items.filter((e) => selectedBranchId === 'all' || e.branchId === selectedBranchId);
  const columns: ColumnDef<Equipment>[] = [
    { accessorKey: 'assetTag', header: 'Asset Tag', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Equipment' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'brand', header: 'Brand (Demo)' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'serviceableQuantity', header: 'Serviceable' },
    { accessorKey: 'condition', header: 'Condition' },
    { accessorKey: 'nextMaintenance', header: 'Next Maint.', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Equipment Inventory" description="Serialized and quantity-based gym assets register." /><DataTable data={filtered} columns={columns} title="Equipment Inventory" /></div>;
}

export function MaintenancePage() {
  const records = useLiveQuery(() => db.maintenanceRecords.toArray(), []) || [];
  const columns: ColumnDef<MaintenanceRecord>[] = [
    { accessorKey: 'refNo', header: 'Ticket #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'equipmentName', header: 'Equipment' },
    { accessorKey: 'maintenanceType', header: 'Type' },
    { accessorKey: 'issue', header: 'Reported Issue' },
    { accessorKey: 'priority', header: 'Priority', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    { accessorKey: 'estimatedCostPaise', header: 'Est. Cost', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status !== 'Completed' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.maintenanceRecords.update(row.original.id, { status: 'Completed', updatedAt: nowISO() });
          await db.equipment.update(row.original.equipmentId, { status: 'Available', condition: 'Good', updatedAt: nowISO() });
          toast.success('Maintenance completed & equipment returned to service.');
        }}>Complete</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Equipment Maintenance" description="Preventive and corrective maintenance log. Explicit completion required before equipment returns to service." /><DataTable data={records} columns={columns} title="Equipment Maintenance" /></div>;
}

export function LockersPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const lockers = useLiveQuery(() => db.lockers.toArray(), []) || [];
  const filtered = lockers.filter((l) => selectedBranchId === 'all' || l.branchId === selectedBranchId);
  const columns: ColumnDef<Locker>[] = [
    { accessorKey: 'lockerNumber', header: 'Locker #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'zone', header: 'Zone' },
    { accessorKey: 'size', header: 'Size' },
    { accessorKey: 'depositPaise', header: 'Refundable Deposit', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Occupied' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.lockers.update(row.original.id, { status: 'Available', currentMemberId: undefined, updatedAt: nowISO() });
          toast.success(`Locker ${row.original.lockerNumber} released.`);
        }}>Release</Button>
      ) : row.original.status === 'Cleaning' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.lockers.update(row.original.id, { status: 'Available', updatedAt: nowISO() });
          toast.success(`Locker ${row.original.lockerNumber} ready.`);
        }}>Mark Ready</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Locker Management" description="Track locker allocations, cleaning status, and refundable deposits (separate from revenue)." /><DataTable data={filtered} columns={columns} title="Lockers" /></div>;
}

export function CleaningTasksPage() {
  const tasks = useLiveQuery(() => db.cleaningTasks.toArray(), []) || [];
  const columns: ColumnDef<CleaningTask>[] = [
    { accessorKey: 'refNo', header: 'Task #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'zoneName', header: 'Zone' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'assignedTo', header: 'Assigned To' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'dueTime', header: 'Due Time' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status !== 'Completed' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.cleaningTasks.update(row.original.id, { status: 'Completed', updatedAt: nowISO() });
          toast.success('Cleaning task completed.');
        }}>Done</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Cleaning & Facility Tasks" description="Operational facility hygiene checklists." /><DataTable data={tasks} columns={columns} title="Cleaning Tasks" /></div>;
}

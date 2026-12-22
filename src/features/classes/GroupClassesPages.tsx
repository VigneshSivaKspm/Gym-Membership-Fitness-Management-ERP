import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { DataTable } from '@/components/tables/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { calculateClassFillRate } from '@/domain/calculations';
import type { FitnessClass, ClassOccurrence } from '@/types/models';
import { formatDate, formatINR, nowISO } from '@/utils/format';

export function ClassCataloguePage() {
  const classes = useLiveQuery(() => db.fitnessClasses.toArray(), []) || [];
  const columns: ColumnDef<FitnessClass>[] = [
    { accessorKey: 'refNo', header: 'Code', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Class Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'level', header: 'Experience Level' },
    { accessorKey: 'durationMinutes', header: 'Minutes' },
    { accessorKey: 'maxCapacity', header: 'Capacity' },
    { accessorKey: 'dropInPricePaise', header: 'Drop-In Fee', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Fitness Class Catalogue" description="Configurable group fitness classes and studio capacities." /><DataTable data={classes} columns={columns} title="Class Catalogue" /></div>;
}

export function ClassTimetablePage() {
  const data = useLiveQuery(async () => {
    const [occs, trainers] = await Promise.all([db.classOccurrences.toArray(), db.trainers.toArray()]);
    return { occs, trainerMap: new Map(trainers.map((t) => [t.id, t.name])) };
  }, []);
  const rows = (data?.occs || []).map((o) => ({
    ...o,
    instructorName: data?.trainerMap.get(o.instructorId) || 'Instructor',
    fillRate: calculateClassFillRate(o),
  }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Slot #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'className', header: 'Class' },
    { accessorKey: 'instructorName', header: 'Instructor' },
    { accessorKey: 'sessionDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'startTime', header: 'Time', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { id: 'seats', header: 'Reserved / Cap', accessorFn: (r) => `${r.reservedCount} / ${r.capacity}` },
    { accessorKey: 'waitlistCount', header: 'Waitlist' },
    { accessorKey: 'fillRate', header: 'Fill %', cell: (c) => <span className="tabular-nums font-semibold">{c.getValue() as number}%</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Group Class Timetable" description="Upcoming and historical scheduled class occurrences with live capacity utilization." /><DataTable data={rows} columns={columns} title="Class Timetable" /></div>;
}

export function ClassReservationsPage({ waitlistOnly = false }: { waitlistOnly?: boolean }) {
  const data = useLiveQuery(async () => {
    const [res, members] = await Promise.all([db.classReservations.toArray(), db.members.toArray()]);
    return {
      list: waitlistOnly ? res.filter((r) => r.status === 'Waitlisted') : res,
      memberMap: new Map(members.map((m) => [m.id, m.fullName])),
    };
  }, [waitlistOnly]);
  const rows = (data?.list || []).map((r) => ({ ...r, memberName: data?.memberMap.get(r.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Booking #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'className', header: 'Class' },
    { accessorKey: 'sessionDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'startTime', header: 'Time' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Waitlisted' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.classReservations.update(row.original.id, { status: 'Confirmed', queuePosition: undefined, updatedAt: nowISO() });
          toast.success(`Promoted ${row.original.memberName} from waitlist.`);
        }}>Promote</Button>
      ) : row.original.status === 'Confirmed' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.classReservations.update(row.original.id, { status: 'Attended', updatedAt: nowISO() });
          toast.success('Attendance recorded.');
        }}>Mark Attended</Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader
        title={waitlistOnly ? 'Group Class Waiting Lists' : 'Group Class Reservations & Attendance'}
        description={waitlistOnly ? 'Promote eligible waitlisted members when seats open.' : 'Manage confirmed reservations, attendance check-ins, and completions.'}
      />
      <DataTable data={rows} columns={columns} title={waitlistOnly ? 'Waiting Lists' : 'Class Reservations'} />
    </div>
  );
}

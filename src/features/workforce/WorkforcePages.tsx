import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { DataTable } from '@/components/tables/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import type { Employee, EmployeeShift, EmployeeLeave, StaffAttendance, CommissionRecord, StaffPayment } from '@/types/models';
import { formatDate, formatINR, nowISO } from '@/utils/format';

export function EmployeesPage() {
  const rows = useLiveQuery(() => db.employees.toArray(), []) || [];
  const columns: ColumnDef<Employee>[] = [
    { accessorKey: 'refNo', header: 'Emp ID', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'employmentType', header: 'Type' },
    { accessorKey: 'joiningDate', header: 'Joined', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'monthlySalaryPaise', header: 'Base Comp.', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Employee Directory" description="Fictional gym workforce profiles (no real identity or banking data stored)." /><DataTable data={rows} columns={columns} title="Employees" /></div>;
}

export function StaffSkillsPage() {
  const rows = useLiveQuery(() => db.employees.toArray(), []) || [];
  const data = rows.map((e) => ({ ...e, skillsList: e.skills.join(', ') }));
  const columns: ColumnDef<(typeof data)[0]>[] = [
    { accessorKey: 'refNo', header: 'Emp ID', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Employee' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'skillsList', header: 'Internal Skills (Demo)' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Staff Skills" description="Fictional internal skill tags used for class and training assignment." /><DataTable data={data} columns={columns} title="Staff Skills" /></div>;
}

export function StaffShiftsPage() {
  const rows = useLiveQuery(() => db.employeeShifts.toArray(), []) || [];
  const columns: ColumnDef<EmployeeShift>[] = [
    { accessorKey: 'refNo', header: 'Shift #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'shiftDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { id: 'slot', header: 'Hours', accessorFn: (s) => `${s.startTime} – ${s.endTime}` },
    { accessorKey: 'breakMinutes', header: 'Break (m)' },
    { accessorKey: 'duty', header: 'Duty' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Staff Shift Scheduling" description="Scheduled workforce shifts with conflict-aware planning." /><DataTable data={rows} columns={columns} title="Staff Shifts" /></div>;
}

export function StaffAttendancePage() {
  const rows = useLiveQuery(() => db.staffAttendance.toArray(), []) || [];
  const columns: ColumnDef<StaffAttendance>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'attendanceDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'checkIn', header: 'In', cell: (c) => (c.getValue() as string) || '—' },
    { accessorKey: 'checkOut', header: 'Out', cell: (c) => (c.getValue() as string) || '—' },
    { accessorKey: 'workingHours', header: 'Hours' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Staff Attendance" description="Manual demonstration staff attendance register (no biometric integration)." /><DataTable data={rows} columns={columns} title="Staff Attendance" /></div>;
}

export function StaffLeavePage() {
  const rows = useLiveQuery(() => db.employeeLeave.toArray(), []) || [];
  const columns: ColumnDef<EmployeeLeave>[] = [
    { accessorKey: 'refNo', header: 'Leave #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'leaveType', header: 'Type' },
    { accessorKey: 'startDate', header: 'From', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'endDate', header: 'To', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Pending' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.employeeLeave.update(row.original.id, { status: 'Approved', approvedBy: 'Demo Manager', updatedAt: nowISO() });
          toast.success('Leave approved.');
        }}>Approve</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Employee Leave" description="Review leave requests before adjusting affected schedules." /><DataTable data={rows} columns={columns} title="Employee Leave" /></div>;
}

export function StaffCommissionsPage() {
  const rows = useLiveQuery(() => db.commissionRecords.toArray(), []) || [];
  const columns: ColumnDef<CommissionRecord>[] = [
    { accessorKey: 'refNo', header: 'Comm #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'sourceType', header: 'Source' },
    { accessorKey: 'sourceRefNo', header: 'Source Ref', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'baseAmountPaise', header: 'Base', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'ratePercent', header: 'Rate %', cell: (c) => `${c.getValue() as number}%` },
    { accessorKey: 'commissionPaise', header: 'Commission', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Pending' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.commissionRecords.update(row.original.id, { status: 'Approved', updatedAt: nowISO() });
          toast.success('Commission approved.');
        }}>Approve</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Staff Commissions" description="Snapshot-based commission ledger avoiding duplicate allocation." /><DataTable data={rows} columns={columns} title="Staff Commissions" /></div>;
}

export function StaffCompensationPage() {
  const rows = useLiveQuery(() => db.staffPayments.toArray(), []) || [];
  const columns: ColumnDef<StaffPayment>[] = [
    { accessorKey: 'refNo', header: 'Pay #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'period', header: 'Period' },
    { accessorKey: 'basePayPaise', header: 'Base', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'commissionPaise', header: 'Commission', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'totalPayablePaise', header: 'Total Payable', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Compensation Records" description="Local demonstration compensation records — no statutory payroll claims or bank transfers." /><DataTable data={rows} columns={columns} title="Staff Compensation" /></div>;
}

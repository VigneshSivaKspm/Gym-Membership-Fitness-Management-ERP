import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { FileBarChart, FileSpreadsheet, FileText, Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, KpiCard, PageHeader } from '@/components/ui/primitives';
import { exportTablePDF, exportTableExcel } from '@/utils/exportDocs';
import { downloadCSV, formatDate, formatINRPlain } from '@/utils/format';

export function MembershipAnalyticsPage() {
  const data = useLiveQuery(async () => {
    const [memberships, members, branches] = await Promise.all([db.memberships.toArray(), db.members.toArray(), db.branches.toArray()]);
    const statusMap = new Map<string, number>();
    memberships.forEach((m) => statusMap.set(m.status, (statusMap.get(m.status) || 0) + 1));
    const chartData = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));
    return { memberships, members, branches, chartData };
  }, []);
  if (!data) return null;
  const active = data.memberships.filter((m) => m.status === 'Active').length;
  const renewed = data.memberships.filter((m) => m.renewalCount > 0).length;
  const expired = data.memberships.filter((m) => m.status === 'Expired').length;
  return (
    <div className="space-y-5">
      <PageHeader title="Membership Analytics" description="Retention, renewal, and membership lifecycle distribution across branches." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Members" value={data.members.length} accent="cyan" />
        <KpiCard label="Active Terms" value={active} accent="lime" />
        <KpiCard label="Renewed Terms" value={renewed} accent="teal" />
        <KpiCard label="Expired Terms" value={expired} accent="rose" />
      </div>
      <Card className="p-5">
        <h3 className="text-sm font-bold mb-4">Membership Lifecycle Breakdown</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="status" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" fill="#C5F563" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function EngagementAnalyticsPage() {
  const data = useLiveQuery(async () => {
    const [visits, logs, challenges, classRes] = await Promise.all([
      db.memberVisits.toArray(), db.workoutLogs.toArray(), db.fitnessChallenges.toArray(), db.classReservations.toArray(),
    ]);
    return { visits: visits.length, logs: logs.length, challenges: challenges.length, attendedClasses: classRes.filter((r) => r.status === 'Attended').length };
  }, []);
  if (!data) return null;
  return (
    <div className="space-y-5">
      <PageHeader title="Fitness Engagement Analytics" description="Participation-focused engagement metrics. Members are never ranked by body weight or appearance." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Recorded Visits" value={data.visits} accent="lime" />
        <KpiCard label="Workout Log Entries" value={data.logs} accent="teal" />
        <KpiCard label="Class Attendances" value={data.attendedClasses} accent="cyan" />
        <KpiCard label="Active Challenges" value={data.challenges} accent="amber" />
      </div>
    </div>
  );
}

export function BranchPerformancePage() {
  const data = useLiveQuery(async () => {
    const [branches, memberships, payments, expenses] = await Promise.all([
      db.branches.toArray(), db.memberships.toArray(), db.customerPayments.toArray(), db.expenses.toArray(),
    ]);
    return branches.map((b) => ({
      city: b.city,
      activeMembers: memberships.filter((m) => m.branchId === b.id && m.status === 'Active').length,
      collections: Math.round(payments.filter((p) => p.branchId === b.id && p.status === 'Completed').reduce((s, p) => s + p.amountPaise, 0) / 100),
      expenses: Math.round(expenses.filter((e) => e.branchId === b.id && e.status === 'Approved').reduce((s, e) => s + e.amountPaise, 0) / 100),
    }));
  }, []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Branch Performance Comparison" description="Side-by-side revenue, expenses, and active member counts across all 5 branches." />
      <Card className="p-5">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="city" stroke="var(--text-muted)" fontSize={12} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="collections" name="Collections (₹)" fill="#C5F563" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses (₹)" fill="#F87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

const REPORT_CATEGORIES = [
  { group: 'Membership', items: ['Active Membership Report', 'New Membership Report', 'Membership Renewal Report', 'Expiring Membership Report', 'Frozen Membership Report', 'Member Retention Report'] },
  { group: 'Attendance & PT', items: ['Daily Attendance Register', 'Branch Occupancy Report', 'PT Package Sales', 'PT Session Balance', 'Trainer Utilization Report', 'Trainer Commission Report'] },
  { group: 'Classes & Facilities', items: ['Class Attendance Report', 'Class Occupancy Report', 'Equipment Inventory Report', 'Equipment Maintenance Report', 'Locker Usage Report', 'Cleaning Task Report'] },
  { group: 'Financial & Inventory', items: ['Membership Invoice Register', 'Recorded Collections Report', 'Outstanding Receivables', 'Operating Expense Report', 'Daily Cash Closing Report', 'Product Inventory & Low Stock'] },
];

export function ReportsCentrePage() {
  const [busy, setBusy] = useState<string | null>(null);

  const buildReportRows = async (title: string): Promise<{ headers: string[]; rows: (string | number)[][] }> => {
    if (title.includes('Membership')) {
      const [ms, members] = await Promise.all([db.memberships.toArray(), db.members.toArray()]);
      const map = new Map(members.map((m) => [m.id, m.fullName]));
      return {
        headers: ['Ref', 'Member', 'Plan', 'Start', 'Expiry', 'Status'],
        rows: ms.slice(0, 120).map((m) => [m.refNo, map.get(m.memberId) || 'Member', m.planSnapshot.name, formatDate(m.startDate), formatDate(m.endDate), m.status]),
      };
    }
    if (title.includes('Attendance') || title.includes('Occupancy')) {
      const [vs, members] = await Promise.all([db.memberVisits.toArray(), db.members.toArray()]);
      const map = new Map(members.map((m) => [m.id, m.fullName]));
      return {
        headers: ['Visit #', 'Member', 'Type', 'Check-In', 'Status'],
        rows: vs.slice(0, 120).map((v) => [v.refNo, map.get(v.memberId) || 'Member', v.visitType, formatDate(v.checkInTime), v.status]),
      };
    }
    if (title.includes('Equipment') || title.includes('Maintenance')) {
      const eq = await db.equipment.toArray();
      return {
        headers: ['Asset Tag', 'Equipment', 'Category', 'Qty', 'Condition', 'Status'],
        rows: eq.map((e) => [e.assetTag, e.name, e.category, e.quantity, e.condition, e.status]),
      };
    }
    if (title.includes('Product') || title.includes('Stock')) {
      const pr = await db.products.toArray();
      return {
        headers: ['SKU', 'Product', 'Category', 'Stock', 'Min Qty', 'Status'],
        rows: pr.map((p) => [p.sku, p.name, p.category, p.stockQty, p.minStockQty, p.status]),
      };
    }
    if (title.includes('Expense')) {
      const ex = await db.expenses.toArray();
      return {
        headers: ['Ref', 'Date', 'Category', 'Description', 'Amount', 'Status'],
        rows: ex.map((e) => [e.refNo, formatDate(e.expenseDate), e.category, e.description, formatINRPlain(e.amountPaise), e.status]),
      };
    }
    const inv = await db.invoices.toArray();
    return {
      headers: ['Invoice #', 'Customer', 'Type', 'Date', 'Total', 'Status'],
      rows: inv.slice(0, 120).map((i) => [i.refNo, i.customerName, i.invoiceType, formatDate(i.issueDate), formatINRPlain(i.grandTotalPaise), i.status]),
    };
  };

  const runExport = async (title: string, fmt: 'pdf' | 'xlsx' | 'csv') => {
    setBusy(`${title}-${fmt}`);
    try {
      const { headers, rows } = await buildReportRows(title);
      if (fmt === 'csv') downloadCSV(`${title.toLowerCase().replace(/\s+/g, '-')}.csv`, headers, rows);
      else if (fmt === 'xlsx') await exportTableExcel({ title, headers, rows });
      else await exportTablePDF({ title, headers, rows, summaryLines: [`Generated live from local IndexedDB · Records: ${rows.length}`] });
      toast.success(`${title} exported as ${fmt.toUpperCase()}.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics Centre" description="Dynamic PDF, Excel, and CSV report generation powered directly by your local database." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {REPORT_CATEGORIES.map((cat) => (
          <Card key={cat.group} className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileBarChart className="h-4 w-4 text-primary" /> {cat.group} Reports
            </h3>
            <div className="space-y-2">
              {cat.items.map((item) => (
                <div key={item} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-3 py-2 text-xs">
                  <span className="font-medium text-foreground">{item}</span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" disabled={busy !== null} onClick={() => runExport(item, 'csv')}><Download className="h-3 w-3" /> CSV</Button>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" disabled={busy !== null} onClick={() => runExport(item, 'xlsx')}><FileSpreadsheet className="h-3 w-3" /> XLSX</Button>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" disabled={busy !== null} onClick={() => runExport(item, 'pdf')}><FileText className="h-3 w-3" /> PDF</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

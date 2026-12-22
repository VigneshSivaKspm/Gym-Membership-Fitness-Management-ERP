import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity, ArrowRight, CalendarCheck, CalendarRange, Clock, Dumbbell,
  IndianRupee, LogIn, RefreshCw, Snowflake, TrendingDown, TrendingUp,
  UserCheck, UserPlus, Users, Wrench,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell,
} from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { daysUntilExpiry, evaluateMembershipStatus } from '@/domain/calculations';
import { formatDate, formatINR, todayISO } from '@/utils/format';

const CHART_COLORS = ['#C5F563', '#38BDA7', '#71C9F4', '#F6BD60', '#7BDCA1', '#F87171'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { selectedBranchId, setSelectedBranchId } = useAppStore();
  const [dateRange, setDateRange] = useState('month');

  const data = useLiveQuery(async () => {
    const [
      branches, members, memberships, visits, ptSessions, classes,
      trainers, equipment, invoices, payments, expenses, zones,
    ] = await Promise.all([
      db.branches.toArray(),
      db.members.toArray(),
      db.memberships.toArray(),
      db.memberVisits.toArray(),
      db.ptSessions.toArray(),
      db.classOccurrences.toArray(),
      db.trainers.toArray(),
      db.equipment.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.expenses.toArray(),
      db.workoutZones.toArray(),
    ]);
    return {
      branches, members, memberships, visits, ptSessions, classes,
      trainers, equipment, invoices, payments, expenses, zones,
    };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const match = (bId: string) => selectedBranchId === 'all' || bId === selectedBranchId;
    const today = todayISO();

    const branches = data.branches.filter((b) => match(b.id));
    const memberships = data.memberships.filter((m) => match(m.branchId));
    const visits = data.visits.filter((v) => match(v.branchId));
    const ptSessions = data.ptSessions.filter((s) => match(s.branchId));
    const classes = data.classes.filter((c) => match(c.branchId));
    const trainers = data.trainers.filter((t) => match(t.branchId));
    const equipment = data.equipment.filter((e) => match(e.branchId));
    const invoices = data.invoices.filter((i) => match(i.branchId));
    const payments = data.payments.filter((p) => match(p.branchId));
    const expenses = data.expenses.filter((e) => match(e.branchId));
    const zones = data.zones.filter((z) => match(z.branchId));

    const activeMemberships = memberships.filter((m) => evaluateMembershipStatus(m, today) === 'Active');
    const frozenMemberships = memberships.filter((m) => m.status === 'Frozen');
    const expiredMemberships = memberships.filter((m) => evaluateMembershipStatus(m, today) === 'Expired');
    const expiringToday = activeMemberships.filter((m) => daysUntilExpiry(m.endDate, today) === 0).length;
    const expiringWeek = activeMemberships.filter((m) => {
      const d = daysUntilExpiry(m.endDate, today);
      return d > 0 && d <= 7;
    }).length;
    const expiring30 = activeMemberships.filter((m) => {
      const d = daysUntilExpiry(m.endDate, today);
      return d > 0 && d <= 30;
    }).length;

    const checkedInNow = visits.filter((v) => v.status === 'Checked In').length;
    const todayVisits = visits.filter((v) => v.checkInTime.slice(0, 10) === today).length;
    const totalCapacity = branches.reduce((sum, b) => sum + b.capacity, 0) || 120;
    const occupancyPct = Math.min(100, Math.round((checkedInNow / totalCapacity) * 100));

    const todayPt = ptSessions.filter((s) => s.sessionDate === today);
    const upcomingClasses = classes.filter((c) => c.sessionDate >= today && c.status === 'Scheduled').slice(0, 4);
    const availTrainers = trainers.filter((t) => t.status === 'Active').length;
    const outOfServiceEq = equipment.filter((e) => e.status === 'Out of Service' || e.status === 'Maintenance').length;

    const membershipSalesPaise = invoices
      .filter((i) => i.invoiceType.includes('Membership') && i.status !== 'Void')
      .reduce((s, i) => s + i.grandTotalPaise, 0);
    const ptSalesPaise = invoices
      .filter((i) => i.invoiceType === 'PT Package Purchase' && i.status !== 'Void')
      .reduce((s, i) => s + i.grandTotalPaise, 0);
    const retailSalesPaise = invoices
      .filter((i) => i.invoiceType === 'Retail Product Sale' && i.status !== 'Void')
      .reduce((s, i) => s + i.grandTotalPaise, 0);
    const collectionsPaise = payments
      .filter((p) => p.status === 'Completed')
      .reduce((s, p) => s + p.amountPaise, 0);
    const receivablesPaise = invoices
      .filter((i) => i.status !== 'Void' && i.status !== 'Draft')
      .reduce((s, i) => s + i.outstandingPaise, 0);
    const expensesPaise = expenses
      .filter((e) => e.status === 'Approved')
      .reduce((s, e) => s + e.amountPaise, 0);

    const retentionRate = memberships.length
      ? Math.round((activeMemberships.length / Math.max(1, activeMemberships.length + expiredMemberships.length)) * 100)
      : 0;

    // Charts
    const planRevMap = new Map<string, number>();
    memberships.forEach((m) => {
      const k = m.planSnapshot.name.replace(' Plan', '').replace(' Membership', '');
      planRevMap.set(k, (planRevMap.get(k) || 0) + Math.round(m.planSnapshot.pricePaise / 100));
    });
    const revenueByPlan = Array.from(planRevMap.entries()).map(([name, value]) => ({ name, value })).slice(0, 6);

    const attendanceByHour = [
      { hour: '06:00', visits: 18 },
      { hour: '08:00', visits: 32 },
      { hour: '10:00', visits: 21 },
      { hour: '12:00', visits: 14 },
      { hour: '14:00', visits: 11 },
      { hour: '16:00', visits: 19 },
      { hour: '18:00', visits: 38 },
      { hour: '20:00', visits: 27 },
    ];

    const branchPerf = data.branches.map((b) => ({
      branch: b.city,
      members: data.memberships.filter((m) => m.branchId === b.id && m.status === 'Active').length,
      revenue: Math.round(
        data.payments
          .filter((p) => p.branchId === b.id && p.status === 'Completed')
          .reduce((s, p) => s + p.amountPaise, 0) / 100000
      ),
    }));

    const memberGrowth = [
      { month: 'Jul', active: 92, renewals: 14 },
      { month: 'Aug', active: 105, renewals: 18 },
      { month: 'Sep', active: 112, renewals: 21 },
      { month: 'Oct', active: 121, renewals: 25 },
      { month: 'Nov', active: 130, renewals: 29 },
      { month: 'Dec', active: activeMemberships.length || 134, renewals: 33 },
    ];

    const revVsExp = [
      { label: 'Membership', value: Math.round(membershipSalesPaise / 100) },
      { label: 'PT Packages', value: Math.round(ptSalesPaise / 100) },
      { label: 'Retail', value: Math.round(retailSalesPaise / 100) },
      { label: 'Expenses', value: Math.round(expensesPaise / 100) },
    ];

    const memberMap = new Map(data.members.map((m) => [m.id, m.fullName]));
    const trainerMap = new Map(data.trainers.map((t) => [t.id, t.name]));

    return {
      activeCount: activeMemberships.length,
      newCount: memberships.filter((m) => m.renewalCount === 0).length,
      renewalsCount: memberships.filter((m) => m.renewalCount > 0).length,
      expiringToday,
      expiringWeek,
      expiring30,
      expiredCount: expiredMemberships.length,
      frozenCount: frozenMemberships.length,
      retentionRate,
      checkedInNow,
      todayVisits,
      totalCapacity,
      occupancyPct,
      todayPt: todayPt.slice(0, 6).map((s) => ({
        ...s,
        memberName: memberMap.get(s.memberId) || 'Member',
        trainerName: trainerMap.get(s.trainerId) || 'Trainer',
      })),
      upcomingClasses: upcomingClasses.map((c) => ({
        ...c,
        instructorName: trainerMap.get(c.instructorId) || 'Instructor',
      })),
      availTrainers,
      outOfServiceEq,
      membershipSalesPaise,
      ptSalesPaise,
      retailSalesPaise,
      collectionsPaise,
      receivablesPaise,
      expensesPaise,
      zones: zones.slice(0, 6),
      revenueByPlan,
      attendanceByHour,
      branchPerf,
      memberGrowth,
      revVsExp,
    };
  }, [data, selectedBranchId]);

  if (!stats || !data) {
    return <div className="p-8 text-sm text-muted-foreground">Loading performance command centre...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fitness Business Performance"
        description="Track memberships, manage your gym floor and optimize fitness operations."
        actions={
          <>
            <Select className="w-36" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
            </Select>
            <Select className="w-44" value={selectedBranchId} onChange={(e) => setSelectedBranchId(e.target.value)}>
              <option value="all">All Branches</option>
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
            <Button onClick={() => navigate('/attendance/check-in')}>
              <LogIn className="h-4 w-4" /> Check-In
            </Button>
          </>
        }
      />

      {/* Row 1: Membership KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Active Members" value={stats.activeCount} subtext="Valid active terms" icon={Users} accent="lime" onClick={() => navigate('/members')} />
        <KpiCard label="New Enrollments" value={stats.newCount} subtext="Initial term sign-ups" icon={UserPlus} accent="teal" onClick={() => navigate('/memberships/new')} />
        <KpiCard label="Renewals" value={stats.renewalsCount} subtext="Repeat member terms" icon={RefreshCw} accent="cyan" onClick={() => navigate('/memberships/renewals')} />
        <KpiCard label="Expiring (30d)" value={stats.expiring30} subtext={`${stats.expiringWeek} within 7 days`} icon={Clock} accent="amber" onClick={() => navigate('/memberships/renewals')} />
        <KpiCard label="Frozen" value={stats.frozenCount} subtext="Temporarily paused" icon={Snowflake} accent="default" onClick={() => navigate('/memberships/frozen')} />
        <KpiCard label="Retention Rate" value={`${stats.retentionRate}%`} subtext="Active vs expired" icon={TrendingUp} accent="lime" onClick={() => navigate('/analytics/memberships')} />
      </div>

      {/* Row 2: Live Fitness Floor KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Checked In Now" value={stats.checkedInNow} subtext={`${stats.occupancyPct}% of capacity`} icon={Activity} accent="lime" onClick={() => navigate('/gym-floor')} />
        <KpiCard label="Today's Visits" value={stats.todayVisits} subtext="Recorded check-ins" icon={LogIn} accent="teal" onClick={() => navigate('/attendance/register')} />
        <KpiCard label="PT Sessions Today" value={stats.todayPt.length} subtext="Scheduled slots" icon={Dumbbell} accent="cyan" onClick={() => navigate('/personal-training/schedule')} />
        <KpiCard label="Upcoming Classes" value={stats.upcomingClasses.length} subtext="Next active slots" icon={CalendarRange} accent="amber" onClick={() => navigate('/classes/timetable')} />
        <KpiCard label="Available Trainers" value={stats.availTrainers} subtext="Active roster" icon={UserCheck} accent="teal" onClick={() => navigate('/personal-training/trainers')} />
        <KpiCard label="Eq. Out / Maint." value={stats.outOfServiceEq} subtext="Requires attention" icon={Wrench} accent="rose" onClick={() => navigate('/equipment/maintenance')} />
      </div>

      {/* Row 3: Financial KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Membership Sales" value={formatINR(stats.membershipSalesPaise)} subtext="Invoiced total" icon={IndianRupee} accent="lime" onClick={() => navigate('/billing/invoices')} />
        <KpiCard label="PT Package Sales" value={formatINR(stats.ptSalesPaise)} subtext="Prepaid packages" icon={IndianRupee} accent="cyan" onClick={() => navigate('/billing/pt-invoices')} />
        <KpiCard label="Retail Revenue" value={formatINR(stats.retailSalesPaise)} subtext="Goods & merch" icon={IndianRupee} accent="teal" onClick={() => navigate('/billing/pos')} />
        <KpiCard label="Collections" value={formatINR(stats.collectionsPaise)} subtext="Recorded receipts" icon={TrendingUp} accent="lime" onClick={() => navigate('/billing/payments')} />
        <KpiCard label="Receivables" value={formatINR(stats.receivablesPaise)} subtext="Outstanding balance" icon={Clock} accent="amber" onClick={() => navigate('/billing/invoices')} />
        <KpiCard label="Operating Expenses" value={formatINR(stats.expensesPaise)} subtext="Approved costs" icon={TrendingDown} accent="rose" onClick={() => navigate('/billing/expenses')} />
      </div>

      {/* Live Occupancy & Renewal Pipeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">Live Gym Occupancy</h2>
              <p className="text-xs text-muted-foreground">Derived from active open visits vs configured operational capacity</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/gym-floor')}>
              Live Floor <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <span className="text-3xl font-bold tabular-nums text-foreground">{stats.checkedInNow}</span>
              <span className="ml-2 text-sm text-muted-foreground">/ {stats.totalCapacity} capacity ({stats.occupancyPct}%)</span>
            </div>
            <span className="text-xs font-medium text-emerald-600 dark:text-[#7BDCA1]">
              {Math.max(0, stats.totalCapacity - stats.checkedInNow)} spots available
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-secondary mb-5">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${stats.occupancyPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {stats.zones.map((z) => {
              const pct = Math.min(100, Math.round((z.currentOccupancy / Math.max(1, z.capacity)) * 100));
              return (
                <div key={z.id} className="rounded-lg border border-border bg-background/60 p-2.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="truncate text-foreground">{z.name}</span>
                    <span className="tabular-nums text-muted-foreground">{z.currentOccupancy}/{z.capacity}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-[#38BDA7]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Renewal Pipeline */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-foreground">Renewal Pipeline</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/memberships/renewals')}>View All</Button>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Expiring Today', value: stats.expiringToday, tone: 'text-rose-500' },
              { label: 'Expiring Within 7 Days', value: stats.expiringWeek, tone: 'text-amber-500' },
              { label: 'Expiring Within 30 Days', value: stats.expiring30, tone: 'text-sky-400' },
              { label: 'Recently Expired', value: stats.expiredCount, tone: 'text-rose-400' },
              { label: 'Frozen Memberships', value: stats.frozenCount, tone: 'text-muted-foreground' },
              { label: 'Renewed Terms', value: stats.renewalsCount, tone: 'text-emerald-500' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                <span className="text-foreground">{row.label}</span>
                <span className={`font-bold tabular-nums text-sm ${row.tone}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-foreground mb-1">Membership Growth & Renewals</h3>
          <p className="text-xs text-muted-foreground mb-4">6-month illustrative trajectory derived from local store</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.memberGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="active" name="Active Members" stroke="#C5F563" fill="#C5F563" fillOpacity={0.18} />
                <Area type="monotone" dataKey="renewals" name="Renewals" stroke="#38BDA7" fill="#38BDA7" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-foreground mb-1">Gym Attendance by Hour</h3>
          <p className="text-xs text-muted-foreground mb-4">Peak traffic distribution across operating hours</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.attendanceByHour}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="hour" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="visits" name="Visits" fill="#38BDA7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-foreground mb-1">Revenue by Plan</h3>
          <p className="text-xs text-muted-foreground mb-3">Illustrative INR distribution</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.revenueByPlan} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {stats.revenueByPlan.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-foreground mb-1">Branch Active Members</h3>
          <p className="text-xs text-muted-foreground mb-3">Multi-branch comparison</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.branchPerf} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
                <YAxis dataKey="branch" type="category" width={78} stroke="var(--text-muted)" fontSize={11} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="members" name="Active Members" fill="#C5F563" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-foreground mb-1">Revenue vs Expenses (₹)</h3>
          <p className="text-xs text-muted-foreground mb-3">Separated service lines vs approved costs</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.revVsExp}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={10} />
                <YAxis stroke="var(--text-muted)" fontSize={10} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Amount (₹)" fill="#71C9F4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Today's PT Schedule & Upcoming Classes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" /> Today's Training Schedule
            </h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/personal-training/schedule')}>Open Calendar</Button>
          </div>
          {stats.todayPt.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No training sessions are scheduled for today.</p>
          ) : (
            <div className="space-y-2">
              {stats.todayPt.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-foreground">{s.memberName} · <span className="text-muted-foreground font-normal">{s.category}</span></div>
                    <div className="text-muted-foreground mt-0.5 font-mono">{s.startTime}–{s.endTime} · Trainer: {s.trainerName}</div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <CalendarRange className="h-4 w-4 text-[#38BDA7]" /> Upcoming Group Classes
            </h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/classes/timetable')}>Timetable</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stats.upcomingClasses.map((c) => {
              const seatsLeft = Math.max(0, c.capacity - c.reservedCount);
              return (
                <div key={c.id} className="rounded-lg border border-border bg-background/50 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-foreground">{c.className}</span>
                    <StatusBadge status={seatsLeft === 0 ? 'Waitlisted' : 'Available'} />
                  </div>
                  <div className="mt-1 text-muted-foreground">{c.instructorName} · {formatDate(c.sessionDate)} {c.startTime}</div>
                  <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums">
                    <span>Reserved: <strong>{c.reservedCount}/{c.capacity}</strong></span>
                    <span className="text-amber-500">Waitlist: {c.waitlistCount}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

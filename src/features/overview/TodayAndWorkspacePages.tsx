import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarClock, Briefcase, Users, Dumbbell, Receipt, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { ROLES } from '@/config/roles';
import { Card, KpiCard, PageHeader, StatusBadge, Button } from '@/components/ui/primitives';
import { formatDate, formatINR, todayISO } from '@/utils/format';

export function TodaySchedulePage() {
  const today = todayISO();
  const data = useLiveQuery(async () => {
    const [pt, classes, trials, members, trainers] = await Promise.all([
      db.ptSessions.where('sessionDate').equals(today).toArray(),
      db.classOccurrences.where('sessionDate').equals(today).toArray(),
      db.trialVisits.toArray(),
      db.members.toArray(),
      db.trainers.toArray(),
    ]);
    return {
      pt,
      classes,
      trials: trials.filter((t) => t.scheduledDate === today),
      memberMap: new Map(members.map((m) => [m.id, m.fullName])),
      trainerMap: new Map(trainers.map((t) => [t.id, t.name])),
    };
  }, [today]);

  if (!data) return <div className="p-6 text-sm text-muted-foreground">Loading schedule...</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today's Schedule"
        description={`Unified daily agenda for ${formatDate(today)} — personal training, group classes, and trial visits.`}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
            <Dumbbell className="h-4 w-4 text-primary" /> Personal Training ({data.pt.length})
          </h3>
          <div className="space-y-2">
            {data.pt.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No PT sessions today.</p>
            ) : data.pt.map((s) => (
              <div key={s.id} className="rounded-lg border border-border bg-background/50 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-foreground">{data.memberMap.get(s.memberId) || 'Member'}</span>
                  <StatusBadge status={s.status} />
                </div>
                <div className="mt-1 text-muted-foreground font-mono">{s.startTime}–{s.endTime} · {data.trainerMap.get(s.trainerId) || 'Trainer'}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
            <CalendarClock className="h-4 w-4 text-[#38BDA7]" /> Group Classes ({data.classes.length})
          </h3>
          <div className="space-y-2">
            {data.classes.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No classes scheduled today.</p>
            ) : data.classes.map((c) => (
              <div key={c.id} className="rounded-lg border border-border bg-background/50 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-foreground">{c.className}</span>
                  <StatusBadge status={c.status} />
                </div>
                <div className="mt-1 text-muted-foreground font-mono">{c.startTime} · {c.reservedCount}/{c.capacity} seats · {c.studio}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
            <Users className="h-4 w-4 text-[#71C9F4]" /> Trial Visits ({data.trials.length})
          </h3>
          <div className="space-y-2">
            {data.trials.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No trial visits scheduled today.</p>
            ) : data.trials.map((t) => (
              <div key={t.id} className="rounded-lg border border-border bg-background/50 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-foreground">{t.visitorName}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="mt-1 text-muted-foreground font-mono">{t.scheduledTime} · {t.trialType}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function WorkspacePage() {
  const navigate = useNavigate();
  const activeRoleId = useAppStore((s) => s.activeRoleId);
  const role = ROLES[activeRoleId];

  const data = useLiveQuery(async () => {
    const [members, enquiries, renewals, pt, invoices, classes, workoutLogs] = await Promise.all([
      db.members.toArray(),
      db.enquiries.toArray(),
      db.membershipRenewals.toArray(),
      db.ptSessions.toArray(),
      db.invoices.toArray(),
      db.classReservations.toArray(),
      db.workoutLogs.toArray(),
    ]);
    return { members, enquiries, renewals, pt, invoices, classes, workoutLogs };
  }, []);

  if (!data) return <div className="p-6 text-sm text-muted-foreground">Loading workspace...</div>;

  const isDemoMember = activeRoleId === 'demo_member';
  const demoMember = data.members[0];

  if (isDemoMember && demoMember) {
    const ownInvoices = data.invoices.filter((i) => i.memberId === demoMember.id);
    const ownPt = data.pt.filter((p) => p.memberId === demoMember.id).slice(0, 5);
    const ownLogs = data.workoutLogs.filter((l) => l.memberId === demoMember.id).slice(0, 5);
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${demoMember.fullName}`}
          description="Restricted Demo Gym Member Workspace — fictional personal membership summary."
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Member ID" value={demoMember.refNo} icon={Briefcase} accent="lime" />
          <KpiCard label="PT Sessions" value={ownPt.length} icon={Dumbbell} accent="teal" />
          <KpiCard label="Workout Logs" value={ownLogs.length} icon={CalendarClock} accent="cyan" />
          <KpiCard label="Invoices" value={ownInvoices.length} icon={Receipt} accent="amber" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-foreground">My Recent Workout Records</h3>
            <div className="space-y-2">
              {ownLogs.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                  <span>{l.exerciseName} · {l.setsCompleted} sets ({formatDate(l.logDate)})</span>
                  <StatusBadge status={l.status} />
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-foreground">My Payment Statement</h3>
            <div className="space-y-2">
              {ownInvoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                  <span className="font-mono">{inv.refNo} · {formatINR(inv.grandTotalPaise)}</span>
                  <StatusBadge status={inv.status} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`My Workspace — ${role.label}`}
        description={role.description}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Open Enquiries" value={data.enquiries.filter((e) => e.status !== 'Converted' && e.status !== 'Lost').length} icon={Users} accent="lime" onClick={() => navigate('/sales/enquiries')} />
        <KpiCard label="Pending Renewals" value={data.renewals.filter((r) => r.status !== 'Renewed' && r.status !== 'Lost').length} icon={CalendarClock} accent="amber" onClick={() => navigate('/memberships/renewals')} />
        <KpiCard label="Scheduled PT" value={data.pt.filter((p) => p.status === 'Confirmed').length} icon={Dumbbell} accent="teal" onClick={() => navigate('/personal-training/schedule')} />
        <KpiCard label="Open Invoices" value={data.invoices.filter((i) => i.outstandingPaise > 0).length} icon={Receipt} accent="rose" onClick={() => navigate('/billing/invoices')} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { title: 'Sales & Follow-Ups', desc: 'Review active leads, schedule trials, and convert members.', path: '/sales/pipeline' },
          { title: 'Live Gym Operations', desc: 'Check members in/out, monitor zones, and manage lockers.', path: '/gym-floor' },
          { title: 'Reports & Intelligence', desc: 'Generate membership, trainer, and financial exports.', path: '/reports' },
        ].map((card) => (
          <Card key={card.title} className="p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-foreground">{card.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{card.desc}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate(card.path)}>
              Open Module <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

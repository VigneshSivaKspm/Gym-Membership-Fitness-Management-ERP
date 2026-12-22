import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, Lock, LogIn, LogOut, Wrench, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatDurationMinutes, formatTime, nowISO } from '@/utils/format';

export function LiveGymFloorPage() {
  const navigate = useNavigate();
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);

  const data = useLiveQuery(async () => {
    const [visits, members, zones, lockers, equipment, ptSessions, cleaning] = await Promise.all([
      db.memberVisits.toArray(),
      db.members.toArray(),
      db.workoutZones.toArray(),
      db.lockers.toArray(),
      db.equipment.toArray(),
      db.ptSessions.toArray(),
      db.cleaningTasks.toArray(),
    ]);
    return { visits, members, zones, lockers, equipment, ptSessions, cleaning };
  }, []);

  if (!data) return <div className="p-6 text-sm text-muted-foreground">Loading live gym floor...</div>;

  const match = (bId: string) => selectedBranchId === 'all' || bId === selectedBranchId;
  const openVisits = data.visits.filter((v) => match(v.branchId) && v.status === 'Checked In');
  const todayOut = data.visits.filter((v) => match(v.branchId) && v.status === 'Checked Out').length;
  const zones = data.zones.filter((z) => match(z.branchId));
  const availLockers = data.lockers.filter((l) => match(l.branchId) && l.status === 'Available').length;
  const maintEq = data.equipment.filter((e) => match(e.branchId) && (e.status === 'Maintenance' || e.status === 'Out of Service'));
  const activePt = data.ptSessions.filter((s) => match(s.branchId) && s.status === 'In Progress').length;
  const overdueCleaning = data.cleaning.filter((c) => match(c.branchId) && c.status !== 'Completed');
  const memberMap = new Map(data.members.map((m) => [m.id, m]));

  const handleQuickCheckOut = async (visitId: string, refNo: string, memberName: string) => {
    const out = nowISO();
    const visit = await db.memberVisits.get(visitId);
    if (!visit) return;
    await db.memberVisits.update(visitId, {
      status: 'Checked Out',
      checkOutTime: out,
      updatedAt: out,
    });
    if (visit.lockerId) {
      await db.lockers.update(visit.lockerId, { status: 'Cleaning', currentMemberId: undefined, updatedAt: out });
    }
    await logActivity({
      module: 'Access',
      recordRef: refNo,
      actionType: 'Check-Out',
      summary: `Checked out ${memberName} from live gym floor.`,
      branchId: visit.branchId,
    });
    toast.success(`${memberName} checked out.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Gym Floor Command Centre"
        description="Operational view of current local check-ins, workout zones, locker availability, and equipment alerts."
        actions={
          <>
            <Button onClick={() => navigate('/attendance/check-in')}>
              <LogIn className="h-4 w-4" /> Check Member In
            </Button>
            <Button variant="outline" onClick={() => navigate('/equipment/maintenance')}>
              <Wrench className="h-4 w-4" /> Maintenance Tasks
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label="Currently Inside" value={openVisits.length} icon={Activity} accent="lime" />
        <KpiCard label="Checked Out" value={todayOut} icon={LogOut} accent="cyan" />
        <KpiCard label="Active PT Sessions" value={activePt} icon={Activity} accent="teal" />
        <KpiCard label="Available Lockers" value={availLockers} icon={Lock} accent="lime" onClick={() => navigate('/facilities/lockers')} />
        <KpiCard label="Equipment Alerts" value={maintEq.length} icon={Wrench} accent="rose" onClick={() => navigate('/equipment/maintenance')} />
      </div>

      {/* Workout Zones Grid */}
      <div>
        <h2 className="mb-3 text-base font-bold text-foreground">Workout Zone Status</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {zones.slice(0, 8).map((z) => {
            const pct = Math.min(100, Math.round((z.currentOccupancy / Math.max(1, z.capacity)) * 100));
            return (
              <Card key={z.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{z.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{z.openingHours}</p>
                  </div>
                  <StatusBadge status={z.status} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-muted-foreground">Recorded Occupancy</span>
                  <span className="font-bold text-foreground">{z.currentOccupancy} / {z.capacity}</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2.5 text-[11px] text-muted-foreground">Supervisor: {z.supervisorName}</div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Active Members Inside & Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-foreground">Members Currently Checked In ({openVisits.length})</h3>
          {openVisits.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">No gym members are currently checked in.</p>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {openVisits.map((v) => {
                const m = memberMap.get(v.memberId);
                return (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground truncate">{m?.fullName || 'Member'}</div>
                      <div className="text-muted-foreground font-mono">
                        In: {formatTime(v.checkInTime)} · Duration: {formatDurationMinutes(v.checkInTime)} · {v.visitType}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickCheckOut(v.id, v.refNo, m?.fullName || 'Member')}
                    >
                      <LogOut className="h-3.5 w-3.5" /> Check Out
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div>
            <h3 className="mb-2 text-sm font-bold text-foreground flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Operational Alerts
            </h3>
            <div className="space-y-2">
              {maintEq.slice(0, 5).map((eq) => (
                <div key={eq.id} className="rounded-lg border border-border bg-background/50 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground truncate">{eq.name}</span>
                    <StatusBadge status={eq.status} />
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground font-mono">{eq.assetTag} · {eq.category}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Pending Cleaning Tasks ({overdueCleaning.length})</h4>
            <div className="space-y-1.5">
              {overdueCleaning.slice(0, 4).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-secondary/50 px-2.5 py-2 text-xs">
                  <span className="truncate">{c.zoneName}: {c.category}</span>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

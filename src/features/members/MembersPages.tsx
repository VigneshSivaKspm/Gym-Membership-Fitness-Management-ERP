import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Plus, CheckCircle2, RefreshCw, Snowflake } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/tables/DataTable';
import {
  Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge,
} from '@/components/ui/primitives';
import { computeMembershipEndDate, evaluateMembershipStatus } from '@/domain/calculations';
import type { Member, Membership, MembershipPlan, MembershipRenewal, MembershipFreeze, MembershipChange } from '@/types/models';
import { formatDate, formatINR, maskPhone, nowISO, rupeesToPaise, todayISO, uid } from '@/utils/format';

export function MembersDirectoryPage() {
  const navigate = useNavigate();
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', city: 'Erode', preferredTime: 'Morning' });

  const data = useLiveQuery(async () => {
    const [members, memberships, branches, trainers] = await Promise.all([
      db.members.toArray(), db.memberships.toArray(), db.branches.toArray(), db.trainers.toArray(),
    ]);
    return { members, memberships, branches, trainers };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const msMap = new Map<string, Membership>();
    data.memberships.forEach((ms) => {
      if (!msMap.has(ms.memberId) || ms.status === 'Active') msMap.set(ms.memberId, ms);
    });
    const brMap = new Map(data.branches.map((b) => [b.id, b.city]));
    return data.members
      .filter((m) => selectedBranchId === 'all' || m.branchId === selectedBranchId)
      .map((m) => {
        const ms = msMap.get(m.id);
        return {
          ...m,
          branchCity: brMap.get(m.branchId) || '—',
          planName: ms?.planSnapshot.name || 'No Plan',
          expiryDate: ms?.endDate || '—',
          membershipStatus: ms ? evaluateMembershipStatus(ms) : 'None',
        };
      });
  }, [data, selectedBranchId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = await nextRef('MEM', false);
    const branchId = selectedBranchId !== 'all' ? selectedBranchId : data?.branches[0]?.id || 'global';
    const now = nowISO();
    const id = uid();
    await db.members.add({
      id, refNo, branchId, fullName: form.fullName.trim(), phone: maskPhone(form.phone || '0000'),
      email: form.email || `${form.fullName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      city: form.city, preferredTime: form.preferredTime as Member['preferredTime'],
      activityInterests: ['General Fitness'], referralSource: 'Walk-In',
      joinedDate: todayISO(), segment: 'Newly Enrolled', status: 'Active',
      createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });
    await logActivity({ module: 'Members', recordRef: refNo, actionType: 'Register Member', summary: `Registered ${form.fullName}`, branchId });
    toast.success(`Member ${refNo} registered.`);
    setModalOpen(false);
    navigate(`/members/${id}`);
  };

  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Member ID', cell: (c) => <span className="font-mono text-xs font-semibold text-primary">{c.getValue() as string}</span> },
    { accessorKey: 'fullName', header: 'Name' },
    { accessorKey: 'phone', header: 'Masked Phone', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'planName', header: 'Membership Plan' },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'membershipStatus', header: 'Plan Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    { accessorKey: 'status', header: 'Profile', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Member Directory"
        description="Complete fictional member database linked with memberships, visits, PT wallets, and billing."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/memberships/new')}>Enroll Membership</Button>
            <Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Register Member</Button>
          </>
        }
      />
      <DataTable
        data={rows}
        columns={columns}
        title="Members Directory"
        searchPlaceholder="Search name, ID, phone..."
        onRowClick={(r) => navigate(`/members/${r.id}`)}
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register New Member">
        <form onSubmit={handleCreate} className="space-y-3">
          <div><Label>Full Name *</Label><Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phone (masked)</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          </div>
          <div><Label>Email (example.com)</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit">Register</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const member = await db.members.get(id);
    if (!member) return null;
    const [memberships, visits, ptPackages, invoices, logs, goals] = await Promise.all([
      db.memberships.where('memberId').equals(id).toArray(),
      db.memberVisits.where('memberId').equals(id).toArray(),
      db.memberPtPackages.where('memberId').equals(id).toArray(),
      db.invoices.where('memberId').equals(id).toArray(),
      db.workoutLogs.where('memberId').equals(id).toArray(),
      db.fitnessGoals.where('memberId').equals(id).toArray(),
    ]);
    return { member, memberships, visits, ptPackages, invoices, logs, goals };
  }, [id]);

  if (!data) {
    return (
      <div className="space-y-4 p-6">
        <Button variant="outline" onClick={() => navigate('/members')}><ArrowLeft className="h-4 w-4" /> Back to Members</Button>
        <p className="text-sm text-muted-foreground">Member record not found.</p>
      </div>
    );
  }

  const { member, memberships, visits, ptPackages, invoices, logs, goals } = data;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => navigate('/members')}><ArrowLeft className="h-4 w-4" /> Back</Button>
        <span className="font-mono text-xs text-muted-foreground">{member.refNo}</span>
        <StatusBadge status={member.status} />
      </div>
      <PageHeader
        title={member.fullName}
        description={`${member.city} · ${member.phone} · Joined ${formatDate(member.joinedDate)}`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/attendance/cards')}>Digital Card</Button>
            <Button onClick={() => navigate('/attendance/check-in')}>Check In</Button>
          </>
        }
      />
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {['overview', 'memberships', 'attendance', 'pt', 'workouts', 'invoices'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-btn px-3 py-1.5 text-xs font-semibold capitalize ${tab === t ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="font-bold text-foreground text-sm">Profile Details</h3>
            <div><span className="text-muted-foreground">Email:</span> {member.email}</div>
            <div><span className="text-muted-foreground">Preferred Time:</span> {member.preferredTime}</div>
            <div><span className="text-muted-foreground">Referral Source:</span> {member.referralSource}</div>
            <div><span className="text-muted-foreground">Segment:</span> {member.segment || 'Standard'}</div>
          </Card>
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="font-bold text-foreground text-sm">Activity Summary</h3>
            <div><span className="text-muted-foreground">Memberships:</span> <strong>{memberships.length}</strong></div>
            <div><span className="text-muted-foreground">Total Visits:</span> <strong>{visits.length}</strong></div>
            <div><span className="text-muted-foreground">PT Packages:</span> <strong>{ptPackages.length}</strong></div>
            <div><span className="text-muted-foreground">Workout Logs:</span> <strong>{logs.length}</strong></div>
          </Card>
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="font-bold text-foreground text-sm">Fitness Goals ({goals.length})</h3>
            {goals.length === 0 ? <p className="text-muted-foreground">No goals recorded.</p> : goals.map((g) => (
              <div key={g.id} className="rounded bg-secondary/50 p-2">{g.title} ({g.progressPercent}%)</div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'memberships' && (
        <Card className="p-4 space-y-2">
          {memberships.map((ms) => (
            <div key={ms.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs">
              <div>
                <div className="font-semibold">{ms.planSnapshot.name} <span className="font-mono text-muted-foreground">({ms.refNo})</span></div>
                <div className="text-muted-foreground">{formatDate(ms.startDate)} → {formatDate(ms.endDate)} · {formatINR(ms.planSnapshot.pricePaise)}</div>
              </div>
              <StatusBadge status={evaluateMembershipStatus(ms)} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'attendance' && (
        <Card className="p-4 space-y-2">
          {visits.slice(0, 20).map((v) => (
            <div key={v.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs">
              <span className="font-mono">{v.refNo} · {formatDate(v.checkInTime)} · {v.visitType}</span>
              <StatusBadge status={v.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'pt' && (
        <Card className="p-4 space-y-2">
          {ptPackages.length === 0 ? <p className="text-xs text-muted-foreground">This member has no purchased PT packages.</p> : ptPackages.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <div className="font-semibold">{p.packageName}</div>
                <div className="text-muted-foreground">Available: <strong>{p.availableSessions}</strong> / {p.initialSessions} · Expires {formatDate(p.expiryDate)}</div>
              </div>
              <StatusBadge status={p.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'workouts' && (
        <Card className="p-4 space-y-2">
          {logs.length === 0 ? <p className="text-xs text-muted-foreground">No workout logs recorded yet.</p> : logs.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs">
              <span>{formatDate(l.logDate)} · <strong>{l.exerciseName}</strong> ({l.setsCompleted} × {l.repsCompleted})</span>
              <StatusBadge status={l.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'invoices' && (
        <Card className="p-4 space-y-2">
          {invoices.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <div className="font-mono font-semibold">{inv.refNo} · {inv.invoiceType}</div>
                <div className="text-muted-foreground">Total: {formatINR(inv.grandTotalPaise)} · Paid: {formatINR(inv.paidPaise)} · Due: {formatINR(inv.outstandingPaise)}</div>
              </div>
              <StatusBadge status={inv.status} />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

export function MembershipPlansPage() {
  const plans = useLiveQuery(() => db.membershipPlans.toArray(), []) || [];
  const columns: ColumnDef<MembershipPlan>[] = [
    { accessorKey: 'code', header: 'Code', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Plan Name' },
    { accessorKey: 'category', header: 'Category' },
    { id: 'duration', header: 'Duration', accessorFn: (p) => `${p.durationValue} ${p.durationUnit}` },
    { accessorKey: 'pricePaise', header: 'Demo Price', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'accessHours', header: 'Access Hours' },
    { id: 'freeze', header: 'Freeze', accessorFn: (p) => p.freezeAllowed ? `${p.maxFreezeDays}d max` : 'No' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Membership Plans" description="All prices are illustrative demonstration plans. Purchased snapshots remain unchanged when templates edit." />
      <DataTable data={plans} columns={columns} title="Membership Plans" />
    </div>
  );
}

export function NewMembershipWizardPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [memberId, setMemberId] = useState('');
  const [planId, setPlanId] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [discountRupees, setDiscountRupees] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'UPI Recorded' | 'Cash Recorded' | 'Card Payment Recorded'>('UPI Recorded');
  const [payNow, setPayNow] = useState(true);

  const data = useLiveQuery(async () => {
    const [members, plans, branches] = await Promise.all([db.members.toArray(), db.membershipPlans.toArray(), db.branches.toArray()]);
    return { members, plans, branches };
  }, []);

  if (!data) return null;

  const selectedMember = data.members.find((m) => m.id === memberId) || data.members[0];
  const selectedPlan = data.plans.find((p) => p.id === planId) || data.plans[2];
  const endDate = selectedPlan ? computeMembershipEndDate(startDate, selectedPlan.durationValue, selectedPlan.durationUnit) : startDate;
  const subtotalPaise = (selectedPlan?.pricePaise || 0) + (selectedPlan?.joiningFeePaise || 0);
  const discountPaise = Math.min(subtotalPaise, rupeesToPaise(discountRupees));
  const taxPaise = Math.round(((subtotalPaise - discountPaise) * (selectedPlan?.taxRatePercent || 18)) / 100);
  const grandTotalPaise = Math.max(0, subtotalPaise - discountPaise + taxPaise);

  const handleFinalize = async () => {
    if (!selectedMember || !selectedPlan) return;
    const now = nowISO();
    const msRef = await nextRef('MBR');
    const invRef = await nextRef('INV');
    const msId = uid();
    const invId = uid();
    const paid = payNow ? grandTotalPaise : 0;
    const status = payNow ? (startDate > todayISO() ? 'Scheduled Activation' : 'Active') : 'Awaiting Payment';

    await db.invoices.add({
      id: invId, refNo: invRef, branchId: selectedMember.branchId, memberId: selectedMember.id,
      customerName: selectedMember.fullName, invoiceType: 'Membership Purchase',
      issueDate: todayISO(), dueDate: todayISO(),
      items: [{ description: selectedPlan.name, itemType: 'Membership', refId: selectedPlan.id, quantity: 1, unitPricePaise: subtotalPaise, discountPaise, taxRatePercent: selectedPlan.taxRatePercent, lineTotalPaise: grandTotalPaise }],
      subtotalPaise, discountPaise, taxPaise, grandTotalPaise,
      paidPaise: paid, outstandingPaise: grandTotalPaise - paid,
      status: payNow ? 'Paid' : 'Issued', createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });

    if (payNow) {
      const payRef = await nextRef('PAY');
      await db.customerPayments.add({
        id: uid(), refNo: payRef, branchId: selectedMember.branchId, memberId: selectedMember.id,
        customerName: selectedMember.fullName, invoiceId: invId, invoiceRefNo: invRef,
        paymentDate: todayISO(), amountPaise: paid, unallocatedPaise: 0, method: paymentMethod,
        externalRef: `DEMO-${Date.now().toString().slice(-5)}`, recordedBy: 'Demo User',
        status: 'Completed', createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
      });
    }

    await db.memberships.add({
      id: msId, refNo: msRef, branchId: selectedMember.branchId, memberId: selectedMember.id, planId: selectedPlan.id,
      planSnapshot: {
        name: selectedPlan.name, code: selectedPlan.code, pricePaise: selectedPlan.pricePaise,
        durationValue: selectedPlan.durationValue, durationUnit: selectedPlan.durationUnit,
        accessHours: selectedPlan.accessHours, isOffPeak: selectedPlan.isOffPeak,
        includesClasses: selectedPlan.includesClasses, includedPtSessions: selectedPlan.includedPtSessions,
        freezeAllowed: selectedPlan.freezeAllowed, maxFreezeDays: selectedPlan.maxFreezeDays,
        maxBeneficiaries: selectedPlan.maxBeneficiaries, eligibleBranchIds: selectedPlan.eligibleBranchIds,
      },
      startDate, endDate, originalEndDate: endDate, totalFreezeDaysUsed: 0, visitLimit: selectedPlan.visitLimit,
      visitsUsed: 0, invoiceId: invId, paymentStatus: payNow ? 'Paid' : 'Unpaid',
      isFamily: selectedPlan.category === 'Family', renewalCount: 0, status,
      createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });

    await logActivity({ module: 'Memberships', recordRef: msRef, actionType: 'Enroll', summary: `Enrolled ${selectedMember.fullName} in ${selectedPlan.name}`, branchId: selectedMember.branchId });
    toast.success(`Membership ${msRef} & Invoice ${invRef} created!`);
    navigate(`/members/${selectedMember.id}`);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="New Membership Enrollment" description="5-step guided local enrollment wizard creating membership snapshot, invoice, and payment." />
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} className={`flex-1 rounded-full h-2 ${s <= step ? 'bg-primary' : 'bg-secondary'}`} />
        ))}
      </div>
      <Card className="p-6 space-y-4">
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold">Step 1: Select Member</h2>
            <Select value={selectedMember?.id || ''} onChange={(e) => setMemberId(e.target.value)}>
              {data.members.map((m) => <option key={m.id} value={m.id}>{m.refNo} — {m.fullName} ({m.city})</option>)}
            </Select>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold">Step 2: Select Membership Plan</h2>
            <Select value={selectedPlan?.id || ''} onChange={(e) => setPlanId(e.target.value)}>
              {data.plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatINR(p.pricePaise)} ({p.durationValue} {p.durationUnit})</option>)}
            </Select>
            {selectedPlan && <p className="text-xs text-muted-foreground">{selectedPlan.description}</p>}
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold">Step 3: Configure Validity & Discount</h2>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Activation Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div><Label>Computed Expiry (exclusive)</Label><Input readOnly value={endDate} /></div>
              <div><Label>Approved Discount (₹)</Label><Input type="number" min={0} value={discountRupees} onChange={(e) => setDiscountRupees(Number(e.target.value))} /></div>
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold">Step 4: Billing Summary (Illustrative)</h2>
            <div className="rounded-lg bg-secondary/50 p-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><span>Plan + Joining Fee</span><span className="tabular-nums">{formatINR(subtotalPaise)}</span></div>
              <div className="flex justify-between text-emerald-500"><span>Discount</span><span className="tabular-nums">-{formatINR(discountPaise)}</span></div>
              <div className="flex justify-between"><span>Illustrative Tax ({selectedPlan?.taxRatePercent}%)</span><span className="tabular-nums">{formatINR(taxPaise)}</span></div>
              <div className="flex justify-between border-t border-border pt-2 font-bold text-base"><span>Grand Total</span><span className="tabular-nums text-primary">{formatINR(grandTotalPaise)}</span></div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={payNow} onChange={(e) => setPayNow(e.target.checked)} />
              Record full demonstration payment now (activates membership immediately)
            </label>
            {payNow && (
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)}>
                <option value="UPI Recorded">UPI Recorded</option>
                <option value="Cash Recorded">Cash Recorded</option>
                <option value="Card Payment Recorded">Card Payment Recorded</option>
              </Select>
            )}
          </div>
        )}
        {step === 5 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-primary" /> Step 5: Confirm Enrollment</h2>
            <div className="rounded-lg border border-border p-4 text-xs space-y-1.5">
              <div><strong>Member:</strong> {selectedMember?.fullName} ({selectedMember?.refNo})</div>
              <div><strong>Plan:</strong> {selectedPlan?.name}</div>
              <div><strong>Validity:</strong> {formatDate(startDate)} → {formatDate(endDate)}</div>
              <div><strong>Total Payable:</strong> {formatINR(grandTotalPaise)} ({payNow ? `Paid via ${paymentMethod}` : 'Awaiting Payment'})</div>
            </div>
          </div>
        )}
        <div className="flex justify-between pt-4 border-t border-border">
          <Button variant="outline" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>Previous</Button>
          {step < 5 ? (
            <Button onClick={() => setStep((s) => s + 1)}>Continue</Button>
          ) : (
            <Button onClick={handleFinalize}>Confirm & Generate Invoice</Button>
          )}
        </div>
      </Card>
    </div>
  );
}

export function RenewalsPage() {
  const data = useLiveQuery(async () => {
    const [renewals, members] = await Promise.all([db.membershipRenewals.toArray(), db.members.toArray()]);
    return { renewals, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);

  const rows = (data?.renewals || []).map((r) => ({ ...r, memberName: data?.memberMap.get(r.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Renewal #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'currentPlanName', header: 'Current Plan' },
    { accessorKey: 'currentEndDate', header: 'Expiry', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'renewalPricePaise', header: 'Price', cell: (c) => <span className="tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'assignedExecutive', header: 'Executive' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status !== 'Renewed' ? (
        <Button variant="outline" size="sm" onClick={async () => {
          await db.membershipRenewals.update(row.original.id, { status: 'Renewed', paymentStatus: 'Paid', updatedAt: nowISO() });
          toast.success(`Renewal ${row.original.refNo} marked renewed.`);
        }}><RefreshCw className="h-3 w-3" /> Renew</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Membership Renewals" description="Manage expiring terms, follow-ups, and one-click demonstration renewals." /><DataTable data={rows} columns={columns} title="Membership Renewals" /></div>;
}

export function MembershipChangesPage() {
  const data = useLiveQuery(async () => {
    const [changes, members] = await Promise.all([db.membershipChanges.toArray(), db.members.toArray()]);
    return { changes, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.changes || []).map((c) => ({ ...c, memberName: data?.memberMap.get(c.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Change #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'changeType', header: 'Type' },
    { accessorKey: 'currentPlanName', header: 'Current Plan' },
    { accessorKey: 'proposedPlanName', header: 'Proposed Plan', cell: (c) => (c.getValue() as string) || '—' },
    { accessorKey: 'effectiveDate', header: 'Effective', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Membership Changes" description="Track upgrades, downgrades, and controlled membership cancellations." /><DataTable data={rows} columns={columns} title="Membership Changes" /></div>;
}

export function FrozenMembershipsPage() {
  const data = useLiveQuery(async () => {
    const [freezes, members] = await Promise.all([db.membershipFreezes.toArray(), db.members.toArray()]);
    return { freezes, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.freezes || []).map((f) => ({ ...f, memberName: data?.memberMap.get(f.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Freeze #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'startDate', header: 'Start', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'endDate', header: 'End', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'days', header: 'Days' },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Requested' ? (
        <Button variant="outline" size="sm" onClick={async () => {
          await db.membershipFreezes.update(row.original.id, { status: 'Active', approvedBy: 'Demo Admin', updatedAt: nowISO() });
          toast.success('Freeze approved.');
        }}><Snowflake className="h-3 w-3" /> Approve</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Frozen Memberships" description="Approve freeze requests and manage expiry extension allowances." /><DataTable data={rows} columns={columns} title="Frozen Memberships" /></div>;
}

export function ExpiredMembershipsPage() {
  const data = useLiveQuery(async () => {
    const [ms, members] = await Promise.all([db.memberships.toArray(), db.members.toArray()]);
    return { list: ms.filter((m) => evaluateMembershipStatus(m) === 'Expired'), memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.list || []).map((m) => ({ ...m, memberName: data?.memberMap.get(m.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Membership #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { id: 'plan', header: 'Plan', accessorFn: (r) => r.planSnapshot.name },
    { accessorKey: 'endDate', header: 'Expired On', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: () => <StatusBadge status="Expired" /> },
  ];
  return <div className="space-y-5"><PageHeader title="Expired Memberships" description="Expired terms blocked from new eligible gym check-ins." /><DataTable data={rows} columns={columns} title="Expired Memberships" /></div>;
}

export function FamilyMembershipsPage() {
  const data = useLiveQuery(async () => {
    const [ms, members] = await Promise.all([db.memberships.toArray(), db.members.toArray()]);
    return { list: ms.filter((m) => m.isFamily), memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.list || []).map((m) => ({ ...m, memberName: data?.memberMap.get(m.memberId) || 'Member', beneficiaries: (m.beneficiaryNames || []).join(', ') || 'Primary only' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Membership #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Primary Member' },
    { id: 'plan', header: 'Plan', accessorFn: (r) => r.planSnapshot.name },
    { accessorKey: 'beneficiaries', header: 'Authorized Beneficiaries' },
    { accessorKey: 'endDate', header: 'Expiry', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Family & Corporate Memberships" description="Manage shared family beneficiaries and corporate group accounts." /><DataTable data={rows} columns={columns} title="Family Memberships" /></div>;
}

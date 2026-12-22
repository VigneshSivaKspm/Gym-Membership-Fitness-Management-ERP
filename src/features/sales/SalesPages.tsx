import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, UserPlus, Ticket, Gift, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/tables/DataTable';
import {
  Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea,
} from '@/components/ui/primitives';
import type { Enquiry, TrialVisit, Referral } from '@/types/models';
import { formatDate, formatINR, maskPhone, nowISO, rupeesToPaise, todayISO, uid } from '@/utils/format';

export function EnquiriesPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    customerName: '', phone: '', email: '', city: 'Erode',
    planInterestName: 'Quarterly Fitness Plan', preferredTime: 'Morning',
    leadSource: 'Walk-In', assignedExecutive: 'Priya Sundaram', notes: '',
  });

  const data = useLiveQuery(async () => {
    const [enquiries, branches, plans] = await Promise.all([
      db.enquiries.toArray(),
      db.branches.toArray(),
      db.membershipPlans.toArray(),
    ]);
    return { enquiries, branches, plans };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.enquiries.filter(
      (e) =>
        (selectedBranchId === 'all' || e.branchId === selectedBranchId) &&
        (statusFilter === 'all' || e.status === statusFilter)
    );
  }, [data, selectedBranchId, statusFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) return toast.error('Customer name is required.');
    const branchId = selectedBranchId !== 'all' ? selectedBranchId : data?.branches[0]?.id || 'global';
    const refNo = await nextRef('ENQ');
    const plan = data?.plans.find((p) => p.name === form.planInterestName);
    const now = nowISO();
    await db.enquiries.add({
      id: uid(),
      refNo,
      branchId,
      enquiryDate: todayISO(),
      customerName: form.customerName.trim(),
      phone: maskPhone(form.phone || '0000'),
      email: form.email || `${form.customerName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      city: form.city,
      planInterestId: plan?.id,
      planInterestName: form.planInterestName,
      preferredTime: form.preferredTime,
      ptInterest: false,
      trialRequired: true,
      leadSource: form.leadSource,
      assignedExecutive: form.assignedExecutive,
      nextFollowUp: todayISO(),
      estimatedValuePaise: plan?.pricePaise || rupeesToPaise(3999),
      priority: 'Medium',
      notes: form.notes,
      status: 'New',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo User',
      updatedBy: 'Demo User',
    });
    await logActivity({ module: 'Sales', recordRef: refNo, actionType: 'Create Enquiry', summary: `New enquiry from ${form.customerName}`, branchId });
    toast.success(`Enquiry ${refNo} created.`);
    setModalOpen(false);
    setForm({ ...form, customerName: '', phone: '', email: '', notes: '' });
  };

  const handleConvert = async (enq: Enquiry) => {
    if (enq.status === 'Converted' || enq.convertedMemberId) {
      return toast.info('This enquiry has already been converted.');
    }
    const memRef = await nextRef('MEM', false);
    const now = nowISO();
    const memId = uid();
    await db.members.add({
      id: memId, refNo: memRef, branchId: enq.branchId, fullName: enq.customerName,
      phone: enq.phone, email: enq.email, city: enq.city, preferredTime: 'Morning',
      activityInterests: ['General Fitness'], referralSource: enq.leadSource,
      joinedDate: todayISO(), segment: 'Newly Enrolled', status: 'Active',
      createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });
    await db.enquiries.update(enq.id, { status: 'Converted', convertedMemberId: memId, updatedAt: now });
    await logActivity({ module: 'Sales', recordRef: enq.refNo, actionType: 'Convert Lead', summary: `Converted enquiry to member ${memRef}`, branchId: enq.branchId });
    toast.success(`Converted ${enq.customerName} to Member ${memRef}.`);
  };

  const columns: ColumnDef<Enquiry>[] = [
    { accessorKey: 'refNo', header: 'Enquiry #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'enquiryDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'phone', header: 'Masked Phone', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'planInterestName', header: 'Plan Interest' },
    { accessorKey: 'leadSource', header: 'Source' },
    { accessorKey: 'assignedExecutive', header: 'Executive' },
    { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: (c) => <span className="tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Converted' ? (
          <Button variant="outline" size="sm" onClick={() => handleConvert(row.original)}>
            Convert
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Converted</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membership Enquiries"
        description="Manage gym sales leads, follow-ups, trial requests, and lead conversions."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> New Enquiry</Button>}
      />
      <DataTable
        data={rows}
        columns={columns}
        title="Membership Enquiries"
        searchPlaceholder="Search enquiries..."
        filterSlot={
          <Select className="w-44 h-9" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {['New', 'Contacted', 'Trial Scheduled', 'Trial Completed', 'Membership Discussion', 'Offer Prepared', 'Awaiting Payment', 'Converted', 'Lost'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        }
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Membership Enquiry" subtitle="All contact details are masked for demonstration privacy.">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><Label>Customer Name *</Label><Input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Fictional full name" /></div>
            <div><Label>Phone (masked)</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXX10" /></div>
            <div><Label>Email (example.com)</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div>
              <Label>Plan Interest</Label>
              <Select value={form.planInterestName} onChange={(e) => setForm({ ...form, planInterestName: e.target.value })}>
                {data?.plans.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Lead Source</Label>
              <Select value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value })}>
                {['Walk-In', 'Phone', 'Website Reference', 'Social Media', 'Member Referral', 'Local Promotion', 'Corporate Enquiry'].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          </div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit"><UserPlus className="h-4 w-4" /> Save Enquiry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TrialVisitsPage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ visitorName: '', phone: '', trialType: 'One-Day Gym Trial', scheduledDate: todayISO(), scheduledTime: '09:00', assignedStaff: 'Priya Sundaram' });

  const data = useLiveQuery(async () => {
    const [trials, branches] = await Promise.all([db.trialVisits.toArray(), db.branches.toArray()]);
    return { trials, branches };
  }, []);

  const rows = useMemo(() => (data?.trials || []).filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId), [data, selectedBranchId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = await nextRef('TRL');
    const branchId = selectedBranchId !== 'all' ? selectedBranchId : data?.branches[0]?.id || 'global';
    const now = nowISO();
    await db.trialVisits.add({
      id: uid(), refNo, branchId, visitorName: form.visitorName, phone: maskPhone(form.phone || '1234'),
      trialType: form.trialType as TrialVisit['trialType'], scheduledDate: form.scheduledDate,
      scheduledTime: form.scheduledTime, assignedStaff: form.assignedStaff, feePaise: 0,
      status: 'Scheduled', createdAt: now, updatedAt: now, createdBy: 'Demo User', updatedBy: 'Demo User',
    });
    toast.success(`Trial visit ${refNo} scheduled.`);
    setModalOpen(false);
  };

  const columns: ColumnDef<TrialVisit>[] = [
    { accessorKey: 'refNo', header: 'Trial #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'visitorName', header: 'Visitor' },
    { accessorKey: 'trialType', header: 'Trial Type' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'scheduledTime', header: 'Time', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'assignedStaff', header: 'Assigned Staff' },
    { accessorKey: 'feePaise', header: 'Demo Fee', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Scheduled' ? (
        <Button variant="outline" size="sm" onClick={async () => {
          await db.trialVisits.update(row.original.id, { status: 'Completed', updatedAt: nowISO() });
          toast.success('Trial marked completed.');
        }}>Complete</Button>
      ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Trial Visit Management" description="Schedule and track facility tours, day trials, and introductory sessions." actions={<Button onClick={() => setModalOpen(true)}><Ticket className="h-4 w-4" /> Schedule Trial</Button>} />
      <DataTable data={rows} columns={columns} title="Trial Visits" />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Trial Visit">
        <form onSubmit={handleSave} className="space-y-3">
          <div><Label>Visitor Name *</Label><Input required value={form.visitorName} onChange={(e) => setForm({ ...form, visitorName: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Date</Label><Input type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} /></div>
            <div><Label>Time</Label><Input type="time" value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} /></div>
          </div>
          <div><Label>Trial Type</Label><Select value={form.trialType} onChange={(e) => setForm({ ...form, trialType: e.target.value })}>
            {['Facility Tour', 'One-Day Gym Trial', 'Group Class Trial', 'Introductory Trainer Session'].map((t) => <option key={t}>{t}</option>)}
          </Select></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit">Save Trial</Button></div>
        </form>
      </Modal>
    </div>
  );
}

const PIPELINE_STAGES: Enquiry['status'][] = ['New', 'Contacted', 'Trial Scheduled', 'Trial Completed', 'Membership Discussion', 'Offer Prepared', 'Awaiting Payment', 'Converted'];

export function SalesPipelinePage() {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) || [];
  const filtered = enquiries.filter((e) => selectedBranchId === 'all' || e.branchId === selectedBranchId);

  const totalPipelinePaise = filtered
    .filter((e) => e.status !== 'Lost' && e.status !== 'Converted' && e.status !== 'Archived')
    .reduce((s, e) => s + e.estimatedValuePaise, 0);
  const convertedCount = filtered.filter((e) => e.status === 'Converted').length;
  const convRate = filtered.length ? Math.round((convertedCount / filtered.length) * 100) : 0;

  const advance = async (enq: Enquiry) => {
    const idx = PIPELINE_STAGES.indexOf(enq.status);
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return;
    const next = PIPELINE_STAGES[idx + 1];
    await db.enquiries.update(enq.id, { status: next, updatedAt: nowISO() });
    toast.success(`${enq.customerName} moved to ${next}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membership Sales Pipeline"
        description={`Active Pipeline Value: ${formatINR(totalPipelinePaise)} (not recognized revenue) · Conversion Rate: ${convRate}%`}
      />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage) => {
          const cards = filtered.filter((e) => e.status === stage);
          return (
            <div key={stage} className="w-64 shrink-0 rounded-card border border-border bg-secondary/40 p-2.5">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-foreground">{stage}</span>
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">{cards.length}</span>
              </div>
              <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-0.5">
                {cards.slice(0, 15).map((c) => (
                  <Card key={c.id} className="p-3 text-xs space-y-1.5">
                    <div className="font-semibold text-foreground">{c.customerName}</div>
                    <div className="text-muted-foreground truncate">{c.planInterestName}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono font-semibold text-primary tabular-nums">{formatINR(c.estimatedValuePaise)}</span>
                      {stage !== 'Converted' && (
                        <button onClick={() => advance(c)} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium bg-secondary hover:bg-primary hover:text-primary-foreground">
                          Move <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ReferralsPage() {
  const referrals = useLiveQuery(() => db.referrals.toArray(), []) || [];
  const members = useLiveQuery(() => db.members.toArray(), []) || [];
  const memberMap = new Map(members.map((m) => [m.id, m.fullName]));

  const columns: ColumnDef<Referral>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { id: 'referrer', header: 'Referring Member', accessorFn: (r) => memberMap.get(r.referringMemberId) || 'Member' },
    { accessorKey: 'referredName', header: 'Referred Customer' },
    { accessorKey: 'referralDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'rewardDescription', header: 'Demo Reward' },
    { accessorKey: 'rewardStatus', header: 'Reward Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Member Referrals" description="Track member referrals and demonstration renewal credits (no external payouts)." actions={<Button variant="outline" onClick={() => toast.info('Use New Enquiry with source "Member Referral" to record a new referral.')}><Gift className="h-4 w-4" /> Referral Guide</Button>} />
      <DataTable data={referrals} columns={columns} title="Referrals" />
    </div>
  );
}

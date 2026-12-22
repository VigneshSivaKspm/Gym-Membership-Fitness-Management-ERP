import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, ShoppingCart, Trash2, IndianRupee, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { computeAllocatedPtValue } from '@/domain/calculations';
import type { Invoice, CustomerPayment, Refund, DiscountOffer, CashClosing, Expense, SupplierBill, SupplierPayment } from '@/types/models';
import { formatDate, formatINR, nowISO, todayISO, uid } from '@/utils/format';

export function InvoicesPage({ ptOnly = false }: { ptOnly?: boolean }) {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const rows = invoices.filter(
    (i) =>
      (selectedBranchId === 'all' || i.branchId === selectedBranchId) &&
      (ptOnly ? i.invoiceType === 'PT Package Purchase' : true)
  );
  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'refNo', header: 'Invoice #', cell: (c) => <span className="font-mono text-xs font-semibold text-primary">{c.getValue() as string}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'invoiceType', header: 'Type' },
    { accessorKey: 'issueDate', header: 'Issue Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'grandTotalPaise', header: 'Total', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: (c) => <span className="tabular-nums text-emerald-500">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'outstandingPaise', header: 'Due', cell: (c) => <span className="tabular-nums text-amber-500">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={ptOnly ? 'Personal Training Invoices' : 'Membership & Billing Invoices'} description="Issued invoice register with illustrative tax breakdowns and payment balances." />
      <DataTable data={rows} columns={columns} title={ptOnly ? 'PT Invoices' : 'Invoices'} />
    </div>
  );
}

interface CartItem {
  key: string;
  name: string;
  type: 'Membership' | 'PT Package' | 'Retail';
  unitPricePaise: number;
  qty: number;
}

export function PosPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [memberId, setMemberId] = useState('');
  const [method, setMethod] = useState<CustomerPayment['method']>('UPI Recorded');
  const [catalogTab, setCatalogTab] = useState<'plans' | 'pt' | 'retail'>('plans');

  const data = useLiveQuery(async () => {
    const [plans, pt, products, members] = await Promise.all([
      db.membershipPlans.toArray(),
      db.ptPackages.toArray(),
      db.products.filter((p) => !p.isConsumable && p.retailPricePaise > 0).toArray(),
      db.members.toArray(),
    ]);
    return { plans, pt, products, members };
  }, []);

  if (!data) return null;

  const selectedMember = data.members.find((m) => m.id === memberId) || data.members[0];
  const subtotalPaise = cart.reduce((s, i) => s + i.unitPricePaise * i.qty, 0);
  const taxPaise = Math.round(subtotalPaise * 0.18);
  const totalPaise = subtotalPaise + taxPaise;

  const addToCart = (item: Omit<CartItem, 'qty'>) => {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.key === item.key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || !selectedMember) return toast.error('Add items to cart first.');
    const invRef = await nextRef('INV');
    const payRef = await nextRef('PAY');
    const now = nowISO();
    const invId = uid();

    await db.invoices.add({
      id: invId, refNo: invRef, branchId: selectedMember.branchId, memberId: selectedMember.id,
      customerName: selectedMember.fullName, invoiceType: 'Combined Invoice',
      issueDate: todayISO(), dueDate: todayISO(),
      items: cart.map((c) => ({
        description: c.name, itemType: c.type, quantity: c.qty, unitPricePaise: c.unitPricePaise,
        discountPaise: 0, taxRatePercent: 18, lineTotalPaise: Math.round(c.unitPricePaise * c.qty * 1.18),
      })),
      subtotalPaise, discountPaise: 0, taxPaise, grandTotalPaise: totalPaise,
      paidPaise: totalPaise, outstandingPaise: 0, status: 'Paid',
      createdAt: now, updatedAt: now, createdBy: 'POS Demo', updatedBy: 'POS Demo',
    });

    await db.customerPayments.add({
      id: uid(), refNo: payRef, branchId: selectedMember.branchId, memberId: selectedMember.id,
      customerName: selectedMember.fullName, invoiceId: invId, invoiceRefNo: invRef,
      paymentDate: todayISO(), amountPaise: totalPaise, unallocatedPaise: 0, method,
      externalRef: `POS-${Date.now().toString().slice(-5)}`, recordedBy: 'POS Demo',
      status: 'Completed', createdAt: now, updatedAt: now, createdBy: 'POS Demo', updatedBy: 'POS Demo',
    });

    await logActivity({ module: 'POS', recordRef: invRef, actionType: 'Checkout', summary: `POS sale (${formatINR(totalPaise)}) for ${selectedMember.fullName}`, branchId: selectedMember.branchId });
    toast.success(`POS sale completed! Invoice ${invRef} & Receipt ${payRef}.`);
    setCart([]);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Point of Sale (POS)" description="Local demonstration reception checkout — no real payment gateway." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Catalogue */}
        <Card className="p-4 lg:col-span-5 space-y-3">
          <div className="flex gap-1.5">
            {([['plans', 'Memberships'], ['pt', 'PT Packages'], ['retail', 'Retail']] as const).map(([id, label]) => (
              <button key={id} onClick={() => setCatalogTab(id)} className={`flex-1 rounded-btn py-1.5 text-xs font-semibold ${catalogTab === id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[500px] overflow-y-auto pr-1">
            {catalogTab === 'plans' && data.plans.map((p) => (
              <button key={p.id} onClick={() => addToCart({ key: p.id, name: p.name, type: 'Membership', unitPricePaise: p.pricePaise })} className="rounded-lg border border-border bg-background/60 p-3 text-left text-xs hover:border-primary">
                <div className="font-semibold text-foreground line-clamp-1">{p.name}</div>
                <div className="mt-1 font-mono font-bold text-primary tabular-nums">{formatINR(p.pricePaise)}</div>
              </button>
            ))}
            {catalogTab === 'pt' && data.pt.map((p) => (
              <button key={p.id} onClick={() => addToCart({ key: p.id, name: p.name, type: 'PT Package', unitPricePaise: p.pricePaise })} className="rounded-lg border border-border bg-background/60 p-3 text-left text-xs hover:border-primary">
                <div className="font-semibold text-foreground line-clamp-1">{p.name}</div>
                <div className="mt-1 font-mono font-bold text-[#38BDA7] tabular-nums">{formatINR(p.pricePaise)}</div>
              </button>
            ))}
            {catalogTab === 'retail' && data.products.slice(0, 20).map((p) => (
              <button key={p.id} onClick={() => addToCart({ key: p.id, name: p.name, type: 'Retail', unitPricePaise: p.retailPricePaise })} className="rounded-lg border border-border bg-background/60 p-3 text-left text-xs hover:border-primary">
                <div className="font-semibold text-foreground line-clamp-1">{p.name}</div>
                <div className="mt-1 flex justify-between"><span className="font-mono font-bold text-[#71C9F4] tabular-nums">{formatINR(p.retailPricePaise)}</span><span className="text-[10px] text-muted-foreground">Stock: {p.stockQty}</span></div>
              </button>
            ))}
          </div>
        </Card>

        {/* Centre: Cart */}
        <Card className="p-4 lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><ShoppingCart className="h-4 w-4 text-primary" /> Cart ({cart.length})</h3>
            {cart.length > 0 && <Button variant="ghost" size="sm" onClick={() => setCart([])}>Clear</Button>}
          </div>
          {cart.length === 0 ? (
            <p className="py-12 text-center text-xs text-muted-foreground">Select items from the catalogue to add them to the cart.</p>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {cart.map((c) => (
                <div key={c.key} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{c.name}</div>
                    <div className="text-muted-foreground tabular-nums">{c.qty} × {formatINR(c.unitPricePaise)}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold">{formatINR(c.unitPricePaise * c.qty)}</span>
                    <button onClick={() => setCart((p) => p.filter((x) => x.key !== c.key))} className="text-rose-500 hover:opacity-80"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Right: Payment */}
        <Card className="p-4 lg:col-span-3 space-y-3">
          <h3 className="text-sm font-bold">Checkout Summary</h3>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Member</label>
            <Select value={selectedMember?.id || ''} onChange={(e) => setMemberId(e.target.value)}>
              {data.members.slice(0, 60).map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.refNo})</option>)}
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Recorded Method</label>
            <Select value={method} onChange={(e) => setMethod(e.target.value as CustomerPayment['method'])}>
              <option value="UPI Recorded">UPI Recorded</option>
              <option value="Cash Recorded">Cash Recorded</option>
              <option value="Card Payment Recorded">Card Payment Recorded</option>
              <option value="Bank Transfer Recorded">Bank Transfer Recorded</option>
            </Select>
          </div>
          <div className="rounded-lg bg-secondary/50 p-3 text-xs space-y-1.5">
            <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(subtotalPaise)}</span></div>
            <div className="flex justify-between"><span>Illustrative Tax (18%)</span><span className="tabular-nums">{formatINR(taxPaise)}</span></div>
            <div className="flex justify-between border-t border-border pt-2 font-bold text-base"><span>Total</span><span className="tabular-nums text-primary">{formatINR(totalPaise)}</span></div>
          </div>
          <Button className="w-full" disabled={cart.length === 0} onClick={handleCheckout}>
            Issue Invoice & Record Payment
          </Button>
        </Card>
      </div>
    </div>
  );
}

export function CustomerPaymentsPage() {
  const rows = useLiveQuery(() => db.customerPayments.toArray(), []) || [];
  const columns: ColumnDef<CustomerPayment>[] = [
    { accessorKey: 'refNo', header: 'Receipt #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'invoiceRefNo', header: 'Invoice Ref', cell: (c) => <span className="font-mono text-xs">{(c.getValue() as string) || 'Advance'}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Customer Payments & Advances" description="Recorded demonstration payments — no live bank deductions." /><DataTable data={rows} columns={columns} title="Customer Payments" /></div>;
}

export function RefundsPage() {
  const rows = useLiveQuery(() => db.refunds.toArray(), []) || [];
  const columns: ColumnDef<Refund>[] = [
    { accessorKey: 'refNo', header: 'Refund #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'requestedPaise', header: 'Requested', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'approvedPaise', header: 'Approved', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'refundDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Refunds & Adjustments" description="Controlled demonstration refund workflow." /><DataTable data={rows} columns={columns} title="Refunds" /></div>;
}

export function DiscountsPage() {
  const rows = useLiveQuery(() => db.offers.toArray(), []) || [];
  const columns: ColumnDef<DiscountOffer>[] = [
    { accessorKey: 'code', header: 'Code', cell: (c) => <span className="font-mono text-xs font-bold text-primary">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Offer Name' },
    { accessorKey: 'offerType', header: 'Type' },
    { id: 'val', header: 'Discount', accessorFn: (o) => o.discountType === 'Percentage' ? `${o.discountValue}%` : formatINR(o.discountValue) },
    { id: 'usage', header: 'Usage', accessorFn: (o) => `${o.usedCount} / ${o.maxUsage}` },
    { accessorKey: 'endDate', header: 'Valid Until', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Discounts & Offers" description="Promotional rules and usage limits." /><DataTable data={rows} columns={columns} title="Discounts & Offers" /></div>;
}

export function CashClosingPage() {
  const rows = useLiveQuery(() => db.cashClosings.toArray(), []) || [];
  const columns: ColumnDef<CashClosing>[] = [
    { accessorKey: 'refNo', header: 'Closing #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'businessDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'cashierName', header: 'Cashier' },
    { accessorKey: 'expectedCashPaise', header: 'Expected', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'countedCashPaise', header: 'Counted', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'differencePaise', header: 'Diff', cell: (c) => <span className={`font-mono ${(c.getValue() as number) < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => row.original.status === 'Open' ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.cashClosings.update(row.original.id, { status: 'Closed', updatedAt: nowISO() });
          toast.success('Cash closing finalized.');
        }}>Close</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title="Daily Cash Closing" description="Reconcile opening cash, collections, refunds, and expenses." /><DataTable data={rows} columns={columns} title="Daily Cash Closing" /></div>;
}

export function ExpensesPage() {
  const rows = useLiveQuery(() => db.expenses.toArray(), []) || [];
  const columns: ColumnDef<Expense>[] = [
    { accessorKey: 'refNo', header: 'Expense #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'expenseDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: (c) => <span className="font-semibold tabular-nums">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'paymentStatus', header: 'Paid', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    { accessorKey: 'status', header: 'Approval', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Operating Expenses" description="Track rent, utilities, maintenance, and facility costs separately from asset purchases." /><DataTable data={rows} columns={columns} title="Operating Expenses" /></div>;
}

export function SupplierBillsPage() {
  const rows = useLiveQuery(() => db.supplierBills.toArray(), []) || [];
  const columns: ColumnDef<SupplierBill>[] = [
    { accessorKey: 'refNo', header: 'Bill #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'billDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'totalPaise', header: 'Total', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'outstandingPaise', header: 'Due', cell: (c) => <span className="text-amber-500">{formatINR(c.getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Supplier Bills" description="Accounts payable register linked to purchase orders." /><DataTable data={rows} columns={columns} title="Supplier Bills" /></div>;
}

export function SupplierPaymentsPage() {
  const rows = useLiveQuery(() => db.supplierPayments.toArray(), []) || [];
  const columns: ColumnDef<SupplierPayment>[] = [
    { accessorKey: 'refNo', header: 'Pay #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'billRefNo', header: 'Bill Ref', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Supplier Payments" description="Recorded vendor settlements (does not double-count expense)." /><DataTable data={rows} columns={columns} title="Supplier Payments" /></div>;
}

export function CashbookPage() {
  const data = useLiveQuery(async () => {
    const [inflows, expenses, supPays] = await Promise.all([
      db.customerPayments.toArray(),
      db.expenses.filter((e) => e.paymentStatus === 'Paid').toArray(),
      db.supplierPayments.toArray(),
    ]);
    const entries = [
      ...inflows.map((p) => ({ ref: p.refNo, date: p.paymentDate, type: 'Inflow', desc: `Receipt from ${p.customerName}`, amount: p.amountPaise, status: p.status })),
      ...expenses.map((e) => ({ ref: e.refNo, date: e.expenseDate, type: 'Outflow', desc: e.description, amount: -e.amountPaise, status: e.status })),
      ...supPays.map((s) => ({ ref: s.refNo, date: s.paymentDate, type: 'Outflow', desc: `Vendor payment: ${s.supplierName}`, amount: -s.amountPaise, status: s.status })),
    ].sort((a, b) => b.date.localeCompare(a.date));
    return entries;
  }, []) || [];

  const columns: ColumnDef<(typeof data)[0]>[] = [
    { accessorKey: 'date', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'ref', header: 'Reference', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'type', header: 'Flow' },
    { accessorKey: 'desc', header: 'Description' },
    { accessorKey: 'amount', header: 'Amount', cell: (c) => {
      const v = c.getValue() as number;
      return <span className={`font-mono font-semibold tabular-nums ${v >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(v)}</span>;
    }},
  ];
  return <div className="space-y-5"><PageHeader title="Recorded Cashbook" description="Consolidated cash inflows and outflows derived from source transactions." /><DataTable data={data} columns={columns} title="Cashbook" /></div>;
}

export function FinancialOverviewPage() {
  const data = useLiveQuery(async () => {
    const [invoices, payments, expenses, ptPkgs, staffPays, supBills] = await Promise.all([
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.expenses.toArray(),
      db.memberPtPackages.toArray(),
      db.staffPayments.toArray(),
      db.supplierBills.toArray(),
    ]);
    return { invoices, payments, expenses, ptPkgs, staffPays, supBills };
  }, []);

  if (!data) return null;
  const ptAlloc = computeAllocatedPtValue(data.ptPkgs);
  const collections = data.payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.amountPaise, 0);
  const receivables = data.invoices.reduce((s, i) => s + i.outstandingPaise, 0);
  const opCosts = data.expenses.filter((e) => e.status === 'Approved').reduce((s, e) => s + e.amountPaise, 0);
  const staffCosts = data.staffPays.reduce((s, p) => s + p.totalPayablePaise, 0);
  const payables = data.supBills.reduce((s, b) => s + b.outstandingPaise, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Overview & Profitability"
        description="Illustrative business management metrics clearly separating prepaid PT packages from allocated session value."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Recorded Collections" value={formatINR(collections)} icon={IndianRupee} accent="lime" />
        <KpiCard label="Outstanding Receivables" value={formatINR(receivables)} icon={Clock} accent="amber" />
        <KpiCard label="Approved Operating Costs" value={formatINR(opCosts)} icon={TrendingDown} accent="rose" />
        <KpiCard label="Net Cash vs OpEx" value={formatINR(collections - opCosts)} icon={TrendingUp} accent="teal" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-foreground">PT Revenue Separation (No Double-Count)</h3>
          <div className="flex justify-between"><span>Prepaid PT Packages Sold</span><strong className="tabular-nums">{formatINR(ptAlloc.totalPurchasedPaise)}</strong></div>
          <div className="flex justify-between"><span>Allocated Completed Sessions</span><strong className="tabular-nums text-emerald-500">{formatINR(ptAlloc.allocatedCompletedPaise)}</strong></div>
          <div className="flex justify-between"><span>Remaining Prepaid Balance</span><strong className="tabular-nums text-amber-500">{formatINR(ptAlloc.remainingPrepaidPaise)}</strong></div>
        </Card>
        <Card className="p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-foreground">Workforce Costs</h3>
          <div className="flex justify-between"><span>Recorded Staff & Trainer Comp.</span><strong className="tabular-nums">{formatINR(staffCosts)}</strong></div>
        </Card>
        <Card className="p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-foreground">Supplier Payables</h3>
          <div className="flex justify-between"><span>Outstanding Vendor Bills</span><strong className="tabular-nums text-rose-500">{formatINR(payables)}</strong></div>
        </Card>
      </div>
    </div>
  );
}

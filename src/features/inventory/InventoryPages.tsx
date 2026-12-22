import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { DataTable } from '@/components/tables/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import type { Product, ProductBatch, Supplier, PurchaseOrder, StockTransfer } from '@/types/models';
import { formatDate, formatINR, nowISO } from '@/utils/format';

export function ProductsPage({ consumablesOnly = false }: { consumablesOnly?: boolean }) {
  const rows = useLiveQuery(async () => {
    const all = await db.products.toArray();
    return consumablesOnly ? all.filter((p) => p.isConsumable) : all;
  }, [consumablesOnly]) || [];

  const columns: ColumnDef<Product>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Product' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'stockQty', header: 'Available Qty', cell: (c) => <span className="tabular-nums font-semibold">{c.getValue() as number}</span> },
    { accessorKey: 'minStockQty', header: 'Min Qty' },
    { accessorKey: 'purchaseCostPaise', header: 'Cost', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'retailPricePaise', header: 'Retail Price', cell: (c) => (c.getValue() as number) > 0 ? formatINR(c.getValue() as number) : 'Internal' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={consumablesOnly ? 'Facility Consumables' : 'Retail Products & Inventory'} description="No negative stock allowed. Retail goods carry no medical or supplement claims." />
      <DataTable data={rows} columns={columns} title={consumablesOnly ? 'Consumables' : 'Products'} />
    </div>
  );
}

export function BatchesPage() {
  const rows = useLiveQuery(() => db.productBatches.toArray(), []) || [];
  const columns: ColumnDef<ProductBatch>[] = [
    { accessorKey: 'batchNumber', header: 'Batch #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'receiptDate', header: 'Received', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'remainingQty', header: 'Remaining' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Batch & Expiry Tracking" description="Fictional configured batch records excluding expired items from sale." /><DataTable data={rows} columns={columns} title="Product Batches" /></div>;
}

export function SuppliersPage() {
  const rows = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const columns: ColumnDef<Supplier>[] = [
    { accessorKey: 'refNo', header: 'Supplier #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'contactPerson', header: 'Contact Person' },
    { accessorKey: 'phone', header: 'Masked Phone', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Suppliers" description="Fictional vendor directory for gym retail, consumables, and equipment." /><DataTable data={rows} columns={columns} title="Suppliers" /></div>;
}

export function PurchaseOrdersPage({ receiptsMode = false }: { receiptsMode?: boolean }) {
  const rows = useLiveQuery(() => db.purchaseOrders.toArray(), []) || [];
  const columns: ColumnDef<PurchaseOrder>[] = [
    { accessorKey: 'refNo', header: 'PO #', cell: (c) => <span className="font-mono text-xs font-semibold">{c.getValue() as string}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'expectedDate', header: 'Expected', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'totalPaise', header: 'Total', cell: (c) => formatINR(c.getValue() as number) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
    {
      id: 'actions', header: 'Action',
      cell: ({ row }) => !['Received', 'Closed', 'Cancelled'].includes(row.original.status) ? (
        <Button size="sm" variant="outline" onClick={async () => {
          await db.purchaseOrders.update(row.original.id, { status: 'Received', updatedAt: nowISO() });
          toast.success(`${row.original.refNo} marked received.`);
        }}>Receive Goods</Button>
      ) : null,
    },
  ];
  return <div className="space-y-5"><PageHeader title={receiptsMode ? 'Goods Receipts' : 'Purchase Orders'} description="Manual procurement workflow updating inventory on receipt." /><DataTable data={rows} columns={columns} title={receiptsMode ? 'Goods Receipts' : 'Purchase Orders'} /></div>;
}

export function StockTransfersPage() {
  const data = useLiveQuery(async () => {
    const [trf, branches] = await Promise.all([db.stockTransfers.toArray(), db.branches.toArray()]);
    return { trf, brMap: new Map(branches.map((b) => [b.id, b.city])) };
  }, []);
  const rows = (data?.trf || []).map((t) => ({
    ...t,
    fromCity: data?.brMap.get(t.sourceBranchId) || 'Source',
    toCity: data?.brMap.get(t.destinationBranchId) || 'Destination',
  }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Transfer #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'fromCity', header: 'From Branch' },
    { accessorKey: 'toCity', header: 'To Branch' },
    { accessorKey: 'qty', header: 'Qty' },
    { accessorKey: 'transferDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return <div className="space-y-5"><PageHeader title="Stock Transfers" description="Inter-branch stock movement ledger conserving total inventory." /><DataTable data={rows} columns={columns} title="Stock Transfers" /></div>;
}

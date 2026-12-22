import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, Search, X } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { cn, downloadCSV } from '@/utils/format';
import { exportTablePDF, exportTableExcel } from '@/utils/exportDocs';
import { toast } from 'sonner';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  title?: string;
  emptyMessage?: string;
  filterSlot?: React.ReactNode;
  enableExports?: boolean;
  initialPageSize?: number;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  title = 'Export',
  emptyMessage = 'No matching records found.',
  filterSlot,
  enableExports = true,
  initialPageSize = 15,
  onRowClick,
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  const exportableData = useMemo(() => {
    const visibleCols = table.getAllLeafColumns().filter((c) => c.id !== 'actions');
    const headers = visibleCols.map((c) =>
      typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id
    );
    const rows = table.getFilteredRowModel().rows.map((row) =>
      visibleCols.map((col) => {
        const val = row.getValue(col.id);
        return typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean'
          ? String(val)
          : val == null
            ? ''
            : String(val);
      })
    );
    return { headers, rows };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.getFilteredRowModel().rows, columns]);

  const handleCSV = () => {
    downloadCSV(`${title.toLowerCase().replace(/\s+/g, '-')}.csv`, exportableData.headers, exportableData.rows);
    toast.success(`Exported ${exportableData.rows.length} rows to CSV.`);
  };

  const handlePDF = async () => {
    await exportTablePDF({
      title,
      headers: exportableData.headers.slice(0, 8),
      rows: exportableData.rows.slice(0, 150).map((r) => r.slice(0, 8)),
      summaryLines: [`Total filtered records: ${exportableData.rows.length}`],
    });
    toast.success('PDF report generated.');
  };

  const handleExcel = async () => {
    await exportTableExcel({
      title,
      headers: exportableData.headers,
      rows: exportableData.rows,
    });
    toast.success('Excel report generated.');
  };

  return (
    <div className="rounded-card border border-border bg-card shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 pr-7 h-9"
            />
            {globalFilter && (
              <button
                onClick={() => setGlobalFilter('')}
                className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {filterSlot}
        </div>
        {enableExports && (
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      {/* Table wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-border bg-secondary/50 text-[11px] uppercase tracking-wider text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        'whitespace-nowrap px-4 py-3 font-semibold',
                        canSort && 'cursor-pointer select-none hover:text-foreground'
                      )}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/60">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'h-[50px] transition-colors hover:bg-secondary/40',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-2.5 text-foreground">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <span>
            Showing <strong className="text-foreground tabular-nums">{table.getRowModel().rows.length}</strong> of{' '}
            <strong className="text-foreground tabular-nums">{table.getFilteredRowModel().rows.length}</strong> records
          </span>
          <Select
            className="h-7 w-[72px] text-xs py-0 px-1.5"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 15, 25, 50, 100].map((ps) => (
              <option key={ps} value={ps}>{ps}</option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="h-7 px-2"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2 tabular-nums">
            Page <strong className="text-foreground">{table.getState().pagination.pageIndex + 1}</strong> of{' '}
            <strong className="text-foreground">{Math.max(1, table.getPageCount())}</strong>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="h-7 px-2"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

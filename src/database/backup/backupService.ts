import { db } from '../db';
import { seedDatabase } from '../seed/seedData';
import { downloadJSON } from '@/utils/format';

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: string;
  includesAttachments: boolean;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<void> {
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) {
    const rows = await t.toArray();
    // Strip binary blobs from JSON export
    tables[t.name] = rows.map((r) => {
      if (t.name === 'documents' && r && typeof r === 'object' && 'blob' in r) {
        const copy = { ...(r as Record<string, unknown>) };
        delete copy.blob;
        return copy;
      }
      return r;
    });
  }

  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'LEO Gym Membership & Fitness Management ERP',
    includesAttachments: false,
    tables,
  };
  downloadJSON(`leo-gym-erp-backup-${new Date().toISOString().slice(0, 10)}.json`, payload);
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<{ restoredTables: number; restoredRecords: number }> {
  if (!payload || payload.schemaVersion !== 1 || !payload.tables || typeof payload.tables !== 'object') {
    throw new Error('Invalid backup file format or incompatible schema version.');
  }

  let restoredTables = 0;
  let restoredRecords = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      const data = payload.tables[t.name];
      if (Array.isArray(data)) {
        await t.clear();
        if (data.length > 0) {
          await t.bulkPut(data as any[]);
          restoredRecords += data.length;
        }
        restoredTables++;
      }
    }
  });

  return { restoredTables, restoredRecords };
}

export async function resetDemoData(): Promise<void> {
  await seedDatabase(true);
}

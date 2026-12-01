import { desc } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs } from './schema.ts';

export async function addAuditLog(
  action: string,
  entity: string,
  userName: string,
  details: string
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      action,
      entity,
      user: userName,
      details,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Database addAuditLog failed:', error);
    throw new Error('Failed to write audit log.', { cause: error });
  }
}

export async function listAuditLogs(limitCount = 200) {
  try {
    const rows = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.timestamp))
      .limit(limitCount);

    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      user: row.user,
      timestamp: row.timestamp.toISOString(),
      details: row.details,
    }));
  } catch (error) {
    console.error('Database listAuditLogs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

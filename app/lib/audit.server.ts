import { auditLogs } from "~/db/schema";
import type { AppDb } from "~/db/types";
import { createId, nowIso } from "./ids";

export async function writeAuditLog(
  db: AppDb,
  row: {
    actorUserId?: string | null;
    communityId?: string | null;
    action: string;
    resourceType: string;
    resourceId: string;
    metadata?: Record<string, unknown>;
    ip?: string | null;
  },
): Promise<void> {
  await db.insert(auditLogs).values({
    id: createId(),
    actorUserId: row.actorUserId ?? null,
    communityId: row.communityId ?? null,
    action: row.action,
    resourceType: row.resourceType,
    resourceId: row.resourceId,
    metadata: row.metadata,
    ip: row.ip ?? null,
    createdAt: nowIso(),
  });
}

/**
 * Every mutating action in the app should call this after a successful
 * write so the Audit Log page (coach/admin only) has a complete record of
 * who changed what and when. Keep `diff` small and JSON-serializable.
 */
import { prisma } from "@/lib/prisma";

export async function logAudit(params: {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  diff?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      diff: params.diff == null ? undefined : (params.diff as object),
    },
  });
}

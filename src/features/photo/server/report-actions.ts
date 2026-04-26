"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateReportSchema,
  type CreateReportInput,
} from "../schema/photo-schema";

function logSecurityEvent(event: string, details: Record<string, unknown>) {
  logger.warn({ event, ...details }, "Security event");
}

async function getSession() {
  try {
    return await auth();
  } catch (error) {
    logger.error({ err: error }, "Error getting session");
    return null;
  }
}

export async function createReport(
  input: CreateReportInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_report_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateReportSchema.parse(input);

    const photo = await prisma.photo.findUnique({
      where: { id: validated.photoId },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    const report = await prisma.report.create({
      data: {
        photoId: validated.photoId,
        reporterId: session.user.id,
        reason: validated.reason,
        status: "pending",
      },
    });

    logger.info(
      { reportId: report.id, userId: session.user.id, photoId: validated.photoId },
      "Report created"
    );

    return { success: true, data: { id: report.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create report");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "通報に失敗しました" } };
  }
}

export async function getReports(status?: string) {
  try {
    const session = await getSession();
    if (!session?.user?.isAdmin) {
      logSecurityEvent("unauthorized_reports_access", { userId: session?.user?.id });
      return [];
    }

    const reports = await prisma.report.findMany({
      where: status ? { status } : undefined,
      include: {
        photo: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return reports;
  } catch (error) {
    logger.error({ error, status }, "Failed to get reports");
    return [];
  }
}

export async function updateReportStatus(
  reportId: string,
  status: "pending" | "reviewed" | "resolved"
): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.isAdmin) {
      logSecurityEvent("unauthorized_report_update", { reportId, userId: session?.user?.id });
      return { success: false, error: { code: 'FORBIDDEN', message: "管理者権限が必要です" } };
    }

    await prisma.report.update({
      where: { id: reportId },
      data: { status },
    });

    logger.info({ reportId, status, userId: session.user.id }, "Report status updated");
    revalidatePath("/admin/reports");

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, reportId, status }, "Failed to update report status");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "ステータスの更新に失敗しました" } };
  }
}

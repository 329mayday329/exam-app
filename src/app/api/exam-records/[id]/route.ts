import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await ctx.params;
  const body = await request.json();

  const record = await prisma.examRecord.findFirst({
    where: { id, userId: user.userId },
  });

  if (!record) {
    return NextResponse.json({ error: "考试记录不存在" }, { status: 404 });
  }

  const updated = await prisma.examRecord.update({
    where: { id },
    data: {
      status: body.status,
      totalCount: body.totalCount,
      correctCount: body.correctCount,
      duration: body.duration,
      score: body.score,
      finishedAt: body.status === "completed" ? new Date() : undefined,
    },
  });

  return NextResponse.json(updated);
}

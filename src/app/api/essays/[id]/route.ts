import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await ctx.params;

  const submission = await prisma.essaySubmission.findFirst({
    where: { id, userId: user.userId },
    include: {
      question: {
        include: { category: true, tags: true },
      },
    },
  });

  if (!submission) {
    return NextResponse.json({ error: "作答记录不存在" }, { status: 404 });
  }

  return NextResponse.json(submission);
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await ctx.params;
  const body = await request.json();

  const existing = await prisma.essaySubmission.findFirst({
    where: { id, userId: user.userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "作答记录不存在" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};

  if (body.content !== undefined) {
    data.content = body.content;
    data.wordCount = body.content.length;
  }
  if (body.status !== undefined) {
    data.status = body.status;
    if (body.status === "submitted") {
      data.submittedAt = new Date();
    }
  }

  const updated = await prisma.essaySubmission.update({
    where: { id },
    data,
  });

  return NextResponse.json(updated);
}

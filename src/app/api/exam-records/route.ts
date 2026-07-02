import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await requireAuth();
  const { searchParams } = new URL(request.url);
  const paperId = searchParams.get("paperId");

  const where: Record<string, unknown> = { userId: user.userId };
  if (paperId) where.paperId = paperId;

  const records = await prisma.examRecord.findMany({
    where,
    include: {
      paper: true,
      answers: {
        include: { question: true },
      },
    },
    orderBy: { startedAt: "desc" },
  });

  return NextResponse.json(records);
}

export async function POST(request: Request) {
  const user = await requireAuth();
  const body = await request.json();
  const { paperId, mode = "practice" } = body;

  const record = await prisma.examRecord.create({
    data: {
      userId: user.userId,
      paperId: paperId || null,
      mode,
      status: "in_progress",
    },
  });

  return NextResponse.json(record);
}

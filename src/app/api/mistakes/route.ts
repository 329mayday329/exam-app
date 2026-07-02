import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const user = await requireAuth();

  const mistakes = await prisma.mistakeItem.findMany({
    where: { userId: user.userId },
    include: {
      question: {
        include: {
          category: true,
          tags: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(mistakes);
}

export async function PATCH(request: Request) {
  const user = await requireAuth();
  const { mistakeId, mastery } = await request.json();

  const item = await prisma.mistakeItem.findFirst({
    where: { id: mistakeId, userId: user.userId },
  });

  if (!item) {
    return NextResponse.json({ error: "错题不存在" }, { status: 404 });
  }

  const updated = await prisma.mistakeItem.update({
    where: { id: mistakeId },
    data: {
      mastery,
      lastReviewAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}

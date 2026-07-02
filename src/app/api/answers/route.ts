import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await requireAuth();
  const body = await request.json();
  const { examRecordId, questionId, userAnswer, isCorrect, timeSpent, isMarked } = body;

  // Verify the exam record belongs to this user
  const record = await prisma.examRecord.findFirst({
    where: { id: examRecordId, userId: user.userId },
  });

  if (!record) {
    return NextResponse.json({ error: "考试记录不存在" }, { status: 404 });
  }

  const answer = await prisma.answerRecord.upsert({
    where: {
      examRecordId_questionId: { examRecordId, questionId },
    },
    update: { userAnswer, isCorrect, timeSpent, isMarked },
    create: {
      examRecordId,
      questionId,
      userAnswer,
      isCorrect,
      timeSpent: timeSpent || 0,
      isMarked: isMarked || false,
    },
  });

  // If wrong answer, add to mistake book
  if (!isCorrect) {
    await prisma.mistakeItem.upsert({
      where: {
        userId_questionId: { userId: user.userId, questionId },
      },
      update: {
        wrongCount: { increment: 1 },
      },
      create: {
        userId: user.userId,
        questionId,
      },
    });
  }

  return NextResponse.json(answer);
}

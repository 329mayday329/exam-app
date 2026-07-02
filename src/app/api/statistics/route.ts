import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const user = await requireAuth();

  // Overall stats
  const totalAnswers = await prisma.answerRecord.count({
    where: { examRecord: { userId: user.userId } },
  });

  const correctAnswers = await prisma.answerRecord.count({
    where: { examRecord: { userId: user.userId }, isCorrect: true },
  });

  const totalRecords = await prisma.examRecord.findMany({
    where: { userId: user.userId, status: "completed" },
    select: { duration: true },
  });

  const totalDuration = totalRecords.reduce((sum, r) => sum + r.duration, 0);

  // Per-category stats
  const categoryStats = await prisma.answerRecord.groupBy({
    by: ["questionId"],
    where: { examRecord: { userId: user.userId } },
    _count: true,
  });

  // Get category info for each question
  const questionIds = categoryStats.map((s) => s.questionId);
  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: { id: true, categoryId: true },
  });
  const questionCategoryMap = new Map(questions.map((q) => [q.id, q.categoryId]));

  const categories = await prisma.category.findMany();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  // Aggregate by category
  const byCategory: Record<string, { total: number; correct: number; categoryName: string }> = {};

  const allAnswers = await prisma.answerRecord.findMany({
    where: { examRecord: { userId: user.userId } },
    select: { questionId: true, isCorrect: true },
  });

  for (const a of allAnswers) {
    const catId = questionCategoryMap.get(a.questionId);
    if (!catId) continue;
    if (!byCategory[catId]) {
      byCategory[catId] = {
        total: 0,
        correct: 0,
        categoryName: categoryMap.get(catId)?.name || "未知",
      };
    }
    byCategory[catId].total++;
    if (a.isCorrect) byCategory[catId].correct++;
  }

  // Mistake count
  const mistakeCount = await prisma.mistakeItem.count({
    where: { userId: user.userId, mastery: { lt: 3 } },
  });

  return NextResponse.json({
    totalQuestions: totalAnswers,
    correctCount: correctAnswers,
    accuracy: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0,
    totalDuration,
    byCategory: Object.values(byCategory),
    mistakeCount,
    examCount: totalRecords.length,
  });
}

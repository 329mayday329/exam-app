import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const questionId = searchParams.get("questionId");

  // If questionId is provided, return the user's submission for that question
  if (questionId) {
    const user = await requireAuth();
    const submission = await prisma.essaySubmission.findFirst({
      where: { userId: user.userId, questionId },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(submission);
  }

  // Otherwise, list all essay questions
  const questions = await prisma.question.findMany({
    where: { questionType: "essay" },
    include: {
      category: true,
      tags: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(questions);
}

export async function POST(request: Request) {
  const user = await requireAuth();
  const body = await request.json();
  const { questionId, content } = body;

  if (!questionId || !content) {
    return NextResponse.json(
      { error: "缺少题目ID或作答内容" },
      { status: 400 }
    );
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId, questionType: "essay" },
  });

  if (!question) {
    return NextResponse.json({ error: "申论题目不存在" }, { status: 404 });
  }

  const wordCount = content.length;

  // Find existing submission for this user + question
  const existing = await prisma.essaySubmission.findFirst({
    where: { userId: user.userId, questionId },
  });

  if (existing) {
    const updated = await prisma.essaySubmission.update({
      where: { id: existing.id },
      data: {
        content,
        wordCount,
        status: "submitted",
        submittedAt: new Date(),
      },
    });
    return NextResponse.json(updated);
  }

  const submission = await prisma.essaySubmission.create({
    data: {
      userId: user.userId,
      questionId,
      content,
      wordCount,
      status: "submitted",
      submittedAt: new Date(),
    },
  });

  return NextResponse.json(submission);
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId");
  const tag = searchParams.get("tag");
  const difficulty = searchParams.get("difficulty");
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "20");

  const where: Record<string, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (difficulty) where.difficulty = parseInt(difficulty);
  if (tag) where.tags = { some: { name: tag } };

  const [questions, total] = await Promise.all([
    prisma.question.findMany({
      where,
      include: {
        category: true,
        tags: true,
        images: true,
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
    }),
    prisma.question.count({ where }),
  ]);

  return NextResponse.json({
    questions,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

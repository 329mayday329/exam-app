import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  const paper = await prisma.examPaper.findUnique({
    where: { id },
    include: {
      category: true,
      questions: {
        include: {
          question: {
            include: {
              category: true,
              tags: true,
              images: true,
            },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!paper) {
    return NextResponse.json({ error: "试卷不存在" }, { status: 404 });
  }

  return NextResponse.json(paper);
}

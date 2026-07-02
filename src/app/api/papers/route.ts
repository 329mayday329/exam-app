import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const papers = await prisma.examPaper.findMany({
    include: {
      category: true,
      _count: {
        select: { questions: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(papers);
}

"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { FileText, Clock, BookOpen } from "lucide-react";

interface Paper {
  id: string;
  title: string;
  description: string | null;
  paperType: string;
  timeLimit: number;
  category: { name: string } | null;
  _count: { questions: number };
}

export default function ExamPage() {
  const [papers, setPapers] = useState<Paper[]>([]);

  useEffect(() => {
    fetch("/api/papers")
      .then((r) => r.json())
      .then(setPapers)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">模拟考试</h1>
        <p className="text-[var(--muted-foreground)]">选择试卷进行计时模拟考试</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {papers.map((paper) => (
          <Link key={paper.id} href={`/exam/${paper.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{paper.title}</CardTitle>
                  <Badge>{paper.paperType === "fixed" ? "固定卷" : "随机卷"}</Badge>
                </div>
                {paper.description && (
                  <CardDescription>{paper.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-[var(--muted-foreground)]">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-4 w-4" />
                    {paper._count.questions} 题
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {paper.timeLimit} 分钟
                  </span>
                  {paper.category && (
                    <Badge variant="outline">{paper.category.name}</Badge>
                  )}
                </div>
                <Button className="mt-4 w-full" size="sm">
                  开始考试
                </Button>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {papers.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <FileText className="h-12 w-12 text-[var(--muted-foreground)]" />
            <p className="mt-4 text-[var(--muted-foreground)]">暂无试卷</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

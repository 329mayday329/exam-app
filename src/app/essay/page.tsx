"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileEdit, BookOpen } from "lucide-react";

interface EssayQuestion {
  id: string;
  content: string;
  difficulty: number;
  year: number | null;
  province: string | null;
  source: string | null;
  questionType: string;
  categoryId: string;
  category: { name: string } | null;
  tags: { id: string; name: string }[];
}

const ESSAY_GROUPS: { key: string; label: string; description: string }[] = [
  { key: "归纳概括", label: "归纳概括", description: "概括材料中的要点、问题、原因等" },
  { key: "综合分析", label: "综合分析", description: "对材料中的观点、现象进行深入分析" },
  { key: "提出对策", label: "提出对策", description: "针对材料中的问题提出解决方案" },
  { key: "贯彻执行", label: "贯彻执行", description: "撰写公文、讲话稿、倡议书等" },
  { key: "大作文", label: "大作文", description: "根据材料主题撰写议论文" },
];

function matchGroup(question: EssayQuestion): string {
  const text =
    question.content +
    " " +
    (question.category?.name ?? "") +
    " " +
    question.tags.map((t) => t.name).join(" ");

  for (const group of ESSAY_GROUPS) {
    if (text.includes(group.key)) return group.key;
  }

  // Infer from content length: long answer = likely 大作文
  if (question.content.length > 500) return "大作文";

  return "归纳概括"; // default fallback
}

const difficultyLabels: Record<number, string> = {
  1: "简单",
  2: "较易",
  3: "中等",
  4: "较难",
  5: "困难",
};

const difficultyColors: Record<number, "default" | "secondary" | "outline" | "warning" | "destructive"> = {
  1: "secondary",
  2: "secondary",
  3: "outline",
  4: "warning",
  5: "destructive",
};

export default function EssayListPage() {
  const [questions, setQuestions] = useState<EssayQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/essays")
      .then((r) => r.json())
      .then((data: EssayQuestion[]) => setQuestions(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const grouped = ESSAY_GROUPS.map((group) => ({
    ...group,
    questions: questions.filter((q) => matchGroup(q) === group.key),
  }));

  const ungrouped = questions.filter(
    (q) => !grouped.some((g) => g.questions.includes(q))
  );

  if (loading) {
    return (
      <div className="py-12 text-center text-[var(--muted-foreground)]">
        加载中...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileEdit className="h-6 w-6" />
          申论练习
        </h1>
        <p className="text-[var(--muted-foreground)] mt-1">
          按题型分类练习申论真题，提升作答能力
        </p>
      </div>

      {grouped.map((group) =>
        group.questions.length > 0 ? (
          <section key={group.key} className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold">{group.label}</h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                {group.description} ({group.questions.length} 题)
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.questions.map((q) => {
                const preview =
                  q.content.length > 80
                    ? q.content.slice(0, 80) + "..."
                    : q.content;

                return (
                  <Link key={q.id} href={`/essay/${q.id}`}>
                    <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium leading-snug line-clamp-2">
                          {preview}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={
                              difficultyColors[q.difficulty] ?? "outline"
                            }
                          >
                            {difficultyLabels[q.difficulty] ?? "中等"}
                          </Badge>
                          {q.year && (
                            <Badge variant="outline">{q.year}年</Badge>
                          )}
                          {q.province && (
                            <Badge variant="outline">{q.province}</Badge>
                          )}
                          {q.source && (
                            <Badge variant="secondary">{q.source}</Badge>
                          )}
                          {q.tags.map((tag) => (
                            <Badge key={tag.id} variant="secondary">
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                        {q.category && (
                          <p className="mt-2 text-xs text-[var(--muted-foreground)] flex items-center gap-1">
                            <BookOpen className="h-3 w-3" />
                            {q.category.name}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null
      )}

      {ungrouped.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">其他题目</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ungrouped.map((q) => (
              <Link key={q.id} href={`/essay/${q.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium leading-snug line-clamp-2">
                      {q.content.length > 80
                        ? q.content.slice(0, 80) + "..."
                        : q.content}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {difficultyLabels[q.difficulty] ?? "中等"}
                      </Badge>
                      {q.year && <Badge variant="outline">{q.year}年</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {questions.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <FileEdit className="h-12 w-12 text-[var(--muted-foreground)]" />
            <p className="mt-4 text-[var(--muted-foreground)]">暂无申论题目</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

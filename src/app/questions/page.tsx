"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BookOpen, Search } from "lucide-react";

interface Question {
  id: string;
  content: string;
  difficulty: number;
  questionType: string;
  year: number | null;
  category: { name: string; slug: string };
  tags: { name: string }[];
}

interface Category {
  id: string;
  name: string;
  slug: string;
  _count: { questions: number };
}

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory) params.set("categoryId", selectedCategory);

    fetch(`/api/questions?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setQuestions(data.questions);
        setTotal(data.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  const difficultyLabel = (d: number) => {
    const labels = ["", "简单", "较易", "中等", "较难", "困难"];
    return labels[d] || "未知";
  };

  const difficultyVariant = (d: number): "default" | "secondary" | "destructive" | "outline" | "success" | "warning" => {
    if (d <= 2) return "success";
    if (d === 3) return "secondary";
    if (d === 4) return "warning";
    return "destructive";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">题库浏览</h1>
          <p className="text-[var(--muted-foreground)]">共 {total} 道题目</p>
        </div>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedCategory === "" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategory("")}
        >
          全部
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            variant={selectedCategory === cat.id ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(cat.id)}
          >
            {cat.name}
            <span className="ml-1 text-xs opacity-70">({cat._count.questions})</span>
          </Button>
        ))}
      </div>

      {/* Question list */}
      {loading ? (
        <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>
      ) : questions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <BookOpen className="h-12 w-12 text-[var(--muted-foreground)]" />
            <p className="mt-4 text-[var(--muted-foreground)]">暂无题目</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <Link key={q.id} href={`/questions/${q.id}`}>
              <Card className="transition-shadow hover:shadow-md cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-relaxed line-clamp-2">
                        {q.content.replace(/\n/g, " ").substring(0, 120)}
                        {q.content.length > 120 ? "..." : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{q.category.name}</Badge>
                        <Badge variant={difficultyVariant(q.difficulty)}>
                          {difficultyLabel(q.difficulty)}
                        </Badge>
                        {q.year && (
                          <Badge variant="secondary">{q.year}年</Badge>
                        )}
                        {q.tags.map((t) => (
                          <Badge key={t.name} variant="secondary">{t.name}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

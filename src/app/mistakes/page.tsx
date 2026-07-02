"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { XCircle, CheckCircle2, RotateCcw, Star } from "lucide-react";
import Link from "next/link";

interface MistakeItem {
  id: string;
  wrongCount: number;
  mastery: number;
  lastReviewAt: string | null;
  question: {
    id: string;
    content: string;
    answer: string;
    difficulty: number;
    category: { name: string };
    tags: { name: string }[];
  };
}

export default function MistakesPage() {
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/mistakes")
      .then((r) => r.json())
      .then(setMistakes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const masteryLabel = (m: number) => {
    const labels = ["未掌握", "初步了解", "基本掌握", "已掌握"];
    return labels[m];
  };

  const masteryVariant = (m: number): "destructive" | "warning" | "secondary" | "success" => {
    if (m === 0) return "destructive";
    if (m === 1) return "warning";
    if (m === 2) return "secondary";
    return "success";
  };

  const unmastered = mistakes.filter((m) => m.mastery < 3);
  const mastered = mistakes.filter((m) => m.mastery >= 3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">错题本</h1>
          <p className="text-[var(--muted-foreground)]">
            共 {mistakes.length} 道错题，{unmastered.length} 道待复习
          </p>
        </div>
        {unmastered.length > 0 && (
          <Link href="/mistakes/review">
            <Button>
              <RotateCcw className="h-4 w-4" />
              开始复习
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>
      ) : mistakes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="mt-4 text-[var(--muted-foreground)]">暂无错题，继续保持！</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {mistakes.map((item) => (
            <Link key={item.id} href={`/questions/${item.question.id}`}>
              <Card className="transition-shadow hover:shadow-md cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                        <Badge variant="outline">{item.question.category.name}</Badge>
                        <Badge variant={masteryVariant(item.mastery)}>
                          {masteryLabel(item.mastery)}
                        </Badge>
                        <span className="text-xs text-[var(--muted-foreground)]">
                          错 {item.wrongCount} 次
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed line-clamp-2">
                        {item.question.content.replace(/\n/g, " ").substring(0, 150)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant="secondary">答案: {item.question.answer}</Badge>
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

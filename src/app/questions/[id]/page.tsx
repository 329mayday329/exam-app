"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, XCircle, Eye } from "lucide-react";
import Link from "next/link";

interface Question {
  id: string;
  content: string;
  options: string | null;
  answer: string;
  explanation: string | null;
  difficulty: number;
  questionType: string;
  year: number | null;
  province: string | null;
  source: string | null;
  category: { name: string };
  tags: { name: string }[];
}

export default function QuestionDetailPage() {
  const params = useParams();
  const [question, setQuestion] = useState<Question | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/questions/${params.id}`)
      .then((r) => r.json())
      .then(setQuestion)
      .catch(() => {});
  }, [params.id]);

  if (!question) {
    return <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>;
  }

  const options: string[] = question.options ? JSON.parse(question.options) : [];
  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption?.[0] === question.answer;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/questions"
        className="inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ArrowLeft className="h-4 w-4" />
        返回题库
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{question.category.name}</Badge>
            {question.year && <Badge variant="secondary">{question.year}年</Badge>}
            {question.source && <Badge variant="secondary">{question.source}</Badge>}
            {question.tags.map((t) => (
              <Badge key={t.name} variant="secondary">{t.name}</Badge>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Question content */}
          <div className="text-base leading-relaxed whitespace-pre-wrap">
            {question.content}
          </div>

          {/* Options */}
          {options.length > 0 && (
            <div className="space-y-2">
              {options.map((opt) => {
                const letter = opt[0];
                const isSelected = selectedOption?.[0] === letter;
                const isAnswer = letter === question.answer;
                let borderClass = "border-[var(--border)]";
                let bgClass = "";

                if (showAnswer || isAnswered) {
                  if (isAnswer) {
                    borderClass = "border-green-500";
                    bgClass = "bg-green-50 dark:bg-green-900/20";
                  } else if (isSelected && !isAnswer) {
                    borderClass = "border-red-500";
                    bgClass = "bg-red-50 dark:bg-red-900/20";
                  }
                } else if (isSelected) {
                  borderClass = "border-[var(--primary)]";
                  bgClass = "bg-[var(--accent)]";
                }

                return (
                  <button
                    key={letter}
                    onClick={() => !showAnswer && setSelectedOption(opt)}
                    className={`w-full text-left rounded-lg border-2 ${borderClass} ${bgClass} p-3 transition-colors`}
                    disabled={showAnswer}
                  >
                    <span className="text-sm">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3">
            {!showAnswer && isAnswered && (
              <Button onClick={() => setShowAnswer(true)}>
                查看结果
              </Button>
            )}
            {!showAnswer && !isAnswered && (
              <Button variant="outline" onClick={() => setShowAnswer(true)}>
                <Eye className="h-4 w-4" />
                直接看答案
              </Button>
            )}
          </div>

          {/* Result */}
          {isAnswered && showAnswer && (
            <div className={`flex items-center gap-2 rounded-lg p-4 ${isCorrect ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500" />
              )}
              <span className={isCorrect ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>
                {isCorrect ? "回答正确！" : `回答错误，正确答案是 ${question.answer}`}
              </span>
            </div>
          )}

          {/* Explanation */}
          {showAnswer && question.explanation && (
            <div className="rounded-lg border border-[var(--border)] p-4">
              <h3 className="mb-2 font-semibold">解析</h3>
              <div className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--muted-foreground)]">
                {question.explanation}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

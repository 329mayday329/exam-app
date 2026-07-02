"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  ThumbsUp,
} from "lucide-react";

interface MistakeQuestion {
  id: string;
  mistakeItemId: string;
  content: string;
  options: string | null;
  answer: string;
  explanation: string | null;
  category: { name: string };
}

export default function MistakeReviewPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<MistakeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/mistakes")
      .then((r) => r.json())
      .then((mistakes: Array<{ id: string; mastery: number; question: {
        id: string; content: string; options: string | null; answer: string;
        explanation: string | null; category: { name: string };
      }}>) => {
        const unmastered = mistakes.filter((m) => m.mastery < 3);
        const qs = unmastered.map((m) => ({
          ...m.question,
          mistakeItemId: m.id,
        }));
        setQuestions(qs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const currentQuestion = questions[currentIndex];

  const handleCheck = useCallback(async () => {
    if (!selectedOption || !currentQuestion) return;
    setShowResult(true);
    const isCorrect = selectedOption === currentQuestion.answer;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      // Increase mastery
      fetch("/api/mistakes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mistakeId: currentQuestion.mistakeItemId,
          mastery: Math.min(3, 2), // Set to "基本掌握" on correct
        }),
      }).catch(() => {});
    }
  }, [selectedOption, currentQuestion]);

  const handleNext = () => {
    setSelectedOption(null);
    setShowResult(false);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>;
  }

  if (questions.length === 0) {
    return (
      <div className="py-12 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
        <p>没有待复习的错题，太棒了！</p>
        <Button variant="outline" onClick={() => router.push("/mistakes")}>
          返回错题本
        </Button>
      </div>
    );
  }

  if (!currentQuestion) return null;
  const options: string[] = currentQuestion.options ? JSON.parse(currentQuestion.options) : [];
  const isCorrect = selectedOption === currentQuestion.answer;
  const isFinished = currentIndex === questions.length - 1 && showResult;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">错题复习</h1>
        <Badge variant="outline">
          {currentIndex + 1} / {questions.length}
        </Badge>
      </div>

      <Progress value={((currentIndex + (showResult ? 1 : 0)) / questions.length) * 100} />

      {isFinished ? (
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <ThumbsUp className="mx-auto h-12 w-12 text-green-500" />
            <p className="text-xl font-bold">复习完成！</p>
            <p className="text-[var(--muted-foreground)]">
              本次复习 {questions.length} 题，答对 {correctCount} 题
            </p>
            <Button onClick={() => router.push("/mistakes")}>返回错题本</Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-6 space-y-6">
              <Badge variant="outline">{currentQuestion.category.name}</Badge>
              <div className="text-base leading-relaxed whitespace-pre-wrap">
                {currentQuestion.content}
              </div>

              {options.length > 0 && (
                <div className="space-y-2">
                  {options.map((opt) => {
                    const letter = opt[0];
                    const isSelected = selectedOption === letter;
                    const isAnswer = letter === currentQuestion.answer;
                    let cls = "border-[var(--border)] hover:border-[var(--primary)]";
                    let bg = "";

                    if (showResult) {
                      if (isAnswer) {
                        cls = "border-green-500";
                        bg = "bg-green-50 dark:bg-green-900/20";
                      } else if (isSelected && !isAnswer) {
                        cls = "border-red-500";
                        bg = "bg-red-50 dark:bg-red-900/20";
                      }
                    } else if (isSelected) {
                      cls = "border-[var(--primary)]";
                      bg = "bg-[var(--accent)]";
                    }

                    return (
                      <button
                        key={letter}
                        onClick={() => !showResult && setSelectedOption(letter)}
                        disabled={showResult}
                        className={`w-full text-left rounded-lg border-2 ${cls} ${bg} p-3 text-sm transition-colors`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {showResult && (
                <div className={`flex items-center gap-2 rounded-lg p-4 ${isCorrect ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <span>{isCorrect ? "答对了！" : `正确答案是 ${currentQuestion.answer}`}</span>
                </div>
              )}

              {showResult && currentQuestion.explanation && (
                <div className="rounded-lg border border-[var(--border)] p-4">
                  <h3 className="mb-2 font-semibold text-sm">解析</h3>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--muted-foreground)]">
                    {currentQuestion.explanation}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => currentIndex > 0 && setCurrentIndex(currentIndex - 1)}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4" />
              上一题
            </Button>
            {!showResult ? (
              <Button onClick={handleCheck} disabled={!selectedOption}>
                确认答案
              </Button>
            ) : (
              <Button onClick={handleNext}>
                {currentIndex < questions.length - 1 ? (
                  <>
                    下一题
                    <ChevronRight className="h-4 w-4" />
                  </>
                ) : (
                  "查看结果"
                )}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

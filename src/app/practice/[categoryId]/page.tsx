"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  Flag,
  Clock,
  CheckCircle2,
  XCircle,
  ListChecks,
} from "lucide-react";

interface Question {
  id: string;
  content: string;
  options: string | null;
  answer: string;
  explanation: string | null;
  difficulty: number;
  category: { name: string };
}

interface AnswerState {
  userAnswer: string | null;
  isCorrect: boolean;
  timeSpent: number;
  isMarked: boolean;
  revealed: boolean;
}

export default function PracticeSessionPage() {
  const params = useParams();
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [examRecordId, setExamRecordId] = useState<string | null>(null);
  const [showAnswerSheet, setShowAnswerSheet] = useState(false);
  const [totalTime, setTotalTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const questionStartTime = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load questions and create exam record
  useEffect(() => {
    async function init() {
      try {
        // Create exam record
        const recordRes = await fetch("/api/exam-records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "practice" }),
        });
        const record = await recordRes.json();
        setExamRecordId(record.id);

        // Load questions for this category
        const qRes = await fetch(`/api/questions?categoryId=${params.categoryId}&pageSize=100`);
        const data = await qRes.json();
        setQuestions(data.questions);
      } catch (e) {
        console.error("Failed to init practice:", e);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [params.categoryId]);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTotalTime((t) => t + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Reset timer on question change
  useEffect(() => {
    questionStartTime.current = Date.now();
  }, [currentIndex]);

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;

  const handleSelectOption = useCallback(
    async (option: string) => {
      if (!currentQuestion || !examRecordId) return;
      if (currentAnswer?.revealed) return;

      const letter = option[0];
      const isCorrect = letter === currentQuestion.answer;
      const timeSpent = Math.round((Date.now() - questionStartTime.current) / 1000);

      const newAnswer: AnswerState = {
        userAnswer: letter,
        isCorrect,
        timeSpent,
        isMarked: currentAnswer?.isMarked || false,
        revealed: true,
      };

      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: newAnswer }));

      // Save to server
      fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examRecordId,
          questionId: currentQuestion.id,
          userAnswer: letter,
          isCorrect,
          timeSpent,
        }),
      }).catch(() => {});
    },
    [currentQuestion, currentAnswer, examRecordId]
  );

  const toggleMark = useCallback(() => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        isMarked: !prev[currentQuestion.id]?.isMarked,
      },
    }));
  }, [currentQuestion]);

  const goNext = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const goPrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const answeredCount = Object.values(answers).filter((a) => a.userAnswer).length;
  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;
  const isFinished = answeredCount === questions.length && questions.length > 0;

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>;
  }

  if (questions.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-[var(--muted-foreground)]">该分类暂无题目</p>
        <Button className="mt-4" variant="outline" onClick={() => router.push("/practice")}>
          返回选择
        </Button>
      </div>
    );
  }

  if (!currentQuestion) return null;
  const options: string[] = currentQuestion.options ? JSON.parse(currentQuestion.options) : [];

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Badge variant="outline">
            {currentIndex + 1} / {questions.length}
          </Badge>
          <Badge variant="secondary">{currentQuestion.category.name}</Badge>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
            <Clock className="h-4 w-4" />
            {formatTime(totalTime)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAnswerSheet(!showAnswerSheet)}
          >
            <ListChecks className="h-4 w-4" />
            答题卡
          </Button>
        </div>
      </div>

      {/* Progress */}
      <Progress value={(answeredCount / questions.length) * 100} />

      {/* Stats bar */}
      <div className="flex gap-4 text-sm text-[var(--muted-foreground)]">
        <span>已答: {answeredCount}</span>
        <span>正确: {correctCount}</span>
        <span>正确率: {answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0}%</span>
      </div>

      <div className="flex gap-4">
        {/* Main question area */}
        <div className="flex-1">
          <Card>
            <CardContent className="p-6 space-y-6">
              {/* Question content */}
              <div className="text-base leading-relaxed whitespace-pre-wrap">
                {currentQuestion.content}
              </div>

              {/* Options */}
              {options.length > 0 && (
                <div className="space-y-2">
                  {options.map((opt) => {
                    const letter = opt[0];
                    const isSelected = currentAnswer?.userAnswer === letter;
                    const isAnswer = letter === currentQuestion.answer;
                    const revealed = currentAnswer?.revealed;

                    let borderClass = "border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--accent)]";
                    let bgClass = "";
                    let icon = null;

                    if (revealed) {
                      if (isAnswer) {
                        borderClass = "border-green-500";
                        bgClass = "bg-green-50 dark:bg-green-900/20";
                        icon = <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />;
                      } else if (isSelected && !isAnswer) {
                        borderClass = "border-red-500";
                        bgClass = "bg-red-50 dark:bg-red-900/20";
                        icon = <XCircle className="h-5 w-5 text-red-500 shrink-0" />;
                      }
                    } else if (isSelected) {
                      borderClass = "border-[var(--primary)]";
                      bgClass = "bg-[var(--accent)]";
                    }

                    return (
                      <button
                        key={letter}
                        onClick={() => handleSelectOption(opt)}
                        disabled={!!revealed}
                        className={`w-full text-left rounded-lg border-2 ${borderClass} ${bgClass} p-3 transition-colors flex items-center gap-2`}
                      >
                        <span className="text-sm flex-1">{opt}</span>
                        {icon}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Explanation */}
              {currentAnswer?.revealed && currentQuestion.explanation && (
                <div className="rounded-lg border border-[var(--border)] p-4 bg-[var(--muted)]">
                  <h3 className="mb-2 font-semibold text-sm">解析</h3>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--muted-foreground)]">
                    {currentQuestion.explanation}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="mt-4 flex items-center justify-between">
            <Button variant="outline" onClick={goPrev} disabled={currentIndex === 0}>
              <ChevronLeft className="h-4 w-4" />
              上一题
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleMark}
              title={currentAnswer?.isMarked ? "取消标记" : "标记回头做"}
            >
              {currentAnswer?.isMarked ? (
                <BookmarkCheck className="h-4 w-4 text-orange-500" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </Button>
            <Button onClick={goNext} disabled={currentIndex === questions.length - 1}>
              下一题
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Answer sheet sidebar */}
        {showAnswerSheet && (
          <Card className="w-56 shrink-0 hidden md:block">
            <CardContent className="p-4">
              <h3 className="mb-3 text-sm font-semibold">答题卡</h3>
              <div className="grid grid-cols-5 gap-1.5">
                {questions.map((q, i) => {
                  const a = answers[q.id];
                  let bg = "bg-[var(--secondary)] text-[var(--secondary-foreground)]";
                  if (a?.revealed) {
                    bg = a.isCorrect
                      ? "bg-green-500 text-white"
                      : "bg-red-500 text-white";
                  } else if (a?.userAnswer) {
                    bg = "bg-[var(--primary)] text-[var(--primary-foreground)]";
                  }
                  if (a?.isMarked) {
                    bg += " ring-2 ring-orange-400";
                  }
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIndex(i)}
                      className={`h-8 w-8 rounded text-xs font-medium ${bg} ${
                        i === currentIndex ? "ring-2 ring-[var(--ring)]" : ""
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

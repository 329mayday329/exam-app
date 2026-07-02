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
  Clock,
  CheckCircle2,
  XCircle,
  ListChecks,
  Send,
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

interface Paper {
  id: string;
  title: string;
  timeLimit: number;
  questions: { question: Question; sortOrder: number }[];
}

interface AnswerState {
  userAnswer: string | null;
  isCorrect: boolean;
  timeSpent: number;
}

export default function ExamSessionPage() {
  const params = useParams();
  const router = useRouter();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [examRecordId, setExamRecordId] = useState<string | null>(null);
  const [showAnswerSheet, setShowAnswerSheet] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const questionStartTime = useRef(Date.now());

  useEffect(() => {
    async function init() {
      try {
        const pRes = await fetch(`/api/papers/${params.paperId}`);
        const paperData = await pRes.json();
        setPaper(paperData);
        setTimeLeft(paperData.timeLimit * 60);

        const sortedQs = paperData.questions
          .sort((a: { sortOrder: number }, b: { sortOrder: number }) => a.sortOrder - b.sortOrder)
          .map((pq: { question: Question }) => pq.question);
        setQuestions(sortedQs);

        const recordRes = await fetch("/api/exam-records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paperId: paperData.id, mode: "exam" }),
        });
        const record = await recordRes.json();
        setExamRecordId(record.id);
      } catch (e) {
        console.error("Failed to init exam:", e);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [params.paperId]);

  // Countdown timer
  useEffect(() => {
    if (submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted]);

  useEffect(() => {
    questionStartTime.current = Date.now();
  }, [currentIndex]);

  const handleSubmit = useCallback(async () => {
    if (!examRecordId || submitted) return;
    setSubmitted(true);

    // Calculate score
    const correct = Object.values(answers).filter((a) => a.isCorrect).length;
    const totalDuration = paper ? paper.timeLimit * 60 - timeLeft : 0;

    await fetch(`/api/exam-records/${examRecordId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "completed",
        totalCount: questions.length,
        correctCount: correct,
        duration: totalDuration,
        score: Math.round((correct / questions.length) * 100),
      }),
    }).catch(() => {});
  }, [examRecordId, answers, questions.length, submitted, paper, timeLeft]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;

  const handleSelectOption = useCallback(
    async (option: string) => {
      if (!currentQuestion || !examRecordId || submitted) return;

      const letter = option[0];
      const isCorrect = letter === currentQuestion.answer;
      const timeSpent = Math.round((Date.now() - questionStartTime.current) / 1000);

      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: { userAnswer: letter, isCorrect, timeSpent },
      }));

      fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examRecordId,
          questionId: currentQuestion.id,
          userAnswer: letter,
          isCorrect: false, // Don't count during exam
          timeSpent,
        }),
      }).catch(() => {});
    },
    [currentQuestion, examRecordId, submitted]
  );

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>;
  }

  if (!currentQuestion) return null;
  const options: string[] = currentQuestion.options ? JSON.parse(currentQuestion.options) : [];
  const currentAnswer = answers[currentQuestion.id];

  // Results view after submission
  if (submitted) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <div className="text-5xl font-bold text-[var(--primary)]">
              {Math.round((correctCount / questions.length) * 100)}
            </div>
            <p className="text-lg">考试完成</p>
            <div className="flex justify-center gap-6 text-sm text-[var(--muted-foreground)]">
              <span>总题数: {questions.length}</span>
              <span>正确: {correctCount}</span>
              <span>正确率: {Math.round((correctCount / questions.length) * 100)}%</span>
            </div>
            <div className="flex justify-center gap-3 pt-4">
              <Button onClick={() => router.push("/exam")}>返回</Button>
              <Button variant="outline" onClick={() => router.push("/statistics")}>
                查看统计
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Review all questions */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">题目回顾</h2>
          {questions.map((q, i) => {
            const a = answers[q.id];
            const qOptions: string[] = q.options ? JSON.parse(q.options) : [];
            return (
              <Card key={q.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <Badge variant={a?.isCorrect ? "success" : "destructive"}>
                      {i + 1}
                    </Badge>
                    <p className="text-sm whitespace-pre-wrap">{q.content}</p>
                  </div>
                  {qOptions.map((opt) => {
                    const letter = opt[0];
                    const isAnswer = letter === q.answer;
                    const isUserAnswer = a?.userAnswer === letter;
                    let cls = "border-[var(--border)]";
                    if (isAnswer) cls = "border-green-500 bg-green-50 dark:bg-green-900/20";
                    else if (isUserAnswer) cls = "border-red-500 bg-red-50 dark:bg-red-900/20";
                    return (
                      <div key={letter} className={`rounded-lg border-2 ${cls} p-2 text-sm`}>
                        {opt}
                      </div>
                    );
                  })}
                  {q.explanation && (
                    <div className="rounded-lg bg-[var(--muted)] p-3 text-sm text-[var(--muted-foreground)] whitespace-pre-wrap">
                      {q.explanation}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Badge variant="outline">
            {currentIndex + 1} / {questions.length}
          </Badge>
          <span className="text-sm font-medium">{paper?.title}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-1 text-sm font-medium ${timeLeft < 300 ? "text-red-500" : ""}`}>
            <Clock className="h-4 w-4" />
            {formatTime(timeLeft)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAnswerSheet(!showAnswerSheet)}
          >
            <ListChecks className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Progress value={(answeredCount / questions.length) * 100} />

      <div className="flex gap-4">
        <div className="flex-1">
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="text-base leading-relaxed whitespace-pre-wrap">
                {currentQuestion.content}
              </div>

              {options.length > 0 && (
                <div className="space-y-2">
                  {options.map((opt) => {
                    const letter = opt[0];
                    const isSelected = currentAnswer?.userAnswer === letter;
                    return (
                      <button
                        key={letter}
                        onClick={() => handleSelectOption(opt)}
                        className={`w-full text-left rounded-lg border-2 p-3 transition-colors ${
                          isSelected
                            ? "border-[var(--primary)] bg-[var(--accent)]"
                            : "border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--accent)]"
                        }`}
                      >
                        <span className="text-sm">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-4 flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => currentIndex > 0 && setCurrentIndex(currentIndex - 1)}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4" />
              上一题
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleSubmit}
            >
              <Send className="h-4 w-4" />
              交卷
            </Button>
            <Button
              onClick={() => currentIndex < questions.length - 1 && setCurrentIndex(currentIndex + 1)}
              disabled={currentIndex === questions.length - 1}
            >
              下一题
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {showAnswerSheet && (
          <Card className="w-56 shrink-0 hidden md:block">
            <CardContent className="p-4">
              <h3 className="mb-3 text-sm font-semibold">答题卡 ({answeredCount}/{questions.length})</h3>
              <div className="grid grid-cols-5 gap-1.5">
                {questions.map((q, i) => {
                  const a = answers[q.id];
                  const bg = a?.userAnswer
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "bg-[var(--secondary)] text-[var(--secondary-foreground)]";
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

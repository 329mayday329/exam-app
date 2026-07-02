"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ChevronDown,
  ChevronRight,
  Save,
  Send,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface QuestionDetail {
  id: string;
  content: string;
  answer: string;
  explanation: string | null;
  difficulty: number;
  year: number | null;
  province: string | null;
  source: string | null;
  category: { name: string } | null;
  tags: { id: string; name: string }[];
}

interface Submission {
  id: string;
  content: string;
  wordCount: number;
  status: string;
  score: number | null;
  feedback: string | null;
  submittedAt: string | null;
}

const difficultyLabels: Record<number, string> = {
  1: "简单",
  2: "较易",
  3: "中等",
  4: "较难",
  5: "困难",
};

function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-[var(--border)]">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium transition-colors hover:bg-[var(--accent)]"
      >
        {open ? (
          <ChevronDown className="h-4 w-4" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
        {title}
      </button>
      {open && (
        <div className="border-t border-[var(--border)] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
          {children}
        </div>
      )}
    </div>
  );
}

export default function EssayDetailPage() {
  const params = useParams();
  const router = useRouter();
  const questionId = params.id as string;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Load question + any existing submission
  useEffect(() => {
    async function init() {
      try {
        const [qRes, sRes] = await Promise.all([
          fetch(`/api/questions/${questionId}`),
          fetch(`/api/essays?questionId=${questionId}`),
        ]);

        if (!qRes.ok) {
          throw new Error("题目加载失败");
        }

        const qData = await qRes.json();
        setQuestion(qData);

        // Load existing submission (returns single object or null)
        if (sRes.ok) {
          const subData = await sRes.json();
          if (subData) {
            setSubmission(subData);
            setContent(subData.content || "");
          }
        }
      } catch {
        // Load failed
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [questionId]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  }, [content]);

  const wordCount = content.length;

  // Estimated word limit from question content (look for patterns like "不超过300字")
  const wordLimitMatch = question?.content.match(/(\d+)\s*[字个]/);
  const wordLimit = wordLimitMatch ? parseInt(wordLimitMatch[1]) : null;

  const handleSaveDraft = useCallback(async () => {
    if (!content.trim()) return;
    setSaving(true);
    setSaveMessage(null);

    try {
      if (submission) {
        const res = await fetch(`/api/essays/${submission.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, status: "draft" }),
        });
        if (res.ok) {
          const updated = await res.json();
          setSubmission(updated);
          setSaveMessage("草稿已保存");
        }
      } else {
        const res = await fetch("/api/essays", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId, content }),
        });
        if (res.ok) {
          const created = await res.json();
          setSubmission(created);
          setSaveMessage("草稿已保存");
        }
      }
    } catch {
      setSaveMessage("保存失败，请重试");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMessage(null), 3000);
    }
  }, [content, submission, questionId]);

  const handleSubmit = useCallback(async () => {
    if (!content.trim()) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/essays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, content }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubmission(data);
        setSaveMessage("提交成功");
        setTimeout(() => setSaveMessage(null), 3000);
      }
    } catch {
      setSaveMessage("提交失败，请重试");
      setTimeout(() => setSaveMessage(null), 3000);
    } finally {
      setSubmitting(false);
    }
  }, [content, questionId]);

  if (loading) {
    return (
      <div className="py-12 text-center text-[var(--muted-foreground)]">
        加载中...
      </div>
    );
  }

  if (!question) {
    return (
      <div className="py-12 text-center">
        <p className="text-[var(--muted-foreground)]">题目不存在</p>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => router.push("/essay")}
        >
          返回列表
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push("/essay")}>
          <ArrowLeft className="h-4 w-4" />
          返回
        </Button>
        <div className="flex-1" />
        {question.category && (
          <Badge variant="outline">{question.category.name}</Badge>
        )}
        <Badge
          variant={
            question.difficulty >= 4
              ? "destructive"
              : question.difficulty <= 2
                ? "secondary"
                : "outline"
          }
        >
          {difficultyLabels[question.difficulty] ?? "中等"}
        </Badge>
        {question.year && <Badge variant="outline">{question.year}年</Badge>}
        {question.province && (
          <Badge variant="outline">{question.province}</Badge>
        )}
      </div>

      {/* Question card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">题目</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {question.content}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {question.tags.map((tag) => (
              <Badge key={tag.id} variant="secondary">
                {tag.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Editor card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">我的作答</CardTitle>
            {submission && (
              <Badge
                variant={
                  submission.status === "graded"
                    ? "success"
                    : submission.status === "submitted"
                      ? "default"
                      : "secondary"
                }
              >
                {submission.status === "graded"
                  ? "已批改"
                  : submission.status === "submitted"
                    ? "已提交"
                    : "草稿"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="在此输入你的作答内容..."
              className="w-full min-h-[300px] resize-none rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-sm leading-relaxed placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              rows={12}
            />
          </div>

          {/* Word count bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--muted-foreground)]">
                字数:{" "}
                <span
                  className={
                    wordLimit && wordCount > wordLimit
                      ? "font-medium text-red-500"
                      : "font-medium"
                  }
                >
                  {wordCount}
                </span>
                {wordLimit && (
                  <span>
                    {" "}
                    / {wordLimit} 字
                  </span>
                )}
              </span>
              {wordLimit && wordCount > wordLimit && (
                <span className="text-xs text-red-500">已超出字数限制</span>
              )}
            </div>
            {wordLimit && (
              <Progress
                value={(wordCount / wordLimit) * 100}
                indicatorClassName={
                  wordCount > wordLimit
                    ? "bg-red-500"
                    : wordCount > wordLimit * 0.9
                      ? "bg-yellow-500"
                      : undefined
                }
              />
            )}
          </div>
        </CardContent>
        <CardFooter className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              disabled={saving || !content.trim()}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              保存草稿
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !content.trim()}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              提交作答
            </Button>
          </div>
          {saveMessage && (
            <span className="text-sm text-green-600 flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {saveMessage}
            </span>
          )}
        </CardFooter>
      </Card>

      {/* Scored result (if graded) */}
      {submission?.status === "graded" && submission.score !== null && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              评分结果
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-3xl font-bold text-[var(--primary)]">
                {submission.score}
              </span>
              <span className="text-sm text-[var(--muted-foreground)]">
                / 100 分
              </span>
            </div>
            {submission.feedback && (
              <div className="rounded-lg bg-[var(--muted)] p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {submission.feedback}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Reference answer (collapsible) */}
      {question.answer && (
        <CollapsibleSection title="参考答案">
          {question.answer}
        </CollapsibleSection>
      )}

      {/* Scoring criteria / explanation (collapsible) */}
      {question.explanation && (
        <CollapsibleSection title="评分标准与解析">
          {question.explanation}
        </CollapsibleSection>
      )}
    </div>
  );
}

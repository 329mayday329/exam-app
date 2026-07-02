"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Target, Clock, BookOpen, XCircle, Trophy } from "lucide-react";

interface Stats {
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  totalDuration: number;
  byCategory: { categoryName: string; total: number; correct: number }[];
  mistakeCount: number;
  examCount: number;
}

export default function StatisticsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/statistics")
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted-foreground)]">加载中...</div>;
  }

  if (!stats || stats.totalQuestions === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">统计分析</h1>
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <BarChart3 className="h-12 w-12 text-[var(--muted-foreground)]" />
            <p className="mt-4 text-[var(--muted-foreground)]">暂无学习数据，开始做题后这里会显示统计</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}小时${minutes}分钟`;
    return `${minutes}分钟`;
  };

  const maxBarWidth = Math.max(...stats.byCategory.map((c) => c.total));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">统计分析</h1>
        <p className="text-[var(--muted-foreground)]">查看你的学习数据和各模块表现</p>
      </div>

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <BookOpen className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-[var(--muted-foreground)]">已做题数</p>
              <p className="text-2xl font-bold">{stats.totalQuestions}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <Target className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-[var(--muted-foreground)]">正确率</p>
              <p className="text-2xl font-bold">{stats.accuracy}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-lg bg-orange-100 p-2 dark:bg-orange-900/30">
              <Clock className="h-5 w-5 text-orange-500" />
            </div>
            <div>
              <p className="text-sm text-[var(--muted-foreground)]">学习时长</p>
              <p className="text-2xl font-bold">{formatDuration(stats.totalDuration)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <XCircle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm text-[var(--muted-foreground)]">待复习错题</p>
              <p className="text-2xl font-bold">{stats.mistakeCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Per-category accuracy chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">各模块正确率</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {stats.byCategory.map((cat) => {
            const accuracy = cat.total > 0 ? Math.round((cat.correct / cat.total) * 100) : 0;
            const barColor =
              accuracy >= 80
                ? "bg-green-500"
                : accuracy >= 60
                ? "bg-yellow-500"
                : "bg-red-500";

            return (
              <div key={cat.categoryName} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{cat.categoryName}</span>
                  <span className="text-[var(--muted-foreground)]">
                    {cat.correct}/{cat.total} ({accuracy}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${(cat.total / maxBarWidth) * 100}%` }}
                  >
                    <div
                      className={`h-full rounded-full ${barColor} opacity-80`}
                      style={{ width: `${accuracy}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Exam history summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">考试概况</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-purple-500" />
              <span>完成考试 {stats.examCount} 次</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

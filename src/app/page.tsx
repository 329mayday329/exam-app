import { BookOpen, PenTool, FileText, BarChart3, XCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { DashboardStats } from "@/components/dashboard-stats";

const quickActions = [
  {
    href: "/practice",
    icon: PenTool,
    title: "专项练习",
    description: "按模块分类练习，逐个击破",
    color: "text-blue-500",
  },
  {
    href: "/exam",
    icon: FileText,
    title: "模拟考试",
    description: "整卷计时模拟，还原真实考场",
    color: "text-green-500",
  },
  {
    href: "/mistakes",
    icon: XCircle,
    title: "错题本",
    description: "回顾错题，查漏补缺",
    color: "text-red-500",
  },
  {
    href: "/statistics",
    icon: BarChart3,
    title: "统计分析",
    description: "查看学习数据和趋势",
    color: "text-purple-500",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">学习概览</h1>
        <p className="text-[var(--muted-foreground)]">欢迎回来，今天继续加油！</p>
      </div>

      <DashboardStats />

      <div>
        <h2 className="mb-4 text-lg font-semibold">快速开始</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.href} href={action.href}>
                <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-lg bg-[var(--secondary)] p-2 ${action.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base">{action.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {action.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">学习建议</h2>
        <Card>
          <CardContent className="flex items-center gap-4 py-6">
            <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900/30">
              <TrendingUp className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="font-medium">建议每天完成至少 20 道题</p>
              <p className="text-sm text-[var(--muted-foreground)]">
                坚持每日练习，配合错题回顾，效果更佳
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

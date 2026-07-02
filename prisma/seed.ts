import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";
import { verbalQuestions } from "./seed-data/verbal.js";
import { quantitativeQuestions } from "./seed-data/quantitative.js";
import { reasoningQuestions } from "./seed-data/reasoning.js";
import { dataAnalysisQuestions } from "./seed-data/data-analysis.js";
import { commonSenseQuestions } from "./seed-data/common-sense.js";
import { shenlunQuestions } from "./seed-data/shenlun-questions.js";
import { shenlunExtraQuestions } from "./seed-data/shenlun-extra.js";

// 合并所有行测题目
const xingceQuestions = [
  ...verbalQuestions,
  ...quantitativeQuestions,
  ...reasoningQuestions,
  ...dataAnalysisQuestions,
  ...commonSenseQuestions,
];

// 合并所有申论题目
const allShenlunQuestions = [
  ...shenlunQuestions,
  ...shenlunExtraQuestions,
];

const dbPath = path.resolve(process.cwd(), "dev.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Clearing old data...");
  await prisma.answerRecord.deleteMany();
  await prisma.examRecord.deleteMany();
  await prisma.paperQuestion.deleteMany();
  await prisma.essaySubmission.deleteMany();
  await prisma.mistakeItem.deleteMany();
  await prisma.questionImage.deleteMany();
  await prisma.examPaper.deleteMany();
  await prisma.question.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  console.log("Old data cleared.");

  // 创建默认用户
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const user = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: hashedPassword,
      name: "管理员",
      role: "admin",
    },
  });
  console.log("User: admin / admin123");

  // 创建分类
  const categories = [
    { name: "言语理解与表达", slug: "verbal", sortOrder: 1 },
    { name: "数量关系", slug: "quantitative", sortOrder: 2 },
    { name: "判断推理", slug: "reasoning", sortOrder: 3 },
    { name: "资料分析", slug: "data-analysis", sortOrder: 4 },
    { name: "常识判断", slug: "common-sense", sortOrder: 5 },
    { name: "申论", slug: "essay", sortOrder: 6 },
  ];

  const catMap: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    catMap[cat.slug] = c.id;
    console.log(`Category: ${c.name}`);
  }

  // 收集所有标签
  const allTagNames = new Set<string>();
  for (const q of xingceQuestions) {
    for (const t of q.tags) allTagNames.add(t);
  }
  for (const q of allShenlunQuestions) {
    for (const t of q.tags) allTagNames.add(t);
  }

  const tagMap: Record<string, string> = {};
  for (const name of allTagNames) {
    const t = await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    tagMap[name] = t.id;
  }
  console.log(`Tags: ${allTagNames.size} created`);

  // 插入行测题目
  let xingceCount = 0;
  for (const q of xingceQuestions) {
    const categoryId = catMap[q.categorySlug];
    if (!categoryId) {
      console.warn(`Unknown category: ${q.categorySlug}`);
      continue;
    }

    await prisma.question.create({
      data: {
        content: q.content,
        options: JSON.stringify(q.options),
        answer: q.answer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        questionType: "single",
        year: q.year,
        province: q.province,
        source: q.source,
        categoryId,
        tags: {
          connect: q.tags.map((name) => ({ id: tagMap[name] })),
        },
      },
    });
    xingceCount++;
  }
  console.log(`行测题目: ${xingceCount} created`);

  // 插入申论题目
  let shenlunCount = 0;
  for (const q of allShenlunQuestions) {
    // 申论题目的 answer 存储参考答案，explanation 存储评分标准
    await prisma.question.create({
      data: {
        content: q.content,
        options: null,
        answer: q.referenceAnswer,
        explanation: q.scoringCriteria,
        difficulty: q.difficulty,
        questionType: "essay",
        year: q.year,
        province: q.province,
        source: q.source,
        categoryId: catMap["essay"],
        tags: {
          connect: q.tags.map((name) => ({ id: tagMap[name] })),
        },
      },
    });
    shenlunCount++;
  }
  console.log(`申论题目: ${shenlunCount} created`);

  // 创建试卷
  const allXingce = await prisma.question.findMany({
    where: { questionType: "single" },
  });

  // 综合练习卷（全部行测题）
  const paper1 = await prisma.examPaper.create({
    data: {
      title: "行测综合练习（全部题目）",
      description: `涵盖五大模块，共 ${allXingce.length} 题`,
      paperType: "fixed",
      timeLimit: 120,
    },
  });

  for (let i = 0; i < allXingce.length; i++) {
    await prisma.paperQuestion.create({
      data: {
        paperId: paper1.id,
        questionId: allXingce[i].id,
        sortOrder: i + 1,
      },
    });
  }

  // 按模块创建专项练习卷
  const categorySlugs = [
    { slug: "verbal", name: "言语理解与表达" },
    { slug: "quantitative", name: "数量关系" },
    { slug: "reasoning", name: "判断推理" },
    { slug: "data-analysis", name: "资料分析" },
    { slug: "common-sense", name: "常识判断" },
  ];

  for (const { slug, name } of categorySlugs) {
    const catId = catMap[slug];
    const catQuestions = allXingce.filter((q) => q.categoryId === catId);
    if (catQuestions.length === 0) continue;

    const paper = await prisma.examPaper.create({
      data: {
        title: `${name}专项练习`,
        description: `${name}模块全部题目，共 ${catQuestions.length} 题`,
        paperType: "fixed",
        timeLimit: Math.max(15, catQuestions.length * 2),
        categoryId: catId,
      },
    });

    for (let i = 0; i < catQuestions.length; i++) {
      await prisma.paperQuestion.create({
        data: {
          paperId: paper.id,
          questionId: catQuestions[i].id,
          sortOrder: i + 1,
        },
      });
    }
    console.log(`试卷: ${paper.title} (${catQuestions.length} 题)`);
  }

  // 按年份创建真题卷
  const years = [2019, 2020, 2021, 2022, 2023, 2024];
  for (const year of years) {
    const yearQuestions = allXingce.filter((q) => q.year === year);
    if (yearQuestions.length < 3) continue;

    const paper = await prisma.examPaper.create({
      data: {
        title: `${year}年行测真题精选`,
        description: `${year}年国考/省考行测真题，共 ${yearQuestions.length} 题`,
        paperType: "fixed",
        timeLimit: Math.max(20, yearQuestions.length * 2),
      },
    });

    for (let i = 0; i < yearQuestions.length; i++) {
      await prisma.paperQuestion.create({
        data: {
          paperId: paper.id,
          questionId: yearQuestions[i].id,
          sortOrder: i + 1,
        },
      });
    }
    console.log(`试卷: ${paper.title} (${yearQuestions.length} 题)`);
  }

  console.log(`\n===== Seed Complete =====`);
  console.log(`行测: ${xingceCount} | 申论: ${shenlunCount} | 总计: ${xingceCount + shenlunCount}`);
  console.log(`Login: admin / admin123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

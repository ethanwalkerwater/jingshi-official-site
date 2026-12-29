/**
 * 把人工筛选过的评价合进 src/data/teacher-feedback.generated.ts（课堂偏向不动）。
 * 用法：node scripts/apply-reviewed-feedback.mjs "/绝对路径/reviewed.json"
 * reviewed.json：{ add: [{ key, teacher, reviewerType, author, date, content, avatarSeed, tone? }],
 *                  edit: { 评价id: 新正文 }, setTone: { 评价id: "positive"|"suggestion"|"critical" }, remove: [评价id] }
 * 文件含学生原名（只用于算头像），放在仓库外，不提交。可重复执行，已加过的不会重复加。
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inputPath = process.argv[2];
if (!inputPath || !fs.existsSync(inputPath)) {
  console.error('用法：node scripts/apply-reviewed-feedback.mjs "/绝对路径/reviewed.json"');
  process.exit(1);
}

const generatedPath = path.join(projectRoot, "src/data/teacher-feedback.generated.ts");
const source = fs.readFileSync(generatedPath, "utf8");
const data = JSON.parse(source.match(/=\s*(\{[\s\S]*\});\s*$/)[1]);
const publicTeacherNames = [
  ...fs
    .readFileSync(path.join(projectRoot, "src/data/teachers.ts"), "utf8")
    .matchAll(/^\s*name:\s*"([^"]+)",?$/gm),
].map((match) => match[1]);
const {
  add = [],
  edit = {},
  setTone = {},
  remove = [],
} = JSON.parse(fs.readFileSync(inputPath, "utf8"));

const toneRank = { positive: 0, suggestion: 1, critical: 2 };
const normalizeTone = (tone) => {
  if (tone === undefined || tone === null || tone === "" || tone === "positive") {
    return undefined;
  }
  if (tone === "suggestion" || tone === "critical") return tone;
  throw new Error(`不支持的评价层级 tone：${tone}`);
};
const rankOfTone = (tone) => toneRank[tone ?? "positive"] ?? 0;

const hash = (value) => createHash("sha256").update(value).digest("hex");
const avatarPath = (seed) =>
  `/avatars/thumbs/${String((Number.parseInt(hash(seed || "anonymous").slice(0, 8), 16) % 24) + 1).padStart(2, "0")}.svg`;
const monthValue = (date) => {
  const match = String(date).match(/(\d{4})年(\d{1,2})月/);
  return match ? Number(match[1]) * 100 + Number(match[2]) : 0;
};

let edited = 0;
let retoneCount = 0;
let removed = 0;
let added = 0;
for (const profile of Object.values(data)) {
  const before = profile.reviews.length;
  profile.reviews = profile.reviews.filter((review) => !remove.includes(review.id));
  removed += before - profile.reviews.length;
  for (const review of profile.reviews) {
    if (edit[review.id] && review.content !== edit[review.id]) {
      review.content = edit[review.id];
      edited += 1;
    }
    if (Object.prototype.hasOwnProperty.call(setTone, review.id)) {
      const nextTone = normalizeTone(setTone[review.id]);
      if (review.tone !== nextTone) {
        if (nextTone) {
          review.tone = nextTone;
        } else {
          delete review.tone;
        }
        retoneCount += 1;
      }
    }
  }
}

for (const item of add) {
  if (!publicTeacherNames.includes(item.teacher)) throw new Error(`官网没有这位老师：${item.teacher}`);
  if (!["student", "parent", "anonymous"].includes(item.reviewerType) || !monthValue(item.date) || !item.content?.trim()) {
    throw new Error(`评价格式不对：${item.key}`);
  }
  data[item.teacher] ??= {
    classStyle: null,
    teachingPace: null,
    classroomInteraction: null,
    reviewCount: 0,
    reviews: [],
  };
  const reviews = data[item.teacher].reviews;
  const id = hash(`${item.teacher}|reviewed|${item.key}`).slice(0, 12);
  if (reviews.some((review) => review.id === id || review.content === item.content)) continue;
  const nextTone = normalizeTone(item.tone);
  const nextReview = {
    id,
    author: item.author,
    reviewerType: item.reviewerType,
    date: item.date,
    content: item.content,
    avatar: avatarPath(item.avatarSeed),
    ...(nextTone ? { tone: nextTone } : {}),
  };
  reviews.push(nextReview);
  added += 1;
}

// 按 teachers.ts 的顺序输出；评价按 正面 → 建议 → 差评，同级按月份倒序（同月保持原有先后）。
const output = Object.fromEntries(
  publicTeacherNames
    .filter((teacher) => data[teacher])
    .map((teacher) => {
      const profile = data[teacher];
      profile.reviews.sort(
        (a, b) =>
          rankOfTone(a.tone) - rankOfTone(b.tone) ||
          monthValue(b.date) - monthValue(a.date),
      );
      profile.reviewCount = profile.reviews.length;
      return [teacher, profile];
    }),
);

fs.writeFileSync(
  generatedPath,
  source.replace(/=\s*\{[\s\S]*\};\s*$/, `=\n  ${JSON.stringify(output, null, 2)};\n`),
);
console.log(
  `新增 ${added} 条，修改 ${edited} 条，调整层级 ${retoneCount} 条，撤下 ${removed} 条。`,
);

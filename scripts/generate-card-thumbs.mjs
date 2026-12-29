#!/usr/bin/env node
/**
 * 从 public/teachers/<学科>-<姓名>.webp 生成卡片专用图 public/teachers/cards/<学科>-<姓名>.webp
 * （保持 591px 原生分辨率不缩放，仅按卡片 1:1.05 比例顶部裁切为 591×621、q84 method 6，零画质劣化），
 * 并生成内容哈希清单供强缓存破缓存。
 *
 * 用法：npm run data:thumbs
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const teachersTs = readFileSync(join(root, "src/data/teachers.ts"), "utf8");
const teachersDir = join(root, "public/teachers");
const cardsDir = join(teachersDir, "cards");
const outFile = join(root, "src/data/teacher-card-versions.generated.ts");

// 只为 teachers.ts 里实际在用的照片生成卡片缩略图
const activeFiles = new Set(
  Array.from(teachersTs.matchAll(/photo:\s*"\/teachers\/([^"]+\.webp)"/g), (m) => m[1]),
);

mkdirSync(cardsDir, { recursive: true });

// 清理已下线老师的旧卡片图
for (const existing of readdirSync(cardsDir)) {
  if (existing.endsWith(".webp") && !activeFiles.has(existing)) {
    unlinkSync(join(cardsDir, existing));
  }
}

const magick = process.env.MAGICK_BIN || "magick";
const versions = {};
let totalSrc = 0;
let totalCard = 0;

for (const file of Array.from(activeFiles).sort()) {
  const srcPath = join(teachersDir, file);
  const dstPath = join(cardsDir, file);
  // 保持 591px 原始分辨率不缩放，仅裁掉卡片不可见的底部区域（591×827 → 591×621），WebP q84 method 6
  execFileSync(magick, [
    srcPath,
    "-gravity",
    "north",
    "-crop",
    "591x621+0+0",
    "+repage",
    "-strip",
    "-quality",
    "84",
    "-define",
    "webp:method=6",
    dstPath,
  ]);
  const srcBuf = readFileSync(srcPath);
  const dstBuf = readFileSync(dstPath);
  totalSrc += srcBuf.length;
  totalCard += dstBuf.length;
  versions[basename(file)] = createHash("sha256").update(dstBuf).digest("hex").slice(0, 8);
}

const lines = [
  "// 由 scripts/generate-card-thumbs.mjs 自动生成，勿手改。",
  "export const teacherCardVersions: Record<string, string> = {",
  ...Object.entries(versions).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`),
  "};",
  "",
];
writeFileSync(outFile, lines.join("\n"), "utf8");

console.log(
  `生成 ${activeFiles.size} 张卡片缩略图：${(totalSrc / 1024).toFixed(1)} KB → ${(totalCard / 1024).toFixed(1)} KB（减少 ${((1 - totalCard / totalSrc) * 100).toFixed(1)}%）`,
);

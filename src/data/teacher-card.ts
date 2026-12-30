export type Subject = "数学" | "物理" | "化学" | "理科" | "经济" | "英语";

/** 学科顺序（用于名师页筛选与分组展示） */
export const subjectOrder: Subject[] = ["数学", "物理", "化学", "理科", "经济", "英语"];

export interface TeacherRatings {
  /** 学习提升效果 1-5 */
  improvement: number | null;
  /** 责任心与服务态度 1-5 */
  responsibility: number | null;
  /** 个人魅力 1-5 */
  charisma: number | null;
}

export type PreferenceBucket = "left" | "center" | "right";

/** 列表与卡片所需的精简教师数据（不向浏览器序列化长文案、学历详情与评价，减少 HTML/JS 体积） */
export interface TeacherCardItem extends SelectedTeacherCardItem {
  subject: Subject;
  gender: "男" | "女";
  /** 卡片专用图路径（591×621 原生分辨率裁切 WebP，带内容哈希） */
  cardPhoto: string | null;
  ratings: TeacherRatings;
  overall: number | null;
  classStyle: PreferenceBucket | null;
  teachingPace: PreferenceBucket | null;
  classroomInteraction: PreferenceBucket | null;
}

type CardRow = [label: string, value: string];

export interface SelectedTeacherCardItem {
  name: string;
  subject: string;
  card: {
    subject?: string;
    courses: string;
    rows: [CardRow, CardRow, CardRow];
    highlight: string;
  };
}

/** 网站角标四舍五入至一位小数，排序仍使用精确总分。 */
export function avgScore(t: { overall: number | null }): string | null {
  return t.overall === null ? null : t.overall.toFixed(1);
}

/** 指标保留两位小数，避免抹去累计反馈中的有效差异。 */
export function ratingScore(value: number | null): string {
  return value === null ? "—" : value.toFixed(2);
}

/** 教师展示顺序：有评分者按精确总分降序；暂无评分者置后；同分按姓名升序。 */
export function compareTeachers(
  a: { name: string; overall: number | null },
  b: { name: string; overall: number | null },
): number {
  if (a.overall === null && b.overall !== null) return 1;
  if (a.overall !== null && b.overall === null) return -1;
  return (
    (b.overall ?? 0) - (a.overall ?? 0) ||
    a.name.localeCompare(b.name, "zh-CN", { sensitivity: "base" })
  );
}

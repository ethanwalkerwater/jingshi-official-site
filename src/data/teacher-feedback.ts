export interface TeacherPreferenceSignal {
  /** 0 表示更偏左侧描述，100 表示更偏右侧描述。 */
  position: number;
  /** 参与该维度计算的有效问卷数量。 */
  responseCount: number;
}

/** 与教师详情页课堂体验标签共用的倾向分段。 */
export function preferenceCategory(position: number): "left" | "center" | "right" {
  if (position <= 40) return "left";
  if (position >= 60) return "right";
  return "center";
}

export type ReviewerType = "student" | "parent" | "anonymous";

/**
 * 评价展示层级（决定排序和首屏可见性，不删真实评价）：
 * - positive：正面评价（默认，排最前）
 * - suggestion：改进建议/期望（排在正面评价之后）
 * - critical：差评/负面反馈（排在最后，不在老师详情页首屏呈现，点「查看全部」可见）
 */
export type ReviewTone = "positive" | "suggestion" | "critical";

const reviewToneRank: Record<ReviewTone, number> = {
  positive: 0,
  suggestion: 1,
  critical: 2,
};

export interface TeacherReview {
  id: string;
  author: string;
  reviewerType: ReviewerType;
  date: string;
  content: string;
  avatar: string;
  tone?: ReviewTone;
}

export function reviewToneOf(review: Pick<TeacherReview, "tone">): ReviewTone {
  return review.tone ?? "positive";
}

function reviewMonthValue(date: string): number {
  const match = date.match(/(\d{4})年(\d{1,2})月/);
  return match ? Number(match[1]) * 100 + Number(match[2]) : 0;
}

/** 正面评价在前、改进建议其次、差评在最后；同级别按月份倒序。 */
export function sortTeacherReviews(
  reviews: readonly TeacherReview[],
): TeacherReview[] {
  return [...reviews].sort(
    (a, b) =>
      reviewToneRank[reviewToneOf(a)] - reviewToneRank[reviewToneOf(b)] ||
      reviewMonthValue(b.date) - reviewMonthValue(a.date),
  );
}

/** 教师详情页首屏最多展示 limit 条，且不展示差评（critical）。 */
export function getPreviewReviews(
  reviews: readonly TeacherReview[],
  limit = 4,
): TeacherReview[] {
  return sortTeacherReviews(reviews)
    .filter((review) => reviewToneOf(review) !== "critical")
    .slice(0, limit);
}

export interface TeacherFeedbackProfile {
  classStyle: TeacherPreferenceSignal | null;
  teachingPace: TeacherPreferenceSignal | null;
  classroomInteraction: TeacherPreferenceSignal | null;
  reviewCount: number;
  reviews: TeacherReview[];
}

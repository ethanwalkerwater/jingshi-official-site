"use client";

import {
  avgScore,
  type SelectedTeacherCardItem,
  type TeacherCardItem,
} from "@/data/teacher-card";
import { IconStar, IconArrowRight } from "./icons";

export type TeacherCardScoreMetric =
  | "overall"
  | "improvement"
  | "responsibility"
  | "charisma";

const metricScoreLabels: Record<
  Exclude<TeacherCardScoreMetric, "overall">,
  string
> = {
  improvement: "学习提分效果",
  responsibility: "责任心与服务态度",
  charisma: "教师个人魅力",
};

const metricBadgeLabels: Record<
  Exclude<TeacherCardScoreMetric, "overall">,
  string
> = {
  improvement: "学习提分",
  responsibility: "责任服务",
  charisma: "个人魅力",
};

function openOnDesktop(e: React.MouseEvent<HTMLAnchorElement>) {
  if (window.matchMedia("(min-width: 861px)").matches) {
    e.preventDefault();
    window.open(e.currentTarget.href, "_blank", "noopener");
  }
}

/**
 * 名师卡片：综合评分显示在照片右上角；其他排序指标显示在照片左下角。
 * 桌面端点击新标签页打开详情，移动端当前页跳转（详情页有返回按钮）。
 */
export default function TeacherCard({
  teacher,
  scoreMetric = "overall",
  priority = "eager",
}: {
  teacher: TeacherCardItem;
  scoreMetric?: TeacherCardScoreMetric;
  priority?: "high" | "eager" | "lazy";
}) {
  const overallScore = avgScore(teacher);
  const metricScore =
    scoreMetric === "overall"
      ? null
      : teacher.ratings[scoreMetric]?.toFixed(1) ?? "暂无";
  return (
    <Card teacher={teacher}>
      <div className="teacher-photo">
        {teacher.cardPhoto ? (
          <img
            src={teacher.cardPhoto}
            alt={`${teacher.name}老师`}
            loading={priority === "lazy" ? "lazy" : "eager"}
            decoding={priority === "high" ? "sync" : "async"}
            fetchPriority={priority === "high" ? "high" : "auto"}
            width={591}
            height={621}
          />
        ) : (
          <PhotoPending name={teacher.name} />
        )}
        <span
          className={`teacher-badge${overallScore === null ? " no-score" : ""}`}
          aria-label={overallScore === null ? "暂无综合评分" : `综合评分 ${overallScore}`}
          title={overallScore === null ? "暂无综合评分" : `综合评分 ${overallScore}`}
        >
          {overallScore !== null && <IconStar />}
          {overallScore ?? "暂无评分"}
        </span>
        {scoreMetric !== "overall" && metricScore && (
          <span
            className="teacher-metric-badge"
            aria-label={`${metricScoreLabels[scoreMetric]} ${metricScore}`}
            title={`${metricScoreLabels[scoreMetric]} ${metricScore}`}
          >
            {metricBadgeLabels[scoreMetric]}：{metricScore}
          </span>
        )}
      </div>
    </Card>
  );
}

function Card({ teacher, children }: {
  teacher: SelectedTeacherCardItem;
  children?: React.ReactNode;
}) {
  const { name, card } = teacher;
  const alias = name.match(/^(.+)（(.+)）$/);
  return (
    <a href={`/teachers/${encodeURIComponent(name)}`} className="teacher" onClick={openOnDesktop}>
      {children}
      <div className="teacher-body">
        <div className="teacher-heading">
          <h3 className="teacher-name">
            {alias ? <>{alias[1]}<small>{alias[2]}</small></> : name}
          </h3>
          <span className="teacher-subject">{card.subject ?? teacher.subject}</span>
        </div>
        <p className="teacher-courses">{card.courses}</p>
        <dl className="teacher-facts">
          {card.rows.map(([label, value]) => (
            <div key={label + value}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="teacher-highlight">
          {card.highlight}
          <span><IconArrowRight width={18} height={18} /></span>
        </div>
      </div>
    </a>
  );
}

/** 暂无可公开照片时的品牌占位头像。 */
export function PhotoPending({ name }: { name: string }) {
  return (
    <div className="photo-pending" role="img" aria-label={`${name}，形象照准备中`}>
      <span className="photo-pending-mark" aria-hidden="true">
        {name.charAt(0)}
      </span>
      <span className="photo-pending-note" aria-hidden="true">
        形象照准备中
      </span>
    </div>
  );
}

export function SelectedTeacherCard({ teacher }: { teacher: SelectedTeacherCardItem }) {
  return <Card teacher={teacher} />;
}

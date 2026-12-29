import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import {
  getTeachers,
  staticTeachers,
  selectedTeachers,
  avgScore,
  ratingScore,
  type SelectedTeacher,
  type Teacher,
} from "@/data/teachers";
import { teacherFeedbackByName } from "@/data/teacher-feedback.generated";
import { preferenceCategory } from "@/data/teacher-feedback";
import { site } from "@/data/site";
import { BookingButton } from "@/components/booking";
import { IconArrowLeft } from "@/components/icons";
import { TeacherReviews } from "@/components/TeacherReviews";
import { PhotoPending } from "@/components/TeacherCard";

// 评分和课堂体验每天从内部系统刷新一次（同 TEACHER_STATS_REVALIDATE）
export const revalidate = 86400;

export function generateStaticParams() {
  return [...staticTeachers, ...selectedTeachers].map((t) => ({ name: t.name }));
}

/** 分享卡片只用资料，不用分数，所以 list 默认用手写数据 */
function findTeacher(nameParam: string, list: Teacher[] = staticTeachers): Teacher | undefined {
  const name = decodeURIComponent(nameParam);
  return list.find((t) => t.name === name);
}

function findSelectedTeacher(nameParam: string): SelectedTeacher | undefined {
  const name = decodeURIComponent(nameParam);
  return selectedTeachers.find((t) => t.name === name);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  const t = findTeacher(name);
  const selected = findSelectedTeacher(name);
  if (selected) {
    return {
      title: `${selected.name} · ${selected.subject} · ${site.name}`,
      description: `${selected.name}，${selected.degree}。${selected.style.slice(0, 60)}`,
      openGraph: {
        title: `${selected.name}｜${site.name}`,
        description: `${selected.degree}。`,
      },
    };
  }
  if (!t) return { title: `名师 · ${site.name}` };
  const title = `${t.name}老师 · ${t.subject} · ${site.name}`;
  const description = `${t.name}，${t.degree}。${t.style.slice(0, 60)}`;
  // 分享老师详情页时，微信卡片缩略图使用老师照片
  // （photo 为 webp，微信缩略图对 webp 支持不可靠，构建时已生成同名 jpg 副本）
  const ogImage = t.photo?.replace("/teachers/", "/og/teachers/").replace(/\.webp$/, ".jpg") ?? "/og/cover.png";
  // 微信卡片：标题 ≤16 字不带学科；描述 = 学位句 + 教学特点首句，≤36 字，
  // 超长时只保留学位句，保证完整句子、句号结尾、绝不半截截断
  const ogTitle = `${t.name}｜${site.name}`;
  const firstClause = t.style.split(/[。；]/)[0].trim();
  const fullDesc = `${t.degree}。${firstClause}。`;
  const ogDescription =
    fullDesc.length <= 36 ? fullDesc : `${t.degree}。`;
  return {
    title,
    description,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      images: [{ url: ogImage }],
    },
  };
}

const ratingDims = [
  { key: "improvement", label: "学习提升效果" },
  { key: "responsibility", label: "责任心与服务态度" },
  { key: "charisma", label: "个人魅力" },
] as const;

const ieltsBands = [
  { key: "listening", label: "听力" },
  { key: "reading", label: "阅读" },
  { key: "writing", label: "写作" },
  { key: "speaking", label: "口语" },
] as const;

const preferenceAxes = [
  {
    key: "classStyle",
    label: "上课风格",
    left: "风趣幽默",
    right: "严肃认真",
    description:
      "左侧更常通过例子、比喻、幽默或故事引入内容；右侧更强调清晰逻辑、框架与严谨表达。",
  },
  {
    key: "teachingPace",
    label: "教学节奏",
    left: "高效紧凑",
    right: "稳扎稳打",
    description:
      "左侧内容密度更高、节奏更快；右侧节奏更平稳，重视每一步的消化。",
  },
  {
    key: "classroomInteraction",
    label: "课堂互动",
    left: "讲授主导型",
    right: "互动引导型",
    description:
      "左侧以老师系统讲解为主；右侧更常通过提问和讨论，引导学生参与思考与表达。",
  },
] as const;

function preferenceDisplay(position: number, left: string, right: string) {
  const category = preferenceCategory(position);
  if (category === "left") {
    return {
      label: `偏${left}`,
      tone: "left",
      activeStep: Math.round((position / 100) * 4),
    };
  }
  if (category === "right") {
    return {
      label: `偏${right}`,
      tone: "right",
      activeStep: Math.round((position / 100) * 4),
    };
  }
  return {
    label: "相对均衡",
    tone: "center",
    activeStep: 2,
  };
}

export default async function TeacherDetail({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  // full：全职名师（含评分与反馈）；严选老师只展示师资信息
  const full = findTeacher(name, await getTeachers());
  const t = full ?? findSelectedTeacher(name);
  if (!t) notFound();
  if (full?.photo) {
    preload(full.photo, { as: "image", fetchPriority: "high" });
  }
  const displayName = full ? `${t.name}老师` : t.name;
  const feedback = teacherFeedbackByName[t.name];
  const reviews = feedback?.reviews ?? [];
  const reviewCount = feedback?.reviewCount ?? 0;
  const overallScore = full ? avgScore(full) : null;
  const ielts = full?.ielts;
  const hasRatings = full
    ? Object.values(full.ratings).some((value) => value !== null)
    : false;
  const preferenceCount = full
    ? preferenceAxes.filter((axis) => full[axis.key] !== null).length
    : 0;

  return (
    <>
      <section className="detail">
        <div className="wrap">
          <Link href="/teachers" className="detail-back">
            <IconArrowLeft />
            返回名师团队
          </Link>

          <div className="detail-grid">
            <aside className="detail-aside">
              <div className="detail-photo-shell">
                {full?.photo ? (
                  <div className="detail-photo">
                    <img
                      src={full.photo}
                      alt={displayName}
                      width={591}
                      height={827}
                      fetchPriority="high"
                      decoding="sync"
                    />
                    <span className={`detail-score${overallScore === null ? " no-score" : ""}`}>
                      <span className="s">{overallScore ?? "暂无"}</span>
                      <span className="l">综合评分</span>
                    </span>
                  </div>
                ) : (
                  <div className="detail-photo">
                    <PhotoPending name={t.name} />
                  </div>
                )}
                <BookingButton className="detail-photo-booking">
                  预约试听
                </BookingButton>
              </div>
              <div className="detail-courses detail-courses-desktop">
                <p className="lab">所授课程</p>
                <div className="detail-tags">
                  {t.courses.split("·").map((c) => (
                    <span className="tag" key={c}>
                      {c.trim()}
                    </span>
                  ))}
                </div>
              </div>
            </aside>

            <div className="detail-content">
              <h1 className="detail-name">{t.name}</h1>
              <p className="detail-degree">{t.degree}</p>

              {ielts && (
                <div className="detail-block">
                  <div className="detail-section-heading">
                    <h2>雅思成绩</h2>
                    <span className="ielts-meta">
                      <time dateTime={ielts.issued}>
                        {ielts.issued.replaceAll("-", ".")}
                      </time>{" "}
                      出分 · {ielts.city}考点
                    </span>
                  </div>
                  <div className="ielts">
                    <p className="ielts-overall">
                      <strong>{ielts.overall.toFixed(1)}</strong>
                      <span>总分</span>
                    </p>
                    <dl className="ielts-bands">
                      {ieltsBands.map((band) => (
                        <div key={band.key}>
                          <dt>{band.label}</dt>
                          <dd>{ielts[band.key].toFixed(1)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              )}

              <div className="detail-courses detail-courses-mobile">
                <p className="lab">所授课程</p>
                <div className="detail-tags">
                  {t.courses.split("·").map((c) => (
                    <span className="tag" key={c}>
                      {c.trim()}
                    </span>
                  ))}
                </div>
              </div>

              <div className="detail-block">
                <h2>学历背景</h2>
                <p>{t.education}</p>
              </div>

              <div className="detail-block">
                <h2>教学特点</h2>
                <p>{t.style}</p>
              </div>

              {"ages" in t && (
                <div className="detail-block">
                  <h2>适合年龄段</h2>
                  <p>{t.ages} 岁</p>
                </div>
              )}

              {full && (
                <>
                  <div className="detail-block">
                    <h2>课堂体验</h2>
                    {preferenceCount > 0 ? (
                      <>
                        <div className="preference-panel">
                          {preferenceAxes.map((axis) => {
                            const signal = full[axis.key];
                            if (!signal) return null;
                            const display = preferenceDisplay(
                              signal.position,
                              axis.left,
                              axis.right,
                            );
                            return (
                              <div
                                className="preference-row"
                                key={axis.key}
                                aria-label={`${axis.label}：${axis.description}`}
                              >
                                <div className="preference-meta">
                                  <strong>{axis.label}</strong>
                                  <span>{signal.responseCount} 份反馈</span>
                                </div>
                                <div className="preference-spectrum">
                                  <span>{axis.left}</span>
                                  <div
                                    className="preference-steps"
                                    aria-hidden="true"
                                  >
                                    {[0, 1, 2, 3, 4].map((step) => (
                                      <span
                                        className={`preference-step${
                                          step === display.activeStep
                                            ? ` active ${display.tone}`
                                            : ""
                                        }`}
                                        key={step}
                                      />
                                    ))}
                                  </div>
                                  <span>{axis.right}</span>
                                </div>
                                <span
                                  className={`preference-result ${display.tone}`}
                                >
                                  {display.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p className="preference-note">
                          位置来自学员问卷中的有效选择，表示整体倾向，不代表每节课采用固定模式。
                        </p>
                      </>
                    ) : (
                      <p className="detail-empty">
                        当前有效样本不足，积累更多学员反馈后展示。
                      </p>
                    )}
                  </div>

                  <div className="detail-block">
                    <h2>学员评分</h2>
                    <div className="ratings">
                      {ratingDims.map((d) => {
                        const v = full.ratings[d.key];
                        return (
                          <div className="rating-row" key={d.key}>
                            <span className="rl">{d.label}</span>
                            <span className="rv">{ratingScore(v)}</span>
                            <div className="rating-bar">
                              <span style={{ width: `${v === null ? 0 : (v / 5) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="rating-note">
                      {hasRatings
                        ? "评分为 1-5 分制，综合自学员与家长反馈。"
                        : "当前有效样本不足，积累更多学员与家长反馈后展示评分。"}
                    </p>
                  </div>

                  <div className="detail-block">
                    <div className="detail-section-heading">
                      <h2>学生与家长真实评价</h2>
                      {reviewCount > 0 && <span>共 {reviewCount} 条</span>}
                    </div>
                    <TeacherReviews teacherName={t.name} reviews={reviews} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="detail-mobile-booking">
        <div>
          <strong>{displayName}</strong>
          <span>
            {t.subject} ·{" "}
            {!full ? "菁仕严选" : overallScore === null ? "暂无评分" : `${overallScore} 综合评分`}
          </span>
        </div>
        <BookingButton className="btn btn-gold">预约试听</BookingButton>
      </div>

    </>
  );
}

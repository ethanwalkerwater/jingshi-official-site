import type { Metadata } from "next";
import Link from "next/link";
import { preload } from "react-dom";
import { site } from "@/data/site";
import {
  getTeachers,
  selectedTeachers,
  toSelectedTeacherCard,
  toTeacherCard,
} from "@/data/teachers";
import FacultyGrid from "@/components/FacultyGrid";
import { SelectedTeacherCard } from "@/components/TeacherCard";

export const metadata: Metadata = {
  title: `名师团队 · ${site.name}`,
  description:
    "菁仕教育 20+ 全职名师团队，均毕业于牛津、剑桥、帝国理工、UCL、清华、北大等世界顶级名校，覆盖数学、物理、化学、经济、英语，拥有丰富的国际课程与留学教育经验。",
  openGraph: {
    title: `名师团队｜${site.name}`,
    description: "全职师资，均毕业于世界顶尖学府。",
  },
};

// 名师评分每天从内部系统刷新一次（同 TEACHER_STATS_REVALIDATE）
export const revalidate = 86400;

export default async function FacultyPage() {
  const teachers = await getTeachers();
  const teacherCards = teachers.map(toTeacherCard);
  const selectedCards = selectedTeachers.map(toSelectedTeacherCard);

  // 首屏前 4 张老师照片在 <head> 中提前预加载，浏览器收到 HTML 首包即并行拉图
  for (const t of teacherCards.slice(0, 4)) {
    if (t.cardPhoto) {
      preload(t.cardPhoto, { as: "image", fetchPriority: "high" });
    }
  }

  return (
    <>
      {/* 浅色紧凑页头 */}
      <section className="page-head">
        <div className="wrap">
          <p className="breadcrumb">
            <Link href="/">首页</Link> / 名师团队
          </p>
          <h1>名师团队</h1>
          <p>
            {teacherCards.length} 位全职教师，均毕业于牛津、剑桥、帝国理工、清华、北大等世界顶尖学府。
          </p>
        </div>
      </section>

      <section className="section faculty-list">
        <div className="wrap">
          <FacultyGrid teachers={teacherCards} />
        </div>
      </section>

      <section className="section sec-alt" id="selected">
        <div className="wrap">
          <div className="sec-head">
            <h2>菁仕严选老师</h2>
            <p>与名师团队执行同一套教研标准与课堂质量要求，覆盖更多学科与课程方向。</p>
          </div>
          <div className="fac-grid">
            {selectedCards.map((t) => (
              <SelectedTeacherCard key={t.name} teacher={t} />
            ))}
          </div>
        </div>
      </section>

    </>
  );
}

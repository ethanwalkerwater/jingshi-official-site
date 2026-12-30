import { teacherFeedbackByName } from "./teacher-feedback.generated";
import { preferenceCategory, type TeacherPreferenceSignal } from "./teacher-feedback";
import { teacherCardVersions } from "./teacher-card-versions.generated";
import {
  avgScore,
  compareTeachers,
  ratingScore,
  subjectOrder,
  type SelectedTeacherCardItem,
  type Subject,
  type TeacherCardItem,
  type TeacherRatings,
} from "./teacher-card";

export {
  avgScore,
  compareTeachers,
  ratingScore,
  subjectOrder,
  type SelectedTeacherCardItem,
  type Subject,
  type TeacherCardItem,
  type TeacherRatings,
};

/** 雅思成绩单（学术类）上的分数；issued 为成绩单签发日期 */
export interface IeltsScore {
  overall: number;
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
  issued: string;
  city: string;
}

export interface Teacher {
  /** 姓名（同时作为详情页路由标识） */
  name: string;
  /** 学科 */
  subject: Subject;
  /** 性别（用于名师页筛选） */
  gender: "男" | "女";
  /** 头像路径，位于 /public/teachers 下 */
  photo: string | null;
  card: TeacherCardItem["card"];
  /** 详情页和分享描述使用的学历摘要 */
  degree: string;
  /** 教务选人接口使用的经验亮点 */
  hours: string;
  /** 完整课程 */
  courses: string;
  /** 学历详情（详情页） */
  education: string;
  /** 教学特点（详情页） */
  style: string;
  /** 三项学员评分 1-5，来自累计反馈数据 */
  ratings: TeacherRatings;
  /** 累计反馈总评分，保留 CSV 中的三位小数精度；样本不足时为空 */
  overall: number | null;
  /** 仅用于标记临时人工展示分；真实数据出现后必须连同此标记一起删除 */
  ratingSource?: "temporary";
  /** 上课风格：0 偏风趣幽默，100 偏严肃认真。 */
  classStyle: TeacherPreferenceSignal | null;
  /** 教学节奏：0 偏高效紧凑，100 偏稳扎稳打。 */
  teachingPace: TeacherPreferenceSignal | null;
  /** 课堂互动：0 偏讲授主导，100 偏互动引导。 */
  classroomInteraction: TeacherPreferenceSignal | null;
  /** 雅思成绩（详情页单独板块） */
  ielts?: IeltsScore;
  /** 是否在首页「名师精选」中展示 */
  featured?: boolean;
}

type TeacherProfile = Omit<
  Teacher,
  "classStyle" | "teachingPace" | "classroomInteraction"
>;

/** 卡片专用图（591×621 原生分辨率裁切 WebP，带内容哈希，供长缓存与秒开） */
export function teacherCardPhoto(photo: string | null): string | null {
  if (!photo) return null;
  const prefix = "/teachers/";
  if (!photo.startsWith(prefix)) return photo;
  const filename = photo.slice(prefix.length);
  const version = teacherCardVersions[filename];
  return version
    ? `/teachers/cards/${filename}?v=${version}`
    : `/teachers/cards/${filename}`;
}

/** 转为精简卡片数据，避免将长文案/学历详情/样本数序列化到列表页 HTML */
export function toTeacherCard(teacher: Teacher): TeacherCardItem {
  return {
    name: teacher.name,
    subject: teacher.subject,
    gender: teacher.gender,
    cardPhoto: teacherCardPhoto(teacher.photo),
    card: teacher.card,
    ratings: teacher.ratings,
    overall: teacher.overall,
    classStyle: teacher.classStyle ? preferenceCategory(teacher.classStyle.position) : null,
    teachingPace: teacher.teachingPace ? preferenceCategory(teacher.teachingPace.position) : null,
    classroomInteraction: teacher.classroomInteraction
      ? preferenceCategory(teacher.classroomInteraction.position)
      : null,
  };
}

export function toSelectedTeacherCard(teacher: SelectedTeacher): SelectedTeacherCardItem {
  return {
    name: teacher.name,
    subject: teacher.subject,
    card: teacher.card,
  };
}

/**
 * 菁仕名师团队。数据来源于教研整理的「老师卡片」。
 * 这里手写的 ratings / overall 只是兜底：线上评分和课堂体验由 getTeachers() 每天从内部系统取一次。
 */
const teacherProfiles = [
  {
    name: "应雁心",
    gender: "女",
    subject: "数学",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["录取", "伦敦大学学院（全 A*）"],
        ["课堂", "用真题讲解评分标准"],
        ["擅长", "训练规范的数学解题表达"],
      ],
      highlight: "累计授课 10,000+ 小时",
    },
    photo: "/teachers/数学-应雁心.webp",
    degree: "伦敦大学学院（UCL）· 全 A* 录取",
    hours: "累计授课 10000+ 小时",
    courses: "IGCSE · A-Level · IB · AP 数学",
    education: "伦敦大学学院（UCL）以全 A* 成绩录取。",
    style:
      "因材施教，按学生基础制定个性化方案；循循善诱，激发数学兴趣与长期目标；紧贴最新大纲、真题与评分标准，注重细节与规范表达，擅长梳理知识体系与逻辑框架，实现稳定提分。IGCSE / A-Level 高比例 A / A*，竞赛获奖率 90%+。",
    ratings: { improvement: 4.943, responsibility: 4.99, charisma: 4.938 },
    overall: 4.957,
    featured: true,
  },
  {
    name: "包天翊",
    gender: "男",
    subject: "数学",
    card: {
      courses: "IGCSE · A-Level · IB",
      rows: [
        ["本科", "曼彻斯特大学"],
        ["硕士", "香港中文大学"],
        ["课堂", "从逻辑推导讲到实际应用"],
      ],
      highlight: "累计教授 500+ 名学生",
    },
    photo: "/teachers/数学-包天翊.webp",
    degree: "香港中文大学金融数学硕士",
    hours: "累计教学 500+ 人",
    courses: "IGCSE · A-Level · IB 数学",
    education: "香港中文大学金融数学硕士、曼彻斯特大学数学系本科。",
    style:
      "深度讲解数学逻辑推导与实际应用，帮助学生建立严谨的数学思维体系；注重「理解 + 应用」结合，提升解决复杂问题的能力；关注学生身心发展，正向引导激发内驱力，风格稳定扎实，适合长期体系化提升。IB 数学 HL 7 分案例。",
    ratings: { improvement: 4.96, responsibility: 4.995, charisma: 4.984 },
    overall: 4.98,
  },
  {
    name: "张劭景",
    gender: "男",
    subject: "数学",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["本科", "诺丁汉大学"],
        ["硕士", "帝国理工学院"],
        ["课堂", "结合考纲训练解题步骤"],
      ],
      highlight: "幽默互动式教学",
    },
    photo: "/teachers/数学-张劭景.webp",
    degree: "帝国理工学院应用数学硕士",
    hours: "幽默互动式教学",
    courses: "IGCSE · A-Level · IB · AP 数学",
    education: "诺丁汉大学数学与应用数学本科、帝国理工学院应用数学硕士。",
    style:
      "课堂幽默生动、互动性强，善于激发兴趣，让学生在轻松氛围中理解数学逻辑与内在规律；注重基础能力与学习习惯培养，为高阶学习打牢地基；教学紧贴大纲，帮助形成标准化解题与满分答题习惯，强调「理解数学之美」，引导主动探索。",
    ratings: { improvement: 4.891, responsibility: 4.968, charisma: 4.932 },
    overall: 4.93,
    featured: true,
  },
  {
    name: "陈璐怡",
    gender: "女",
    subject: "数学",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["本科", "牛津大学"],
        ["课堂", "从基本原理推导解题思路"],
        ["指导", "学业规划与升学路径"],
      ],
      highlight: "从零基础到英国 G5 录取案例",
    },
    photo: "/teachers/数学-陈璐怡.webp",
    degree: "牛津大学研究生 · 工程系本科",
    hours: "零基础 → G5 录取案例",
    courses: "IGCSE · A-Level · IB · AP 数学",
    education: "牛津大学生物化学研究生、牛津大学工程系本科。",
    style:
      "从底层原理出发讲解推演，帮助学生建立完整的知识逻辑体系；注重知识点归纳与结构化整理，强化系统理解能力；因材施教，秉持「全人教育」理念，兼顾学习与长期发展，并提供学业规划与升学路径建议。学生录取覆盖世界顶尖高校。",
    ratings: { improvement: 4.885, responsibility: 4.995, charisma: 4.982 },
    overall: 4.954,
    featured: true,
  },
  {
    name: "郑唯梓",
    gender: "男",
    subject: "数学",
    card: {
      courses: "A-Level 数理 · 竞赛",
      rows: [
        ["本科", "北京大学（双学位）"],
        ["资质", "持有教师资格证"],
        ["课堂", "通过提问引导学生推理"],
      ],
      highlight: "兼顾竞赛与应试训练",
    },
    photo: "/teachers/数学-郑唯梓.webp",
    degree: "北京大学力学 + 经济双学位",
    hours: "竞赛与应试双经验",
    courses: "A-Level 数理 · 竞赛",
    education: "北京大学理论与应用力学学士、经济学学士（双学位），持教师资格证。",
    style:
      "强调理科知识体系构建，帮助学生形成完整逻辑框架与思维模型；注重启发式引导，提升思考力与主动性；因材施教、以点带面引导知识拓展；注重得分能力提升，能在短期内显著提高得分率。理工 + 经济双背景。",
    ratings: { improvement: 4.758, responsibility: 4.97, charisma: 4.901 },
    overall: 4.876,
  },
  {
    name: "李品轩",
    gender: "女",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level · 科学",
      rows: [
        ["本科", "西交利物浦大学"],
        ["硕士", "西交利物浦大学"],
        ["经历", "曾任教于惠立、协和双语"],
      ],
      highlight: "累计授课 8,000+ 小时",
    },
    photo: "/teachers/物理-李品轩.webp",
    degree: "西交利物浦大学国际教育硕士",
    hours: "累计授课 8000+ 小时",
    courses: "IGCSE · A-Level 物理 · 科学",
    education: "西交利物浦大学国际教育专业硕士、生物科学本科，持高中生物与英语教师资格证。",
    style:
      "逻辑清晰、富有亲和力，善于引导学生建立结构化思维；注重兴趣培养，激发主动学习；8 年以上一线国际课程教学，熟悉 IGCSE 与 A-Level 科学体系，擅长课程规划与学习路径设计、精准定位痛点。曾任教上海惠立、协和双语。",
    ratings: { improvement: 4.992, responsibility: 5, charisma: 4.995 },
    overall: 4.995,
    featured: true,
  },
  {
    name: "汤朔",
    gender: "男",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["本科", "东南大学"],
        ["硕士", "伦敦大学学院"],
        ["课堂", "用物理模型串联知识点"],
      ],
      highlight: "独创「金字塔教学法」",
    },
    photo: "/teachers/物理-汤朔.webp",
    degree: "UCL 理学硕士 · 东南大学学士",
    hours: "Physics Bowl 获奖率 +300%",
    courses: "IGCSE · A-Level · IB · AP 物理 · 竞赛",
    education: "UCL 巴特莱特建筑学院理学硕士、东南大学建筑学学士（高考理科省前 0.43%）。",
    style:
      "强调体系化教学，依托系统思维帮助学生建立完整物理知识结构；独创「金字塔教学法」，以力学、电磁学、热力学三维网络构建可迁移认知；注重模型与原理理解，建立物理直觉，课堂兼具深度与启发，培养竞赛级解题能力。",
    ratings: { improvement: 4.916, responsibility: 4.965, charisma: 4.935 },
    overall: 4.939,
    featured: true,
  },
  {
    name: "王冰青",
    gender: "男",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["本科", "清华大学"],
        ["硕士", "加州大学戴维斯分校"],
        ["博士", "加州大学戴维斯分校"],
      ],
      highlight: "从物理原理入手讲解解题方法",
    },
    photo: "/teachers/物理-王冰青.webp",
    degree: "清华大学学士 · UC Davis 博士",
    hours: "物理 + 统计双背景",
    courses: "IGCSE · A-Level · IB · AP 物理",
    education: "清华大学物理学学士、加州大学戴维斯分校（UC Davis）传播学博士、统计学硕士。",
    style:
      "从实证主义与物理本质规律出发讲解，帮助学生理解原理、避免机械刷题；强调「理解 + 方法」，以高效路径实现成绩与能力双提升；因材施教，激发自主学习与内驱力；紧贴考纲，系统梳理考点与得分关键。逻辑严谨、体系清晰。",
    ratings: { improvement: 4.785, responsibility: 4.979, charisma: 4.766 },
    overall: 4.844,
  },
  {
    name: "高志勇",
    gender: "男",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level · AP · ESAT",
      rows: [
        ["硕士", "上海交通大学"],
        ["经历", "曾任职上海赫贤、万科双语"],
        ["课堂", "用自制模拟程序讲物理"],
      ],
      highlight: "10 年国际课程教学经验",
    },
    photo: "/teachers/物理-高志勇.webp",
    degree: "上海交通大学物理学硕士",
    hours: "十年国际课程教学经验",
    courses: "IGCSE · A-Level · AP · 竞赛物理 · ESAT",
    education: "上海交通大学物理学硕士，持高中物理教师资格证。",
    style:
      "十年国际课程教学经验，授课风格逻辑严谨、亲切耐心，注重因材施教和探究式学习；B 站知识点视频讲解深受欢迎，并制作物理知识点模拟程序网站辅助学生学习；曾任职上海赫贤、万科双语学校。",
    ratings: { improvement: 4.974, responsibility: 4.996, charisma: 4.987 },
    overall: 4.986,
  },
  {
    name: "李寅鑫",
    gender: "男",
    subject: "化学",
    card: {
      courses: "IGCSE · A-Level · IB · AP",
      rows: [
        ["硕士", "宾夕法尼亚大学"],
        ["硕士", "帝国理工学院"],
        ["资质", "College Board AP 认证教师"],
      ],
      highlight: "UKChO / CCC 竞赛指导",
    },
    photo: "/teachers/化学-李寅鑫.webp",
    degree: "宾夕法尼亚大学化学硕士",
    hours: "UKChO / CCC 优秀竞赛教练",
    courses: "IGCSE · A-Level · IB · AP 化学",
    education: "宾夕法尼亚大学化学硕士、帝国理工学院流行病学硕士。",
    style:
      "多年海外留学与科研经历，专业基础扎实，擅长系统性构建化学知识体系，强化逻辑推导与本质理解；授课严谨清晰、条理分明，善用实例与类比拆解复杂概念；兼具课内提升与国际竞赛培优经验。College Board AP 认证教师。",
    ratings: { improvement: 4.718, responsibility: 4.943, charisma: 4.871 },
    overall: 4.844,
    featured: true,
  },
  {
    name: "朱毅博",
    gender: "男",
    subject: "化学",
    card: {
      courses: "A-Level · IB · 标化",
      rows: [
        ["本科", "加州大学戴维斯分校"],
        ["硕士", "西北大学"],
        ["擅长", "低龄学生理科思维训练"],
      ],
      highlight: "累计授课 3,000+ 小时",
    },
    photo: "/teachers/化学-朱毅博.webp",
    degree: "西北大学硕士 · UC Davis 本科",
    hours: "授课 3000+ 小时",
    courses: "A-Level · IB 生化数 · 标化",
    education: "西北大学化学工程 / 生物科技硕士、加州大学戴维斯分校（UC Davis）本科。",
    style:
      "熟悉各类国际课程考试；注重理论 + 题型结合，系统梳理考点与易错点；性格温和耐心，尤擅低龄段理科思维培养与学习习惯建立；拥有 10 年留美与科研背景，可为学生提供学术规划与升学策略指导。",
    ratings: { improvement: 4.795, responsibility: 4.962, charisma: 4.878 },
    overall: 4.878,
  },
  {
    name: "蒋思芸",
    gender: "女",
    subject: "理科",
    card: {
      courses: "ESAT · TMUA · A-Level · GCSE",
      rows: [
        ["高中", "英国就读"],
        ["本科", "剑桥大学"],
        ["硕士", "剑桥大学、巴斯大学"],
      ],
      highlight: "在英国学习和工作 14 年",
    },
    photo: "/teachers/理科-蒋思芸.webp",
    degree: "剑桥化学工程硕士",
    hours: "留英 14 年",
    courses:
      "ESAT 数理化 · TMUA · A-Level / GCSE 化学 · A-Level / GCSE 物理 · A-Level / GCSE 数学 · AP 化学 · SPC / BPhO · 物理碗 · ASOP · CCC / UKChO · SMC / JMO · 欧几里得 · AMC 8/10/12",
    education:
      "获剑桥大学化学工程学士、硕士学位及巴斯大学金融硕士学位。高中就读于英国，曾在英国学习和工作 14 年，雅思 7.5 分。",
    style:
      "有 2 年教学经验。先找出学生在哪一步遇到困难，再根据基础调整教学内容，串联相关知识点，通过拓展问题激发学生主动探索的兴趣。以往基础薄弱的学生平均提升两个等级，考前冲刺或补考的学生平均提升一个等级。所带学生参加 BPhO 均获奖，参加 UKChO 均获金奖，多名学生通过 AMC 晋级 AIME。参加 ESAT 的学生均取得 7 分及以上成绩，并获得英国 G5 院校面试邀请。",
    ratings: { improvement: null, responsibility: null, charisma: null },
    overall: null,
  },
  {
    name: "刘艳阳",
    gender: "女",
    subject: "经济",
    card: {
      courses: "A-Level · AP",
      rows: [
        ["本科", "麦考瑞大学"],
        ["硕士", "堪培拉大学"],
        ["课堂", "从高频考点梳理得分逻辑"],
      ],
      highlight: "10 年海外留学经历",
    },
    photo: "/teachers/经济-刘艳阳.webp",
    degree: "堪培拉大学 MBA",
    hours: "A-Level 经济 A 率 90%+",
    courses: "A-Level · AP 经济",
    education: "麦考瑞大学会计学本科、堪培拉大学工商管理硕士（MBA）。",
    style:
      "10 年海外留学 + 3 年海外工作，具备国际化视野；授课逻辑清晰、紧贴考纲，擅长梳理高频考点与得分逻辑；熟悉 CIE / Edexcel / AP 出题特点，擅长短期冲刺并帮助基础薄弱学生跨等级提升（U→A）。培养多名剑桥、牛津、LSE / UCL 录取学生。",
    ratings: { improvement: 4.765, responsibility: 4.849, charisma: 4.811 },
    overall: 4.808,
    featured: true,
  },
  {
    name: "马怡婷",
    gender: "女",
    subject: "经济",
    card: {
      courses: "IGCSE · A-Level · AP · IB",
      rows: [
        ["本科", "威斯康星大学麦迪逊分校"],
        ["硕士", "圣路易斯华盛顿大学"],
        ["课堂", "对照评分标准拆解经济题"],
      ],
      highlight: "累计授课 3,000+ 小时",
    },
    photo: "/teachers/经济-马怡婷.webp",
    degree: "圣路易斯华盛顿大学硕士",
    hours: "累计授课 3000+ 小时",
    courses: "IGCSE · A-Level · AP · IB 经济",
    education:
      "University of Wisconsin-Madison 本科、华盛顿大学圣路易斯分校（Washington University in St. Louis）商业分析（Business Analytics）硕士。",
    style:
      "长期担任 A-Level、AP 与 IB 经济及商务课程导师，累计教学 300+ 人；擅长整理历年高频考点，帮助学生高效建立知识框架与答题逻辑；熟悉 CIE、Edexcel 评分标准，风格务实清晰，注重提分路径规划。多名学生 U→A 提升并录取 LSE、UCL。",
    ratings: { improvement: 4.695, responsibility: 4.985, charisma: 4.858 },
    overall: 4.846,
  },
  {
    name: "唐择运",
    gender: "男",
    subject: "英语",
    card: {
      courses: "雅思 · 托福 · 学术英语",
      rows: [
        ["硕士", "宾夕法尼亚大学"],
        ["研究", "英语词汇习得与口语表达"],
        ["擅长", "雅思全科、托福口语与写作"],
      ],
      highlight: "通过语块训练英语表达",
    },
    photo: "/teachers/英语-唐择运.webp",
    degree: "宾夕法尼亚大学 TESOL 硕士",
    hours: "语块输入-输出闭环",
    courses:
      "雅思全科 · 托福口语 & 写作 · IGCSE ESL · A-Level English · 原版教材 · 学术英语 EAP · 英语口语表达 · 词汇与语块专项",
    education:
      "美国宾夕法尼亚大学（University of Pennsylvania）TESOL 硕士。研究聚焦英语词汇习得与口语表达发展，持续将前沿研究转化为教学实践。",
    style:
      "独创「语块输入-输出闭环」教学体系，帮助学生快速建立英语表达自动化能力；深入研究雅思口语高分考生与母语者语言特征，帮助学生摆脱中式英语表达；兼具国际课程教学经验与学术研究背景，系统提升英语综合能力；重视长期英语竞争力而非短期应试技巧，善于激发兴趣，让英语真正成为沟通工具。",
    ratings: { improvement: 4.752, responsibility: 4.882, charisma: 4.877 },
    overall: 4.837,
    ielts: { overall: 8.5, listening: 9, reading: 9, writing: 7.5, speaking: 8.5, issued: "2026-08-31", city: "上海" },
  },
  {
    name: "陈依依",
    gender: "女",
    subject: "英语",
    card: {
      courses: "雅思 · SAT / ACT 文法",
      rows: [
        ["本科", "上海外国语大学"],
        ["硕士", "伯明翰大学"],
        ["课堂", "按题型讲解评分标准"],
      ],
      highlight: "专注雅思阅读与写作",
    },
    photo: "/teachers/英语-陈依依.webp",
    degree: "伯明翰大学 TESOL 硕士",
    hours: "雅思阅读写作专精",
    courses: "雅思 · SAT / ACT 文法",
    education: "伯明翰大学 TESOL（对外英语教育）硕士、上海外国语大学本科，持高级中学英语教师资格证。",
    style:
      "语言教学理论扎实、一线实践丰富；熟悉体制内学生痛点，能因材施教助其快速适应国际考试体系；精准把握雅思阅读与写作出题逻辑与评分标准，注重高效应试；擅长「方法论 + 题型拆解 + 词汇体系」结合，提升做题效率与稳定性。",
    ratings: { improvement: 4.741, responsibility: 4.93, charisma: 4.855 },
    overall: 4.842,
    featured: true,
  },
  {
    name: "黄钢",
    gender: "男",
    subject: "英语",
    card: {
      courses: "雅思 · 托福 · A-Level 文学",
      rows: [
        ["硕士", "香港中文大学"],
        ["资质", "英语专业八级"],
        ["课堂", "英式发音与沉浸式教学"],
      ],
      highlight: "CATTI 二级笔译",
    },
    photo: "/teachers/英语-黄钢.webp",
    degree: "香港中文大学翻译学硕士",
    hours: "英国私校申请成功率 100%",
    courses: "雅思托福 · A-Level 文学",
    education: "香港中文大学翻译学硕士，持 CATTI 笔译二级、英语专业八级。",
    style:
      "强调英语知识体系的结构化与互联，帮助学生建立完整语言网络；从「语言使用目的」出发教学，注重实际应用与考试提分结合；纯正英音沉浸式教学。IGCSE 第一语言英语平均提分约 2 分，标化（雅思 / 托福 / SAT / ACT）提分能力突出。",
    ratings: { improvement: 4.982, responsibility: 4.997, charisma: 4.982 },
    overall: 4.987,
  },
  {
    name: "蓝浪",
    gender: "男",
    subject: "英语",
    card: {
      courses: "雅思 · 托福 · IGCSE 文学",
      rows: [
        ["本科", "四川大学"],
        ["硕士", "伦敦国王学院"],
        ["课堂", "用已知知识引出新考点"],
      ],
      highlight: "擅长雅思短期冲刺",
    },
    photo: "/teachers/英语-蓝浪.webp",
    degree: "伦敦国王学院教育政策硕士",
    hours: "小分平均提升 1-1.5 分",
    courses: "雅思托福 · IGCSE 文学",
    education: "伦敦国王学院教育政策硕士、四川大学英语语言文学本科。",
    style:
      "强调英文思维方式建立，注重解题方法与语言逻辑的系统训练；注重知识框架搭建与语感培养，帮助学生从「会做题」转向「用英语思考」；引导式教学串联已知与考点；纯正英音、课堂沉浸感强，接近真实雅思听力环境。擅长中短期冲刺。",
    ratings: { improvement: 4.695, responsibility: 4.931, charisma: 4.792 },
    overall: 4.806,
    ielts: { overall: 8.5, listening: 9, reading: 8.5, writing: 7.5, speaking: 8.5, issued: "2026-07-11", city: "上海" },
  },
  {
    name: "Valentina Lin",
    gender: "女",
    subject: "英语",
    card: {
      courses: "IGCSE · A-Level · IB · SAT",
      rows: [
        ["毕业", "范德堡大学（优等荣誉）"],
        ["就读", "复旦大学"],
        ["课堂", "精读文学作品，讨论观点"],
      ],
      highlight: "17 年欧美生活与学习经历",
    },
    photo: "/teachers/英语-Valentina Lin.webp",
    degree: "范德堡大学优等荣誉毕业",
    hours: "EPQ 项目 80% 获 A*",
    courses: "IGCSE · A-Level · IB 英语文学 · SAT",
    education: "美国范德堡大学优等荣誉毕业（Magna Cum Laude）、复旦大学文学与世界文学专业，17 年欧美生活与学习经验。",
    style:
      "课堂开放启发，强调语言与文学基础的系统训练，兼顾学术表达的逻辑与准确；通过精读文学作品与课堂讨论培养批判性思维与深度分析；融合欧美文化拓展国际视野。学生 EPQ 项目 100% 获 A。",
    ratings: { improvement: 4.821, responsibility: 4.898, charisma: 4.875 },
    overall: 4.865,
    ielts: { overall: 8.5, listening: 9, reading: 9, writing: 7.5, speaking: 8, issued: "2026-04-02", city: "上海" },
    featured: true,
  },
  {
    name: "刘峥",
    gender: "男",
    subject: "英语",
    card: {
      courses: "雅思 · 托福 · 学术英语",
      rows: [
        ["硕士", "加拿大女王大学"],
        ["经历", "曾任高校讲师"],
        ["资质", "剑桥 CELTA 认证"],
      ],
      highlight: "8 年英语教学经验",
    },
    photo: "/teachers/英语-刘峥.webp",
    degree: "加拿大女王大学 MBA",
    hours: "8 年英语全赛道教学",
    courses:
      "雅思全科 · 托福 · 学术英语 EAP · 商务英语 · 高阶演讲辩论 · 海外院校升学综合备考",
    education:
      "加拿大女王大学工商管理加速硕士（MBA）、生命科学理学学士（辅修心理学），持剑桥大学官方英语教学资质 CELTA、DELTA（模块 1、3）。",
    style:
      "深耕英语教学 8 年，覆盖学术英语、国际标准化考试、青少年英语及商务英语；曾任雅思官方主考官、高校专任讲师与教学学术总监，并长期负责国际生入学面试与综合能力测评。中英双语流利，熟悉中西思维差异，能够针对不同年龄和基础分层定制教学方案；结合官方阅卷评审和招生测评经验拆解评分标准，并通过自研「价值棱镜」思维训练体系，培养批判性思考及高阶书面与口头表达能力。适合青少年、15–18 岁国际学校学生及成年商务从业者。",
    ratings: { improvement: 4.789, responsibility: 4.932, charisma: 4.746 },
    overall: 4.822,
    ielts: { overall: 9, listening: 9, reading: 9, writing: 8.5, speaking: 9, issued: "2026-08-16", city: "上海" },
  },
  {
    name: "Jack Hou（侯东淳）",
    gender: "男",
    subject: "英语",
    card: {
      courses: "剑桥少儿英语 · KET / PET",
      rows: [
        ["中学", "英国就读"],
        ["本科", "格林威治大学"],
        ["课堂", "按测评结果调整教材和节奏"],
      ],
      highlight: "CertTESOL 英语教师认证",
    },
    photo: "/teachers/英语-Jack Hou（侯东淳）.webp",
    degree: "格林威治大学酒店管理学士",
    hours: "雅思 8.5 · 前新东方教师",
    courses:
      "剑桥少儿英语 · KET / PET · 青少年综合英语 · 初高中英语衔接 · 英语口语与写作 · 阅读与听力训练 · 批判性思维与高阶表达",
    education:
      "英国格林威治大学酒店管理理学学士（二等一荣誉学位），持伦敦三一学院 CertTESOL 国际教师证。2025 年雅思总分 8.5（阅读 9.0、听力 8.5、口语 8.5、写作 7.0）。",
    style:
      "中英双语教学，拥有多年英语教学、课程设计与学生能力评估经验，曾任新东方英语教师并参与课程研发、教学内容设计和英语直播教学。英国中学及大学教育经历使其熟悉中西表达逻辑差异，能准确识别语法、用词与篇章组织问题；通过前期课堂观察和能力测评定位词汇、语法、听力、阅读及口语短板，动态调整教材、难度与教学节奏。教学兼顾校内成绩与长期语言能力，强调语境运用、知识迁移、观点构建、论证与批判性思考，适合小学高年级、初高中及国际学校学生和雅思备考学生。",
    // 临时展示分：禁止写入月度/累计统计；一旦 Jack 出现真实有效评分，立即替换数值并删除 ratingSource。
    ratings: { improvement: 4.9, responsibility: 4.9, charisma: 4.9 },
    overall: 4.9,
    ratingSource: "temporary",
    ielts: { overall: 8, listening: 8.5, reading: 8.5, writing: 7.5, speaking: 8, issued: "2026-09-27", city: "上海" },
  },
  {
    name: "王储君",
    gender: "男",
    subject: "英语",
    card: {
      courses: "雅思 · KET / PET / FCE",
      rows: [
        ["本科", "曼彻斯特大学"],
        ["资质", "TESOL 教师认证"],
        ["擅长", "国际课程衔接辅导"],
      ],
      highlight: "10 年以上教龄",
    },
    photo: "/teachers/英语-王储君.webp",
    degree: "曼彻斯特大学本科 · TESOL 认证",
    hours: "10 年以上教龄",
    courses: "雅思 · 剑桥英语 KET / PET / FCE",
    education: "曼彻斯特大学本科，持高中英语教师资格证、TESOL 国际高级英语教师资格证、初级心理咨询师证书。",
    style:
      "专注青少年英语，覆盖 0-20 岁全阶段；具备丰富「体制内转国际」辅导经验，学生多来自上海顶尖学校；强调「系统性语言输入构建」，从语言学、教育学、心理学多维出发，注重学习习惯与语言环境，而非短期刷题。",
    ratings: { improvement: 4.798, responsibility: 4.975, charisma: 4.926 },
    overall: 4.9,
  },
  {
    name: "罗健文",
    gender: "男",
    subject: "英语",
    card: {
      subject: "会计",
      courses: "IGCSE · A-Level · 会计与商科",
      rows: [
        ["本科", "曼彻斯特大学（全奖）"],
        ["资质", "ICAEW 会员"],
        ["课堂", "结合真实商业案例讲会计"],
      ],
      highlight: "ICAEW 全科一次通过",
    },
    photo: "/teachers/英语-罗健文.webp",
    degree: "曼彻斯特大学全奖 · ICAEW 会员",
    hours: "ICAEW 全科一次通过",
    courses: "IGCSE · A-Level 会计 · 商科",
    education: "曼彻斯特大学会计与金融文学士（全额奖学金），英国英格兰及威尔士特许会计师协会（ICAEW）成员。",
    style:
      "实务导向教学，结合跨国企业工作经验，将会计理论与真实商业场景结合；基于 ICAEW 全科一次通过经验，强调细节与逻辑推导；鼓励建立规范化、结构化的解题与分析习惯，并结合 IFRS 拓展全球化理解。可帮助学生打通「从考试到职业」。",
    ratings: { improvement: 4.911, responsibility: 4.989, charisma: 4.943 },
    overall: 4.948,
  },
] satisfies TeacherProfile[];

/**
 * 手写资料 + 兜底评分 + 脚本生成的课堂体验。只用在和分数无关的地方（路由、分享卡片），
 * 以及构建时内部系统连不上的兜底；页面展示分数一律用 getTeachers()。
 */
export const staticTeachers: Teacher[] = teacherProfiles
  .map((teacher) => {
    if (teacher.ielts) {
      const { overall, listening, reading, writing, speaking } = teacher.ielts;
      const bands = [listening, reading, writing, speaking];
      // 小分须是 0–9 的 0.5 档，总分 = 四项平均四舍五入到 0.5；对不上就让构建失败，防止抄错分
      if (
        bands.some((band) => band < 0 || band > 9 || band * 2 !== Math.round(band * 2)) ||
        Math.round(((listening + reading + writing + speaking) / 4) * 2) / 2 !== overall
      ) {
        throw new Error(`${teacher.name} 的雅思总分和四项小分对不上`);
      }
    }
    const feedback = teacherFeedbackByName[teacher.name];
    return {
      ...teacher,
      classStyle: feedback?.classStyle ?? null,
      teachingPace: feedback?.teachingPace ?? null,
      classroomInteraction: feedback?.classroomInteraction ?? null,
    };
  })
  .sort(compareTeachers);

/** 内部系统里的老师名和官网写法不同的，左边官网、右边内部系统 */
const STATS_NAMES: Record<string, string> = {
  刘峥: "Kevin Liu",
  "Jack Hou（侯东淳）": "Jack Hou",
};

interface StatsTeacher {
  name: string;
  scores: { learning_effect: number | null; responsibility: number | null; charisma: number | null };
  overall: number | null;
  preferences: Record<"classStyle" | "teachingPace" | "classroomInteraction", TeacherPreferenceSignal | null>;
}

/** 官网只显示已定稿月份，一个月最多变一次：每天取一次（86400 秒）兜底，定稿时内部系统会通知 /api/revalidate 马上更新。各页面共用同一份缓存。 */
export const TEACHER_STATS_REVALIDATE = 86400;
/** 内部系统定稿后调 /api/revalidate 按这个标签作废缓存，官网马上更新 */
export const TEACHER_STATS_TAG = "teacher-stats";

async function loadTeacherStats(): Promise<Map<string, StatsTeacher> | null> {
  const url = process.env.TEACHER_STATS_URL;
  const key = process.env.TEACHER_STATS_KEY;
  if (!url || !key) return null;
  try {
    const response = await fetch(url, { headers: { "x-site-key": key }, next: { revalidate: TEACHER_STATS_REVALIDATE, tags: [TEACHER_STATS_TAG] } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as { teachers: StatsTeacher[] };
    return new Map(data.teachers.map((teacher) => [teacher.name, teacher]));
  } catch (error) {
    // 构建时连不上：先用兜底数据上线。运行中定时刷新连不上：抛错，Next 继续显示上一次的页面，不会退回兜底的旧分数。
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn(`[teachers] 取老师数据失败，使用兜底数据：${error instanceof Error ? error.message : error}`);
      return null;
    }
    throw error;
  }
}

/** 名师列表：评分和课堂体验来自内部系统（已定稿月份，按课时加权），资料来自上面的手写数据。 */
export async function getTeachers(): Promise<Teacher[]> {
  const stats = await loadTeacherStats();
  if (!stats) return staticTeachers;
  return staticTeachers
    .map((teacher) => {
      const live = stats.get(STATS_NAMES[teacher.name] ?? teacher.name);
      const prefs = live?.preferences;
      // 还没有已定稿真实分的老师（新老师、Jack 的临时分）沿用手写数据
      const ratings =
        live && live.overall !== null
          ? {
              ratings: {
                improvement: live.scores.learning_effect,
                responsibility: live.scores.responsibility,
                charisma: live.scores.charisma,
              },
              overall: live.overall,
              ratingSource: undefined,
            }
          : {};
      return {
        ...teacher,
        ...ratings,
        classStyle: prefs?.classStyle ?? null,
        teachingPace: prefs?.teachingPace ?? null,
        classroomInteraction: prefs?.classroomInteraction ?? null,
      };
    })
    .sort(compareTeachers);
}

/** 菁仕严选老师：仅展示师资信息；暂不展示照片、评分、课堂体验与评价。 */
export interface SelectedTeacher
  extends Pick<Teacher, "name" | "card" | "degree" | "hours" | "courses" | "education" | "style"> {
  /** 学科（不参与名师筛选，可超出 Subject 范围） */
  subject: string;
  /** 适合年龄段 */
  ages: string;
}

export const selectedTeachers: SelectedTeacher[] = [
  {
    name: "刘老师",
    subject: "数学",
    card: {
      courses: "AMC8 · 13+ · IGCSE",
      rows: [
        ["本科", "中山大学"],
        ["硕士", "杜伦大学"],
        ["经历", "奥数与双语学校教学经验"],
      ],
      highlight: "累计教授 700+ 名学生",
    },
    degree: "杜伦大学金融硕士",
    hours: "累计教学 700+ 人",
    courses: "AMC8 · 13+ 数学 · IGCSE 数学",
    ages: "11-18+",
    education: "英国杜伦大学金融硕士、中山大学信息与计算科学本科。",
    style:
      "多年奥数与双语学校一线教学经验；重视数学原理的推导过程与现实意义，在理解知识点作用的基础上结合实例研究其在题目中的应用；平实风趣、深入浅出，用简单易懂的语言解释复杂概念与原理，帮助学生理解和记忆。",
  },
  {
    name: "Cherry老师",
    subject: "数学",
    card: {
      courses: "IGCSE · A-Level",
      rows: [
        ["硕士", "南安普顿大学"],
        ["经验", "累计教授 800+ 名学生"],
        ["课堂", "按学生基础调整教学进度"],
      ],
      highlight: "10 年以上数学教学经验",
    },
    degree: "南安普顿大学教育学硕士",
    hours: "10 年+ AP / A-Level 数学教学",
    courses: "IGCSE · A-Level 数学",
    ages: "11-18+",
    education: "英国南安普顿大学教育学硕士。",
    style:
      "拥有超过 10 年 AP 与 A-Level 数学一线教学经验，累计教学 800+ 人，熟悉美国与英国高中数学课程；教学细致耐心，关注每位学生的学习进度与理解程度，能根据学生特点和需求提供个性化指导；亲和力强，课堂氛围轻松愉快，帮助学生在掌握知识的同时增强对数学的兴趣与信心。",
  },
  {
    name: "朱老师",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level",
      rows: [
        ["硕士", "加州大学洛杉矶分校"],
        ["经历", "曾在温哥华、洛杉矶授课"],
        ["擅长", "物理竞赛与国际课程辅导"],
      ],
      highlight: "中英文双语授课",
    },
    degree: "UCLA 材料科学与工程硕士",
    hours: "全英文 / 国语双语授课",
    courses: "IGCSE · A-Level 物理",
    ages: "11-18+",
    education: "加州大学洛杉矶分校（UCLA）材料科学与工程硕士。",
    style:
      "在温哥华、洛杉矶和上海等地拥有丰富教学经验，曾教授数百位学生，可用全英文或国语授课，适应不同语言背景的学生；教学风格幽默风趣、充满激情，善于通过生动讲解和互动激发学生对物理的兴趣，致力于帮助学生建立对理科的兴趣并快速提高成绩。学生取得多项优异成绩，包括 A-Level A*、IGCSE A*、AP 5 分、IB 物理 7 分及 BPhO Top Gold。",
  },
  {
    name: "Lisa老师",
    subject: "物理",
    card: {
      courses: "IGCSE · A-Level · 物理碗",
      rows: [
        ["本科", "长春师范大学"],
        ["资质", "国际教师资格证"],
        ["擅长", "物理竞赛辅导"],
      ],
      highlight: "持高中物理教师资格证",
    },
    degree: "长春师范大学双语物理学士",
    hours: "CAIE 考试 A 率 90%+",
    courses: "IGCSE · A-Level 物理 · 物理碗等竞赛",
    ages: "11-18+",
    education: "长春师范大学国际教师双语物理专业学士，持国际教师教育资格证、高中物理教师资格证。",
    style:
      "拥有近 10 年 A-Level 与 IGCSE 体系一线国际物理课程教学经验；所辅导学生物理竞赛得奖率 90%，CAIE 考试 A 率 90% 以上；教学风格严谨，善于总结教学内容，注重培养学生的学习习惯与方法；不仅关注知识掌握，更重视学生在学习过程中的成长与进步。",
  },
  {
    name: "Justin",
    subject: "经济",
    card: {
      courses: "A-Level",
      rows: [
        ["硕士", "牛津大学"],
        ["博士", "清华大学"],
        ["课堂", "用国际案例讲解经济学"],
      ],
      highlight: "牛津、剑桥申请指导经验",
    },
    degree: "清华大学经济学博士",
    hours: "牛剑名校申请指导经验",
    courses: "A-Level 经济",
    ages: "11-18+",
    education: "清华大学经济学博士、牛津大学理学硕士。",
    style:
      "教学严谨，注重教学过程中的每一个细节，内容逻辑严密、结构清晰；在提高课内成绩之余拓宽学生全球视野，课堂引入国际化教学资源与案例，帮助学生了解全球经济前沿与不同国家的经济体系；在指导学生申请牛津、剑桥等世界名校方面经验丰富，熟悉申请流程与要求，能够提供专业的申请策略与建议。",
  },
  {
    name: "牛老师",
    subject: "中文",
    card: {
      courses: "IGCSE 中文",
      rows: [
        ["硕士", "浙江师范大学"],
        ["资质", "高中语文教师资格证"],
        ["课堂", "中英双语讲解语言与文化"],
      ],
      highlight: "曾任教海外孔子学院",
    },
    degree: "浙江师范大学汉语国际教育硕士",
    hours: "曾任教海外孔子学院",
    courses: "IGCSE 中文",
    ages: "11-19",
    education: "浙江师范大学汉语国际教育硕士，持高中语文教师资格证。",
    style:
      "曾在海外孔子学院任教，回国后一直担任国际学校中文老师，了解中西方教育特点，擅长双语教学；熟悉 IGCSE 考试考点及最新考情，能针对考试要求进行系统辅导，帮助学生在语言运用与文化理解上全面提升；凭借扎实的中英文功底，设计既传承中国文化又适应国际化视野的课堂内容。",
  },
  {
    name: "Hehe老师",
    subject: "计算机",
    card: {
      courses: "A-Level 计算机科学",
      rows: [
        ["硕士", "复旦大学"],
        ["硕士", "湖南大学"],
        ["资质", "高中教师资格证"],
      ],
      highlight: "累计教授 800+ 名学生",
    },
    degree: "复旦大学硕士",
    hours: "累计教学 800+ 人",
    courses: "A-Level 计算机科学",
    ages: "11-18+",
    education: "复旦大学硕士、湖南大学硕士，持高中教师资格证。",
    style:
      "在 IGCSE 与 A-Level 体系计算机课程授课方面拥有近十年经验；教学风格严谨，注重帮助学生梳理知识与考点，系统掌握计算机科学的核心概念与技能；课堂氛围轻松愉快，深受学生欢迎。",
  },
  {
    name: "袁老师",
    subject: "西班牙语",
    card: {
      courses: "DELE / SIELE · 西语留学",
      rows: [
        ["院校", "马德里康普顿斯大学"],
        ["经历", "曾在上海大学授课"],
        ["资质", "SIELE C1"],
      ],
      highlight: "15 年教龄 · DELE C2",
    },
    degree: "马德里康普顿斯大学西班牙语教育学",
    hours: "教龄 15 年 · DELE C2",
    courses: "西班牙语 · DELE / SIELE 考级 · 西语留学",
    ages: "11-19",
    education: "西班牙马德里康普顿斯大学西班牙语教育学专业，具备 DELE C2 与 SIELE C1 最高级资质。",
    style:
      "教龄 15 年，拥有 10 年以上西班牙语教学经验，曾在上海大学、邦德职业技术学院等高校授课，并与多所中学合作，课堂风格幽默有趣，深受学生喜爱；精通各类西班牙语教材，能辅导各年级西班牙语课程，自备丰富辅导教材，参与教材研发并与塞万提斯学院合作编写教材；对 DELE、SIELE 等级考试有深入研究，学生通过率极高，擅长辅导西班牙语高考、考级及留学相关课程。",
  },
  {
    name: "王老师",
    subject: "经济",
    card: {
      courses: "A-Level · AP · IGCSE",
      rows: [
        ["硕士", "南卫理公会大学"],
        ["经历", "曾在互联网企业任职"],
        ["指导", "英国大学申请"],
      ],
      highlight: "结合现实案例讲解经济学",
    },
    degree: "南卫理公会大学管理学硕士",
    hours: "IGCSE A 率 90%",
    courses: "A-Level 经济 · AP 经济 · IGCSE 经济 · 商科",
    ages: "11-18+",
    education: "美国南卫理公会大学管理学硕士、公共关系与战略传播学士。",
    style:
      "曾任职头部互联网企业，擅长将现实案例与经济学知识点结合；所带学生 A 率 80%，其中 IGCSE 经济 A 率 90%，指导学生获伦敦大学学院（UCL）、伦敦国王学院（KCL）、悉尼大学、墨尔本大学等名校录取；上一考季两名学生爱德思经济由 U 提升至 A，一名学生首考 95/100；教学细致耐心，通过生动案例和互动激发学习兴趣，课堂轻松愉快，亲和幽默。",
  },
  {
    name: "Angela老师",
    subject: "经济",
    card: {
      courses: "IGCSE 经济",
      rows: [
        ["硕士", "东英吉利亚大学"],
        ["经验", "近 9 年 IGCSE 经济教学"],
        ["课堂", "擅长把经济学讲得通俗易懂"],
      ],
      highlight: "累计教授 800+ 名学生",
    },
    degree: "东英吉利亚大学管理学硕士",
    hours: "累计教学 800+ 人",
    courses: "IGCSE 经济",
    ages: "11-18+",
    education: "英国东英吉利亚大学管理学硕士、国际经济与贸易学士。",
    style:
      "拥有近九年 IGCSE 体系经济课程一线教学经验，学生多人录取伦敦政治经济学院（LSE）、伦敦大学学院（UCL）等顶尖院校的经济和商科专业；经济学理论与管理学素养扎实；教学风格亲和活泼，能迅速拉近与学生的距离，营造轻松愉快的课堂氛围。",
  },
  {
    name: "Huiqi老师",
    subject: "人文",
    card: {
      courses: "GCSE 地理 · 历史 · 人文社科",
      rows: [
        ["本科", "湖首大学"],
        ["本科", "康考迪亚大学"],
        ["经历", "曾任国际学校社科组长"],
      ],
      highlight: "10 年以上一线教学经验",
    },
    degree: "湖首大学教育学学士",
    hours: "10 年+ 一线教学",
    courses: "GCSE 地理 · 历史 · 人文社科",
    ages: "11-18+",
    education: "加拿大湖首大学教育学学士、康考迪亚大学历史学学士（辅修地理）；持加拿大安大略省、不列颠哥伦比亚省、魁北克省教师资格认证。",
    style:
      "拥有 10 年以上中英两地学校一线教学经验，曾任国际学校社会科学科组长；熟悉英国国家课程与 GCSE 体系，擅长概念式单元设计和探究式、分层教学，根据学生水平因材施教；全英文授课，也能为英语基础较弱的学生提供语言支持。",
  },
];

import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { GENERATED_IMAGES, type Course, type Question } from '../types';

export interface CuratedWebCourse extends Omit<Course, 'createdAt' | 'updatedAt'> {
  sourceLabel: string;
  sourceSearchUrl: string;
  schoolName: string;
  recommendedHours: string;
}

/**
 * 3 real courses curated from web search (中国大学MOOC / 国家智慧教育公开课)
 * Used for real end-to-end testing in both Student Portal and Admin Console.
 */
export const CURATED_WEB_COURSES: CuratedWebCourse[] = [
  {
    id: 'web-safety-mgmt',
    title: '安全管理学（含 EHS 管理体系与八大高危作业）',
    category: '安全规范',
    isMandatory: true,
    sourcePlatform: '中国大学MOOC · 苏州工学院',
    schoolName: '苏州工学院',
    sourceLabel: '中国大学MOOC / 国家智慧教育',
    sourceSearchUrl: 'https://www.icourse163.org/search.htm?search=%E5%AE%89%E5%85%A8%E7%AE%A1%E7%90%86%E5%AD%A6',
    recommendedHours: '30 学时',
    summary:
      '系统覆盖企业安全管理原理、危险化学品安全、特种设备与叉车管理、八大高危作业规范、EHS 管理体系及安全生产标准化建设。',
    instructor: '李爱英 等',
    durationMinutes: 90,
    coverUrl: GENERATED_IMAGES.safetyCourse,
    visibility: 'published',
    lessons: [
      {
        id: 'ws-1',
        chapter: '第1章 · 绪论',
        title: '1.1 安全管理基础知识与事故致因原理',
        durationMinutes: 20,
        type: 'video',
        content:
          '来源课程：苏州工学院《安全管理学》（线上 30 学时）。\n本节要点：\n1. 理解“安全第一、预防为主、综合治理”的企业安全方针。\n2. 掌握海因里希法则、能量意外释放理论与人—机—环—管系统风险识别方法。\n3. 建立岗位安全责任制与班组安全点检闭环意识。',
      },
      {
        id: 'ws-2',
        chapter: '第2章 · 危险化学品与特种设备',
        title: '2.1 危化品存储规范及厂内叉车安全管理',
        durationMinutes: 25,
        type: 'document',
        content:
          '本节要点：\n1. 熟悉化学品安全技术说明书 (SDS) 的 16 项关键内容与警示标签。\n2. 危化品实行分类分区、限量储存与双人双锁台账管理。\n3. 特种设备及厂内叉车须持证上岗，开机前检查制动、灯光、鸣笛及载荷限位。',
      },
      {
        id: 'ws-3',
        chapter: '第3章 · 高危作业与 EHS 体系',
        title: '3.1 八大高危作业票管理与 EHS 体系审核',
        durationMinutes: 25,
        type: 'video',
        content:
          '本节要点：\n1. 动火、有限空间、高处、吊装等八大高危作业必须严格执行作业审批与现场监护。\n2. 掌握有限空间“先通风、再检测、后作业”原则。\n3. 对标 EHS 与安全生产标准化要求开展季度隐患排查整改。',
      },
      {
        id: 'ws-4',
        chapter: '第4章 · 应急处置',
        title: '4.1 常见车间事故案例复盘与应急响应',
        durationMinutes: 20,
        type: 'document',
        content:
          '结合典型工业安全案例梳理事故直接原因与管理根因，完善异常告警升级路径、疏散演练频率与应急物资点检制度。',
      },
    ],
  },
  {
    id: 'web-3d-printing',
    title: '3D打印技术（国家一流本科课程 · 14 种工艺全解）',
    category: '增材制造',
    isMandatory: false,
    sourcePlatform: '中国大学MOOC · 中国矿业大学',
    schoolName: '中国矿业大学',
    sourceLabel: '中国大学MOOC（国家一流课程）',
    sourceSearchUrl: 'https://www.icourse163.org/search.htm?search=3D%E6%89%93%E5%8D%B0%E6%8A%80%E6%9C%AF+%E7%8E%8B%E5%BB%B6%E5%BA%86',
    recommendedHours: '32 学时',
    summary:
      '按零维光斑点、零维粉末点、一维线、二维面四大基本几何成型单元分类，系统剖析 14 种增材制造工艺原理、材料与工业应用。',
    instructor: '王延庆、吉喆、陈凯',
    durationMinutes: 80,
    coverUrl: GENERATED_IMAGES.additiveCourse,
    visibility: 'published',
    lessons: [
      {
        id: 'wam-1',
        chapter: '第1章 · 增材制造概论',
        title: '1.1 从数控减材到数字化增材制造',
        durationMinutes: 20,
        type: 'video',
        content:
          '来源课程：中国矿业大学《3D打印技术》（王延庆、吉喆、陈凯团队，32 学时）。\n核心知识：增材制造通过三维切片离散、逐层堆积成型，突破传统模具几何限制，成为智能制造的关键支柱。',
      },
      {
        id: 'wam-2',
        chapter: '第2章 · 零维点成型工艺',
        title: '2.1 光斑点 SLA 与粉末床熔融 SLM 对比',
        durationMinutes: 25,
        type: 'video',
        content:
          '零维光斑点代表工艺为立体光固化 (SLA)，精度高、表面光洁；零维粉末点代表工艺为选区激光熔化 (SLM)，适合钛合金、铝合金等复杂金属结构件直接成型，需严格控制氧含量与热应力。',
      },
      {
        id: 'wam-3',
        chapter: '第3章 · 线/面成型与材料选型',
        title: '3.1 一维线 FDM、二维面 DLP 与工业应用场景',
        durationMinutes: 20,
        type: 'document',
        content:
          '对比熔融沉积 (FDM) 与面曝光 (DLP) 在打印效率、支撑去除与力学各向异性上的差异，掌握航空航天、医疗植入及模具随形水路等典型应用案例。',
      },
      {
        id: 'wam-4',
        chapter: '第4章 · 工艺质量评估',
        title: '4.1 常见打印缺陷与参数窗口优化方向',
        durationMinutes: 15,
        type: 'document',
        content:
          '分析翘曲、层间剥离、未熔合气孔与尺寸偏差的成因，学会从激光功率、扫描速度、铺粉层厚与热处理退火四维度制定改进方案。',
      },
    ],
  },
  {
    id: 'web-project-mgmt',
    title: '项目管理（项目思维、论证评估与全生命周期实战）',
    category: '项目管理',
    isMandatory: false,
    sourcePlatform: '中国大学MOOC · 西安交通大学',
    schoolName: '西安交通大学',
    sourceLabel: '中国大学MOOC',
    sourceSearchUrl: 'https://www.icourse163.org/search.htm?search=%E8%A5%BF%E5%AE%89%E4%BA%A4%E9%80%9A%E5%A4%A7%E5%AD%A6+%E9%A1%B9%E7%9B%AE%E7%AE%A1%E7%90%86',
    recommendedHours: '10 章完整课',
    summary:
      '兼顾企业项目化管理、研发项目、技术管理与新厂区建设场景，系统讲授项目管理总论、环境战略、论证评估与生命周期工具。',
    instructor: '杨东朗、石琛、杜金锋、杨小军',
    durationMinutes: 75,
    coverUrl: GENERATED_IMAGES.leadershipCourse,
    visibility: 'published',
    lessons: [
      {
        id: 'wpm-1',
        chapter: '第1章 · 总论',
        title: '1.1 项目与日常运营的本质区别',
        durationMinutes: 20,
        type: 'video',
        content:
          '来源课程：西安交通大学《项目管理》（杨东朗、石琛、杜金锋、杨小军，共 10 章）。\n项目具有明确起止时间、独特性与渐进明细特征；日常运营则是持续重复的标准作业。',
      },
      {
        id: 'wpm-2',
        chapter: '第2章 · 环境与战略',
        title: '2.1 系统思维与企业项目管理成熟度',
        durationMinutes: 20,
        type: 'document',
        content:
          '将单个研发或产线技改项目置于组织战略目标下评估，明确范围、进度、成本与质量四大约束平衡关系。',
      },
      {
        id: 'wpm-3',
        chapter: '第3章 · 论证与评估',
        title: '3.1 技术可行性、经济评估与里程碑评审',
        durationMinutes: 20,
        type: 'video',
        content:
          '建立项目立项前的多方案比选框架，明确阶段门 (Stage-Gate) 评审指标、风险登记册及干系人沟通计划。',
      },
      {
        id: 'wpm-4',
        chapter: '第4章 · 执行与复盘工具',
        title: '4.1 WBS 分解、进度跟踪与收尾经验萃取',
        durationMinutes: 15,
        type: 'document',
        content:
          '利用工作分解结构 (WBS) 拆解可交付成果，结合甘特图跟踪关键路径偏差，在收尾阶段沉淀可复用的标准流程与 SOP 资产。',
      },
    ],
  },
];

export async function importCuratedWebCourses(): Promise<{ courseCount: number; questionCount: number }> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    for (const c of CURATED_WEB_COURSES) {
      batch.set(doc(db, 'courses', c.id), {
        id: c.id,
        title: c.title,
        category: c.category,
        summary: c.summary,
        instructor: c.instructor,
        durationMinutes: c.durationMinutes,
        coverUrl: c.coverUrl,
        lessons: c.lessons,
        visibility: c.visibility,
        isMandatory: Boolean(c.isMandatory),
        sourcePlatform: c.sourcePlatform || c.sourceLabel,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Companion questions matched to the 3 curated courses for real test loop
    const testQuestions: Omit<Question, 'createdAt' | 'updatedAt'>[] = [
      {
        id: 'q-web-safe-1',
        stem: '【安全管理学】进入有限空间开展检修或清洁作业前，必须严格遵守的基本原则是？',
        type: 'single',
        category: '安全规范',
        options: ['A. 先通风、再检测、后作业', 'B. 先作业、后补办作业票', 'C. 仅戴普通纱布口罩即可进入', 'D. 单人快速进入无需现场监护'],
        answer: 'A',
        points: 25,
        difficulty: 'easy',
        status: 'active',
      },
      {
        id: 'q-web-am-1',
        stem: '【3D打印技术】中国矿业大学课程中按几何成型单元分类，SLM（选区激光熔化）属于哪一类工艺？',
        type: 'single',
        category: '增材制造',
        options: ['A. 零维粉末点成型', 'B. 一维线材挤出', 'C. 二维面曝光固化', 'D. 传统数控切削'],
        answer: 'A',
        points: 25,
        difficulty: 'medium',
        status: 'active',
      },
      {
        id: 'q-web-pm-1',
        stem: '【项目管理】下列关于“项目”与“日常运营”差异的说法，正确的是？',
        type: 'single',
        category: '项目管理',
        options: ['A. 项目具有明确起止时间与独特性，运营是持续重复的', 'B. 项目无需资源约束与里程碑评审', 'C. 日常运营和项目完全没有区别', 'D. 项目一旦启动就永不收尾'],
        answer: 'A',
        points: 25,
        difficulty: 'easy',
        status: 'active',
      },
      {
        id: 'q-web-pm-2',
        stem: '【项目管理】使用工作分解结构 (WBS) 的核心目的是将复杂项目拆解为可交付、可管控的工作包。',
        type: 'judge',
        category: '项目管理',
        options: ['正确', '错误'],
        answer: '正确',
        points: 25,
        difficulty: 'easy',
        status: 'active',
      },
    ];

    for (const q of testQuestions) {
      batch.set(doc(db, 'questions', q.id), {
        ...q,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Companion exam task linking all 3 curated courses
    batch.set(doc(db, 'exams', 'exam-web-curated-test'), {
      id: 'exam-web-curated-test',
      title: '网络精选 3 门课程联合实测验收卷',
      description: '配套《安全管理学》《3D打印技术》《项目管理》3 门公开课的客观题综合测评，总分 100 分。',
      durationMinutes: 20,
      passScore: 75,
      totalScore: 100,
      questionIds: testQuestions.map((q) => q.id),
      targetDeptName: '全员测试',
      deadline: '2027-03-31',
      issueCertificate: true,
      certTitle: 'HYNNEDU 网络精选课联合测评合格证',
      visibility: 'published',
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
    return { courseCount: CURATED_WEB_COURSES.length, questionCount: testQuestions.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'importCuratedWebCourses');
  }
}

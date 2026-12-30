import { CURATED_WEB_COURSES } from './curatedCourses';
import {
  GENERATED_IMAGES,
  maskName,
  SAMPLE_VIDEO_URL,
  todayIsoDate,
  type Certificate,
  type CertVerification,
  type CompetencyModel,
  type Course,
  type Department,
  type DingTalkConfig,
  type DingTalkPushLog,
  type Enrollment,
  type ExamSubmission,
  type ExamTask,
  type KnowledgeItem,
  type LearnerCompetencyAssessment,
  type LearnerRecord,
  type LearningPath,
  type Question,
  type ReminderRecord,
  type SystemConfig,
  type TrainingTask,
} from '../types';

export const STORAGE_KEY = 'hynnedu_dual_workspace_v3';

export const LOCAL_USER = {
  uid: 'lrn-1003044',
  displayName: '张明远',
  employeeId: '1003044',
  departmentId: 'dept-hr',
  departmentName: '综合管理部',
  position: '培训负责人',
  level: 'M1',
  tenureLabel: '骨干员工 · 3年',
  skills: ['培训运营', '课程体系', '内训管理'],
  role: 'admin' as const,
};

export interface WorkspaceSnapshot {
  departments: Department[];
  learners: LearnerRecord[];
  courses: Course[];
  enrollments: Enrollment[];
  questions: Question[];
  exams: ExamTask[];
  submissions: ExamSubmission[];
  trainingTasks: TrainingTask[];
  knowledgeItems: KnowledgeItem[];
  certificates: Certificate[];
  certVerifications: Record<string, CertVerification>;
  learningPaths: LearningPath[];
  competencyModels: CompetencyModel[];
  competencyAssessments: LearnerCompetencyAssessment[];
  reminders: ReminderRecord[];
  dingTalkConfig: DingTalkConfig;
  dingTalkLogs: DingTalkPushLog[];
  systemConfig: SystemConfig;
  activeUserId?: string;
}

export function createDefaultDingTalkConfig(): DingTalkConfig {
  return {
    enabled: true,
    mode: 'work_notice',
    appKey: '',
    appSecret: '',
    agentId: '',
    webhookUrl: '',
    webhookSecret: '',
    autoPushTime: '09:30',
    autoPushDays: 'daily',
    lastPushDate: '',
  };
}

export function buildCuratedQuestionsAndExam(): { questions: Question[]; exam: ExamTask } {
  const questions: Question[] = [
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

  const exam: ExamTask = {
    id: 'exam-web-curated-test',
    title: '网络精选 3 门课程联合实测验收卷',
    description: '配套《安全管理学》《3D打印技术》《项目管理》3 门公开课的客观题综合测评，总分 100 分。',
    durationMinutes: 20,
    passScore: 75,
    totalScore: 100,
    questionIds: questions.map((q) => q.id),
    targetDeptName: '全员必修',
    deadline: '2027-03-31',
    issueCertificate: true,
    certTitle: 'HYNNEDU 网络精选课联合测评合格证',
    visibility: 'published',
  };

  return { questions, exam };
}

export function buildDefaultWorkspace(): WorkspaceSnapshot {
  const issuedDate = todayIsoDate();
  const { questions: webQuestions, exam: webExam } = buildCuratedQuestionsAndExam();

  const departments: Department[] = [
    { id: 'dept-mfg', name: '智能制造中心', code: 'MFG-01', leadName: '陈志强', memberCount: 16, visibility: 'published' },
    { id: 'dept-rd', name: '增材制造研发部', code: 'RND-02', leadName: '林致远', memberCount: 11, visibility: 'published' },
    { id: 'dept-qa', name: '质量与合规部', code: 'QAC-03', leadName: '周明慧', memberCount: 7, visibility: 'published' },
    { id: 'dept-hr', name: '综合管理部', code: 'ADM-04', leadName: '苏婉清', memberCount: 5, visibility: 'published' },
  ];

  const learners: LearnerRecord[] = [
    {
      id: 'lrn-1003044',
      employeeId: '1003044',
      name: '张明远',
      departmentId: 'dept-hr',
      departmentName: '综合管理部',
      position: '培训负责人',
      level: 'M1',
      track: 'manager',
      hireDate: '2023-05-12',
      tenureLabel: '骨干员工 · 3年',
      skills: ['培训运营', '课程体系', '内训管理'],
      credits: 12,
      studyMinutes: 145,
      status: 'active',
    },
    {
      id: 'lrn-1003045',
      employeeId: '1003045',
      name: '李若涵',
      departmentId: 'dept-rd',
      departmentName: '增材制造研发部',
      position: '激光工艺工程师',
      level: 'P6',
      track: 'technical',
      hireDate: '2022-08-01',
      tenureLabel: '资深工程师 · 4年',
      skills: ['SLM工艺', '参数优化', '失效分析'],
      credits: 18,
      studyMinutes: 210,
      status: 'active',
    },
    {
      id: 'lrn-1003046',
      employeeId: '1003046',
      name: '王俊杰',
      departmentId: 'dept-qa',
      departmentName: '质量与合规部',
      position: '体系审核专员',
      level: 'P5',
      track: 'technical',
      hireDate: '2024-03-18',
      tenureLabel: '正式员工 · 2年',
      skills: ['ISO9001', 'EHS审计', '风险识别'],
      credits: 14,
      studyMinutes: 168,
      status: 'active',
    },
    {
      id: 'lrn-1003047',
      employeeId: '1003047',
      name: '陈思琪',
      departmentId: 'dept-mfg',
      departmentName: '智能制造中心',
      position: '自动化测试员',
      level: 'P4',
      track: 'technical',
      hireDate: '2026-10-15',
      tenureLabel: '新员工 · 2个月',
      skills: ['设备点检', '安全上岗'],
      credits: 6,
      studyMinutes: 82,
      status: 'active',
    },
    {
      id: 'lrn-1003048',
      employeeId: '1003048',
      name: '赵宇航',
      departmentId: 'dept-rd',
      departmentName: '增材制造研发部',
      position: '项目技术主管',
      level: 'M1',
      track: 'manager',
      hireDate: '2024-07-08',
      tenureLabel: '核心骨干 · 2年',
      skills: ['热力仿真', '项目统筹', '风险控制'],
      credits: 10,
      studyMinutes: 120,
      status: 'active',
    },
    {
      id: 'lrn-1003049',
      employeeId: '1003049',
      name: '黄诗雨',
      departmentId: 'dept-hr',
      departmentName: '综合管理部',
      position: '培训专员',
      level: 'P4',
      track: 'general',
      hireDate: '2025-09-01',
      tenureLabel: '正式员工 · 1年',
      skills: ['教务排期', '题库运营'],
      credits: 9,
      studyMinutes: 96,
      status: 'active',
    },
  ];

  const curatedCourses: Course[] = CURATED_WEB_COURSES.map((c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    summary: c.summary,
    instructor: c.instructor,
    durationMinutes: c.durationMinutes,
    coverUrl: c.coverUrl,
    videoUrl: SAMPLE_VIDEO_URL,
    lessons: c.lessons.map((l) =>
      l.type === 'video' ? { ...l, videoUrl: SAMPLE_VIDEO_URL } : l,
    ),
    visibility: c.visibility,
    isMandatory: c.isMandatory,
    sourcePlatform: c.sourcePlatform,
    targetDeptName: c.isMandatory ? '全员必修' : '研发与制造推荐',
    credits: c.isMandatory ? 4 : 3,
  }));

  const courses: Course[] = [
    ...curatedCourses,
    {
      id: 'course-culture-01',
      title: '新入职员工培训 · 翼声文化第一课',
      category: '企业文化',
      summary: '了解恒翼能（翼声）发展历程、核心价值观、内部协作机制与数字化办公入口指引。',
      instructor: '苏婉清',
      durationMinutes: 30,
      coverUrl: GENERATED_IMAGES.heroCampus,
      videoUrl: SAMPLE_VIDEO_URL,
      visibility: 'published',
      isMandatory: false,
      sourcePlatform: '恒翼能内部课程',
      targetDeptName: '全员必修',
      credits: 2,
      lessons: [
        {
          id: 'l-cul-1',
          chapter: '第一章 · 认识恒翼能',
          title: '1.1 使命愿景与业务布局',
          durationMinutes: 15,
          type: 'video',
          videoUrl: SAMPLE_VIDEO_URL,
          content: '介绍公司新能源测试设备、增材制造与智能产线核心业务，以及跨部门协同文化。',
        },
        {
          id: 'l-cul-2',
          chapter: '第二章 · 职场规范',
          title: '1.2 数字化平台使用与信息安全指引',
          durationMinutes: 15,
          type: 'document',
          content: '熟悉培训平台、知识库、SOP 文档查阅路径及日常办公信息安全底线。',
        },
      ],
    },
  ];

  const enrollments: Enrollment[] = [
    {
      id: `lrn-1003044_web-safety-mgmt`,
      userId: 'lrn-1003044',
      courseId: 'web-safety-mgmt',
      courseTitle: curatedCourses[0].title,
      completedLessonIds: ['ws-1'],
      totalLessons: curatedCourses[0].lessons.length,
      progressPercent: 25,
      lastLessonTitle: curatedCourses[0].lessons[0].title,
    },
    {
      id: `lrn-1003044_course-culture-01`,
      userId: 'lrn-1003044',
      courseId: 'course-culture-01',
      courseTitle: '新入职员工培训 · 翼声文化第一课',
      completedLessonIds: ['l-cul-1', 'l-cul-2'],
      totalLessons: 2,
      progressPercent: 100,
      lastLessonTitle: '1.2 数字化平台使用与信息安全指引',
    },
    {
      id: `lrn-1003045_web-3d-printing`,
      userId: 'lrn-1003045',
      courseId: 'web-3d-printing',
      courseTitle: curatedCourses[1].title,
      completedLessonIds: curatedCourses[1].lessons.map((l) => l.id),
      totalLessons: curatedCourses[1].lessons.length,
      progressPercent: 100,
      lastLessonTitle: curatedCourses[1].lessons[curatedCourses[1].lessons.length - 1].title,
    },
    {
      id: `lrn-1003045_web-safety-mgmt`,
      userId: 'lrn-1003045',
      courseId: 'web-safety-mgmt',
      courseTitle: curatedCourses[0].title,
      completedLessonIds: curatedCourses[0].lessons.map((l) => l.id),
      totalLessons: curatedCourses[0].lessons.length,
      progressPercent: 100,
      lastLessonTitle: curatedCourses[0].lessons[curatedCourses[0].lessons.length - 1].title,
    },
    {
      id: `lrn-1003047_course-culture-01`,
      userId: 'lrn-1003047',
      courseId: 'course-culture-01',
      courseTitle: '新入职员工培训 · 翼声文化第一课',
      completedLessonIds: ['l-cul-1'],
      totalLessons: 2,
      progressPercent: 50,
      lastLessonTitle: '1.1 使命愿景与业务布局',
    },
  ];

  const baseQuestions: Question[] = [
    {
      id: 'q-safe-1',
      stem: '发现高压测试工位出现烟雾或异常温度报警时，第一步应当执行哪项操作？',
      type: 'single',
      category: '安全规范',
      options: ['A. 拍停急停按钮并切断总电源', 'B. 打开机柜门用肉眼查看线路', 'C. 继续完成当前测试批次再上报', 'D. 用普通清水直接泼洒降温'],
      answer: 'A',
      points: 20,
      difficulty: 'easy',
      status: 'active',
    },
    {
      id: 'q-safe-2',
      stem: '进入智能制造洁净车间与自动化产线前，下列哪些属于必备安全检查项？（多选）',
      type: 'multi',
      category: '安全规范',
      options: ['A. 正确佩戴护目镜与防静电手套', 'B. 确认急停按钮处于正常复位状态', 'C. 验证安全光栅遮挡自检有效', 'D. 随意屏蔽联锁开关以加快节拍'],
      answer: 'A,B,C',
      points: 25,
      difficulty: 'medium',
      status: 'active',
    },
    {
      id: 'q-am-2',
      stem: '请简述金属增材制造中“未熔合缺陷”的常见成因及两项排查改进措施。',
      type: 'essay',
      category: '增材制造',
      options: [],
      answer: '能量密度不足、层厚过大或铺粉不均；可适当提升激光功率、降低扫描速度或优化刮刀铺粉参数。',
      points: 30,
      difficulty: 'hard',
      status: 'active',
    },
  ];

  const questions: Question[] = [...webQuestions, ...baseQuestions];

  const exams: ExamTask[] = [
    webExam,
    {
      id: 'exam-safety-cert',
      title: '2026 Q4 产线安全生产与工艺综合测评',
      description: '包含客观题与 1 道简答题，提交后由后台管理端导师批改评分并签发证书。',
      durationMinutes: 30,
      passScore: 50,
      totalScore: 75,
      questionIds: ['q-safe-1', 'q-safe-2', 'q-am-2'],
      targetDeptName: '智能制造中心',
      deadline: '2027-02-28',
      issueCertificate: true,
      certTitle: '安全生产上岗合规认证证书',
      visibility: 'published',
    },
  ];

  const submissions: ExamSubmission[] = [
    {
      id: 'sub-demo-01',
      examId: 'exam-safety-cert',
      examTitle: '2026 Q4 产线安全生产与工艺综合测评',
      userId: 'lrn-1003045',
      userName: '李若涵',
      employeeId: '1003045',
      departmentName: '增材制造研发部',
      answers: {
        'q-safe-1': 'A',
        'q-safe-2': 'A,B,C',
        'q-am-2': '未熔合缺陷主要由激光能量密度偏低或铺粉不均引起。建议提升激光功率、降低扫描速度并定期校准刮刀平整度。',
      },
      objectiveScore: 45,
      subjectiveScore: 0,
      totalScore: 45,
      passScore: 50,
      tabWarnings: 0,
      submittedAtLabel: issuedDate,
      status: 'pending_grade',
      feedback: '',
    },
    {
      id: 'sub-demo-02',
      examId: 'exam-web-curated-test',
      examTitle: '网络精选 3 门课程联合实测验收卷',
      userId: 'lrn-1003045',
      userName: '李若涵',
      employeeId: '1003045',
      departmentName: '增材制造研发部',
      answers: { 'q-web-safe-1': 'A', 'q-web-am-1': 'A', 'q-web-pm-1': 'A', 'q-web-pm-2': '正确' },
      objectiveScore: 100,
      subjectiveScore: 0,
      totalScore: 100,
      passScore: 75,
      tabWarnings: 0,
      submittedAtLabel: issuedDate,
      status: 'passed',
      feedback: '系统自动阅卷完成',
    },
  ];

  const trainingTasks: TrainingTask[] = [
    {
      id: 'task-onboarding-q4',
      title: '新员工产线安全与合规必修计划',
      description: '完成《安全管理学》学习并通过网络精选 3 门课程联合实测验收卷。',
      targetDeptName: '全员必修',
      deadline: '2027-03-31',
      linkedCourseId: 'web-safety-mgmt',
      linkedExamId: 'exam-web-curated-test',
      mandatory: true,
      visibility: 'published',
    },
    {
      id: 'task-am-upgrade',
      title: '增材制造与项目管理能力进阶',
      description: '选修中国矿业大学《3D打印技术》与西安交通大学《项目管理》，提升工程化交付能力。',
      targetDeptName: '增材制造研发部',
      deadline: '2027-04-30',
      linkedCourseId: 'web-3d-printing',
      linkedExamId: 'exam-safety-cert',
      mandatory: false,
      visibility: 'published',
    },
  ];

  const knowledgeItems: KnowledgeItem[] = [
    {
      id: 'kb-doc-safety',
      title: '锂电池测试车间 EHS 应急操作手册（2026 版）',
      type: 'kb',
      category: '安全规范',
      summary: '汇总车间异常告警分级、消防器材分布、疏散路线图及紧急联系人响应标准。',
      content: '一、异常等级划分：\n1. 一级告警（轻度）：参数轻微波动，设备自动提示。操作员须在 15 分钟内记录并复测。\n2. 二级告警（中度）：温升速率超阈值或工位通信中断。立即暂停该通道测试并通知当班工艺工程师。\n3. 三级告警（紧急）：出现烟雾、明火或刺激性气味。执行“拍停急停—切断电源—人员撤离—启动排风与报警”。',
      coverUrl: GENERATED_IMAGES.safetyCourse,
      durationLabel: '8 分钟阅读',
      visibility: 'published',
    },
    {
      id: 'kb-mat-sop',
      title: '设备点检与异常工单模板（SOP-QA-014）',
      type: 'material',
      category: '标准文档',
      summary: '标准化班前点检清单与异常照片拍摄规范，可直接应用于日常产线交接班。',
      content: '交接班标准动作清单：\n1. 核对上一班次未关闭的异常工单及临时让步记录。\n2. 检查测试架探针清洁度、散热风扇运转及接地线紧固情况。\n3. 抽检首件标样误差是否在 ±0.2% 允许区间内。\n4. 完成数字看板签字确认后方可切换为“生产就绪”状态。',
      coverUrl: GENERATED_IMAGES.leadershipCourse,
      durationLabel: '模板文档',
      visibility: 'published',
    },
    {
      id: 'kb-vid-calib',
      title: '自动化测试架高精度校准实操演示',
      type: 'video',
      category: '实操视频',
      summary: '展示电压、电流与内阻采集通道的季度校准连接顺序及误差验证步骤。',
      content: '视频要点梳理：\n00:00–02:10 标准源预热 30 分钟与环境温湿度记录（23±2℃）。\n02:10–06:45 四线制开尔文夹具连接与零点补偿校准。\n06:45–11:20 梯度电流加载验证与校准证书编号归档。',
      coverUrl: GENERATED_IMAGES.kbVideoCover,
      videoUrl: SAMPLE_VIDEO_URL,
      durationLabel: '14:00',
      visibility: 'published',
    },
    {
      id: 'kb-vid-slm',
      title: '金属粉末筛分与惰性气体舱清灰指引',
      type: 'video',
      category: '增材制造',
      summary: '重点演示铝合金、钛合金粉末回收防尘规范与防爆吸尘器操作流程。',
      content: '核心安全提示：\n1. 筛分与清粉过程必须全程佩戴 P100 级别防尘口罩及防静电服。\n2. 严禁使用普通家用吸尘器清理活性金属粉尘。\n3. 废粉统一装入阻燃密闭桶并贴好批次标识。',
      coverUrl: GENERATED_IMAGES.additiveCourse,
      videoUrl: SAMPLE_VIDEO_URL,
      durationLabel: '09:35',
      visibility: 'published',
    },
  ];

  const certificates: Certificate[] = [
    {
      id: 'cert-demo-01',
      code: '7A388EC21E',
      userId: 'lrn-1003044',
      userName: LOCAL_USER.displayName,
      employeeId: LOCAL_USER.employeeId,
      departmentName: '综合管理部',
      title: '安全生产上岗合规认证证书',
      examId: 'exam-safety-cert',
      score: 88,
      status: 'valid',
      issuedDate,
    },
    {
      id: 'cert-demo-02',
      code: '9K412MB58Q',
      userId: 'lrn-1003045',
      userName: '李若涵',
      employeeId: '1003045',
      departmentName: '增材制造研发部',
      title: '增材制造 SLM 工艺上岗认证',
      examId: 'exam-web-curated-test',
      score: 95,
      status: 'valid',
      issuedDate,
    },
  ];

  const certVerifications: Record<string, CertVerification> = {
    '7A388EC21E': {
      code: '7A388EC21E',
      title: '安全生产上岗合规认证证书',
      holderMasked: maskName(LOCAL_USER.displayName),
      departmentName: '综合管理部',
      issuedDate,
      status: 'valid',
    },
  };

  // 2.0 Module 1: Learning Paths & Growth Map
  const learningPaths: LearningPath[] = [
    {
      id: 'path-onboarding',
      title: '新员工入职 30 天通关地图',
      description: '从融入翼声文化到掌握车间 EHS 安全红线，通过结业验收即可转正上岗。',
      track: 'general',
      targetDeptName: '全员必修',
      estimatedDays: 30,
      visibility: 'published',
      stages: [
        {
          id: 'st-ob-1',
          title: '第 1 阶段 · 融入企业与规范',
          description: '熟悉恒翼能业务布局、协同平台与信息安全底线',
          courseIds: ['course-culture-01'],
        },
        {
          id: 'st-ob-2',
          title: '第 2 阶段 · 安全生产红线',
          description: '系统掌握双重预防机制、八大高危作业与应急处置',
          courseIds: ['web-safety-mgmt'],
        },
        {
          id: 'st-ob-3',
          title: '第 3 阶段 · 通关考核认证',
          description: '参加综合实测验收卷，合格后归档电子认证档案',
          courseIds: [],
          examId: 'exam-web-curated-test',
        },
      ],
    },
    {
      id: 'path-tech-am',
      title: '技术岗进阶路径 · 增材与智能制造',
      description: '面向研发与智能制造工程技术序列，夯实安全、工艺全谱系与工程交付闭环。',
      track: 'technical',
      targetDeptName: '增材制造研发部',
      estimatedDays: 60,
      visibility: 'published',
      stages: [
        {
          id: 'st-tech-1',
          title: '基础层 · 车间与工艺安全',
          description: '完成《安全管理学》筑牢产线安全意识',
          courseIds: ['web-safety-mgmt'],
        },
        {
          id: 'st-tech-2',
          title: '专业层 · 3D打印与SLM精通',
          description: '系统掌握 14 种增材制造工艺原理及适用边界',
          courseIds: ['web-3d-printing'],
        },
        {
          id: 'st-tech-3',
          title: '交付层 · 工程项目与实操验收',
          description: '学习项目管理框架并完成产线工艺综合测评',
          courseIds: ['web-project-mgmt'],
          examId: 'exam-safety-cert',
        },
      ],
    },
    {
      id: 'path-manager',
      title: '管理者赋能路径 · 项目与团队统筹',
      description: '面向一线主管与部门负责人，构建目标分解、合规风控与跨部门协作方法论。',
      track: 'manager',
      targetDeptName: '综合管理部',
      estimatedDays: 45,
      visibility: 'published',
      stages: [
        {
          id: 'st-mgr-1',
          title: '认知层 · 文化与组织协同',
          description: '对齐企业使命价值观与管理规范',
          courseIds: ['course-culture-01'],
        },
        {
          id: 'st-mgr-2',
          title: '方法层 · 项目全生命周期管理',
          description: '掌握 WBS 拆解、关键路径控制与风险前置管理',
          courseIds: ['web-project-mgmt'],
        },
        {
          id: 'st-mgr-3',
          title: '风控层 · 安全治理与验收',
          description: '落实部门安全合规责任并通过联合实测',
          courseIds: ['web-safety-mgmt'],
          examId: 'exam-web-curated-test',
        },
      ],
    },
  ];

  // 2.0 Module 2: Role Competency Models (Manager + Technical)
  const competencyModels: CompetencyModel[] = [
    {
      id: 'comp-tech',
      name: '技术岗胜任力模型',
      track: 'technical',
      targetDeptName: '增材制造研发部 / 智能制造中心',
      description: '聚焦制造与研发序列的核心专业力、安全合规意识及工程化交付能力。',
      dimensions: [
        { id: 'dim-t-safety', name: '安全与EHS合规', description: '高危作业防控与车间应急处置执行力', targetScore: 85, linkedCourseId: 'web-safety-mgmt' },
        { id: 'dim-t-am', name: '增材与设备工艺', description: 'SLM/测试架参数理解及工艺优化能力', targetScore: 80, linkedCourseId: 'web-3d-printing' },
        { id: 'dim-t-quality', name: '质量与SOP标准', description: '点检流程规范与缺陷排查闭环意识', targetScore: 80, linkedCourseId: 'course-culture-01' },
        { id: 'dim-t-delivery', name: '项目交付协作', description: '按里程碑推进研发/产线验证任务', targetScore: 75, linkedCourseId: 'web-project-mgmt' },
        { id: 'dim-t-trouble', name: '问题分析解决', description: '异常根因分析及文档化沉淀能力', targetScore: 75, linkedCourseId: 'web-3d-printing' },
      ],
    },
    {
      id: 'comp-mgr',
      name: '管理岗胜任力模型',
      track: 'manager',
      targetDeptName: '综合管理部 / 各部门负责人',
      description: '围绕目标统筹、合规风控、跨部门协同与团队辅导四大核心管理动作。',
      dimensions: [
        { id: 'dim-m-pm', name: '项目与目标统筹', description: 'WBS 分解、资源协调与节点纠偏能力', targetScore: 85, linkedCourseId: 'web-project-mgmt' },
        { id: 'dim-m-ehs', name: '合规与风控治理', description: '部门安全底线管理与制度落地监督', targetScore: 85, linkedCourseId: 'web-safety-mgmt' },
        { id: 'dim-m-culture', name: '文化宣贯与协同', description: '跨部门沟通对齐与价值观传导', targetScore: 80, linkedCourseId: 'course-culture-01' },
        { id: 'dim-m-coach', name: '人才带教与辅导', description: '下属能力诊断、课程指派与复盘反馈', targetScore: 80, linkedCourseId: 'web-project-mgmt' },
        { id: 'dim-m-data', name: '运营与数据决策', description: '基于培训数据与KPI制定改进计划', targetScore: 75, linkedCourseId: 'web-safety-mgmt' },
      ],
    },
  ];

  const competencyAssessments: LearnerCompetencyAssessment[] = [
    {
      learnerId: 'lrn-1003044',
      modelId: 'comp-mgr',
      scores: { 'dim-m-pm': 72, 'dim-m-ehs': 78, 'dim-m-culture': 90, 'dim-m-coach': 84, 'dim-m-data': 68 },
      updatedAtLabel: issuedDate,
      note: '文化宣贯与带教表现突出，建议强化项目WBS与数据运营分析。',
    },
    {
      learnerId: 'lrn-1003045',
      modelId: 'comp-tech',
      scores: { 'dim-t-safety': 92, 'dim-t-am': 94, 'dim-t-quality': 86, 'dim-t-delivery': 78, 'dim-t-trouble': 88 },
      updatedAtLabel: issuedDate,
      note: '工艺与安全能力达到骨干标准，可向项目统筹方向培养。',
    },
    {
      learnerId: 'lrn-1003046',
      modelId: 'comp-tech',
      scores: { 'dim-t-safety': 88, 'dim-t-am': 66, 'dim-t-quality': 92, 'dim-t-delivery': 74, 'dim-t-trouble': 80 },
      updatedAtLabel: issuedDate,
      note: '质量合规优秀，建议补充增材工艺基础课程。',
    },
    {
      learnerId: 'lrn-1003047',
      modelId: 'comp-tech',
      scores: { 'dim-t-safety': 62, 'dim-t-am': 58, 'dim-t-quality': 65, 'dim-t-delivery': 55, 'dim-t-trouble': 52 },
      updatedAtLabel: issuedDate,
      note: '新员工适应期，优先完成安全规范与产线SOP学习路径。',
    },
    {
      learnerId: 'lrn-1003048',
      modelId: 'comp-mgr',
      scores: { 'dim-m-pm': 86, 'dim-m-ehs': 76, 'dim-m-culture': 74, 'dim-m-coach': 70, 'dim-m-data': 82 },
      updatedAtLabel: issuedDate,
      note: '项目推进稳健，建议加强带教与安全合规体系学习。',
    },
  ];

  // 2.0 Module 3: Supervision Reminder Records
  const reminders: ReminderRecord[] = [
    {
      id: 'rem-demo-01',
      taskId: 'task-onboarding-q4',
      taskTitle: '新员工产线安全与合规必修计划',
      learnerId: 'lrn-1003044',
      learnerName: '张明远',
      employeeId: '1003044',
      departmentName: '综合管理部',
      channel: '企微消息',
      message: '请在本周内完成《安全管理学》剩余章节并通过联合实测验收卷。',
      sentAtLabel: issuedDate,
      status: 'sent',
    },
    {
      id: 'rem-demo-02',
      taskId: 'task-onboarding-q4',
      taskTitle: '新员工产线安全与合规必修计划',
      learnerId: 'lrn-1003047',
      learnerName: '陈思琪',
      employeeId: '1003047',
      departmentName: '智能制造中心',
      channel: '钉钉通知',
      message: '入职必修任务即将进入验收期，请尽快完成安全红线学习与上岗考核。',
      sentAtLabel: issuedDate,
      status: 'acknowledged',
      respondedAtLabel: issuedDate,
    },
  ];

  return {
    departments,
    learners,
    courses,
    enrollments,
    questions,
    exams,
    submissions,
    trainingTasks,
    knowledgeItems,
    certificates,
    certVerifications,
    learningPaths,
    competencyModels,
    competencyAssessments,
    reminders,
    dingTalkConfig: createDefaultDingTalkConfig(),
    dingTalkLogs: [],
    activeUserId: LOCAL_USER.uid,
    systemConfig: {
      platformName: 'HYNNEDU 培训平台',
      orgName: '恒翼能 · 翼声',
      antiCheatEnabled: true,
      autoCertOnPass: true,
      defaultPassScore: 60,
      seeded: true,
    },
  };
}

export function loadWorkspaceFromStorage(): WorkspaceSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceSnapshot;
      if (parsed && Array.isArray(parsed.courses) && Array.isArray(parsed.departments)) {
        return {
          ...parsed,
          learningPaths: Array.isArray(parsed.learningPaths) ? parsed.learningPaths : buildDefaultWorkspace().learningPaths,
          competencyModels: Array.isArray(parsed.competencyModels) ? parsed.competencyModels : buildDefaultWorkspace().competencyModels,
          competencyAssessments: Array.isArray(parsed.competencyAssessments) ? parsed.competencyAssessments : buildDefaultWorkspace().competencyAssessments,
          reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
          dingTalkConfig: parsed.dingTalkConfig
            ? {
                ...createDefaultDingTalkConfig(),
                ...parsed.dingTalkConfig,
                appSecret: '',
                webhookSecret: '',
              }
            : createDefaultDingTalkConfig(),
          dingTalkLogs: Array.isArray(parsed.dingTalkLogs) ? parsed.dingTalkLogs : [],
        };
      }
    }
  } catch (err) {
    console.warn('Failed to parse local workspace, resetting:', err);
  }
  const initial = buildDefaultWorkspace();
  saveWorkspaceToStorage(initial);
  return initial;
}

export function saveWorkspaceToStorage(data: WorkspaceSnapshot): void {
  try {
    const safeSnapshot: WorkspaceSnapshot = {
      ...data,
      dingTalkConfig: {
        ...data.dingTalkConfig,
        appSecret: '',
        webhookSecret: '',
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeSnapshot));
  } catch (err) {
    console.warn('Failed to persist local workspace:', err);
  }
}

import {
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { GENERATED_IMAGES, maskName, todayIsoDate } from '../types';

export async function seedDemoWorkspace(currentUid: string, currentUserName: string, currentEmployeeId: string) {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    // 1. Departments (4)
    const departments = [
      { id: 'dept-mfg', name: '智能制造中心', code: 'MFG-01', leadName: '陈志强', memberCount: 16 },
      { id: 'dept-rd', name: '增材制造研发部', code: 'RND-02', leadName: '林致远', memberCount: 11 },
      { id: 'dept-qa', name: '质量与合规部', code: 'QAC-03', leadName: '周明慧', memberCount: 7 },
      { id: 'dept-hr', name: '综合管理部', code: 'ADM-04', leadName: '苏婉清', memberCount: 5 },
    ];
    for (const d of departments) {
      batch.set(doc(db, 'departments', d.id), {
        ...d,
        visibility: 'published',
        createdAt: now,
        updatedAt: now,
      });
    }

    // 2. Learner Directory (6 sample records)
    const learners = [
      { id: 'lrn-1003044', employeeId: '1003044', name: '张明远', departmentId: 'dept-mfg', departmentName: '智能制造中心', position: '产线技术主管', status: 'active' },
      { id: 'lrn-1003045', employeeId: '1003045', name: '李若涵', departmentId: 'dept-rd', departmentName: '增材制造研发部', position: '激光工艺工程师', status: 'active' },
      { id: 'lrn-1003046', employeeId: '1003046', name: '王俊杰', departmentId: 'dept-qa', departmentName: '质量与合规部', position: '体系审核专员', status: 'active' },
      { id: 'lrn-1003047', employeeId: '1003047', name: '陈思琪', departmentId: 'dept-mfg', departmentName: '智能制造中心', position: '自动化测试员', status: 'active' },
      { id: 'lrn-1003048', employeeId: '1003048', name: '赵宇航', departmentId: 'dept-rd', departmentName: '增材制造研发部', position: '结构仿真工程师', status: 'active' },
      { id: 'lrn-1003049', employeeId: '1003049', name: '黄诗雨', departmentId: 'dept-hr', departmentName: '综合管理部', position: '培训专员', status: 'active' },
    ];
    for (const l of learners) {
      batch.set(doc(db, 'learners', l.id), {
        ...l,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 3. Courses (3 richly structured courses with generated covers)
    const courses = [
      {
        id: 'course-safety-2026',
        title: '精密产线安全生产与标准作业规范',
        category: '安全规范',
        summary: '系统讲解锂电池测试产线与自动化工位的上岗防护、急停响应、EHS 检查清单及常见异常处理流程。',
        instructor: '周明慧',
        durationMinutes: 48,
        coverUrl: GENERATED_IMAGES.safetyCourse,
        visibility: 'published',
        isMandatory: true,
        lessons: [
          {
            id: 'l-safe-1',
            chapter: '第一章 · 产线准入与防护',
            title: '1.1 个人防护用品 (PPE) 穿戴标准与检查',
            durationMinutes: 14,
            type: 'video',
            content: '进入洁净与自动化装配区必须佩戴护目镜、防静电手套及工牌。开机前完成三项点检：气源压力、急停按钮复位状态、安全光栅遮挡自检。发现异常立即挂牌停机并上报当班主管。',
          },
          {
            id: 'l-safe-2',
            chapter: '第一章 · 产线准入与防护',
            title: '1.2 高压测试工位隔离与应急处置',
            durationMinutes: 18,
            type: 'document',
            content: '高压测试工位实行双人确认制。发生烟雾、异味或温度异常报警时，按“拍停急停—切断总闸—疏散周边人员—报告 EHS”四步执行，严禁带电排查故障。',
          },
          {
            id: 'l-safe-3',
            chapter: '第二章 · 质量巡检闭环',
            title: '2.1 班前点检表填写与异常工单提报',
            durationMinutes: 16,
            type: 'video',
            content: '每班次开工前 15 分钟完成工位数字化点检表录入。对超出公差或设备报警条目拍摄现场照片，并在 30 分钟内指派责任工程师跟踪闭环。',
          },
        ],
      },
      {
        id: 'course-additive-101',
        title: '金属增材制造工艺原理与参数调优',
        category: '专业技术',
        summary: '从粉末床熔融 (SLM) 原理到激光功率、扫描间距与支撑设计，帮助研发与工艺团队掌握关键质量控制点。',
        instructor: '林致远',
        durationMinutes: 65,
        coverUrl: GENERATED_IMAGES.additiveCourse,
        visibility: 'published',
        isMandatory: false,
        lessons: [
          {
            id: 'l-am-1',
            chapter: '第一章 · 设备结构与原理',
            title: '1.1 激光选区熔融系统核心组件',
            durationMinutes: 22,
            type: 'video',
            content: '解析光纤激光器、振镜扫描系统、惰性气体循环过滤舱及自动铺粉机构的协同关系。氧含量需稳定控制在 100 ppm 以下方可启动打印任务。',
          },
          {
            id: 'l-am-2',
            chapter: '第二章 · 工艺参数窗口',
            title: '2.1 能量密度、层厚与致密度平衡',
            durationMinutes: 25,
            type: 'document',
            content: '体积能量密度 E = P / (v × h × t)。功率过高易引发匙孔气孔与翘曲，能量不足则导致未熔合缺陷。建议通过正交试验标定新批次合金粉末的工艺窗口。',
          },
          {
            id: 'l-am-3',
            chapter: '第三章 · 后处理与检测',
            title: '3.1 退火消应力与无损检测标准',
            durationMinutes: 18,
            type: 'video',
            content: '打印完成后先进行基板带件真空退火，再线切割取件并执行喷砂及 CT/荧光探伤，留存完整工艺追溯批次号。',
          },
        ],
      },
      {
        id: 'course-sop-lead',
        title: '跨部门 SOP 推进与项目复盘方法',
        category: '管理赋能',
        summary: '面向班组长与项目经理，讲解标准流程可视化、关键里程碑评审及基于数据的根因分析复盘模板。',
        instructor: '苏婉清',
        durationMinutes: 40,
        coverUrl: GENERATED_IMAGES.leadershipCourse,
        visibility: 'published',
        isMandatory: false,
        lessons: [
          {
            id: 'l-sop-1',
            chapter: '第一章 · 流程固化',
            title: '1.1 将隐性经验转化为可执行 SOP',
            durationMinutes: 20,
            type: 'document',
            content: '优秀 SOP 应具备单一动作指令、量化验收标准与图文对照三要素，避免使用“适当”“及时”等模糊表述，确保新员工照表可独立完成。',
          },
          {
            id: 'l-sop-2',
            chapter: '第二章 · 高效复盘',
            title: '2.1 事实还原、偏差定位与责任闭环',
            durationMinutes: 20,
            type: 'video',
            content: '复盘聚焦流程与机制而非个人指责。按“目标回顾—结果对比—5Why 根因分析—下一轮行动项”输出可执行清单并明确复查日期。',
          },
        ],
      },
    ];
    for (const c of courses) {
      batch.set(doc(db, 'courses', c.id), {
        ...c,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 4. Question Bank (6 realistic questions across single, multi, judge, essay)
    const questions = [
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
        id: 'q-safe-3',
        stem: '在设备维护挂牌上锁 (LOTO) 状态下，当班主管可根据进度口头授权他人直接通电恢复运行。',
        type: 'judge',
        category: '安全规范',
        options: ['正确', '错误'],
        answer: '错误',
        points: 15,
        difficulty: 'easy',
        status: 'active',
      },
      {
        id: 'q-am-1',
        stem: '金属激光选区熔融 (SLM) 正式启动打印前，成型舱氧含量通常需稳定控制在多少以下？',
        type: 'single',
        category: '专业技术',
        options: ['A. 100 ppm', 'B. 2000 ppm', 'C. 5000 ppm', 'D. 10000 ppm'],
        answer: 'A',
        points: 20,
        difficulty: 'medium',
        status: 'active',
      },
      {
        id: 'q-am-2',
        stem: '请简述金属增材制造中“未熔合缺陷”的常见成因及两项排查改进措施。',
        type: 'essay',
        category: '专业技术',
        options: [],
        answer: '能量密度不足、层厚过大或铺粉不均；可适当提升激光功率、降低扫描速度或优化刮刀铺粉参数。',
        points: 20,
        difficulty: 'hard',
        status: 'active',
      },
      {
        id: 'q-sop-1',
        stem: '编写标准作业指导书 (SOP) 时应尽量采用量化验收指标，避免“适当”“尽快”等模糊词汇。',
        type: 'judge',
        category: '管理赋能',
        options: ['正确', '错误'],
        answer: '正确',
        points: 20,
        difficulty: 'easy',
        status: 'active',
      },
    ];
    for (const q of questions) {
      batch.set(doc(db, 'questions', q.id), {
        ...q,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 5. Exam Tasks (2)
    const exams = [
      {
        id: 'exam-safety-cert',
        title: '2026 Q4 产线安全生产上岗资格认证',
        description: '面向智能制造与测试中心全员的年度安全合规必修考核，涵盖防护规范、LOTO 与应急处置。',
        durationMinutes: 30,
        passScore: 60,
        totalScore: 80,
        questionIds: ['q-safe-1', 'q-safe-2', 'q-safe-3', 'q-sop-1'],
        targetDeptName: '全员必修',
        deadline: '2027-01-31',
        issueCertificate: true,
        certTitle: '安全生产上岗合规认证证书',
        visibility: 'published',
      },
      {
        id: 'exam-am-pro',
        title: '金属增材制造工艺与质量综合测评',
        description: '含客观题与 1 道简答题，客观题自动计分，简答题由研发导师后台阅卷后统一颁证。',
        durationMinutes: 45,
        passScore: 60,
        totalScore: 80,
        questionIds: ['q-am-1', 'q-safe-1', 'q-sop-1', 'q-am-2'],
        targetDeptName: '增材制造研发部',
        deadline: '2027-02-15',
        issueCertificate: true,
        certTitle: '增材制造工艺工程师能力认证',
        visibility: 'published',
      },
    ];
    for (const e of exams) {
      batch.set(doc(db, 'exams', e.id), {
        ...e,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 6. Training Tasks (2)
    const tasks = [
      {
        id: 'task-onboarding-q4',
        title: '新员工产线安全与合规入职必修',
        description: '完成安全课程全部章节并通过对应上岗资格考试，确保具备独立进入测试车间的资质。',
        targetDeptName: '全员必修',
        deadline: '2027-01-31',
        linkedCourseId: 'course-safety-2026',
        linkedExamId: 'exam-safety-cert',
        mandatory: true,
        visibility: 'published',
      },
      {
        id: 'task-am-upgrade',
        title: '增材制造工艺工程师季度进阶计划',
        description: '学习激光参数窗口与无损检测标准，完成综合测评并留存学习档案。',
        targetDeptName: '增材制造研发部',
        deadline: '2027-02-15',
        linkedCourseId: 'course-additive-101',
        linkedExamId: 'exam-am-pro',
        mandatory: false,
        visibility: 'published',
      },
    ];
    for (const t of tasks) {
      batch.set(doc(db, 'trainingTasks', t.id), {
        ...t,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 7. Knowledge Base Items (4 covering material / kb / video)
    const kbItems = [
      {
        id: 'kb-doc-safety',
        title: '锂电池测试车间 EHS 应急操作手册（2026 版）',
        type: 'kb',
        category: '安全规范',
        summary: '汇总车间异常告警分级、消防器材分布、疏散路线图及紧急联系人响应标准。',
        content: '一、异常等级划分：\n1. 一级告警（轻度）：参数轻微波动，设备自动提示。操作员须在 15 分钟内记录并复测。\n2. 二级告警（中度）：温升速率超阈值或工位通信中断。立即暂停该通道测试并通知当班工艺工程师。\n3. 三级告警（紧急）：出现烟雾、明火或刺激性气味。执行“拍停急停—切断电源—人员撤离—启动排风与报警”。\n\n二、演练频次：\n每季度组织一次全员实操演练，演练记录统一归档至质量与合规部。',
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
        content: '视频要点梳理：\n00:00–02:10 标准源预热 30 分钟与环境温湿度记录（23±2℃）。\n02:10–06:45 四线制开尔文夹具连接与零点补偿校准。\n06:45–11:20 梯度电流加载验证与校准证书编号归档。\n11:20–14:00 常见接触阻抗异常排查提示。',
        coverUrl: GENERATED_IMAGES.kbVideoCover,
        durationLabel: '14:00',
        visibility: 'published',
      },
      {
        id: 'kb-vid-slm',
        title: '金属粉末筛分与惰性气体舱清灰指引',
        type: 'video',
        category: '专业技术',
        summary: '重点演示铝合金、钛合金粉末回收防尘规范与防爆吸尘器操作流程。',
        content: '核心安全提示：\n1. 筛分与清粉过程必须全程佩戴 P100 级别防尘口罩及防静电服。\n2. 严禁使用普通家用吸尘器清理活性金属粉尘。\n3. 废粉统一装入阻燃密闭桶并贴好批次与危险品标识。',
        coverUrl: GENERATED_IMAGES.additiveCourse,
        durationLabel: '09:35',
        visibility: 'published',
      },
    ];
    for (const k of kbItems) {
      batch.set(doc(db, 'knowledgeItems', k.id), {
        ...k,
        createdAt: now,
        updatedAt: now,
      });
    }

    // 8. Sample Submission (pending grading so admin Grading tab is immediately actionable)
    batch.set(doc(db, 'submissions', 'sub-demo-01'), {
      id: 'sub-demo-01',
      examId: 'exam-am-pro',
      examTitle: '金属增材制造工艺与质量综合测评',
      userId: currentUid,
      userName: currentUserName,
      employeeId: currentEmployeeId || '1003044',
      departmentName: '增材制造研发部',
      answers: {
        'q-am-1': 'A',
        'q-safe-1': 'A',
        'q-sop-1': '正确',
        'q-am-2': '未熔合缺陷主要由激光能量密度偏低、铺粉层厚不均匀或扫描间距过大引起。改进措施：1）提升功率并适度降低扫描速度；2）校准刮刀平整度并控制氧含量在 100ppm 以下。',
      },
      objectiveScore: 60,
      subjectiveScore: 0,
      totalScore: 60,
      passScore: 60,
      status: 'pending_grade',
      feedback: '',
      submittedAt: now,
      updatedAt: now,
    });

    // 9. Sample Certificate + Public Verification record (matching reference code 7A388EC21E)
    const issuedDate = todayIsoDate();
    batch.set(doc(db, 'certificates', 'cert-demo-01'), {
      id: 'cert-demo-01',
      code: '7A388EC21E',
      userId: currentUid,
      userName: currentUserName,
      employeeId: currentEmployeeId || '1003044',
      departmentName: '智能制造中心',
      title: '安全生产上岗合规认证证书',
      examId: 'exam-safety-cert',
      score: 80,
      status: 'valid',
      issuedDate,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'certVerifications', '7A388EC21E'), {
      code: '7A388EC21E',
      title: '安全生产上岗合规认证证书',
      holderMasked: maskName(currentUserName),
      departmentName: '智能制造中心',
      issuedDate,
      status: 'valid',
      updatedAt: now,
    });

    // 10. System Config sentinel
    batch.set(doc(db, 'meta', 'systemConfig'), {
      platformName: 'HYNNEDU 培训平台',
      orgName: '恒翼能 · 翼声',
      antiCheatEnabled: true,
      autoCertOnPass: true,
      defaultPassScore: 60,
      seeded: true,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedDemoWorkspace');
  }
}

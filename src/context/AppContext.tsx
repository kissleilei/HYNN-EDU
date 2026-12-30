import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CURATED_WEB_COURSES } from '../lib/curatedCourses';
import { isSafeDingTalkWebhookUrl } from '../lib/security';
import {
  buildCuratedQuestionsAndExam,
  buildDefaultWorkspace,
  LOCAL_USER,
  loadWorkspaceFromStorage,
  saveWorkspaceToStorage,
  type WorkspaceSnapshot,
} from '../lib/localStore';
import {
  makeCertCode,
  makeId,
  maskName,
  SAMPLE_VIDEO_URL,
  todayIsoDate,
  type Certificate,
  type CertVerification,
  type CompetencyModel,
  type Course,
  type CourseLesson,
  type Department,
  type DingTalkConfig,
  type DingTalkPushLog,
  type ExamSubmission,
  type ExamTask,
  type KnowledgeItem,
  type LearnerCompetencyAssessment,
  type LearnerRecord,
  type LearningPath,
  type PlatformView,
  type Question,
  type ReminderRecord,
  type SystemConfig,
  type TrainingTask,
  type UserProfile,
} from '../types';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  user: { uid: string; displayName: string };
  activeLearner: LearnerRecord | null;
  switchActiveUser: (learnerId: string) => void;
  authReady: boolean;
  profile: UserProfile;
  isAdmin: boolean;
  view: PlatformView;
  setView: (v: PlatformView) => void;
  studentDeviceMode: 'desktop' | 'mobile';
  setStudentDeviceMode: (mode: 'desktop' | 'mobile') => void;
  loadingData: boolean;
  seeding: boolean;
  importingCourses: boolean;

  departments: Department[];
  learners: LearnerRecord[];
  courses: Course[];
  enrollments: WorkspaceSnapshot['enrollments'];
  questions: Question[];
  exams: ExamTask[];
  submissions: ExamSubmission[];
  trainingTasks: TrainingTask[];
  knowledgeItems: KnowledgeItem[];
  certificates: Certificate[];
  learningPaths: LearningPath[];
  competencyModels: CompetencyModel[];
  competencyAssessments: LearnerCompetencyAssessment[];
  reminders: ReminderRecord[];
  dingTalkConfig: DingTalkConfig;
  dingTalkLogs: DingTalkPushLog[];
  systemConfig: SystemConfig;

  completeLesson: (course: Course, lesson: CourseLesson) => void;
  submitExamAttempt: (
    exam: ExamTask,
    answers: Record<string, string>,
    objectiveScore: number,
    hasEssay: boolean,
    tabWarnings?: number,
  ) => void;
  gradeSubmission: (sub: ExamSubmission, subjectiveScore: number, feedback: string) => void;

  addDepartment: (dept: Omit<Department, 'id' | 'visibility'>) => void;
  updateDepartment: (id: string, patch: Partial<Omit<Department, 'id'>>) => void;
  toggleDepartmentVisibility: (id: string) => void;
  deleteDepartment: (id: string) => void;

  addLearner: (lrn: Omit<LearnerRecord, 'id' | 'status'>) => boolean;
  updateLearner: (id: string, patch: Partial<Omit<LearnerRecord, 'id'>>) => boolean;
  toggleLearnerStatus: (id: string) => void;
  batchSetLearnerStatus: (ids: string[], status: 'active' | 'inactive') => void;
  batchUpdateLearnerDepartment: (ids: string[], deptId: string) => void;
  importLearnersBatch: (rows: Omit<LearnerRecord, 'id' | 'status'>[]) => { added: number; skipped: number };
  deleteLearner: (id: string) => void;

  addCourse: (course: Omit<Course, 'id' | 'visibility'> & { visibility?: 'published' | 'draft' }) => void;
  updateCourse: (id: string, patch: Partial<Omit<Course, 'id'>>) => void;
  toggleCourseVisibility: (id: string) => void;
  deleteCourse: (id: string) => void;

  addQuestion: (q: Omit<Question, 'id' | 'status'>, targetExamId?: string) => void;
  updateQuestion: (id: string, patch: Partial<Omit<Question, 'id'>>) => void;
  deleteQuestion: (id: string) => void;

  addExam: (ex: Omit<ExamTask, 'id' | 'visibility'>) => void;
  updateExam: (id: string, patch: Partial<Omit<ExamTask, 'id'>>) => void;
  toggleExamVisibility: (id: string) => void;
  deleteExam: (id: string) => void;

  addTrainingTask: (t: Omit<TrainingTask, 'id' | 'visibility'>) => void;
  toggleTaskVisibility: (id: string) => void;
  deleteTrainingTask: (id: string) => void;

  addKnowledgeItem: (k: Omit<KnowledgeItem, 'id' | 'visibility'>) => void;
  updateKnowledgeItem: (id: string, patch: Partial<Omit<KnowledgeItem, 'id'>>) => void;
  toggleKbVisibility: (id: string) => void;
  deleteKnowledgeItem: (id: string) => void;

  addLearningPath: (path: Omit<LearningPath, 'id' | 'visibility'>) => void;
  updateLearningPath: (id: string, patch: Partial<Omit<LearningPath, 'id'>>) => void;
  toggleLearningPathVisibility: (id: string) => void;
  deleteLearningPath: (id: string) => void;

  updateCompetencyModel: (id: string, patch: Partial<Omit<CompetencyModel, 'id'>>) => void;
  saveLearnerCompetency: (learnerId: string, modelId: string, scores: Record<string, number>, note?: string) => void;

  sendReminders: (
    targets: { taskId: string; taskTitle: string; learner: LearnerRecord }[],
    channel: ReminderRecord['channel'],
    message: string,
  ) => void;
  acknowledgeReminder: (id: string) => void;
  deleteReminder: (id: string) => void;

  saveDingTalkConfig: (patch: Partial<DingTalkConfig>) => void;
  sendDingTalkTest: (employeeId: string, customMessage?: string) => void;
  sendDingTalkTaskReminder: (taskId: string, customMessage?: string) => void;
  deleteDingTalkLog: (id: string) => void;

  toggleCertStatus: (certId: string) => void;
  saveSystemConfig: (cfg: Partial<SystemConfig>) => void;
  lookupVerificationCode: (code: string) => CertVerification | null;

  runSeedDemo: () => void;
  importWebCourses: () => void;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() => loadWorkspaceFromStorage());
  const [view, setView] = useState<PlatformView>('portal');
  const [studentDeviceMode, setStudentDeviceModeState] = useState<'desktop' | 'mobile'>(() => {
    try {
      const saved = window.localStorage.getItem('hynnedu_student_device_mode');
      return saved === 'mobile' ? 'mobile' : 'desktop';
    } catch {
      return 'desktop';
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const setStudentDeviceMode = useCallback((mode: 'desktop' | 'mobile') => {
    setStudentDeviceModeState(mode);
    try {
      window.localStorage.setItem('hynnedu_student_device_mode', mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const commit = useCallback((updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      saveWorkspaceToStorage(next);
      return next;
    });
  }, []);

  const activeLearner = useMemo(() => {
    const activeId = workspace.activeUserId || LOCAL_USER.uid;
    return (
      workspace.learners.find((l) => l.id === activeId) ||
      workspace.learners[0] ||
      null
    );
  }, [workspace.activeUserId, workspace.learners]);

  const currentProfile: UserProfile = useMemo(() => {
    if (!activeLearner) return LOCAL_USER;
    return {
      uid: activeLearner.id,
      displayName: activeLearner.name,
      employeeId: activeLearner.employeeId,
      departmentId: activeLearner.departmentId,
      departmentName: activeLearner.departmentName,
      position: activeLearner.position,
      level: activeLearner.level,
      tenureLabel: activeLearner.tenureLabel,
      skills: activeLearner.skills,
      role: 'admin',
    };
  }, [activeLearner]);

  const switchActiveUser = useCallback(
    (learnerId: string) => {
      const target = workspace.learners.find((l) => l.id === learnerId);
      if (!target) return;
      commit((prev) => ({ ...prev, activeUserId: target.id }));
      notify(`已切换至员工视角：${target.name}（${target.departmentName} · ${target.position}）`, 'info');
    },
    [commit, notify, workspace.learners],
  );

  const completeLesson = useCallback(
    (course: Course, lesson: CourseLesson) => {
      const uid = activeLearner?.id || LOCAL_USER.uid;
      const enrollId = `${uid}_${course.id}`;
      let nextPercent = 0;
      let alreadyDone = false;
      let finishedCourse = false;

      commit((prev) => {
        const existing = prev.enrollments.find((e) => e.id === enrollId);
        const completed = existing?.completedLessonIds || [];
        if (completed.includes(lesson.id)) {
          alreadyDone = true;
          nextPercent = existing?.progressPercent || 100;
          return prev;
        }
        const nextCompleted = [...completed, lesson.id];
        const total = Math.max(course.lessons.length, 1);
        nextPercent = Math.min(100, Math.round((nextCompleted.length / total) * 100));
        finishedCourse = (existing?.progressPercent || 0) < 100 && nextPercent >= 100;

        const updatedEnrollment = {
          id: enrollId,
          userId: uid,
          courseId: course.id,
          courseTitle: course.title,
          completedLessonIds: nextCompleted,
          totalLessons: total,
          progressPercent: nextPercent,
          lastLessonTitle: lesson.title,
        };

        const addCredits = finishedCourse ? course.credits || 2 : 0;
        const nextLearners = prev.learners.map((l) =>
          l.id === uid
            ? {
                ...l,
                studyMinutes: (l.studyMinutes || 0) + (lesson.durationMinutes || 0),
                credits: (l.credits || 0) + addCredits,
              }
            : l,
        );

        const nextEnrollments = existing
          ? prev.enrollments.map((e) => (e.id === enrollId ? updatedEnrollment : e))
          : [updatedEnrollment, ...prev.enrollments];

        const nextReminders = prev.reminders.map((r) => {
          if (r.learnerId !== uid || r.status === 'completed') return r;
          const task = prev.trainingTasks.find((t) => t.id === r.taskId);
          if (!task) return r;
          const courseDone =
            !task.linkedCourseId ||
            (nextEnrollments.find((e) => e.userId === uid && e.courseId === task.linkedCourseId)?.progressPercent || 0) >= 100;
          const examDone =
            !task.linkedExamId ||
            prev.submissions.some((s) => s.userId === uid && s.examId === task.linkedExamId && s.status === 'passed');
          return courseDone && examDone ? { ...r, status: 'completed' as const, respondedAtLabel: todayIsoDate() } : r;
        });

        return {
          ...prev,
          learners: nextLearners,
          enrollments: nextEnrollments,
          reminders: nextReminders,
        };
      });

      if (alreadyDone) {
        notify('该课时已完成学习', 'info');
      } else if (finishedCourse) {
        notify(`恭喜学完本课程（进度 100%），已获得 +${course.credits || 2} 学分`, 'success');
      } else {
        notify(`已完成课时（+${lesson.durationMinutes} 分钟），当前进度 ${nextPercent}%`, 'success');
      }
    },
    [activeLearner?.id, commit, notify],
  );

  const submitExamAttempt = useCallback(
    (
      exam: ExamTask,
      answers: Record<string, string>,
      objectiveScore: number,
      hasEssay: boolean,
      tabWarnings = 0,
    ) => {
      const subId = makeId('sub');
      const autoFinalize = !hasEssay;
      const passed = objectiveScore >= exam.passScore;
      const status: ExamSubmission['status'] = autoFinalize
        ? passed
          ? 'passed'
          : 'failed'
        : 'pending_grade';
      let certIssued = false;

      commit((prev) => {
        const nextSub: ExamSubmission = {
          id: subId,
          examId: exam.id,
          examTitle: exam.title,
          userId: currentProfile.uid,
          userName: currentProfile.displayName,
          employeeId: currentProfile.employeeId,
          departmentName: currentProfile.departmentName,
          answers,
          objectiveScore,
          subjectiveScore: 0,
          totalScore: objectiveScore,
          passScore: exam.passScore,
          tabWarnings,
          submittedAtLabel: todayIsoDate(),
          status,
          feedback: autoFinalize ? '系统自动阅卷完成' : '',
        };

        let nextCerts = prev.certificates;
        let nextVerifications = prev.certVerifications;
        const alreadyHasCert = prev.certificates.some(
          (c) => c.userId === currentProfile.uid && c.examId === exam.id && c.status === 'valid',
        );

        if (
          autoFinalize &&
          passed &&
          exam.issueCertificate &&
          prev.systemConfig.autoCertOnPass &&
          !alreadyHasCert
        ) {
          certIssued = true;
          const code = makeCertCode();
          const issuedDate = todayIsoDate();
          const title = exam.certTitle || `${exam.title}合格证书`;
          const cert: Certificate = {
            id: makeId('cert'),
            code,
            userId: currentProfile.uid,
            userName: currentProfile.displayName,
            employeeId: currentProfile.employeeId,
            departmentName: currentProfile.departmentName,
            title,
            examId: exam.id,
            score: objectiveScore,
            status: 'valid',
            issuedDate,
          };
          nextCerts = [cert, ...prev.certificates];
          nextVerifications = {
            ...prev.certVerifications,
            [code]: {
              code,
              title,
              holderMasked: maskName(currentProfile.displayName),
              departmentName: currentProfile.departmentName,
              issuedDate,
              status: 'valid',
            },
          };
        }

        const nextSubs = [nextSub, ...prev.submissions];
        const nextReminders = prev.reminders.map((r) => {
          if (r.learnerId !== currentProfile.uid || r.status === 'completed') return r;
          const task = prev.trainingTasks.find((t) => t.id === r.taskId);
          if (!task) return r;
          const courseDone =
            !task.linkedCourseId ||
            (prev.enrollments.find((e) => e.userId === currentProfile.uid && e.courseId === task.linkedCourseId)?.progressPercent || 0) >= 100;
          const examDone =
            !task.linkedExamId ||
            nextSubs.some((s) => s.userId === currentProfile.uid && s.examId === task.linkedExamId && s.status === 'passed');
          return courseDone && examDone ? { ...r, status: 'completed' as const, respondedAtLabel: todayIsoDate() } : r;
        });

        return {
          ...prev,
          submissions: nextSubs,
          certificates: nextCerts,
          certVerifications: nextVerifications,
          reminders: nextReminders,
        };
      });

      if (autoFinalize && passed && certIssued) {
        notify(`考试通过（${objectiveScore} 分），已自动签发电子证书`, 'success');
      } else if (hasEssay) {
        notify(`交卷成功，客观题得分 ${objectiveScore} 分，请在管理后台阅卷`, 'success');
      } else {
        notify(
          `交卷成功，总分 ${objectiveScore} 分（${passed ? '已通过' : '未通过'}）`,
          passed ? 'success' : 'info',
        );
      }
    },
    [commit, currentProfile, notify],
  );

  const gradeSubmission = useCallback(
    (sub: ExamSubmission, subjectiveScore: number, feedback: string) => {
      const total = sub.objectiveScore + Math.max(0, subjectiveScore);
      const passed = total >= sub.passScore;
      let issuedNewCert = false;

      commit((prev) => {
        const linkedExam = prev.exams.find((e) => e.id === sub.examId);
        let nextCerts = prev.certificates;
        let nextVerifications = prev.certVerifications;
        const alreadyHasCert = prev.certificates.some(
          (c) => c.userId === sub.userId && c.examId === sub.examId && c.status === 'valid',
        );

        if (passed && linkedExam?.issueCertificate && !alreadyHasCert) {
          issuedNewCert = true;
          const code = makeCertCode();
          const issuedDate = todayIsoDate();
          const title = linkedExam.certTitle || `${sub.examTitle}认证证书`;
          const cert: Certificate = {
            id: makeId('cert'),
            code,
            userId: sub.userId,
            userName: sub.userName,
            employeeId: sub.employeeId,
            departmentName: sub.departmentName,
            title,
            examId: sub.examId,
            score: total,
            status: 'valid',
            issuedDate,
          };
          nextCerts = [cert, ...prev.certificates];
          nextVerifications = {
            ...prev.certVerifications,
            [code]: {
              code,
              title,
              holderMasked: maskName(sub.userName),
              departmentName: sub.departmentName,
              issuedDate,
              status: 'valid',
            },
          };
        }

        const nextSubs = prev.submissions.map((item) =>
          item.id === sub.id
            ? {
                ...item,
                subjectiveScore: Math.max(0, subjectiveScore),
                totalScore: total,
                status: passed ? ('passed' as const) : ('failed' as const),
                feedback,
              }
            : item,
        );

        const nextReminders = prev.reminders.map((r) => {
          if (r.learnerId !== sub.userId || r.status === 'completed') return r;
          const task = prev.trainingTasks.find((t) => t.id === r.taskId);
          if (!task) return r;
          const courseDone =
            !task.linkedCourseId ||
            (prev.enrollments.find((e) => e.userId === sub.userId && e.courseId === task.linkedCourseId)?.progressPercent || 0) >= 100;
          const examDone =
            !task.linkedExamId ||
            nextSubs.some((s) => s.userId === sub.userId && s.examId === task.linkedExamId && s.status === 'passed');
          return courseDone && examDone ? { ...r, status: 'completed' as const, respondedAtLabel: todayIsoDate() } : r;
        });

        return {
          ...prev,
          submissions: nextSubs,
          certificates: nextCerts,
          certVerifications: nextVerifications,
          reminders: nextReminders,
        };
      });

      notify(
        issuedNewCert
          ? `阅卷完成（${total} 分，已通过并签发电子证书）`
          : passed
            ? `阅卷复核完成（${total} 分，已通过 · 未重复发证）`
            : `阅卷完成（${total} 分，未通过）`,
        'success',
      );
    },
    [commit, notify],
  );

  const addDepartment = useCallback(
    (dept: Omit<Department, 'id' | 'visibility'>) => {
      commit((prev) => ({
        ...prev,
        departments: [...prev.departments, { ...dept, id: makeId('dept'), visibility: 'published' }],
      }));
      notify('已新增部门', 'success');
    },
    [commit, notify],
  );

  const updateDepartment = useCallback(
    (id: string, patch: Partial<Omit<Department, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        departments: prev.departments.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        learners: patch.name
          ? prev.learners.map((l) => (l.departmentId === id ? { ...l, departmentName: patch.name! } : l))
          : prev.learners,
      }));
      notify('已保存部门修改', 'success');
    },
    [commit, notify],
  );

  const toggleDepartmentVisibility = useCallback(
    (id: string) => {
      const target = workspace.departments.find((d) => d.id === id);
      if (!target) return;
      const nextState: 'published' | 'archived' =
        target.visibility === 'published' ? 'archived' : 'published';
      commit((prev) => ({
        ...prev,
        departments: prev.departments.map((d) =>
          d.id === id ? { ...d, visibility: nextState } : d,
        ),
      }));
      notify(nextState === 'archived' ? '已归档部门' : '已恢复启用部门', 'success');
    },
    [commit, notify, workspace.departments],
  );

  const deleteDepartment = useCallback(
    (id: string) => {
      let reassigned = 0;
      commit((prev) => {
        const nextLearners = prev.learners.map((l) => {
          if (l.departmentId !== id) return l;
          reassigned += 1;
          return { ...l, departmentId: '', departmentName: '未分配部门' };
        });
        return {
          ...prev,
          departments: prev.departments.filter((d) => d.id !== id),
          learners: nextLearners,
        };
      });
      notify(
        reassigned > 0
          ? `已删除部门，原属 ${reassigned} 名学员已移至“未分配部门”`
          : '已删除部门',
        'info',
      );
    },
    [commit, notify],
  );

  const addLearner = useCallback(
    (lrn: Omit<LearnerRecord, 'id' | 'status'>) => {
      const normalizedEmpId = lrn.employeeId.trim().toLowerCase();
      if (workspace.learners.some((l) => l.employeeId.trim().toLowerCase() === normalizedEmpId)) {
        notify(`工号 ${lrn.employeeId} 已存在，请勿重复添加`, 'error');
        return false;
      }
      commit((prev) => ({
        ...prev,
        learners: [
          {
            ...lrn,
            id: makeId('lrn'),
            credits: lrn.credits ?? 0,
            studyMinutes: lrn.studyMinutes ?? 0,
            status: 'active',
          },
          ...prev.learners,
        ],
      }));
      notify('已新增学员台账记录', 'success');
      return true;
    },
    [commit, notify, workspace.learners],
  );

  const updateLearner = useCallback(
    (id: string, patch: Partial<Omit<LearnerRecord, 'id'>>) => {
      if (patch.employeeId) {
        const normalizedEmpId = patch.employeeId.trim().toLowerCase();
        if (
          workspace.learners.some(
            (l) => l.id !== id && l.employeeId.trim().toLowerCase() === normalizedEmpId,
          )
        ) {
          notify(`工号 ${patch.employeeId} 已被其他学员占用`, 'error');
          return false;
        }
      }
      commit((prev) => ({
        ...prev,
        learners: prev.learners.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
      notify('已更新学员档案属性', 'success');
      return true;
    },
    [commit, notify, workspace.learners],
  );

  const toggleLearnerStatus = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        learners: prev.learners.map((l) =>
          l.id === id ? { ...l, status: l.status === 'active' ? 'inactive' : 'active' } : l,
        ),
      }));
      notify('已更新学员状态', 'success');
    },
    [commit, notify],
  );

  const batchSetLearnerStatus = useCallback(
    (ids: string[], status: 'active' | 'inactive') => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      commit((prev) => ({
        ...prev,
        learners: prev.learners.map((l) => (idSet.has(l.id) ? { ...l, status } : l)),
      }));
      notify(`已批量${status === 'active' ? '启用' : '停用'} ${ids.length} 名学员`, 'success');
    },
    [commit, notify],
  );

  const batchUpdateLearnerDepartment = useCallback(
    (ids: string[], deptId: string) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const dept = workspace.departments.find((d) => d.id === deptId);
      const targetName = dept ? dept.name : '未分配部门';
      const targetId = dept ? dept.id : '';
      commit((prev) => ({
        ...prev,
        learners: prev.learners.map((l) =>
          idSet.has(l.id) ? { ...l, departmentId: targetId, departmentName: targetName } : l,
        ),
      }));
      notify(`已将 ${ids.length} 名学员调整至「${targetName}」`, 'success');
    },
    [commit, notify, workspace.departments],
  );

  const importLearnersBatch = useCallback(
    (rows: Omit<LearnerRecord, 'id' | 'status'>[]) => {
      let added = 0;
      let skipped = 0;
      commit((prev) => {
        const existingCodes = new Set(prev.learners.map((l) => l.employeeId.trim().toLowerCase()));
        const created: LearnerRecord[] = [];
        for (const r of rows) {
          const code = r.employeeId.trim().toLowerCase();
          if (!code || !r.name.trim() || existingCodes.has(code)) {
            skipped += 1;
            continue;
          }
          existingCodes.add(code);
          created.push({
            ...r,
            id: makeId('lrn'),
            credits: r.credits ?? 0,
            studyMinutes: r.studyMinutes ?? 0,
            status: 'active',
          });
          added += 1;
        }
        return {
          ...prev,
          learners: [...created, ...prev.learners],
        };
      });
      notify(
        skipped > 0
          ? `导入完成：新增 ${added} 名学员，跳过 ${skipped} 条重复或无效记录`
          : `成功导入 ${added} 名学员`,
        added > 0 ? 'success' : 'info',
      );
      return { added, skipped };
    },
    [commit, notify],
  );

  const deleteLearner = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        learners: prev.learners.filter((l) => l.id !== id),
        activeUserId:
          prev.activeUserId === id
            ? prev.learners.find((l) => l.id !== id)?.id || LOCAL_USER.uid
            : prev.activeUserId,
      }));
      notify('已移除学员记录', 'info');
    },
    [commit, notify],
  );

  const addCourse = useCallback(
    (course: Omit<Course, 'id' | 'visibility'> & { visibility?: 'published' | 'draft' }) => {
      const nextVis = course.visibility || 'published';
      commit((prev) => ({
        ...prev,
        courses: [{ ...course, id: makeId('course'), visibility: nextVis }, ...prev.courses],
      }));
      notify(nextVis === 'draft' ? '已保存为草稿' : '已创建并发布线上课程', 'success');
    },
    [commit, notify],
  );

  const updateCourse = useCallback(
    (id: string, patch: Partial<Omit<Course, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      notify('已更新课程信息与课时', 'success');
    },
    [commit, notify],
  );

  const toggleCourseVisibility = useCallback(
    (id: string) => {
      let nextState: 'published' | 'draft' = 'published';
      commit((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== id) return c;
          nextState = c.visibility === 'published' ? 'draft' : 'published';
          return { ...c, visibility: nextState };
        }),
      }));
      notify(nextState === 'published' ? '课程已上架，学员端可见' : '课程已转为草稿，学员端隐藏', 'success');
    },
    [commit, notify],
  );

  const deleteCourse = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== id),
        enrollments: prev.enrollments.filter((e) => e.courseId !== id),
      }));
      notify('已删除课程', 'info');
    },
    [commit, notify],
  );

  const addQuestion = useCallback(
    (q: Omit<Question, 'id' | 'status'>, targetExamId?: string) => {
      const newId = makeId('q');
      commit((prev) => {
        const nextQuestions: Question[] = [{ ...q, id: newId, status: 'active' }, ...prev.questions];
        const nextExams = targetExamId
          ? prev.exams.map((ex) => {
              if (ex.id !== targetExamId) return ex;
              const questionIds = [...ex.questionIds, newId];
              const totalScore = questionIds.reduce(
                (sum, qid) => sum + (nextQuestions.find((item) => item.id === qid)?.points || 0),
                0,
              );
              return { ...ex, questionIds, totalScore };
            })
          : prev.exams;
        return { ...prev, questions: nextQuestions, exams: nextExams };
      });
      notify(targetExamId ? '题目已添加至当前试卷并同步总分' : '题目已录入题库', 'success');
    },
    [commit, notify],
  );

  const updateQuestion = useCallback(
    (id: string, patch: Partial<Omit<Question, 'id'>>) => {
      commit((prev) => {
        const nextQuestions = prev.questions.map((q) => (q.id === id ? { ...q, ...patch } : q));
        const nextExams = prev.exams.map((ex) => {
          if (!ex.questionIds.includes(id)) return ex;
          const totalScore = ex.questionIds.reduce(
            (sum, qid) => sum + (nextQuestions.find((q) => q.id === qid)?.points || 0),
            0,
          );
          return { ...ex, totalScore };
        });
        return { ...prev, questions: nextQuestions, exams: nextExams };
      });
      notify('题目已更新并同步关联试卷总分', 'success');
    },
    [commit, notify],
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      commit((prev) => {
        const nextQuestions = prev.questions.filter((q) => q.id !== id);
        const nextExams = prev.exams.map((ex) => {
          if (!ex.questionIds.includes(id)) return ex;
          const questionIds = ex.questionIds.filter((qid) => qid !== id);
          const totalScore = questionIds.reduce(
            (sum, qid) => sum + (nextQuestions.find((q) => q.id === qid)?.points || 0),
            0,
          );
          return { ...ex, questionIds, totalScore };
        });
        return { ...prev, questions: nextQuestions, exams: nextExams };
      });
      notify('已删除题目并同步更新关联试卷', 'info');
    },
    [commit, notify],
  );

  const addExam = useCallback(
    (ex: Omit<ExamTask, 'id' | 'visibility'>) => {
      commit((prev) => ({
        ...prev,
        exams: [{ ...ex, id: makeId('exam'), visibility: 'published' }, ...prev.exams],
      }));
      notify('已发布考试任务', 'success');
    },
    [commit, notify],
  );

  const updateExam = useCallback(
    (id: string, patch: Partial<Omit<ExamTask, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        exams: prev.exams.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)),
      }));
      notify('已更新考试任务配置', 'success');
    },
    [commit, notify],
  );

  const toggleExamVisibility = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        exams: prev.exams.map((ex) =>
          ex.id === id ? { ...ex, visibility: ex.visibility === 'published' ? 'draft' : 'published' } : ex,
        ),
      }));
      notify('已切换考试发布状态', 'success');
    },
    [commit, notify],
  );

  const deleteExam = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== id),
      }));
      notify('已删除考试任务', 'info');
    },
    [commit, notify],
  );

  const addTrainingTask = useCallback(
    (t: Omit<TrainingTask, 'id' | 'visibility'>) => {
      commit((prev) => ({
        ...prev,
        trainingTasks: [{ ...t, id: makeId('task'), visibility: 'published' }, ...prev.trainingTasks],
      }));
      notify('已发布培训任务', 'success');
    },
    [commit, notify],
  );

  const toggleTaskVisibility = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        trainingTasks: prev.trainingTasks.map((t) =>
          t.id === id ? { ...t, visibility: t.visibility === 'published' ? 'draft' : 'published' } : t,
        ),
      }));
      notify('已切换任务发布状态', 'success');
    },
    [commit, notify],
  );

  const deleteTrainingTask = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        trainingTasks: prev.trainingTasks.filter((t) => t.id !== id),
      }));
      notify('已删除培训任务', 'info');
    },
    [commit, notify],
  );

  const addKnowledgeItem = useCallback(
    (k: Omit<KnowledgeItem, 'id' | 'visibility'>) => {
      commit((prev) => ({
        ...prev,
        knowledgeItems: [{ ...k, id: makeId('kb'), visibility: 'published' }, ...prev.knowledgeItems],
      }));
      notify('已发布知识库资源', 'success');
    },
    [commit, notify],
  );

  const updateKnowledgeItem = useCallback(
    (id: string, patch: Partial<Omit<KnowledgeItem, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        knowledgeItems: prev.knowledgeItems.map((k) => (k.id === id ? { ...k, ...patch } : k)),
      }));
      notify('已更新知识库资源', 'success');
    },
    [commit, notify],
  );

  const toggleKbVisibility = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        knowledgeItems: prev.knowledgeItems.map((k) =>
          k.id === id ? { ...k, visibility: k.visibility === 'published' ? 'draft' : 'published' } : k,
        ),
      }));
      notify('已切换资源发布状态', 'success');
    },
    [commit, notify],
  );

  const deleteKnowledgeItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        knowledgeItems: prev.knowledgeItems.filter((k) => k.id !== id),
      }));
      notify('已删除知识库条目', 'info');
    },
    [commit, notify],
  );

  const addLearningPath = useCallback(
    (path: Omit<LearningPath, 'id' | 'visibility'>) => {
      commit((prev) => ({
        ...prev,
        learningPaths: [{ ...path, id: makeId('path'), visibility: 'published' }, ...prev.learningPaths],
      }));
      notify('已创建学习路径', 'success');
    },
    [commit, notify],
  );

  const updateLearningPath = useCallback(
    (id: string, patch: Partial<Omit<LearningPath, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        learningPaths: prev.learningPaths.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      notify('已更新学习路径', 'success');
    },
    [commit, notify],
  );

  const toggleLearningPathVisibility = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        learningPaths: prev.learningPaths.map((p) =>
          p.id === id ? { ...p, visibility: p.visibility === 'published' ? 'draft' : 'published' } : p,
        ),
      }));
      notify('已切换学习路径发布状态', 'success');
    },
    [commit, notify],
  );

  const deleteLearningPath = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        learningPaths: prev.learningPaths.filter((p) => p.id !== id),
      }));
      notify('已删除学习路径', 'info');
    },
    [commit, notify],
  );

  const updateCompetencyModel = useCallback(
    (id: string, patch: Partial<Omit<CompetencyModel, 'id'>>) => {
      commit((prev) => ({
        ...prev,
        competencyModels: prev.competencyModels.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
      notify('已保存岗位胜任力模型标准', 'success');
    },
    [commit, notify],
  );

  const saveLearnerCompetency = useCallback(
    (learnerId: string, modelId: string, scores: Record<string, number>, note?: string) => {
      commit((prev) => {
        const exists = prev.competencyAssessments.some(
          (a) => a.learnerId === learnerId && a.modelId === modelId,
        );
        const updated: LearnerCompetencyAssessment = {
          learnerId,
          modelId,
          scores,
          updatedAtLabel: todayIsoDate(),
          note: note?.trim(),
        };
        return {
          ...prev,
          competencyAssessments: exists
            ? prev.competencyAssessments.map((a) =>
                a.learnerId === learnerId && a.modelId === modelId ? updated : a,
              )
            : [updated, ...prev.competencyAssessments],
        };
      });
      notify('已保存员工胜任力评估得分', 'success');
    },
    [commit, notify],
  );

  const sendReminders = useCallback(
    (
      targets: { taskId: string; taskTitle: string; learner: LearnerRecord }[],
      channel: ReminderRecord['channel'],
      message: string,
    ) => {
      if (targets.length === 0) return;
      const nowLabel = todayIsoDate();
      commit((prev) => {
        const newRecords: ReminderRecord[] = targets.map(({ taskId, taskTitle, learner }) => ({
          id: makeId('rem'),
          taskId,
          taskTitle,
          learnerId: learner.id,
          learnerName: learner.name,
          employeeId: learner.employeeId,
          departmentName: learner.departmentName,
          channel,
          message: message.trim() || `请尽快完成必修任务「${taskTitle}」，注意截止日期。`,
          sentAtLabel: nowLabel,
          status: 'sent',
        }));
        return {
          ...prev,
          reminders: [...newRecords, ...prev.reminders],
        };
      });
      notify(`已通过「${channel}」向 ${targets.length} 名学员发送催学提醒`, 'success');
    },
    [commit, notify],
  );

  const acknowledgeReminder = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === id && r.status === 'sent'
            ? { ...r, status: 'acknowledged', respondedAtLabel: todayIsoDate() }
            : r,
        ),
      }));
      notify('已签收督学提醒，即将前往对应任务', 'success');
    },
    [commit, notify],
  );

  const deleteReminder = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((r) => r.id !== id),
      }));
      notify('已删除催学记录', 'info');
    },
    [commit, notify],
  );

  const formatNowLabel = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { compactDate: `${y}${m}${day}`, label: `${y}-${m}-${day} ${hh}:${mm}` };
  };

  const saveDingTalkConfig = useCallback(
    (patch: Partial<DingTalkConfig>) => {
      if (patch.webhookUrl && patch.webhookUrl.trim() && !isSafeDingTalkWebhookUrl(patch.webhookUrl)) {
        notify('Webhook 地址必须为 https://oapi.dingtalk.com 开头的官方地址', 'error');
        return;
      }
      const { label } = formatNowLabel();
      commit((prev) => ({
        ...prev,
        dingTalkConfig: {
          ...prev.dingTalkConfig,
          ...patch,
          updatedAtLabel: label,
        },
      }));
      notify('钉钉推送配置已保存（密钥仅保留在当前会话内存中）', 'success');
    },
    [commit, notify],
  );

  const sendDingTalkTest = useCallback(
    (employeeId: string, customMessage?: string) => {
      const cfg = workspace.dingTalkConfig;
      const { label } = formatNowLabel();
      const targetCode = employeeId.trim();

      if (cfg.mode === 'work_notice') {
        if (!cfg.appKey.trim() || !cfg.appSecret.trim() || !cfg.agentId.trim()) {
          notify('请先填写并保存 AppKey、AppSecret 和 AgentId', 'error');
          return;
        }
        if (!targetCode) {
          notify('请先输入测试工号', 'error');
          return;
        }
      } else if (!cfg.webhookUrl.trim()) {
        notify('请先填写并保存群机器人 Webhook 地址', 'error');
        return;
      } else if (!isSafeDingTalkWebhookUrl(cfg.webhookUrl)) {
        notify('Webhook 地址必须为 https://oapi.dingtalk.com 开头的官方地址', 'error');
        return;
      }

      const matched = workspace.learners.find((l) => l.employeeId === targetCode);
      const log: DingTalkPushLog = {
        id: makeId('dtlog'),
        sentAtLabel: label,
        mode: cfg.mode,
        triggerType: 'test',
        taskTitle: '连通性测试消息',
        targetCount: 1,
        recipientSummary:
          cfg.mode === 'work_notice'
            ? matched
              ? `${matched.name}（${matched.employeeId}）`
              : `测试工号 ${targetCode}`
            : '钉钉群机器人',
        status: 'sent',
        detail:
          customMessage?.trim() ||
          (cfg.mode === 'work_notice'
            ? '已生成工作通知测试记录（正式直发需接入服务端转发接口）'
            : '已生成群机器人测试记录（正式直发需接入服务端转发接口）'),
      };

      commit((prev) => ({
        ...prev,
        dingTalkLogs: [log, ...prev.dingTalkLogs].slice(0, 100),
      }));
      notify('已生成钉钉测试推送记录', 'success');
    },
    [commit, notify, workspace.dingTalkConfig, workspace.learners],
  );

  const sendDingTalkTaskReminder = useCallback(
    (taskId: string, customMessage?: string) => {
      const task = workspace.trainingTasks.find((t) => t.id === taskId);
      if (!task) {
        notify('请先选择需要提醒的培训项目', 'error');
        return;
      }

      const cfg = workspace.dingTalkConfig;
      const activeLearners = workspace.learners.filter((l) => l.status === 'active');
      const targetLearners =
        task.targetDeptName === '全员必修'
          ? activeLearners
          : activeLearners.filter((l) => l.departmentName === task.targetDeptName);

      const incomplete = targetLearners.filter((learner) => {
        const courseDone =
          !task.linkedCourseId ||
          (workspace.enrollments.find(
            (e) => e.userId === learner.id && e.courseId === task.linkedCourseId,
          )?.progressPercent || 0) >= 100;
        const examDone =
          !task.linkedExamId ||
          workspace.submissions.some(
            (s) => s.userId === learner.id && s.examId === task.linkedExamId && s.status === 'passed',
          );
        return !(courseDone && examDone);
      });

      if (incomplete.length === 0) {
        notify('该培训项目当前所有学员均已完成，无需催学', 'info');
        return;
      }

      const { compactDate, label } = formatNowLabel();
      const today = todayIsoDate();
      const previewNames = incomplete
        .slice(0, 3)
        .map((l) => `${l.name}(${l.employeeId})`)
        .join('、');
      const recipientSummary =
        incomplete.length > 3 ? `${previewNames} 等 ${incomplete.length} 人` : previewNames;

      const text =
        customMessage?.trim() ||
        `温馨提示：请尽快完成培训项目「${task.title}」，截止日期 ${task.deadline}，完成后系统将自动核销提醒。`;

      const newReminders: ReminderRecord[] = incomplete.map((learner) => ({
        id: makeId('rem'),
        taskId: task.id,
        taskTitle: task.title,
        learnerId: learner.id,
        learnerName: learner.name,
        employeeId: learner.employeeId,
        departmentName: learner.departmentName,
        channel: '钉钉通知',
        message: text,
        sentAtLabel: today,
        status: 'sent',
      }));

      const log: DingTalkPushLog = {
        id: makeId('dtlog'),
        sentAtLabel: label,
        mode: cfg.mode,
        triggerType: 'manual',
        taskId: task.id,
        taskTitle: task.title,
        targetCount: incomplete.length,
        recipientSummary,
        status: 'sent',
        detail: `已同步写入 ${incomplete.length} 条学员端「钉钉通知」提醒（正式向钉钉端下发需接入服务端接口）`,
      };

      commit((prev) => ({
        ...prev,
        reminders: [...newReminders, ...prev.reminders],
        dingTalkLogs: [log, ...prev.dingTalkLogs].slice(0, 100),
        dingTalkConfig: {
          ...prev.dingTalkConfig,
          lastPushDate: compactDate,
        },
      }));

      notify(`已向 ${incomplete.length} 名未完成学员发起钉钉提醒并同步站内通知`, 'success');
    },
    [
      commit,
      notify,
      workspace.dingTalkConfig,
      workspace.enrollments,
      workspace.learners,
      workspace.submissions,
      workspace.trainingTasks,
    ],
  );

  const deleteDingTalkLog = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        dingTalkLogs: prev.dingTalkLogs.filter((l) => l.id !== id),
      }));
      notify('已删除推送记录', 'info');
    },
    [commit, notify],
  );

  const toggleCertStatus = useCallback(
    (certId: string) => {
      commit((prev) => {
        const target = prev.certificates.find((c) => c.id === certId);
        if (!target) return prev;
        const nextStatus: Certificate['status'] = target.status === 'valid' ? 'revoked' : 'valid';
        const nextVerification = prev.certVerifications[target.code]
          ? {
              ...prev.certVerifications,
              [target.code]: { ...prev.certVerifications[target.code], status: nextStatus },
            }
          : prev.certVerifications;
        return {
          ...prev,
          certificates: prev.certificates.map((c) =>
            c.id === certId ? { ...c, status: nextStatus } : c,
          ),
          certVerifications: nextVerification,
        };
      });
      notify('已更新证书状态', 'info');
    },
    [commit, notify],
  );

  const saveSystemConfig = useCallback(
    (cfg: Partial<SystemConfig>) => {
      commit((prev) => ({
        ...prev,
        systemConfig: { ...prev.systemConfig, ...cfg },
      }));
      notify('系统配置已保存', 'success');
    },
    [commit, notify],
  );

  const lookupVerificationCode = useCallback(
    (code: string) => {
      return workspace.certVerifications[code.trim().toUpperCase()] || null;
    },
    [workspace.certVerifications],
  );

  const runSeedDemo = useCallback(() => {
    const fresh = buildDefaultWorkspace();
    saveWorkspaceToStorage(fresh);
    setWorkspace(fresh);
    notify('已重置为最新演示数据（含 3 门网络精选课程、实测视频与员工档案）', 'success');
  }, [notify]);

  const importWebCourses = useCallback(() => {
    const { questions: webQuestions, exam: webExam } = buildCuratedQuestionsAndExam();
    commit((prev) => {
      const otherCourses = prev.courses.filter(
        (c) => !CURATED_WEB_COURSES.some((wc) => wc.id === c.id),
      );
      const curatedMapped: Course[] = CURATED_WEB_COURSES.map((c) => ({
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
      const otherQs = prev.questions.filter(
        (q) => !webQuestions.some((wq) => wq.id === q.id),
      );
      const otherExams = prev.exams.filter((e) => e.id !== webExam.id);

      return {
        ...prev,
        courses: [...curatedMapped, ...otherCourses],
        questions: [...webQuestions, ...otherQs],
        exams: [webExam, ...otherExams],
      };
    });
    notify('已同步 3 门网络公开课及 4 道实测题与联合验收卷', 'success');
  }, [commit, notify]);

  return (
    <AppContext.Provider
      value={{
        user: { uid: currentProfile.uid, displayName: currentProfile.displayName },
        activeLearner,
        switchActiveUser,
        authReady: true,
        profile: currentProfile,
        isAdmin: true,
        view,
        setView,
        studentDeviceMode,
        setStudentDeviceMode,
        loadingData: false,
        seeding: false,
        importingCourses: false,

        departments: workspace.departments,
        learners: workspace.learners,
        courses: workspace.courses,
        enrollments: workspace.enrollments,
        questions: workspace.questions,
        exams: workspace.exams,
        submissions: workspace.submissions,
        trainingTasks: workspace.trainingTasks,
        knowledgeItems: workspace.knowledgeItems,
        certificates: workspace.certificates,
        learningPaths: workspace.learningPaths,
        competencyModels: workspace.competencyModels,
        competencyAssessments: workspace.competencyAssessments,
        reminders: workspace.reminders,
        dingTalkConfig: workspace.dingTalkConfig,
        dingTalkLogs: workspace.dingTalkLogs,
        systemConfig: workspace.systemConfig,

        completeLesson,
        submitExamAttempt,
        gradeSubmission,

        addDepartment,
        updateDepartment,
        toggleDepartmentVisibility,
        deleteDepartment,

        addLearner,
        updateLearner,
        toggleLearnerStatus,
        batchSetLearnerStatus,
        batchUpdateLearnerDepartment,
        importLearnersBatch,
        deleteLearner,

        addCourse,
        updateCourse,
        toggleCourseVisibility,
        deleteCourse,

        addQuestion,
        updateQuestion,
        deleteQuestion,

        addExam,
        updateExam,
        toggleExamVisibility,
        deleteExam,

        addTrainingTask,
        toggleTaskVisibility,
        deleteTrainingTask,

        addKnowledgeItem,
        updateKnowledgeItem,
        toggleKbVisibility,
        deleteKnowledgeItem,

        addLearningPath,
        updateLearningPath,
        toggleLearningPathVisibility,
        deleteLearningPath,

        updateCompetencyModel,
        saveLearnerCompetency,

        sendReminders,
        acknowledgeReminder,
        deleteReminder,

        saveDingTalkConfig,
        sendDingTalkTest,
        sendDingTalkTaskReminder,
        deleteDingTalkLog,

        toggleCertStatus,
        saveSystemConfig,
        lookupVerificationCode,

        runSeedDemo,
        importWebCourses,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export const GENERATED_IMAGES = {
  heroCampus: `${import.meta.env.BASE_URL}src/assets/images/hero_campus_training_1798529218341.jpg`,
  safetyCourse: `${import.meta.env.BASE_URL}src/assets/images/course_safety_production_1798529219538.jpg`,
  additiveCourse: `${import.meta.env.BASE_URL}src/assets/images/course_additive_tech_1798529219146.jpg`,
  leadershipCourse: `${import.meta.env.BASE_URL}src/assets/images/course_leadership_sop_1798529220789.jpg`,
  kbVideoCover: `${import.meta.env.BASE_URL}src/assets/images/kb_video_cover_1798529219663.jpg`,
} as const;

export const BOOTSTRAP_ADMIN_EMAIL = '1341646817@qq.com';

export type UserRole = 'learner' | 'admin';
export type PlatformView = 'portal' | 'student' | 'admin';

export const SAMPLE_VIDEO_URL = `${import.meta.env.BASE_URL}assets/sample-training.mp4`;

export interface UserProfile {
  uid: string;
  displayName: string;
  employeeId: string;
  departmentId: string;
  departmentName: string;
  position?: string;
  level?: string;
  tenureLabel?: string;
  skills?: string[];
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  leadName: string;
  memberCount: number;
  visibility: 'published' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearnerRecord {
  id: string;
  employeeId: string;
  name: string;
  departmentId: string;
  departmentName: string;
  position: string;
  level?: string;
  tenureLabel?: string;
  hireDate?: string;
  skills?: string[];
  credits?: number;
  studyMinutes?: number;
  track?: RoleTrack;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type RoleTrack = 'technical' | 'manager' | 'general';

export const ROLE_TRACK_LABELS: Record<RoleTrack, string> = {
  technical: '技术岗',
  manager: '管理岗',
  general: '通用岗',
};

export interface LearningPathStage {
  id: string;
  title: string;
  description: string;
  courseIds: string[];
  examId?: string;
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  track: RoleTrack;
  targetDeptName: string;
  estimatedDays: number;
  stages: LearningPathStage[];
  visibility: 'published' | 'draft';
}

export interface CompetencyDimension {
  id: string;
  name: string;
  description: string;
  targetScore: number; // 0-100
  linkedCourseId?: string;
}

export interface CompetencyModel {
  id: string;
  name: string;
  track: RoleTrack;
  targetDeptName: string;
  description: string;
  dimensions: CompetencyDimension[];
}

export interface LearnerCompetencyAssessment {
  learnerId: string;
  modelId: string;
  scores: Record<string, number>; // dimensionId -> 0-100
  updatedAtLabel: string;
  note?: string;
}

export type ReminderStatus = 'sent' | 'acknowledged' | 'completed';

export interface ReminderRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  learnerId: string;
  learnerName: string;
  employeeId: string;
  departmentName: string;
  channel: '站内通知' | '企微消息' | '钉钉通知' | '飞书提醒';
  message: string;
  sentAtLabel: string;
  status: ReminderStatus;
  respondedAtLabel?: string;
}

export type DingTalkPushMode = 'work_notice' | 'webhook';

export interface DingTalkConfig {
  enabled: boolean;
  mode: DingTalkPushMode;
  appKey: string;
  appSecret: string;
  agentId: string;
  webhookUrl: string;
  webhookSecret: string;
  autoPushTime: string;
  autoPushDays: 'daily' | 'workdays';
  lastPushDate: string;
  updatedAtLabel?: string;
}

export interface DingTalkPushLog {
  id: string;
  sentAtLabel: string;
  mode: DingTalkPushMode;
  triggerType: 'auto' | 'manual' | 'test';
  taskId?: string;
  taskTitle: string;
  targetCount: number;
  recipientSummary: string;
  status: 'sent' | 'failed';
  detail: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  chapter: string;
  durationMinutes: number;
  type: 'video' | 'document';
  content: string;
  videoUrl?: string;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  summary: string;
  instructor: string;
  durationMinutes: number;
  coverUrl: string;
  videoUrl?: string;
  lessons: CourseLesson[];
  visibility: 'published' | 'draft';
  isMandatory?: boolean;
  sourcePlatform?: string;
  targetDeptName?: string;
  credits?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  completedLessonIds: string[];
  totalLessons: number;
  progressPercent: number;
  lastLessonTitle: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type QuestionType = 'single' | 'multi' | 'judge' | 'essay';

export interface Question {
  id: string;
  stem: string;
  type: QuestionType;
  category: string;
  options: string[];
  answer: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  status: 'active' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamTask {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  passScore: number;
  totalScore: number;
  questionIds: string[];
  targetDeptName: string;
  deadline: string;
  issueCertificate: boolean;
  certTitle: string;
  visibility: 'published' | 'draft';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  userId: string;
  userName: string;
  employeeId: string;
  departmentName: string;
  answers: Record<string, string>;
  objectiveScore: number;
  subjectiveScore: number;
  totalScore: number;
  passScore: number;
  tabWarnings?: number;
  submittedAtLabel?: string;
  status: 'pending_grade' | 'passed' | 'failed';
  feedback: string;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainingTask {
  id: string;
  title: string;
  description: string;
  targetDeptName: string;
  deadline: string;
  linkedCourseId: string;
  linkedExamId: string;
  mandatory: boolean;
  visibility: 'published' | 'draft';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type KnowledgeType = 'material' | 'kb' | 'video';

export interface KnowledgeItem {
  id: string;
  title: string;
  type: KnowledgeType;
  category: string;
  summary: string;
  content: string;
  coverUrl: string;
  videoUrl?: string;
  durationLabel: string;
  visibility: 'published' | 'draft';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Certificate {
  id: string;
  code: string;
  userId: string;
  userName: string;
  employeeId: string;
  departmentName: string;
  title: string;
  examId: string;
  score: number;
  status: 'valid' | 'revoked';
  issuedDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertVerification {
  code: string;
  title: string;
  holderMasked: string;
  departmentName: string;
  issuedDate: string;
  status: 'valid' | 'revoked';
  updatedAt?: unknown;
}

export interface SystemConfig {
  platformName: string;
  orgName: string;
  antiCheatEnabled: boolean;
  autoCertOnPass: boolean;
  defaultPassScore: number;
  seeded: boolean;
  updatedAt?: unknown;
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single: '单选题',
  multi: '多选题',
  judge: '判断题',
  essay: '简答题',
};

export const KNOWLEDGE_TYPE_LABELS: Record<KnowledgeType, string> = {
  material: '学习素材',
  kb: '知识库',
  video: '视频学习',
};

export const DIFFICULTY_LABELS: Record<'easy' | 'medium' | 'hard', string> = {
  easy: '基础',
  medium: '标准',
  hard: '进阶',
};

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function makeCertCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function maskName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 1) return trimmed;
  if (trimmed.length === 2) return `${trimmed[0]}*`;
  return `${trimmed[0]}${'*'.repeat(Math.min(2, trimmed.length - 2))}${trimmed[trimmed.length - 1]}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

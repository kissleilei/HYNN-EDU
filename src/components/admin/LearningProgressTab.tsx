import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Download,
  Eye,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { escapeCsvCell } from '../../lib/security';
import type { Course, Enrollment, LearnerRecord } from '../../types';

export type ProgressStatus = 'completed' | 'in_progress' | 'not_started';

export interface CourseProgressRow {
  key: string;
  learner: LearnerRecord;
  course: Course;
  enrollment: Enrollment | null;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  status: ProgressStatus;
  lastLessonTitle: string;
  isAssigned: boolean;
}

export interface LearnerProgressSummary {
  learner: LearnerRecord;
  rows: CourseProgressRow[];
  totalCourses: number;
  completedCourses: number;
  inProgressCourses: number;
  notStartedCourses: number;
  avgPercent: number;
  latestLessonTitle: string;
}

export function isCourseRelevantToLearner(
  course: Course,
  learner: LearnerRecord,
  enrollment: Enrollment | null,
): boolean {
  if (enrollment) return true;
  if (course.visibility !== 'published') return false;
  if (!course.targetDeptName || course.targetDeptName === '全员必修') return true;
  return course.targetDeptName === learner.departmentName;
}

export function buildProgressRows(
  learners: LearnerRecord[],
  courses: Course[],
  enrollments: Enrollment[],
): CourseProgressRow[] {
  const enrollmentMap = new Map<string, Enrollment>();
  enrollments.forEach((e) => {
    enrollmentMap.set(`${e.userId}__${e.courseId}`, e);
  });

  const rows: CourseProgressRow[] = [];
  for (const learner of learners) {
    for (const course of courses) {
      const enrollment = enrollmentMap.get(`${learner.id}__${course.id}`) || null;
      if (!isCourseRelevantToLearner(course, learner, enrollment)) continue;

      const totalLessons = course.lessons.length || enrollment?.totalLessons || 0;
      const validLessonIds = new Set(course.lessons.map((l) => l.id));
      const completedLessons = enrollment
        ? course.lessons.length > 0
          ? enrollment.completedLessonIds.filter((id) => validLessonIds.has(id)).length
          : enrollment.completedLessonIds.length
        : 0;

      const progressPercent = enrollment
        ? Math.min(100, Math.max(0, Math.round(enrollment.progressPercent)))
        : 0;

      let status: ProgressStatus = 'not_started';
      if (progressPercent >= 100) status = 'completed';
      else if (progressPercent > 0 || completedLessons > 0) status = 'in_progress';

      const isAssigned =
        course.visibility === 'published' &&
        (!course.targetDeptName ||
          course.targetDeptName === '全员必修' ||
          course.targetDeptName === learner.departmentName);

      rows.push({
        key: `${learner.id}__${course.id}`,
        learner,
        course,
        enrollment,
        completedLessons,
        totalLessons,
        progressPercent,
        status,
        lastLessonTitle: enrollment?.lastLessonTitle || '',
        isAssigned,
      });
    }
  }

  return rows;
}

export function LearnerProgressDetailModal({
  learner,
  rows,
  onClose,
}: {
  learner: LearnerRecord;
  rows: CourseProgressRow[];
  onClose: () => void;
}) {
  const [expandedCourseIds, setExpandedCourseIds] = useState<string[]>([]);

  const stats = useMemo(() => {
    const total = rows.length;
    const completed = rows.filter((r) => r.status === 'completed').length;
    const inProgress = rows.filter((r) => r.status === 'in_progress').length;
    const notStarted = rows.filter((r) => r.status === 'not_started').length;
    const avg = total > 0 ? Math.round(rows.reduce((s, r) => s + r.progressPercent, 0) / total) : 0;
    return { total, completed, inProgress, notStarted, avg };
  }, [rows]);

  const toggleCourse = (courseId: string) => {
    setExpandedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 font-bold text-sm grid place-items-center shrink-0">
              {learner.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 truncate">{learner.name}</h3>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {learner.employeeId}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {learner.departmentName} · {learner.position}
                {learner.level ? ` · ${learner.level}` : ''} · 累计 {learner.studyMinutes ?? 0} 分钟 ·{' '}
                {learner.credits ?? 0} 学分
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-4 border-b border-slate-100 bg-slate-50/70 divide-x divide-slate-200/60 shrink-0">
          {[
            { label: '平均进度', value: `${stats.avg}%`, color: 'text-blue-600' },
            { label: '已学完', value: stats.completed, color: 'text-emerald-600' },
            { label: '学习中', value: stats.inProgress, color: 'text-amber-600' },
            { label: '未开始', value: stats.notStarted, color: 'text-slate-600' },
          ].map((item) => (
            <div key={item.label} className="px-4 py-3 text-center">
              <p className="text-[11px] text-slate-500">{item.label}</p>
              <p className={`mt-0.5 text-lg font-bold font-mono tabular-nums ${item.color}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Course List with Lesson Breakdown */}
        <div className="p-6 space-y-3 overflow-y-auto">
          {rows.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              当前暂无匹配或已开始的课程记录
            </div>
          ) : (
            rows.map((row) => {
              const expanded = expandedCourseIds.includes(row.course.id);
              const completedSet = new Set(row.enrollment?.completedLessonIds || []);
              const statusText =
                row.status === 'completed'
                  ? { label: '已学完', cls: 'text-emerald-700' }
                  : row.status === 'in_progress'
                    ? { label: '学习中', cls: 'text-blue-700' }
                    : { label: '未开始', cls: 'text-slate-500' };

              return (
                <div
                  key={row.key}
                  className="border border-slate-200/80 rounded-xl bg-white overflow-hidden"
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
                          <span
                            className={
                              row.course.isMandatory
                                ? 'text-amber-700 font-medium'
                                : 'text-blue-600 font-medium'
                            }
                          >
                            {row.course.isMandatory ? '必修' : '选修'}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span>{row.course.category}</span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono tabular-nums">
                            {row.completedLessons}/{row.totalLessons} 课时
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                          {row.course.title}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold shrink-0 ${statusText.cls}`}>
                        {statusText.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            row.status === 'completed'
                              ? 'bg-emerald-500'
                              : row.status === 'in_progress'
                                ? 'bg-blue-600'
                                : 'bg-slate-300'
                          }`}
                          style={{ width: `${row.progressPercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-700 w-10 text-right tabular-nums">
                        {row.progressPercent}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {row.lastLessonTitle ? `最近学习：${row.lastLessonTitle}` : '尚未产生学习记录'}
                      </span>
                      {row.course.lessons.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleCourse(row.course.id)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium shrink-0"
                        >
                          {expanded ? '收起课时' : '课时明细'}
                          {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && row.course.lessons.length > 0 && (
                    <div className="border-t border-slate-100 bg-slate-50/70 divide-y divide-slate-100">
                      {row.course.lessons.map((lesson, idx) => {
                        const done = completedSet.has(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p
                                  className={`truncate ${
                                    done ? 'text-slate-900 font-medium' : 'text-slate-500'
                                  }`}
                                >
                                  {idx + 1}. {lesson.title}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {lesson.chapter} · {lesson.type === 'video' ? '视频' : '图文'}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {lesson.durationMinutes}m
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function LearningProgressTab({
  deptFilter,
  onDeptFilterChange,
}: {
  deptFilter: string;
  onDeptFilterChange: (deptId: string) => void;
}) {
  const { departments, learners, courses, enrollments, notify } = useApp();
  const [viewMode, setViewMode] = useState<'summary' | 'detail'>('summary');
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProgressStatus>('all');
  const [search, setSearch] = useState('');
  const [detailLearner, setDetailLearner] = useState<LearnerRecord | null>(null);

  const allRows = useMemo(
    () => buildProgressRows(learners, courses, enrollments),
    [learners, courses, enrollments],
  );

  const deptSummaries = useMemo(() => {
    return departments.map((dept) => {
      const deptLearners = learners.filter((l) => l.departmentId === dept.id);
      const deptRows = allRows.filter((r) => r.learner.departmentId === dept.id);
      const completed = deptRows.filter((r) => r.status === 'completed').length;
      const avgPct =
        deptRows.length > 0
          ? Math.round(deptRows.reduce((s, r) => s + r.progressPercent, 0) / deptRows.length)
          : 0;
      const totalMins = deptLearners.reduce((s, l) => s + (l.studyMinutes ?? 0), 0);
      return {
        dept,
        learnerCount: deptLearners.length,
        rowCount: deptRows.length,
        completed,
        avgPct,
        totalMins,
      };
    });
  }, [departments, learners, allRows]);

  const filteredDetailRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (deptFilter !== 'all' && row.learner.departmentId !== deptFilter) return false;
      if (courseFilter !== 'all' && row.course.id !== courseFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.learner.name.toLowerCase().includes(q) ||
        row.learner.employeeId.toLowerCase().includes(q) ||
        row.learner.departmentName.toLowerCase().includes(q) ||
        row.course.title.toLowerCase().includes(q)
      );
    });
  }, [allRows, deptFilter, courseFilter, statusFilter, search]);

  const learnerSummaries = useMemo<LearnerProgressSummary[]>(() => {
    const q = search.trim().toLowerCase();
    return learners
      .filter((l) => {
        if (deptFilter !== 'all' && l.departmentId !== deptFilter) return false;
        if (!q) return true;
        return (
          l.name.toLowerCase().includes(q) ||
          l.employeeId.toLowerCase().includes(q) ||
          l.position.toLowerCase().includes(q) ||
          l.departmentName.toLowerCase().includes(q)
        );
      })
      .map((learner) => {
        const rows = allRows.filter((r) => {
          if (r.learner.id !== learner.id) return false;
          if (courseFilter !== 'all' && r.course.id !== courseFilter) return false;
          return true;
        });
        const totalCourses = rows.length;
        const completedCourses = rows.filter((r) => r.status === 'completed').length;
        const inProgressCourses = rows.filter((r) => r.status === 'in_progress').length;
        const notStartedCourses = rows.filter((r) => r.status === 'not_started').length;
        const avgPercent =
          totalCourses > 0
            ? Math.round(rows.reduce((s, r) => s + r.progressPercent, 0) / totalCourses)
            : 0;
        const latestLessonTitle = rows.find((r) => r.lastLessonTitle)?.lastLessonTitle || '';
        return {
          learner,
          rows,
          totalCourses,
          completedCourses,
          inProgressCourses,
          notStartedCourses,
          avgPercent,
          latestLessonTitle,
        };
      })
      .filter((summary) => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'completed') {
          return summary.totalCourses > 0 && summary.completedCourses === summary.totalCourses;
        }
        if (statusFilter === 'in_progress') {
          return summary.inProgressCourses > 0 || (summary.completedCourses > 0 && summary.completedCourses < summary.totalCourses);
        }
        return summary.completedCourses === 0 && summary.inProgressCourses === 0;
      });
  }, [learners, allRows, deptFilter, courseFilter, statusFilter, search]);

  const statusMeta = (status: ProgressStatus) => {
    if (status === 'completed') return { label: '已学完', cls: 'text-emerald-700' };
    if (status === 'in_progress') return { label: '学习中', cls: 'text-blue-700' };
    return { label: '未开始', cls: 'text-slate-500' };
  };

  const exportProgressCsv = () => {
    const header = '学员姓名,工号,部门,岗位,课程名称,类型,已学课时,总课时,学习进度(%),状态,最近学习课时\n';
    const csvRows = filteredDetailRows.map((r) => {
      const st = statusMeta(r.status).label;
      const kind = r.course.isMandatory ? '必修' : '选修';
      return [
        escapeCsvCell(r.learner.name),
        escapeCsvCell(r.learner.employeeId),
        escapeCsvCell(r.learner.departmentName),
        escapeCsvCell(r.learner.position),
        escapeCsvCell(r.course.title),
        escapeCsvCell(kind),
        escapeCsvCell(r.completedLessons),
        escapeCsvCell(r.totalLessons),
        escapeCsvCell(r.progressPercent),
        escapeCsvCell(st),
        escapeCsvCell(r.lastLessonTitle || '—'),
      ].join(',');
    });
    const blob = new Blob([`\uFEFF${header}${csvRows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-学员学习进度明细.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(`已导出 ${filteredDetailRows.length} 条学习进度记录`, 'success');
  };

  const activeDetailRows = useMemo(() => {
    if (!detailLearner) return [];
    return allRows.filter((r) => r.learner.id === detailLearner.id);
  }, [detailLearner, allRows]);

  return (
    <div className="space-y-5">
      {/* Department Progress Breakdown Strip */}
      {deptSummaries.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">部门学习进度概览</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                点击任意部门卡片可快速筛选下方明细
              </p>
            </div>
            {deptFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onDeptFilterChange('all')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                查看全部部门
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {deptSummaries.map((item) => {
              const selected = deptFilter === item.dept.id;
              return (
                <button
                  key={item.dept.id}
                  type="button"
                  onClick={() => onDeptFilterChange(selected ? 'all' : item.dept.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    selected
                      ? 'bg-blue-50/70 border-blue-400 shadow-sm'
                      : 'bg-slate-50/70 border-slate-200/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {item.dept.name}
                    </span>
                    <span className="font-mono text-xs font-bold text-blue-600 tabular-nums shrink-0">
                      {item.avgPct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.avgPct >= 100
                          ? 'bg-emerald-500'
                          : item.avgPct > 0
                            ? 'bg-blue-600'
                            : 'bg-slate-300'
                      }`}
                      style={{ width: `${item.avgPct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
                    {item.learnerCount} 人 · 已完课 {item.completed}/{item.rowCount} ·{' '}
                    {item.totalMins}m
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5">
            {[
              { key: 'summary' as const, label: '按学员汇总' },
              { key: 'detail' as const, label: '按课程明细' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setViewMode(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  viewMode === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5">
            {[
              { key: 'all' as const, label: '全部' },
              { key: 'completed' as const, label: '已学完' },
              { key: 'in_progress' as const, label: '学习中' },
              { key: 'not_started' as const, label: '未开始' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={deptFilter}
            onChange={(e) => onDeptFilterChange(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">全部部门</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 max-w-[200px]"
          >
            <option value="all">全部课程</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="relative min-w-[180px] flex-1 sm:flex-initial sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索姓名、工号或课程..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>

          <button
            type="button"
            onClick={exportProgressCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            导出 CSV
          </button>
        </div>
      </div>

      {/* Table Content */}
      {viewMode === 'summary' ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5">学员信息</th>
                <th className="py-3 px-4">部门 / 岗位</th>
                <th className="py-3 px-4">课程完成情况</th>
                <th className="py-3 px-4 w-52">平均学习进度</th>
                <th className="py-3 px-4 text-right">累计学时 / 学分</th>
                <th className="py-3 px-4">最近学习</th>
                <th className="py-3 px-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {learnerSummaries.map((s) => (
                <tr key={s.learner.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs grid place-items-center shrink-0">
                        {s.learner.name.slice(0, 1)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{s.learner.name}</p>
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {s.learner.employeeId}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-xs font-medium text-slate-800">{s.learner.departmentName}</p>
                    <p className="text-[11px] text-slate-500">{s.learner.position}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums">
                    <span className="font-mono font-semibold text-emerald-700">
                      {s.completedCourses}
                    </span>
                    <span className="text-slate-300 mx-1">/</span>
                    <span className="font-mono text-slate-800">{s.totalCourses}</span> 门完课
                    {s.inProgressCourses > 0 && (
                      <span className="text-blue-600 ml-1.5">· {s.inProgressCourses} 进行中</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            s.avgPercent >= 100
                              ? 'bg-emerald-500'
                              : s.avgPercent > 0
                                ? 'bg-blue-600'
                                : 'bg-slate-300'
                          }`}
                          style={{ width: `${s.avgPercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-700 w-9 text-right tabular-nums">
                        {s.avgPercent}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    <span className="text-slate-800">{s.learner.studyMinutes ?? 0}m</span>
                    <span className="text-slate-300 mx-1">/</span>
                    <span className="text-blue-600 font-semibold">{s.learner.credits ?? 0}分</span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 max-w-[160px] truncate">
                    {s.latestLessonTitle || '—'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => setDetailLearner(s.learner)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      课时明细
                    </button>
                  </td>
                </tr>
              ))}
              {learnerSummaries.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                    未找到匹配的学员学习进度记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5">学员</th>
                <th className="py-3 px-4">课程名称</th>
                <th className="py-3 px-4 text-right">已学 / 总课时</th>
                <th className="py-3 px-4 w-48">学习进度</th>
                <th className="py-3 px-4">状态</th>
                <th className="py-3 px-4">最近学习课时</th>
                <th className="py-3 px-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDetailRows.map((row) => {
                const st = statusMeta(row.status);
                return (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <p className="font-medium text-slate-900">{row.learner.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {row.learner.departmentName} · {row.learner.employeeId}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate max-w-[240px]">
                            {row.course.title}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {row.course.isMandatory ? '必修' : '选修'} · {row.course.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.completedLessons} / {row.totalLessons}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              row.status === 'completed'
                                ? 'bg-emerald-500'
                                : row.status === 'in_progress'
                                  ? 'bg-blue-600'
                                  : 'bg-slate-300'
                            }`}
                            style={{ width: `${row.progressPercent}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-700 w-9 text-right tabular-nums">
                          {row.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${st.cls}`}>
                      {st.label}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-[180px] truncate">
                      {row.lastLessonTitle || '—'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailLearner(row.learner)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        详情
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredDetailRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                    未找到匹配的课程学习进度明细
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {detailLearner && (
        <LearnerProgressDetailModal
          learner={detailLearner}
          rows={activeDetailRows}
          onClose={() => setDetailLearner(null)}
        />
      )}
    </div>
  );
}

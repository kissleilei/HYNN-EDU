import { useMemo, useState } from 'react';
import {
  Award,
  BellRing,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  FileText,
  FolderOpen,
  PlayCircle,
  Printer,
  UserRound,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { sanitizeMediaUrl } from '../../lib/security';
import { useIsNarrowViewport } from '../../lib/useIsNarrowViewport';
import {
  KNOWLEDGE_TYPE_LABELS,
  ROLE_TRACK_LABELS,
  SAMPLE_VIDEO_URL,
  type Certificate,
  type Course,
  type KnowledgeItem,
  type KnowledgeType,
} from '../../types';
import { BrandMark } from '../BrandMark';
import { SafeImage } from '../SafeImage';
import { CoursePlayer } from './CoursePlayer';
import { ExamCenter } from './ExamCenter';
import { GrowthCenter } from './GrowthCenter';

type StudentTab = 'courses' | 'growth' | 'exam' | 'tasks' | 'kb' | 'profile';
type CourseFilter = 'all' | 'mandatory' | 'elective' | 'done' | 'undone';

export function StudentPortal() {
  const {
    user,
    activeLearner,
    profile,
    setView,
    studentDeviceMode,
    loadingData,
    courses,
    exams,
    enrollments,
    submissions,
    trainingTasks,
    knowledgeItems,
    certificates,
    reminders,
    acknowledgeReminder,
    notify,
  } = useApp();

  const isNarrowViewport = useIsNarrowViewport(768);
  const isMobile = studentDeviceMode === 'mobile' || isNarrowViewport;
  const showPhoneShell = studentDeviceMode === 'mobile' && !isNarrowViewport;

  const [tab, setTab] = useState<StudentTab>('courses');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [pendingExamId, setPendingExamId] = useState<string | null>(null);
  const [courseFilter, setCourseFilter] = useState<CourseFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [kbFilter, setKbFilter] = useState<'all' | KnowledgeType>('all');
  const [activeKb, setActiveKb] = useState<KnowledgeItem | null>(null);
  const [activeCert, setActiveCert] = useState<Certificate | null>(null);

  // Only show published resources to learners
  const publishedCourses = useMemo(
    () => courses.filter((c) => c.visibility === 'published'),
    [courses],
  );
  const publishedTasks = useMemo(
    () => trainingTasks.filter((t) => t.visibility === 'published'),
    [trainingTasks],
  );
  const publishedKb = useMemo(
    () => knowledgeItems.filter((k) => k.visibility === 'published'),
    [knowledgeItems],
  );

  const myEnrollments = useMemo(
    () => enrollments.filter((e) => e.userId === user?.uid),
    [enrollments, user?.uid],
  );
  const mySubmissions = useMemo(
    () => submissions.filter((s) => s.userId === user?.uid),
    [submissions, user?.uid],
  );
  const myPassedExamCount = useMemo(
    () => new Set(mySubmissions.filter((s) => s.status === 'passed').map((s) => s.examId)).size,
    [mySubmissions],
  );
  const myCerts = useMemo(
    () => certificates.filter((c) => c.userId === user?.uid),
    [certificates, user?.uid],
  );
  const myReminders = useMemo(
    () => reminders.filter((r) => r.learnerId === user?.uid),
    [reminders, user?.uid],
  );
  const unreadReminderCount = useMemo(
    () => myReminders.filter((r) => r.status === 'sent').length,
    [myReminders],
  );
  const filteredKb = useMemo(
    () => (kbFilter === 'all' ? publishedKb : publishedKb.filter((k) => k.type === kbFilter)),
    [publishedKb, kbFilter],
  );

  // Course stats matching Prototype 1 (image_aa71cad9.png)
  const courseStats = useMemo(() => {
    const mandatoryCourses = publishedCourses.filter((c) => c.isMandatory);
    const electiveCourses = publishedCourses.filter((c) => !c.isMandatory);

    const isDone = (courseId: string) =>
      (myEnrollments.find((e) => e.courseId === courseId)?.progressPercent || 0) >= 100;

    let totalMinutes = activeLearner?.studyMinutes || 0;
    if (totalMinutes === 0) {
      for (const en of myEnrollments) {
        const course = publishedCourses.find((c) => c.id === en.courseId);
        if (!course) continue;
        for (const lId of en.completedLessonIds) {
          const lesson = course.lessons.find((l) => l.id === lId);
          totalMinutes += lesson?.durationMinutes || 0;
        }
      }
    }

    return {
      mandatoryDone: mandatoryCourses.filter((c) => isDone(c.id)).length,
      mandatoryTotal: mandatoryCourses.length,
      electiveDone: electiveCourses.filter((c) => isDone(c.id)).length,
      electiveTotal: electiveCourses.length,
      todayMinutes: totalMinutes,
      totalMinutes,
      credits: activeLearner?.credits ?? 0,
    };
  }, [publishedCourses, myEnrollments, activeLearner]);

  const categories = useMemo(
    () => Array.from(new Set(publishedCourses.map((c) => c.category))),
    [publishedCourses],
  );

  const filteredCourses = useMemo(() => {
    return publishedCourses.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      const pct = myEnrollments.find((e) => e.courseId === c.id)?.progressPercent || 0;
      if (courseFilter === 'mandatory') return Boolean(c.isMandatory);
      if (courseFilter === 'elective') return !c.isMandatory;
      if (courseFilter === 'done') return pct >= 100;
      if (courseFilter === 'undone') return pct < 100;
      return true;
    });
  }, [publishedCourses, myEnrollments, courseFilter, categoryFilter]);

  const copyCertCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`已复制核验码 ${code}`, 'success');
    } catch {
      notify('复制失败，请手动选中复制', 'info');
    }
  };

  const navItems: { id: StudentTab; label: string; shortLabel: string; icon: typeof BookOpen }[] = [
    { id: 'courses', label: '首页课程', shortLabel: '课程', icon: BookOpen },
    { id: 'growth', label: '成长地图', shortLabel: '成长', icon: Compass },
    { id: 'exam', label: '考试中心', shortLabel: '考试', icon: ClipboardList },
    { id: 'tasks', label: '培训任务', shortLabel: '任务', icon: CheckCircle2 },
    { id: 'kb', label: '知识库', shortLabel: '知识', icon: FolderOpen },
    { id: 'profile', label: '个人中心', shortLabel: '我的', icon: UserRound },
  ];

  const handleOpenExam = (examId: string) => {
    const found = exams.find((e) => e.id === examId && e.visibility === 'published');
    if (!found) {
      notify('该考试已下架或暂未发布', 'info');
      return;
    }
    setPendingExamId(examId);
    setTab('exam');
  };

  const handleOpenCourse = (courseId: string) => {
    const found = publishedCourses.find((c) => c.id === courseId);
    if (!found) {
      notify('该课程已下架或暂未发布', 'info');
      return;
    }
    setSelectedCourse(found);
    setTab('courses');
  };

  const filterTabs: { id: CourseFilter; label: string }[] = [
    { id: 'all', label: '全部' },
    { id: 'mandatory', label: '必修课' },
    { id: 'elective', label: '选修课' },
    { id: 'done', label: '已学完' },
    { id: 'undone', label: '未学完' },
  ];

  const portalInner = (
    <div
      className={
        showPhoneShell
          ? 'relative flex flex-col h-[calc(100vh-116px)] max-h-[820px] min-h-[640px] bg-[#f5f7fb] overflow-hidden'
          : `min-h-screen bg-[#f5f7fb] flex flex-col ${isMobile ? 'pb-16' : 'pb-8'}`
      }
    >
      {/* Top Bar */}
      <header className={`${showPhoneShell ? 'shrink-0' : 'sticky top-0'} z-30 bg-white border-b border-slate-200/80 no-print`}>
        {isMobile ? (
          <div className="px-4 h-14 flex items-center justify-between gap-2">
            <button type="button" onClick={() => setView('portal')} className="shrink-0">
              <BrandMark size="sm" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-rose-400 text-white text-[11px] font-semibold grid place-items-center shrink-0">
                {(profile?.displayName || user?.displayName || '学').slice(0, 1)}
              </span>
              <span className="text-xs font-medium text-slate-700 truncate max-w-[110px]">
                {profile?.displayName || user?.displayName || '学员'}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 h-16 flex items-center justify-between gap-6">
            <button type="button" onClick={() => setView('portal')}>
              <BrandMark size="sm" />
            </button>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    if (item.id !== 'courses') setSelectedCourse(null);
                  }}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    tab === item.id
                      ? 'text-blue-600 border-blue-600'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'tasks' && unreadReminderCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono grid place-items-center tabular-nums">
                      {unreadReminderCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden lg:inline-block px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                {profile?.departmentName || '综合管理部'}
              </span>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="inline-flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-rose-400 text-white text-xs font-semibold grid place-items-center shrink-0">
                  {(profile?.displayName || user?.displayName || '学').slice(0, 1)}
                </span>
                <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                  {profile?.employeeId || profile?.displayName || '学员'}
                </span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Desktop Secondary Corporate Employee Identity Bar */}
      {!isMobile && (
        <div className="bg-white/85 border-b border-slate-200/60 no-print">
          <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-slate-800">
                {profile?.displayName || user?.displayName || '学员'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{profile?.employeeId || '1003044'}</span>
              <span aria-hidden="true">·</span>
              <span>{profile?.departmentName || '综合管理部'}</span>
            </div>
            <span className="font-medium text-blue-600 tabular-nums whitespace-nowrap">
              年度累计 {courseStats.credits} 学分
            </span>
          </div>
        </div>
      )}

      <main
        className={
          showPhoneShell
            ? 'flex-1 overflow-y-auto px-4 py-4 no-scrollbar'
            : `flex-1 w-full max-w-[1760px] mx-auto ${isMobile ? 'px-4 py-4' : 'px-4 sm:px-6 lg:px-10 xl:px-12 py-7'}`
        }
      >
        {loadingData ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
              <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            </div>
          </div>
        ) : tab === 'courses' ? (
          selectedCourse ? (
            <CoursePlayer
              course={selectedCourse}
              onBack={() => setSelectedCourse(null)}
              mobile={isMobile}
            />
          ) : (
            <div className={isMobile ? 'space-y-4' : 'space-y-7'}>
              {/* Mobile Compact Employee Card */}
              {profile && isMobile && (
                <section className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-white/20 text-white text-sm font-bold grid place-items-center shrink-0">
                        {(profile.displayName || '学').slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">
                          {profile.displayName}
                          <span className="ml-1.5 text-[11px] font-mono font-normal text-blue-100">
                            {profile.employeeId}
                          </span>
                        </p>
                        <p className="text-[11px] text-blue-100 truncate">
                          {profile.departmentName}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('growth')}
                      className="px-2.5 py-1 text-[11px] font-medium bg-white/20 hover:bg-white/30 rounded-lg whitespace-nowrap shrink-0"
                    >
                      成长地图
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-center tabular-nums">
                    <div>
                      <p className="text-base font-bold font-mono">{courseStats.credits}</p>
                      <p className="text-[10px] text-blue-100">年度学分</p>
                    </div>
                    <div>
                      <p className="text-base font-bold font-mono">{courseStats.totalMinutes}m</p>
                      <p className="text-[10px] text-blue-100">累计时长</p>
                    </div>
                    <div>
                      <p className="text-base font-bold font-mono">{myCerts.length}</p>
                      <p className="text-[10px] text-blue-100">已获证书</p>
                    </div>
                  </div>
                </section>
              )}

              {/* Top Dual Feature Stat Cards */}
              {isMobile ? (
                <section className="grid grid-cols-2 gap-3">
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 grid place-items-center shrink-0">
                        <PlayCircle className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-xs font-bold text-slate-900">必修课</span>
                    </div>
                    <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                      {courseStats.mandatoryDone}
                      <span className="text-xs font-normal text-slate-400"> / {courseStats.mandatoryTotal}</span>
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-400 grid place-items-center shrink-0">
                        <Clock className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-xs font-bold text-slate-900">选修课</span>
                    </div>
                    <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                      {courseStats.electiveDone}
                      <span className="text-xs font-normal text-slate-400"> / {courseStats.electiveTotal}</span>
                    </p>
                  </div>
                </section>
              ) : (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-3.5 mb-4">
                      <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 grid place-items-center shrink-0">
                        <PlayCircle className="w-6 h-6 text-white" />
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">课程详细</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-slate-600 tabular-nums">
                      <p>
                        必修课：已学完课程{' '}
                        <span className="font-bold text-slate-900 text-base">{courseStats.mandatoryDone}</span>{' '}
                        / {courseStats.mandatoryTotal}
                      </p>
                      <p>
                        选修课：已学完课程{' '}
                        <span className="font-bold text-slate-900 text-base">{courseStats.electiveDone}</span>{' '}
                        / {courseStats.electiveTotal}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-3.5 mb-4">
                      <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-400 to-rose-400 grid place-items-center shrink-0">
                        <Clock className="w-6 h-6 text-white" />
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">学习时长</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-10 gap-y-2 text-sm text-slate-600 tabular-nums">
                      <p>
                        累计：{' '}
                        <span className="font-bold text-slate-900 text-base">{courseStats.totalMinutes}</span>{' '}
                        分钟
                      </p>
                      <p>
                        学分：{' '}
                        <span className="font-bold text-blue-600 text-base">{courseStats.credits}</span>{' '}
                        分
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Filter Bar with Curved Coral Indicator + Category Dropdown */}
              <section className={isMobile ? 'space-y-3.5' : 'space-y-5'}>
                <div
                  className={
                    isMobile
                      ? 'flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2'
                      : 'flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-3'
                  }
                >
                  <div
                    className={
                      isMobile
                        ? 'flex items-center gap-4 overflow-x-auto no-scrollbar flex-1 min-w-0'
                        : 'flex flex-wrap items-center gap-6'
                    }
                  >
                    {filterTabs.map((ft) => {
                      const active = courseFilter === ft.id;
                      return (
                        <button
                          key={ft.id}
                          type="button"
                          onClick={() => setCourseFilter(ft.id)}
                          className={`relative pb-2 ${isMobile ? 'text-xs' : 'text-sm'} font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {ft.label}
                          {active && (
                            <svg
                              className="absolute left-1/2 -translate-x-1/2 bottom-0 w-6 h-2 text-rose-500"
                              viewBox="0 0 28 8"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M2 2C7 7 21 7 26 2"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="shrink-0">
                    <select
                      aria-label="筛选课程分类"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">全部分类</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Course Card Grid */}
                {filteredCourses.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm font-medium text-slate-700">当前筛选条件下暂无课程</p>
                  </div>
                ) : (
                  <div
                    className={
                      isMobile
                        ? 'space-y-3'
                        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
                    }
                  >
                    {filteredCourses.map((course) => {
                      const en = myEnrollments.find((e) => e.courseId === course.id);
                      const pct = en?.progressPercent || 0;
                      const isMandatory = Boolean(course.isMandatory);

                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => setSelectedCourse(course)}
                          className={`group w-full text-left bg-white border border-slate-200/80 hover:border-blue-400 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.025)] flex flex-col transition-all ${
                            isMobile ? 'p-3.5 gap-3' : 'p-4 gap-4'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`${
                                isMobile ? 'w-28 h-20' : 'w-32 h-24'
                              } rounded-xl overflow-hidden bg-slate-100 shrink-0`}
                            >
                              <SafeImage
                                src={course.coverUrl}
                                alt={course.title}
                                fallbackTitle={course.title}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                                {course.title}
                              </h3>
                              <p className="text-xs text-slate-500 truncate">
                                {course.sourcePlatform || course.category}
                              </p>
                              <p className="text-xs font-medium text-amber-600">
                                {isMandatory ? '必修课' : '选修课'}
                                <span className="text-slate-400 font-normal">
                                  {' '}
                                  · {course.lessons.length} 课时
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  pct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {pct >= 100 ? '已学完' : pct > 0 ? `进度 ${pct}%` : '未学习'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )
        ) : tab === 'growth' ? (
          <GrowthCenter
            onOpenCourse={handleOpenCourse}
            onOpenExam={handleOpenExam}
            mobile={isMobile}
          />
        ) : tab === 'exam' ? (
          <ExamCenter
            initialExamId={pendingExamId}
            onClearInitialExam={() => setPendingExamId(null)}
            mobile={isMobile}
          />
        ) : tab === 'tasks' ? (
          <section className={isMobile ? 'space-y-4' : 'space-y-5'}>
            <div>
              <h1 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold text-slate-900`}>培训任务</h1>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                按要求完成必修与选修学习计划，直达关联课程与考试，并实时签收督学提醒
              </p>
            </div>

            {/* Live Supervision Reminder Inbox */}
            {myReminders.length > 0 && (
              <div className={`bg-white border border-slate-200 rounded-2xl ${isMobile ? 'p-4 space-y-3' : 'p-5 space-y-3'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BellRing className="w-4 h-4 text-rose-500 shrink-0" />
                    <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">站内督学提醒</h2>
                    {unreadReminderCount > 0 && (
                      <span className="text-xs font-medium text-rose-600 tabular-nums whitespace-nowrap">
                        {unreadReminderCount} 条待响应
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">完成任务后自动核销</span>
                </div>

                <div className="space-y-2.5">
                  {myReminders.map((rem) => {
                    const linkedTask = trainingTasks.find((t) => t.id === rem.taskId);
                    const statusLabel =
                      rem.status === 'completed'
                        ? '已完成核销'
                        : rem.status === 'acknowledged'
                          ? '已签收'
                          : '待响应';
                    const statusClass =
                      rem.status === 'completed'
                        ? 'text-emerald-700 font-medium'
                        : rem.status === 'acknowledged'
                          ? 'text-blue-600 font-medium'
                          : 'text-rose-600 font-semibold';

                    const hasBothAckActions =
                      rem.status === 'acknowledged' &&
                      Boolean(linkedTask?.linkedCourseId) &&
                      Boolean(linkedTask?.linkedExamId);

                    return (
                      <div
                        key={rem.id}
                        className={`rounded-xl border border-slate-200/80 bg-slate-50/50 ${
                          isMobile
                            ? 'p-3.5 flex flex-col gap-3'
                            : 'p-4 flex flex-col md:flex-row md:items-center justify-between gap-3'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                            <span className={`${statusClass} whitespace-nowrap`}>{statusLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="whitespace-nowrap">{rem.channel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums whitespace-nowrap">{rem.sentAtLabel}</span>
                          </div>
                          <p className="text-sm font-semibold text-slate-900 leading-snug">{rem.taskTitle}</p>
                          <p className="text-xs text-slate-600 leading-relaxed">{rem.message}</p>
                        </div>

                        {(rem.status === 'sent' ||
                          (rem.status === 'acknowledged' &&
                            (linkedTask?.linkedCourseId || linkedTask?.linkedExamId))) && (
                          <div
                            className={
                              isMobile
                                ? `${hasBothAckActions ? 'grid grid-cols-2' : 'flex'} gap-2 pt-2.5 border-t border-slate-200/70`
                                : 'flex flex-wrap items-center gap-2 shrink-0'
                            }
                          >
                            {rem.status === 'sent' && (
                              <button
                                type="button"
                                onClick={() => {
                                  acknowledgeReminder(rem.id);
                                  if (linkedTask?.linkedCourseId) {
                                    handleOpenCourse(linkedTask.linkedCourseId);
                                  } else if (linkedTask?.linkedExamId) {
                                    handleOpenExam(linkedTask.linkedExamId);
                                  }
                                }}
                                className={`${
                                  isMobile ? 'w-full py-2.5' : 'px-3.5 py-2'
                                } text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap text-center`}
                              >
                                收到并去完成
                              </button>
                            )}
                            {rem.status === 'acknowledged' && linkedTask?.linkedCourseId && (
                              <button
                                type="button"
                                onClick={() => handleOpenCourse(linkedTask.linkedCourseId)}
                                className={`${
                                  isMobile ? 'w-full py-2' : 'px-3 py-1.5'
                                } text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 rounded-lg whitespace-nowrap text-center`}
                              >
                                继续学课程
                              </button>
                            )}
                            {rem.status === 'acknowledged' && linkedTask?.linkedExamId && (
                              <button
                                type="button"
                                onClick={() => handleOpenExam(linkedTask.linkedExamId)}
                                className={`${
                                  isMobile ? 'w-full py-2' : 'px-3 py-1.5'
                                } text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap text-center`}
                              >
                                去参加考试
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {publishedTasks.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                暂无已指派的培训任务
              </div>
            ) : (
              <div className={isMobile ? 'space-y-3' : 'space-y-4'}>
                {publishedTasks.map((task) => {
                  const enroll = myEnrollments.find((e) => e.courseId === task.linkedCourseId);
                  const hasBoth = Boolean(task.linkedCourseId) && Boolean(task.linkedExamId);
                  return (
                    <div
                      key={task.id}
                      className={`bg-white border border-slate-200 rounded-2xl ${
                        isMobile
                          ? 'p-4 flex flex-col gap-3'
                          : 'p-6 flex flex-col md:flex-row md:items-center justify-between gap-4'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                          <span className={task.mandatory ? 'text-blue-600 font-medium whitespace-nowrap' : 'whitespace-nowrap'}>
                            {task.mandatory ? '必修任务' : '选修计划'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">{task.targetDeptName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                            <Clock className="w-3 h-3" />
                            截止 {task.deadline}
                          </span>
                        </div>
                        <h3 className={`${isMobile ? 'text-sm' : 'text-base'} font-semibold text-slate-900 leading-snug`}>
                          {task.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>
                        {enroll && (
                          <div className="pt-1 flex items-center gap-2.5">
                            <div className="flex-1 max-w-[180px] h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${enroll.progressPercent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                                style={{ width: `${enroll.progressPercent}%` }}
                              />
                            </div>
                            <span className="text-[11px] text-emerald-700 font-medium tabular-nums whitespace-nowrap">
                              进度 {enroll.progressPercent}%
                            </span>
                          </div>
                        )}
                      </div>
                      {(task.linkedCourseId || task.linkedExamId) && (
                        <div
                          className={
                            isMobile
                              ? `${hasBoth ? 'grid grid-cols-2' : 'flex'} gap-2 pt-2.5 border-t border-slate-100`
                              : 'flex flex-wrap items-center gap-2.5 shrink-0'
                          }
                        >
                          {task.linkedCourseId && (
                            <button
                              type="button"
                              onClick={() => handleOpenCourse(task.linkedCourseId)}
                              className={`${
                                isMobile ? 'w-full py-2' : 'px-4 py-2'
                              } text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap text-center`}
                            >
                              去学课程
                            </button>
                          )}
                          {task.linkedExamId && (
                            <button
                              type="button"
                              onClick={() => handleOpenExam(task.linkedExamId)}
                              className={`${
                                isMobile ? 'w-full py-2' : 'px-4 py-2'
                              } text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap text-center`}
                            >
                              去参加考试
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : tab === 'kb' ? (
          <section className={isMobile ? 'space-y-4' : 'space-y-5'}>
            <div
              className={
                isMobile
                  ? 'space-y-3'
                  : 'flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              }
            >
              <div>
                <h1 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold text-slate-900`}>知识库</h1>
                <p className="text-xs text-slate-500 mt-1">
                  汇聚学习素材、SOP 标准文档与实操教学视频
                </p>
              </div>
              <div
                className={`p-1 bg-slate-200/70 rounded-xl ${
                  isMobile ? 'w-full grid grid-cols-4 gap-1' : 'flex items-center gap-1 w-fit'
                }`}
              >
                {(['all', 'material', 'kb', 'video'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setKbFilter(key)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap text-center ${
                      kbFilter === key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {key === 'all' ? '全部' : key === 'material' && isMobile ? '素材' : key === 'video' && isMobile ? '视频' : KNOWLEDGE_TYPE_LABELS[key]}
                  </button>
                ))}
              </div>
            </div>

            {filteredKb.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                当前分类暂无内容
              </div>
            ) : (
              <div className={isMobile ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'}>
                {filteredKb.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveKb(item)}
                    className={`group w-full text-left bg-white border border-slate-200 hover:border-blue-500 rounded-2xl overflow-hidden transition-all ${
                      isMobile ? 'flex items-start gap-3 p-3' : 'flex flex-col'
                    }`}
                  >
                    <div
                      className={`${
                        isMobile ? 'w-28 h-20 rounded-xl shrink-0' : 'aspect-[16/9]'
                      } bg-slate-100 relative overflow-hidden`}
                    >
                      <SafeImage
                        src={item.coverUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      {item.type === 'video' && (
                        <span className="absolute inset-0 bg-slate-950/25 grid place-items-center">
                          <PlayCircle className={`${isMobile ? 'w-7 h-7' : 'w-10 h-10'} text-white drop-shadow`} />
                        </span>
                      )}
                    </div>
                    <div className={isMobile ? 'min-w-0 flex-1 space-y-1' : 'p-5 flex-1 flex flex-col'}>
                      <p className="text-[11px] text-slate-500 truncate">
                        {KNOWLEDGE_TYPE_LABELS[item.type]} · {item.durationLabel}
                      </p>
                      <h3 className={`${isMobile ? 'text-xs' : 'text-sm'} font-semibold text-slate-900 leading-snug line-clamp-2`}>
                        {item.title}
                      </h3>
                      <p className={`${isMobile ? 'text-[11px] line-clamp-1' : 'text-xs line-clamp-2 mt-1.5'} text-slate-500 flex-1`}>
                        {item.summary}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          /* 个人中心 (replaces standalone 我的证书 tab) */
          <section className={isMobile ? 'space-y-4' : 'space-y-6'}>
            {/* Identity Header Card */}
            <div className={`bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 text-white rounded-2xl ${isMobile ? 'p-4 space-y-4' : 'p-7 space-y-6'}`}>
              <div className={isMobile ? 'flex items-center gap-3.5' : 'flex flex-wrap items-center justify-between gap-4'}>
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className={`${isMobile ? 'w-12 h-12 text-base' : 'w-16 h-16 text-xl'} rounded-2xl bg-white/15 border border-white/20 text-white font-bold grid place-items-center shrink-0`}>
                    {(profile?.displayName || '学').slice(0, 1)}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className={`${isMobile ? 'text-base' : 'text-xl'} font-bold truncate`}>
                        {profile?.displayName || '学员'}
                      </h1>
                      <span className="text-[11px] font-mono text-blue-200 tabular-nums">
                        {profile?.employeeId || '1003044'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 truncate">
                      {profile?.departmentName || '综合管理部'}
                      {profile?.position ? ` · ${profile.position}` : ''}
                      {profile?.level ? ` (${profile.level})` : ''}
                    </p>
                    <p className="text-[11px] text-blue-200/90">
                      {ROLE_TRACK_LABELS[activeLearner?.track || 'general']} · {profile?.tenureLabel || '在职员工'}
                    </p>
                  </div>
                </div>

                {!isMobile && (
                  <button
                    type="button"
                    onClick={() => setTab('growth')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg border border-white/20 whitespace-nowrap"
                  >
                    <Compass className="w-4 h-4" />
                    查看成长地图与胜任力
                  </button>
                )}
              </div>

              {profile?.skills && profile.skills.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">能力标签：</span>
                  {profile.skills.map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] text-blue-100 bg-white/10 border border-white/15 rounded-md px-2 py-0.5"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              )}

              {/* 4 Asset Stats */}
              <div className={isMobile ? 'grid grid-cols-2 gap-2.5 pt-3 border-t border-white/15' : 'grid grid-cols-4 gap-4 pt-5 border-t border-white/15'}>
                <div className="bg-white/10 rounded-xl p-3">
                  <p className="text-[11px] text-slate-300">年度学分</p>
                  <p className="text-xl font-bold font-mono tabular-nums mt-0.5">{courseStats.credits}</p>
                </div>
                <div className="bg-white/10 rounded-xl p-3">
                  <p className="text-[11px] text-slate-300">累计时长</p>
                  <p className="text-xl font-bold font-mono tabular-nums mt-0.5">
                    {courseStats.totalMinutes}
                    <span className="text-xs font-normal text-slate-300 ml-0.5">m</span>
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-3">
                  <p className="text-[11px] text-slate-300">已完课程</p>
                  <p className="text-xl font-bold font-mono tabular-nums mt-0.5">
                    {courseStats.mandatoryDone + courseStats.electiveDone}
                    <span className="text-xs font-normal text-slate-300 ml-0.5">
                      /{courseStats.mandatoryTotal + courseStats.electiveTotal}
                    </span>
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-3">
                  <p className="text-[11px] text-slate-300">通过考试</p>
                  <p className="text-xl font-bold font-mono tabular-nums mt-0.5">{myPassedExamCount}</p>
                </div>
              </div>
            </div>

            <div className={isMobile ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
              {/* Left: Recent Courses */}
              <div className={isMobile ? 'space-y-4' : 'lg:col-span-5 space-y-5'}>
                {/* Recent Learning */}
                <div className={`bg-white border border-slate-200 rounded-2xl ${isMobile ? 'p-4' : 'p-5'} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">最近学习</h2>
                    <button
                      type="button"
                      onClick={() => setTab('courses')}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      全部课程
                    </button>
                  </div>
                  {myEnrollments.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">暂无学习记录，快去课程中心开启第一课</p>
                  ) : (
                    <div className="space-y-2.5">
                      {myEnrollments.slice(0, 4).map((en) => (
                        <button
                          key={en.id}
                          type="button"
                          onClick={() => handleOpenCourse(en.courseId)}
                          className="w-full text-left rounded-xl border border-slate-200/80 bg-slate-50/50 hover:border-blue-400 p-3 space-y-2 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900 line-clamp-1">{en.courseTitle}</p>
                            <span className="text-[11px] font-mono text-blue-600 shrink-0 tabular-nums">
                              {en.progressPercent}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${en.progressPercent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                              style={{ width: `${en.progressPercent}%` }}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Internal Electronic Certificates Archive */}
              <div className={isMobile ? 'space-y-3' : 'lg:col-span-7 space-y-3'}>
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">我的认证档案（{myCerts.length}）</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">内部考核通过后自动归档，支持复制编码与打印</p>
                  </div>
                </div>

                {myCerts.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                    <Award className="w-7 h-7 text-slate-300 mx-auto" />
                    <p className="text-xs font-medium text-slate-700">暂未获得认证证书</p>
                    <p className="text-[11px] text-slate-500">通过关联认证考试后将自动出现在此档案中。</p>
                  </div>
                ) : (
                  <div className={isMobile ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
                    {myCerts.map((cert) => (
                      <div
                        key={cert.id}
                        className={`bg-white border border-slate-200 rounded-2xl ${isMobile ? 'p-4' : 'p-5'} flex flex-col justify-between gap-4`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className={cert.status === 'valid' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                              {cert.status === 'valid' ? '有效认证' : '已吊销'}
                            </span>
                            <span className="font-mono text-slate-400 tabular-nums">{cert.issuedDate}</span>
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">{cert.title}</h3>
                          <p className="text-[11px] text-slate-500">
                            成绩 <span className="font-mono text-slate-800 tabular-nums">{cert.score}</span> 分 · {cert.departmentName}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          <p className="text-[11px] font-mono text-slate-600">核验码：{cert.code}</p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => copyCertCode(cert.code)}
                              className="inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              复制
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveCert(cert)}
                              className={`py-1.5 text-xs font-medium rounded-lg text-center ${
                                cert.status === 'valid'
                                  ? 'text-white bg-blue-600 hover:bg-blue-700'
                                  : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {cert.status === 'valid' ? '查看 / 打印' : '查看详情'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Mobile H5 Bottom Navigation (shown in phone shell OR narrow real viewport) */}
      {isMobile && (
        <nav
          className={`${
            showPhoneShell ? 'shrink-0 border-t border-slate-200' : 'fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 safe-area-pb'
          } bg-white grid grid-cols-6 h-16 no-print`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'courses') setSelectedCourse(null);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-blue-600' : 'text-slate-500'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-blue-600" />
                )}
                <Icon className="w-4 h-4" />
                <span>{item.shortLabel}</span>
                {item.id === 'tasks' && unreadReminderCount > 0 && (
                  <span className="absolute top-2 right-3 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Knowledge Detail Modal */}
      {activeKb && (
        <div
          className={`fixed inset-0 z-50 bg-slate-950/45 flex justify-center ${
            isMobile ? 'items-end p-0' : 'items-center p-4'
          }`}
        >
          <div
            className={`bg-white border border-slate-200 w-full overflow-y-auto ${
              isMobile
                ? `${showPhoneShell ? 'max-w-[412px]' : ''} rounded-t-2xl max-h-[88vh]`
                : 'rounded-2xl max-w-2xl max-h-[85vh]'
            }`}
          >
            <div className="sticky top-0 bg-white px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500 truncate">
                {KNOWLEDGE_TYPE_LABELS[activeKb.type]} · {activeKb.category} · {activeKb.durationLabel}
              </p>
              <button
                type="button"
                onClick={() => setActiveKb(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className={`${isMobile ? 'p-4 space-y-4 pb-8' : 'p-6 space-y-5'}`}>
              {activeKb.type === 'video' ? (
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-950">
                  <video
                    src={sanitizeMediaUrl(activeKb.videoUrl || SAMPLE_VIDEO_URL, SAMPLE_VIDEO_URL)}
                    poster={sanitizeMediaUrl(activeKb.coverUrl) || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100">
                  <SafeImage
                    src={sanitizeMediaUrl(activeKb.coverUrl)}
                    alt={activeKb.title}
                    fallbackTitle={activeKb.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div>
                <h2 className={`${isMobile ? 'text-base' : 'text-xl'} font-bold text-slate-900 mb-2 leading-snug`}>
                  {activeKb.title}
                </h2>
                <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-slate-600 mb-4 leading-relaxed`}>
                  {activeKb.summary}
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700 mb-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    内容详情与要点
                  </div>
                  <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-slate-700 leading-relaxed whitespace-pre-line`}>
                    {activeKb.content}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Certificate Preview Modal */}
      {activeCert && (
        <div
          className={`fixed inset-0 z-50 bg-slate-950/50 flex justify-center ${
            isMobile ? 'items-end p-0' : 'items-center p-4'
          }`}
        >
          <div
            className={`bg-white w-full space-y-4 ${
              isMobile
                ? `${showPhoneShell ? 'max-w-[412px]' : ''} rounded-t-2xl p-4 pb-6`
                : 'rounded-2xl max-w-2xl p-6 sm:p-8 space-y-6'
            }`}
          >
            <div
              className={`print-only-cert border rounded-xl text-center relative overflow-hidden ${
                activeCert.status === 'revoked'
                  ? 'border-red-300 bg-red-50/30'
                  : 'border-slate-300 bg-gradient-to-b from-blue-50/40 via-white to-white'
              } ${isMobile ? 'p-5' : 'p-8 sm:p-10'}`}
            >
              {activeCert.status === 'revoked' && (
                <div className="mb-4 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 inline-block">
                  已吊销（无效凭证，不可作为认证打印）
                </div>
              )}
              <div className="flex justify-center mb-3">
                <BrandMark size={isMobile ? 'sm' : 'md'} />
              </div>
              <p className="text-[11px] tracking-widest text-slate-500 mb-2">恒翼能（翼声）培训认证中心</p>
              <h2 className={`${isMobile ? 'text-lg mb-4' : 'text-2xl mb-6'} font-bold text-slate-900 leading-snug`}>
                {activeCert.title}
              </h2>
              <p className="text-xs text-slate-700 mb-1">兹证明</p>
              <p className={`${isMobile ? 'text-lg' : 'text-xl'} font-semibold text-blue-700 mb-2`}>
                {activeCert.userName}
              </p>
              <p className="text-xs text-slate-600 mb-5">
                工号 {activeCert.employeeId} · {activeCert.departmentName} · 成绩{' '}
                <span className="font-mono font-semibold tabular-nums">{activeCert.score}</span> 分
              </p>
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-mono tabular-nums">签发：{activeCert.issuedDate}</span>
                <span className="font-mono tabular-nums">核验码：{activeCert.code}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 no-print">
              <button
                type="button"
                onClick={() => setActiveCert(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                关闭
              </button>
              <button
                type="button"
                disabled={activeCert.status === 'revoked'}
                onClick={() => {
                  if (activeCert.status === 'valid') window.print();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                <Printer className="w-3.5 h-3.5" />
                {activeCert.status === 'revoked' ? '已吊销，禁止打印' : '打印 / 另存 PDF'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (showPhoneShell) {
    return (
      <div className="min-h-screen bg-slate-200/75 flex flex-col items-center px-4 py-4">
        {/* Minimal header outside the phone frame */}
        <div className="w-full max-w-[412px] mb-3 px-1 flex items-center justify-between gap-3 no-print">
          <button type="button" onClick={() => setView('portal')} className="shrink-0">
            <BrandMark size="sm" />
          </button>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            学员端 · 手机 H5 视图
          </span>
        </div>

        {/* Sleek Smartphone Shell */}
        <div className="w-[412px] max-w-full rounded-[38px] bg-slate-900 p-2.5 shadow-[0_24px_60px_rgba(15,23,42,0.22)] border border-slate-700/80">
          <div className="rounded-[30px] overflow-hidden bg-[#f5f7fb] flex flex-col">
            {/* Subtle Phone Status Bar */}
            <div className="h-7 bg-white px-5 flex items-center justify-between text-[11px] font-semibold text-slate-800 shrink-0 select-none">
              <span className="tabular-nums">09:41</span>
              <span className="w-20 h-4 rounded-full bg-slate-900" aria-hidden="true" />
              <span className="text-[10px] tracking-tight text-slate-500">5G</span>
            </div>
            {portalInner}
            {/* Subtle Home Indicator Bar */}
            <div className="h-4 bg-white flex items-center justify-center shrink-0">
              <span className="w-28 h-1 rounded-full bg-slate-300" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return portalInner;
}

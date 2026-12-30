import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Building2,
  ClipboardCheck,
  Compass,
  Download,
  FileCheck2,
  FolderOpen,
  LayoutDashboard,
  Menu,
  PlaySquare,
  PlusSquare,
  Send,
  Settings,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { escapeCsvCell } from '../../lib/security';
import { BrandMark } from '../BrandMark';
import {
  PeopleAdminPanel,
  ProgressAdminPanel,
} from './DepartmentsLearnersAdmin';
import { CoursesManagerPanel } from './OrgCoursesManager';
import { ExamsManagerPanel, GradingPanel, TasksKbCertsPanel } from './ExamOpsManager';
import { CompetencyAdminPanel, LearningPathsAdminPanel } from './GrowthPathsAdmin';
import { DingTalkPushAdminPanel } from './DingTalkPushAdmin';
import { SupervisionAdminPanel } from './SupervisionAdmin';

type AdminSection =
  | 'overview'
  | 'people'
  | 'progress'
  | 'courses'
  | 'paths'
  | 'competency'
  | 'supervision'
  | 'dingtalk'
  | 'exams'
  | 'grading'
  | 'tasks'
  | 'kb'
  | 'certs'
  | 'settings';

export function AdminConsole() {
  const {
    user,
    profile,
    setView,
    departments,
    learners,
    courses,
    enrollments,
    questions,
    exams,
    submissions,
    knowledgeItems,
    certificates,
    reminders,
    systemConfig,
    saveSystemConfig,
    notify,
  } = useApp();

  const [section, setSection] = useState<AdminSection>('overview');
  const [peopleTab, setPeopleTab] = useState<'learners' | 'depts'>('learners');
  const [sharedDeptFilter, setSharedDeptFilter] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Settings form state
  const [antiCheat, setAntiCheat] = useState(systemConfig?.antiCheatEnabled ?? true);
  const [autoCert, setAutoCert] = useState(systemConfig?.autoCertOnPass ?? true);
  const [defaultPass, setDefaultPass] = useState(String(systemConfig?.defaultPassScore ?? 60));

  useEffect(() => {
    if (!systemConfig) return;
    setAntiCheat(systemConfig.antiCheatEnabled);
    setAutoCert(systemConfig.autoCertOnPass);
    setDefaultPass(String(systemConfig.defaultPassScore));
  }, [systemConfig]);

  const pendingGradeCount = useMemo(
    () => submissions.filter((s) => s.status === 'pending_grade').length,
    [submissions],
  );
  const pendingReminderCount = useMemo(
    () => reminders.filter((r) => r.status === 'sent').length,
    [reminders],
  );

  const uniqueCategories = useMemo(
    () => new Set(courses.map((c) => c.category)).size,
    [courses],
  );

  const activeLearnerCount = useMemo(() => {
    const uidSet = new Set(enrollments.map((e) => e.userId));
    return uidSet.size;
  }, [enrollments]);

  // Resource donut statistics matching Prototype 2 (image_d985f43e.png)
  const resourceStats = useMemo(() => {
    const videoLessons = courses.reduce(
      (sum, c) => sum + c.lessons.filter((l) => l.type === 'video').length,
      0,
    );
    const kbVideos = knowledgeItems.filter((k) => k.type === 'video').length;
    const videoCount = videoLessons + kbVideos;

    const imageCount = courses.length + knowledgeItems.filter((k) => Boolean(k.coverUrl)).length;

    const docLessons = courses.reduce(
      (sum, c) => sum + c.lessons.filter((l) => l.type === 'document').length,
      0,
    );
    const kbDocs = knowledgeItems.filter((k) => k.type !== 'video').length;
    const docCount = docLessons + kbDocs;

    const total = videoCount + imageCount + docCount;
    return {
      total,
      data: [
        { name: '视频数', value: videoCount, color: '#fb7185' },
        { name: '图片数', value: imageCount, color: '#f59e0b' },
        { name: '课件数', value: docCount, color: '#10b981' },
      ],
    };
  }, [courses, knowledgeItems]);

  // 10-slot leaderboard matching Prototype 2 (two columns: 1-5 left, 6-10 right)
  const leaderboard = useMemo(() => {
    const entries = [...learners]
      .map((l) => ({
        name: l.name,
        dept: `${l.departmentName} · ${l.position}`,
        mins: l.studyMinutes ?? 0,
        credits: l.credits ?? 0,
      }))
      .sort((a, b) => b.mins - a.mins)
      .slice(0, 10);

    return Array.from({ length: 10 }, (_, idx) => ({
      rank: idx + 1,
      entry: entries[idx] || null,
    }));
  }, [learners]);

  const deptChartData = useMemo(
    () =>
      departments.map((d) => ({
        name: d.name.length > 6 ? `${d.name.slice(0, 6)}…` : d.name,
        人数: d.memberCount,
      })),
    [departments],
  );

  const menuGroups: { title: string; items: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] }[] = [
    {
      title: '基础管理',
      items: [
        { id: 'overview', label: '首页概览', icon: LayoutDashboard },
        { id: 'people', label: '人员管理', icon: Users },
        { id: 'progress', label: '学习进度', icon: TrendingUp },
        { id: 'courses', label: '线上课程', icon: BookOpen },
      ],
    },
    {
      title: '2.0 运营与成长',
      items: [
        { id: 'paths', label: '学习路径', icon: Compass },
        { id: 'competency', label: '岗位胜任力', icon: Target },
        { id: 'supervision', label: '督学催学', icon: BellRing },
        { id: 'dingtalk', label: '钉钉推送', icon: Send },
      ],
    },
    {
      title: '考试与教务中心',
      items: [
        { id: 'exams', label: '试卷与题库', icon: ClipboardCheck },
        { id: 'grading', label: '阅卷评分', icon: FileCheck2 },
        { id: 'tasks', label: '培训任务', icon: BarChart3 },
        { id: 'kb', label: '知识库与视频', icon: FolderOpen },
        { id: 'certs', label: '证书管理', icon: Award },
      ],
    },
    {
      title: '系统',
      items: [{ id: 'settings', label: '系统配置', icon: Settings }],
    },
  ];

  const sectionLabel =
    menuGroups.flatMap((g) => g.items).find((i) => i.id === section)?.label || '首页概览';

  const exportCsv = () => {
    const header = '部门名称,部门编码,负责人,编制人数\n';
    const rows = departments
      .map((d) =>
        [
          escapeCsvCell(d.name),
          escapeCsvCell(d.code),
          escapeCsvCell(d.leadName),
          escapeCsvCell(d.memberCount),
        ].join(','),
      )
      .join('\n');
    const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-部门培训台账.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('已导出 CSV 报表', 'success');
  };

  const saveSettings = (e: FormEvent) => {
    e.preventDefault();
    saveSystemConfig({
      antiCheatEnabled: antiCheat,
      autoCertOnPass: autoCert,
      defaultPassScore: Math.max(0, Math.min(100, Number(defaultPass) || 60)),
    });
  };

  const rankBadgeClass = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950';
    if (rank === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900';
    if (rank === 3) return 'bg-gradient-to-br from-orange-200 to-amber-700 text-white';
    return 'bg-slate-100 text-slate-500';
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] flex">
      {/* Desktop Sidebar matching Prototype 2 */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col bg-white border-r border-slate-200/80">
        <div className="h-16 px-5 border-b border-slate-100 flex items-center">
          <button type="button" onClick={() => setView('portal')}>
            <BrandMark size="sm" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
          {menuGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 text-[11px] font-medium text-slate-400 mb-1.5">{group.title}</p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                          active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.id === 'grading' && pendingGradeCount > 0 && (
                          <span
                            className={`text-xs font-mono tabular-nums ${
                              active ? 'text-blue-100' : 'text-amber-700'
                            }`}
                          >
                            {pendingGradeCount}
                          </span>
                        )}
                        {item.id === 'supervision' && pendingReminderCount > 0 && (
                          <span
                            className={`text-xs font-mono tabular-nums ${
                              active ? 'text-blue-100' : 'text-rose-600'
                            }`}
                          >
                            {pendingReminderCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setView('portal')}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            返回统一入口
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/40 flex">
          <div className="w-64 bg-white h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <BrandMark size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4">
              {menuGroups.map((g) => (
                <div key={g.title}>
                  <p className="px-2 text-[11px] text-slate-400 mb-1">{g.title}</p>
                  {g.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                        section === item.id ? 'bg-blue-600 text-white' : 'text-slate-700'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden shrink-0">
              <BrandMark size="sm" showText={false} />
            </span>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">后台管理</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{sectionLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 grid place-items-center text-xs font-semibold shrink-0">
              {(profile?.displayName || user?.displayName || 'A').slice(0, 1)}
            </span>
            <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
              {profile?.displayName || user?.displayName || 'admin'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 xl:px-8 w-full min-w-0">
          {section === 'overview' && (
            <div className="space-y-5">
              {/* Standardized Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">首页概览</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    实时掌握学员学习活跃度、课程资源与组织培训待办概况
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出部门台账 CSV
                </button>
              </div>

              {/* Row 1: Dual 3-metric Summary Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-3">今日学习学员</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                        {activeLearnerCount}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        较昨日 <span className="text-blue-600">▲{activeLearnerCount}</span>
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-3">总学员数</p>
                    <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {learners.length}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-3">线上课数</p>
                    <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {courses.length}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-3">部门数</p>
                    <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {departments.length}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-3">分类数</p>
                    <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {uniqueCategories}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-3">题库 / 考试</p>
                    <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {questions.length}/{exams.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Quick Actions + Operational Todos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
                  <h3 className="text-base font-bold text-slate-900 mb-5">快捷操作</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSharedDeptFilter('all');
                        setPeopleTab('learners');
                        setSection('people');
                      }}
                      className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-xl bg-amber-500 text-white grid place-items-center">
                        <UserPlus className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 whitespace-nowrap">添加学员</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('kb')}
                      className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-xl bg-blue-600 text-white grid place-items-center">
                        <PlaySquare className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 whitespace-nowrap">上传视频</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('courses')}
                      className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-xl bg-violet-500 text-white grid place-items-center">
                        <PlusSquare className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 whitespace-nowrap">线上课</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPeopleTab('depts');
                        setSection('people');
                      }}
                      className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-xl bg-emerald-500 text-white grid place-items-center">
                        <Building2 className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 whitespace-nowrap">新建部门</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <h3 className="text-base font-bold text-slate-900">运营待办概况</h3>
                    <span className="text-xs text-slate-400">实时统计</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => setSection('grading')}
                      className="text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200/70 transition-colors"
                    >
                      <p className="text-[11px] text-slate-500 mb-1">待阅试卷</p>
                      <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">{pendingGradeCount}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('supervision')}
                      className="text-left p-3.5 rounded-xl bg-slate-50 hover:bg-rose-50/60 border border-slate-200/70 transition-colors"
                    >
                      <p className="text-[11px] text-slate-500 mb-1">待签收督学</p>
                      <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">{pendingReminderCount}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('courses')}
                      className="text-left p-3.5 rounded-xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/70 transition-colors"
                    >
                      <p className="text-[11px] text-slate-500 mb-1">已上架课程</p>
                      <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                        {courses.filter((c) => c.visibility === 'published').length}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('certs')}
                      className="text-left p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/70 transition-colors"
                    >
                      <p className="text-[11px] text-slate-500 mb-1">认证归档</p>
                      <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">{certificates.length}</p>
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 3: Today's Study Leaderboard (1-10) + Resource Donut Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-base font-bold text-slate-900">今日学习排行</h3>
                    <span className="text-xs text-slate-400">Top 10</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                    {leaderboard.map(({ rank, entry }) => (
                      <div key={rank} className="flex items-center justify-between gap-3 py-1">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full text-xs font-bold grid place-items-center shrink-0 tabular-nums ${rankBadgeClass(
                              rank,
                            )}`}
                          >
                            {rank}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm text-slate-800 truncate">
                              {entry ? entry.name : <span className="text-slate-300">虚位以待</span>}
                            </p>
                            {entry && (
                              <p className="text-[11px] text-slate-400 truncate">{entry.dept}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                          {entry ? `${entry.mins}m` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-bold text-slate-900">资源统计</h3>
                    <span className="text-xs text-slate-400">实时汇总</span>
                  </div>

                  <div className="relative h-56 flex-1">
                    {resourceStats.total === 0 ? (
                      <div className="h-full flex items-center justify-center text-sm text-slate-400">
                        暂无资源数据，请先前往课程中心或知识库添加内容
                      </div>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={resourceStats.data}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={56}
                              outerRadius={84}
                              paddingAngle={2}
                              strokeWidth={2}
                              stroke="#ffffff"
                            >
                              {resourceStats.data.map((slice) => (
                                <Cell key={slice.name} fill={slice.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#0f172a',
                                border: 'none',
                                borderRadius: '8px',
                                color: '#f8fafc',
                                fontSize: '12px',
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                            {resourceStats.total}
                          </span>
                          <span className="text-xs text-slate-500">总资源数</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-6 pt-2 text-xs text-slate-600 tabular-nums">
                    {resourceStats.data.map((slice) => (
                      <span key={slice.name} className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-2 rounded-sm shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span>
                          {slice.name} {slice.value}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 4: Department Distribution Bar Chart + CSV Export */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">部门人员分布统计</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      已发证书 {certificates.length} 张 · 待阅卷 {pendingGradeCount} 份
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    导出 CSV
                  </button>
                </div>
                <div className="h-56">
                  {deptChartData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-slate-400">
                      暂无部门统计数据
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deptChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: 'none',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="人数" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'people' && (
            <PeopleAdminPanel
              activeTab={peopleTab}
              onTabChange={setPeopleTab}
              deptFilter={sharedDeptFilter}
              onDeptFilterChange={setSharedDeptFilter}
              onJumpToProgress={(deptId) => {
                setSharedDeptFilter(deptId);
                setSection('progress');
              }}
            />
          )}
          {section === 'progress' && (
            <ProgressAdminPanel
              deptFilter={sharedDeptFilter}
              onDeptFilterChange={setSharedDeptFilter}
            />
          )}
          {section === 'courses' && <CoursesManagerPanel />}
          {section === 'paths' && <LearningPathsAdminPanel />}
          {section === 'competency' && <CompetencyAdminPanel />}
          {section === 'supervision' && <SupervisionAdminPanel />}
          {section === 'dingtalk' && <DingTalkPushAdminPanel />}
          {section === 'exams' && <ExamsManagerPanel />}
          {section === 'grading' && <GradingPanel />}
          {section === 'tasks' && <TasksKbCertsPanel mode="tasks" />}
          {section === 'kb' && <TasksKbCertsPanel mode="kb" />}
          {section === 'certs' && <TasksKbCertsPanel mode="certs" />}

          {section === 'settings' && (
            <form id="platform-settings-form" onSubmit={saveSettings} className="space-y-5">
              {/* Standardized Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">系统配置</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    控制考试防切屏监控、证书自动签发与默认考核及格线
                  </p>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  保存配置
                </button>
              </div>

              {/* Unified 3-column Summary Strip */}
              <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-5">
                  <p className="text-xs text-slate-500 mb-2">防切屏监控</p>
                  <p className="text-xl font-bold text-slate-900">
                    {antiCheat ? '已开启' : '已关闭'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {antiCheat ? '考试切屏将自动记录提示' : '当前不拦截页面切换'}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500 mb-2">客观卷自动颁证</p>
                  <p className="text-xl font-bold text-slate-900">
                    {autoCert ? '已开启' : '已关闭'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {autoCert ? '达标后自动归档电子证书' : '需管理员手动核发证书'}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500 mb-2">默认及格分</p>
                  <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                    {defaultPass || 60} <span className="text-xs font-sans font-normal text-slate-500">分</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">新建试卷时默认沿用该及格线</p>
                </div>
              </div>

              {/* Main Configuration Card */}
              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">考试与颁证规则</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    修改后立即作用于后续新发起的考试与阅卷归档流程
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  <div className="px-6 py-5 flex items-center justify-between gap-6">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">启用考试防切屏提醒</p>
                      <p className="text-xs text-slate-500 mt-1">
                        学员考试期间切换浏览器标签页或离开答题窗口时，系统记录并提示切屏次数
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={antiCheat}
                      onClick={() => setAntiCheat((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        antiCheat ? 'bg-blue-600' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          antiCheat ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-6 py-5 flex items-center justify-between gap-6">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">客观卷通过自动颁证</p>
                      <p className="text-xs text-slate-500 mt-1">
                        客观题考试成绩达标后自动归档内部电子证书（同一考试不重复发证）
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoCert}
                      onClick={() => setAutoCert((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        autoCert ? 'bg-blue-600' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          autoCert ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-6">
                    <div className="min-w-0">
                      <label htmlFor="default-pass-score" className="block text-sm font-medium text-slate-900">
                        默认及格分
                      </label>
                      <p className="text-xs text-slate-500 mt-1">
                        范围 0–100 分，创建新试卷时自动带入此分数作为默认考核及格线
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        id="default-pass-score"
                        type="number"
                        min={0}
                        max={100}
                        value={defaultPass}
                        onChange={(e) => setDefaultPass(e.target.value)}
                        className="w-28 px-3 py-2 text-sm font-mono text-right bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 tabular-nums"
                      />
                      <span className="text-xs text-slate-500">分</span>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">配置保存在当前浏览器的本地数据空间中</p>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    保存配置
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}

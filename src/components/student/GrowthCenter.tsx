import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  PlayCircle,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { ROLE_TRACK_LABELS, type LearningPath, type LearningPathStage } from '../../types';

interface GrowthCenterProps {
  onOpenCourse: (courseId: string) => void;
  onOpenExam: (examId: string) => void;
  mobile?: boolean;
}

type GrowthSubTab = 'paths' | 'competency';

export function GrowthCenter({ onOpenCourse, onOpenExam, mobile = false }: GrowthCenterProps) {
  const {
    user,
    activeLearner,
    courses,
    enrollments,
    exams,
    submissions,
    learningPaths,
    competencyModels,
    competencyAssessments,
  } = useApp();

  const [subTab, setSubTab] = useState<GrowthSubTab>('paths');

  const learnerTrack = activeLearner?.track || 'general';
  const defaultModelId = useMemo(() => {
    const matched = competencyModels.find((m) => m.track === learnerTrack);
    return matched?.id || competencyModels[0]?.id || '';
  }, [competencyModels, learnerTrack]);

  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const activeModelId =
    selectedModelId && competencyModels.some((m) => m.id === selectedModelId)
      ? selectedModelId
      : defaultModelId;

  const publishedPaths = useMemo(() => {
    const list = learningPaths.filter((p) => p.visibility === 'published');
    return [...list].sort((a, b) => {
      const aMatch = a.track === learnerTrack ? 0 : 1;
      const bMatch = b.track === learnerTrack ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [learningPaths, learnerTrack]);

  const myEnrollments = useMemo(
    () => enrollments.filter((e) => e.userId === user.uid),
    [enrollments, user.uid],
  );
  const mySubmissions = useMemo(
    () => submissions.filter((s) => s.userId === user.uid),
    [submissions, user.uid],
  );

  const getCourseProgress = (courseId: string) =>
    myEnrollments.find((e) => e.courseId === courseId)?.progressPercent || 0;

  const isExamPassed = (examId?: string) =>
    Boolean(examId && mySubmissions.some((s) => s.examId === examId && s.status === 'passed'));

  const isExamPending = (examId?: string) =>
    Boolean(examId && mySubmissions.some((s) => s.examId === examId && s.status === 'pending_grade'));

  const publishedCourses = useMemo(
    () => courses.filter((c) => c.visibility === 'published'),
    [courses],
  );
  const publishedExams = useMemo(
    () => exams.filter((e) => e.visibility === 'published'),
    [exams],
  );

  const getStageMetrics = (stage: LearningPathStage) => {
    const validCourseIds = stage.courseIds.filter((cId) =>
      publishedCourses.some((c) => c.id === cId),
    );
    const validExamId =
      stage.examId && publishedExams.some((e) => e.id === stage.examId) ? stage.examId : undefined;
    const totalItems = validCourseIds.length + (validExamId ? 1 : 0);
    if (totalItems === 0) return { done: 0, total: 0, pct: 0, status: 'todo' as const };

    let sumPct = 0;
    let doneCount = 0;
    for (const cId of validCourseIds) {
      const p = getCourseProgress(cId);
      sumPct += p;
      if (p >= 100) doneCount += 1;
    }
    if (validExamId) {
      if (isExamPassed(validExamId)) {
        sumPct += 100;
        doneCount += 1;
      } else if (isExamPending(validExamId)) {
        sumPct += 50;
      }
    }
    const pct = Math.round(sumPct / totalItems);
    const status =
      pct >= 100 ? ('done' as const) : pct > 0 ? ('active' as const) : ('todo' as const);
    return { done: doneCount, total: totalItems, pct, status };
  };

  const getPathProgress = (path: LearningPath) => {
    if (path.stages.length === 0) return { pct: 0, completedStages: 0 };
    const metrics = path.stages.map(getStageMetrics);
    const pct = Math.round(metrics.reduce((s, m) => s + m.pct, 0) / metrics.length);
    const completedStages = metrics.filter((m) => m.status === 'done').length;
    return { pct, completedStages };
  };

  const activeModel = competencyModels.find((m) => m.id === activeModelId) || null;
  const activeAssessment = useMemo(
    () =>
      activeModel
        ? competencyAssessments.find(
            (a) => a.learnerId === user.uid && a.modelId === activeModel.id,
          ) || null
        : null,
    [competencyAssessments, activeModel, user.uid],
  );

  const radarData = useMemo(() => {
    if (!activeModel) return [];
    return activeModel.dimensions.map((dim) => {
      const current = activeAssessment?.scores[dim.id] ?? 0;
      return {
        dimension: dim.name,
        当前评估分: current,
        岗位目标分: dim.targetScore,
        fullMark: 100,
      };
    });
  }, [activeModel, activeAssessment]);

  const competencyStats = useMemo(() => {
    if (!activeModel || activeModel.dimensions.length === 0) {
      return { avgCurrent: 0, avgTarget: 0, metCount: 0, gapCount: 0 };
    }
    const dims = activeModel.dimensions;
    let sumCurrent = 0;
    let sumTarget = 0;
    let metCount = 0;
    for (const d of dims) {
      const score = activeAssessment?.scores[d.id] ?? 0;
      sumCurrent += score;
      sumTarget += d.targetScore;
      if (score >= d.targetScore) metCount += 1;
    }
    return {
      avgCurrent: Math.round(sumCurrent / dims.length),
      avgTarget: Math.round(sumTarget / dims.length),
      metCount,
      gapCount: dims.length - metCount,
    };
  }, [activeModel, activeAssessment]);

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Toggle */}
      <div className={mobile ? 'space-y-3' : 'flex flex-col sm:flex-row sm:items-center justify-between gap-4'}>
        <div>
          <h1 className={`${mobile ? 'text-lg' : 'text-xl'} font-bold text-slate-900`}>成长地图与胜任力</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            当前序列：{ROLE_TRACK_LABELS[learnerTrack]}
            {activeLearner?.departmentName ? ` · ${activeLearner.departmentName}` : ''}
            {activeLearner?.position ? ` · ${activeLearner.position}` : ''}
          </p>
        </div>

        <div className={`inline-flex items-center p-1 bg-slate-200/70 rounded-xl ${mobile ? 'w-full grid grid-cols-2' : 'w-fit'}`}>
          <button
            type="button"
            onClick={() => setSubTab('paths')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'paths'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            {mobile ? '学习路径' : '学习路径与成长地图'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('competency')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'competency'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            {mobile ? '胜任力画像' : '岗位胜任力画像'}
          </button>
        </div>
      </div>

      {subTab === 'paths' ? (
        publishedPaths.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
            <Compass className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">暂无已发布的学习路径</p>
            <p className="text-xs text-slate-500">请联系管理员在后台“2.0 运营与成长 / 学习路径”中发布培养地图。</p>
          </div>
        ) : (
          <div className="space-y-6">
            {publishedPaths.map((path) => {
              const { pct, completedStages } = getPathProgress(path);
              const isMatched = path.track === learnerTrack;

              return (
                <section
                  key={path.id}
                  className={`bg-white border border-slate-200/80 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.025)] ${
                    mobile ? 'p-4 space-y-4' : 'p-6 space-y-6'
                  }`}
                >
                  {/* Path Summary Header */}
                  <div
                    className={
                      mobile
                        ? 'space-y-3 pb-4 border-b border-slate-100'
                        : 'flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100'
                    }
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className={isMatched ? 'font-semibold text-blue-600' : 'text-slate-600'}>
                          {ROLE_TRACK_LABELS[path.track]}
                          {isMatched ? ' · 本岗推荐' : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{path.targetDeptName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {path.estimatedDays} 天
                        </span>
                      </div>
                      <h2 className={`${mobile ? 'text-base' : 'text-lg'} font-bold text-slate-900`}>{path.title}</h2>
                      <p className="text-xs text-slate-600 leading-relaxed">{path.description}</p>
                    </div>

                    <div className={mobile ? 'space-y-1.5' : 'lg:w-64 shrink-0 space-y-2'}>
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="text-slate-500">
                          通关阶段 {completedStages} / {path.stages.length}
                        </span>
                        <span
                          className={`font-semibold font-mono ${
                            pct >= 100 ? 'text-emerald-600' : 'text-blue-600'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            pct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stepped Stage Roadmap (Vertical on mobile, Grid on desktop) */}
                  <div className={mobile ? 'space-y-3' : 'grid grid-cols-1 lg:grid-cols-3 gap-5'}>
                    {path.stages.map((stage, idx) => {
                      const sm = getStageMetrics(stage);
                      const linkedExam = stage.examId
                        ? publishedExams.find((e) => e.id === stage.examId)
                        : null;
                      const examPassed = isExamPassed(stage.examId);
                      const examPending = isExamPending(stage.examId);

                      return (
                        <div
                          key={stage.id}
                          className={`relative rounded-xl border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between ${
                            mobile ? 'p-3.5 gap-3' : 'p-5 gap-4'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-7 h-7 rounded-full text-xs font-bold grid place-items-center shrink-0 tabular-nums ${
                                    sm.status === 'done'
                                      ? 'bg-emerald-500 text-white'
                                      : sm.status === 'active'
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {sm.status === 'done' ? (
                                    <CheckCircle2 className="w-4 h-4" />
                                  ) : (
                                    idx + 1
                                  )}
                                </span>
                                <span
                                  className={`text-xs font-medium ${
                                    sm.status === 'done'
                                      ? 'text-emerald-700'
                                      : sm.status === 'active'
                                        ? 'text-blue-600'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {sm.status === 'done'
                                    ? '已完成'
                                    : sm.status === 'active'
                                      ? '进行中'
                                      : '待解锁/未开始'}
                                </span>
                              </div>
                              <span className="text-xs font-mono text-slate-500 tabular-nums">
                                {sm.pct}%
                              </span>
                            </div>

                            <div>
                              <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                                {stage.title}
                              </h3>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                {stage.description}
                              </p>
                            </div>

                            {/* Linked Courses List */}
                            <div className="space-y-2.5 pt-1">
                              {stage.courseIds.map((cId) => {
                                const course = publishedCourses.find((c) => c.id === cId);
                                if (!course) return null;
                                const cPct = getCourseProgress(cId);
                                return (
                                  <div
                                    key={cId}
                                    className="bg-white border border-slate-200/70 rounded-lg p-3 space-y-2"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-2 min-w-0">
                                        <BookOpen className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                                        <p className="text-xs font-medium text-slate-800 leading-snug line-clamp-2">
                                          {course.title}
                                        </p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => onOpenCourse(cId)}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap shrink-0"
                                      >
                                        {cPct >= 100 ? '复习' : '去学习'}
                                        <PlayCircle className="w-3 h-3" />
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full transition-all ${
                                            cPct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                          }`}
                                          style={{ width: `${cPct}%` }}
                                        />
                                      </div>
                                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                        {cPct}%
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Linked Exam Card */}
                              {linkedExam && (
                                <div className="bg-white border border-slate-200/70 rounded-lg p-3 flex items-center justify-between gap-2">
                                  <div className="flex items-start gap-2 min-w-0">
                                    <ClipboardCheck
                                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                        examPassed ? 'text-emerald-600' : 'text-amber-600'
                                      }`}
                                    />
                                    <div className="min-w-0">
                                      <p className="text-xs font-medium text-slate-800 truncate">
                                        {linkedExam.title}
                                      </p>
                                      <p className="text-[11px] text-slate-500">
                                        {examPassed
                                          ? '已通过考核'
                                          : examPending
                                            ? '已交卷 · 待阅卷'
                                            : `及格线 ${linkedExam.passScore} 分`}
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onOpenExam(linkedExam.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap shrink-0"
                                  >
                                    {examPassed ? '查看' : '去考试'}
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Model Selector + Overview KPI */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-2xl p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-500">切换查看模型：</span>
              <div className="flex flex-wrap items-center gap-2">
                {competencyModels.map((model) => {
                  const active = model.id === activeModelId;
                  const isOwn = model.track === learnerTrack;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setSelectedModelId(model.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {model.name}
                      {isOwn ? '（本岗）' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeAssessment?.updatedAtLabel && (
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                最近评估日期：{activeAssessment.updatedAtLabel}
              </span>
            )}
          </div>

          {activeModel ? (
            <>
              {/* KPI Row */}
              <div className={mobile ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-2 lg:grid-cols-4 gap-4'}>
                <div className={`bg-white border border-slate-200/80 rounded-2xl ${mobile ? 'p-4' : 'p-5'}`}>
                  <p className="text-xs text-slate-500 mb-1.5">综合胜任均分</p>
                  <p className={`${mobile ? 'text-xl' : 'text-2xl'} font-bold font-mono text-slate-900 tabular-nums`}>
                    {competencyStats.avgCurrent}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      / {competencyStats.avgTarget}
                    </span>
                  </p>
                </div>
                <div className={`bg-white border border-slate-200/80 rounded-2xl ${mobile ? 'p-4' : 'p-5'}`}>
                  <p className="text-xs text-slate-500 mb-1.5">已达标维度</p>
                  <p className={`${mobile ? 'text-xl' : 'text-2xl'} font-bold font-mono text-emerald-600 tabular-nums`}>
                    {competencyStats.metCount}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      / {activeModel.dimensions.length}
                    </span>
                  </p>
                </div>
                <div className={`bg-white border border-slate-200/80 rounded-2xl ${mobile ? 'p-4' : 'p-5'}`}>
                  <p className="text-xs text-slate-500 mb-1.5">待补齐维度</p>
                  <p className={`${mobile ? 'text-xl' : 'text-2xl'} font-bold font-mono text-amber-600 tabular-nums`}>
                    {competencyStats.gapCount}
                    <span className="text-xs font-normal text-slate-400 ml-1">项</span>
                  </p>
                </div>
                <div className={`bg-white border border-slate-200/80 rounded-2xl ${mobile ? 'p-4' : 'p-5'}`}>
                  <p className="text-xs text-slate-500 mb-1.5">模型适用部门</p>
                  <p className="text-xs font-semibold text-slate-900 leading-snug">
                    {activeModel.targetDeptName}
                  </p>
                </div>
              </div>

              {/* Radar + Gap Table/Cards */}
              <div className={mobile ? 'space-y-4' : 'grid grid-cols-1 xl:grid-cols-12 gap-6'}>
                <div className={`${mobile ? 'p-4' : 'xl:col-span-5 p-6'} bg-white border border-slate-200/80 rounded-2xl flex flex-col`}>
                  <div className="mb-2">
                    <h2 className="text-sm font-bold text-slate-900">{activeModel.name}雷达图</h2>
                    <p className="text-xs text-slate-500 mt-0.5">{activeModel.description}</p>
                  </div>

                  <div className={`${mobile ? 'h-64' : 'h-80'} w-full`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius={mobile ? '64%' : '72%'} data={radarData}>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis
                          dataKey="dimension"
                          tick={{ fill: '#334155', fontSize: mobile ? 10 : 12 }}
                        />
                        <PolarRadiusAxis
                          angle={90}
                          domain={[0, 100]}
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                        />
                        <Radar
                          name="岗位目标分"
                          dataKey="岗位目标分"
                          stroke="#94a3b8"
                          fill="#cbd5e1"
                          fillOpacity={0.28}
                          strokeDasharray="4 4"
                        />
                        <Radar
                          name="当前评估分"
                          dataKey="当前评估分"
                          stroke="#2563eb"
                          fill="#3b82f6"
                          fillOpacity={0.32}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: 'none',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '12px',
                          }}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  {activeAssessment?.note && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">导师评语：</span>
                      {activeAssessment.note}
                    </div>
                  )}
                  {!activeAssessment && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                      当前员工在该模型下暂无评估记录，请联系管理员在后台“岗位胜任力”模块完成校准打分。
                    </div>
                  )}
                </div>

                <div className={`${mobile ? 'p-4' : 'xl:col-span-7 p-6'} bg-white border border-slate-200/80 rounded-2xl flex flex-col`}>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">能力差距诊断与补齐建议</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        基于当前得分与目标线的差值，直达对应补强课程
                      </p>
                    </div>
                    <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
                  </div>

                  {mobile ? (
                    <div className="space-y-3">
                      {activeModel.dimensions.map((dim) => {
                        const current = activeAssessment?.scores[dim.id] ?? 0;
                        const gap = current - dim.targetScore;
                        const linkedCourse = dim.linkedCourseId
                          ? publishedCourses.find((c) => c.id === dim.linkedCourseId)
                          : null;

                        return (
                          <div
                            key={dim.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900">{dim.name}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5">{dim.description}</p>
                              </div>
                              <span
                                className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                                  gap >= 0 ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {gap >= 0 ? `已达标` : `差 ${Math.abs(gap)} 分`}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-1">
                              <span className="text-xs font-mono tabular-nums text-slate-600">
                                当前 <strong className="text-slate-900">{current}</strong> / 目标 {dim.targetScore}
                              </span>
                              {linkedCourse ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenCourse(linkedCourse.id)}
                                  className="px-3 py-1.5 text-[11px] font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg"
                                >
                                  {gap >= 0 ? '复习课程' : '去补齐课程'}
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">暂未挂课</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pr-4 font-medium">能力维度</th>
                            <th className="py-2.5 px-3 font-medium whitespace-nowrap">当前 / 目标</th>
                            <th className="py-2.5 px-3 font-medium whitespace-nowrap">差距状态</th>
                            <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">提升行动</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeModel.dimensions.map((dim) => {
                            const current = activeAssessment?.scores[dim.id] ?? 0;
                            const gap = current - dim.targetScore;
                            const linkedCourse = dim.linkedCourseId
                              ? publishedCourses.find((c) => c.id === dim.linkedCourseId)
                              : null;

                            return (
                              <tr key={dim.id} className="align-top">
                                <td className="py-3.5 pr-4">
                                  <p className="font-semibold text-slate-900">{dim.name}</p>
                                  <p className="text-slate-500 mt-0.5">{dim.description}</p>
                                </td>
                                <td className="py-3.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                  <span className="font-bold text-slate-900">{current}</span>
                                  <span className="text-slate-400"> / {dim.targetScore}</span>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  {gap >= 0 ? (
                                    <span className="text-emerald-700 font-medium">
                                      已达标{gap > 0 ? ` (+${gap})` : ''}
                                    </span>
                                  ) : (
                                    <span className="text-amber-700 font-medium">
                                      差 {Math.abs(gap)} 分
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                                  {linkedCourse ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenCourse(linkedCourse.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                                    >
                                      {gap >= 0 ? '复习课程' : '去补齐课程'}
                                    </button>
                                  ) : (
                                    <span className="text-slate-400">暂未挂课</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              暂无胜任力模型配置
            </div>
          )}
        </div>
      )}
    </div>
  );
}

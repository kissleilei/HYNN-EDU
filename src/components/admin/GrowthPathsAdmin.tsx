import { useMemo, useState, type FormEvent } from 'react';
import { escapeCsvCell, sanitizeFilename } from '../../lib/security';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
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
import {
  makeId,
  ROLE_TRACK_LABELS,
  type CompetencyDimension,
  type LearnerRecord,
  type LearningPath,
  type LearningPathStage,
  type RoleTrack,
} from '../../types';

export function LearningPathsAdminPanel() {
  const {
    learningPaths,
    courses,
    exams,
    departments,
    addLearningPath,
    updateLearningPath,
    toggleLearningPathVisibility,
    deleteLearningPath,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | RoleTrack | 'draft'>('all');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [track, setTrack] = useState<RoleTrack>('technical');
  const [targetDeptName, setTargetDeptName] = useState('全员必修');
  const [estimatedDays, setEstimatedDays] = useState('30');
  const [stages, setStages] = useState<LearningPathStage[]>([]);

  const deptOptions = useMemo(
    () => ['全员必修', ...departments.map((d) => d.name)],
    [departments],
  );

  const stats = useMemo(() => {
    const total = learningPaths.length;
    const published = learningPaths.filter((p) => p.visibility === 'published').length;
    const totalStages = learningPaths.reduce((sum, p) => sum + p.stages.length, 0);
    const avgDays =
      total > 0
        ? Math.round(learningPaths.reduce((sum, p) => sum + p.estimatedDays, 0) / total)
        : 0;
    return { total, published, totalStages, avgDays };
  }, [learningPaths]);

  const filteredPaths = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learningPaths.filter((p) => {
      if (filterTab === 'draft' && p.visibility !== 'draft') return false;
      if (filterTab !== 'all' && filterTab !== 'draft' && p.track !== filterTab) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.targetDeptName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [learningPaths, filterTab, search]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setTrack('technical');
    setTargetDeptName('全员必修');
    setEstimatedDays('30');
    setStages([
      {
        id: makeId('st'),
        title: '第 1 阶段 · 基础筑基',
        description: '',
        courseIds: courses[0] ? [courses[0].id] : [],
      },
    ]);
    setFormOpen(true);
  };

  const openEdit = (path: LearningPath) => {
    setEditingId(path.id);
    setTitle(path.title);
    setDescription(path.description);
    setTrack(path.track);
    setTargetDeptName(path.targetDeptName);
    setEstimatedDays(String(path.estimatedDays));
    setStages(path.stages.map((s) => ({ ...s, courseIds: [...s.courseIds] })));
    setFormOpen(true);
  };

  const addStage = () => {
    setStages((prev) => [
      ...prev,
      {
        id: makeId('st'),
        title: `第 ${prev.length + 1} 阶段 · 进阶提升`,
        description: '',
        courseIds: [],
      },
    ]);
  };

  const removeStage = (stageId: string) => {
    setStages((prev) => prev.filter((s) => s.id !== stageId));
  };

  const moveStage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stages.length) return;
    setStages((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const updateStage = (stageId: string, patch: Partial<LearningPathStage>) => {
    setStages((prev) => prev.map((s) => (s.id === stageId ? { ...s, ...patch } : s)));
  };

  const toggleStageCourse = (stageId: string, courseId: string) => {
    setStages((prev) =>
      prev.map((s) => {
        if (s.id !== stageId) return s;
        const exists = s.courseIds.includes(courseId);
        return {
          ...s,
          courseIds: exists
            ? s.courseIds.filter((id) => id !== courseId)
            : [...s.courseIds, courseId],
        };
      }),
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || '按阶段完成课程学习与考核验收，构建岗位能力闭环。',
      track,
      targetDeptName,
      estimatedDays: Math.max(1, Number(estimatedDays) || 30),
      stages: stages.filter((s) => s.title.trim()),
    };
    if (editingId) {
      updateLearningPath(editingId, payload);
    } else {
      addLearningPath(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">学习路径与成长地图</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            按岗位序列与部门编排多阶段通关地图，学员端实时同步关卡进度
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建学习路径
        </button>
      </div>

      {/* Unified KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200/80 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-100 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">路径总数</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">已发布</p>
          <p className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">{stats.published}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">总阶段关卡</p>
          <p className="text-2xl font-bold font-mono text-blue-600 tabular-nums">{stats.totalStages}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">平均建议周期</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {stats.avgDays}
            <span className="text-xs font-normal text-slate-400 ml-1">天</span>
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-200/60 rounded-xl gap-1 overflow-x-auto max-w-full">
          {[
            { id: 'all', label: '全部' },
            { id: 'technical', label: '技术岗' },
            { id: 'manager', label: '管理岗' },
            { id: 'general', label: '通用岗' },
            { id: 'draft', label: '草稿' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id as typeof filterTab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:flex-initial sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索路径名称或部门..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Path Visual Cards with Stage Timeline */}
      {filteredPaths.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">暂无匹配的学习路径</p>
          <p className="text-xs text-slate-400">可点击右上角「新建学习路径」按阶段编排成长地图</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPaths.map((path) => {
            const courseCount = path.stages.reduce((s, st) => s + st.courseIds.length, 0);
            const examCount = path.stages.filter((st) => Boolean(st.examId)).length;
            return (
              <article
                key={path.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 hover:border-blue-300 hover:shadow-[0_6px_20px_rgba(15,23,42,0.04)] transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-blue-600">
                        {ROLE_TRACK_LABELS[path.track]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{path.targetDeptName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">建议 {path.estimatedDays} 天</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          path.visibility === 'published'
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {path.visibility === 'published' ? '已发布' : '草稿隐藏'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{path.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
                      {path.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(path)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      编辑路径
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLearningPathVisibility(path.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      {path.visibility === 'published' ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          转草稿
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          发布
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLearningPath(path.id)}
                      aria-label="删除学习路径"
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Horizontal Stage Timeline Strip */}
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>关卡路线图</span>
                    <span>
                      共 {path.stages.length} 阶段 · {courseCount} 门课程 · {examCount} 场考核
                    </span>
                  </div>
                  <div className="flex flex-col md:flex-row md:items-stretch gap-2.5 overflow-x-auto pb-1">
                    {path.stages.map((st, idx) => (
                      <div key={st.id} className="flex items-center gap-2.5 flex-1 min-w-[180px]">
                        <div className="flex-1 h-full rounded-xl bg-slate-50/90 border border-slate-200/70 px-4 py-3 space-y-1">
                          <p className="text-[11px] font-mono text-blue-600 font-semibold tabular-nums">
                            STAGE {String(idx + 1).padStart(2, '0')}
                          </p>
                          <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                            {st.title}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {st.courseIds.length} 门课程
                            {st.examId ? ' · 含结业考' : ''}
                          </p>
                        </div>
                        {idx < path.stages.length - 1 && (
                          <ArrowRight className="w-4 h-4 text-slate-300 shrink-0 hidden md:block" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? '编辑学习路径' : '新建学习路径'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  配置适用序列、周期与阶段关卡，支持调整阶段顺序
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="space-y-4">
                <p className="text-xs font-bold text-slate-900">01. 基本信息</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-slate-700">路径标题</label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="如：技术岗进阶路径 · 质量与自动化"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-slate-700">路径说明</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="简要说明培养目标与通关要求"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700">岗位序列</label>
                    <select
                      value={track}
                      onChange={(e) => setTrack(e.target.value as RoleTrack)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="technical">技术岗</option>
                      <option value="manager">管理岗</option>
                      <option value="general">通用岗</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">目标部门</label>
                      <select
                        value={targetDeptName}
                        onChange={(e) => setTargetDeptName(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {deptOptions.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">周期（天）</label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={estimatedDays}
                        onChange={(e) => setEstimatedDays(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Stages Builder */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">
                    02. 阶段关卡编排（{stages.length} 个阶段）
                  </p>
                  <button
                    type="button"
                    onClick={addStage}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加阶段
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {stages.map((stage, idx) => (
                    <div key={stage.id} className="py-4 first:pt-1 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-blue-50 text-blue-700 font-mono text-xs font-bold grid place-items-center tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">阶段 {idx + 1}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveStage(idx, -1)}
                            aria-label="上移阶段"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === stages.length - 1}
                            onClick={() => moveStage(idx, 1)}
                            aria-label="下移阶段"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {stages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeStage(stage.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                              aria-label="移除阶段"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:pl-8">
                        <input
                          required
                          value={stage.title}
                          onChange={(e) => updateStage(stage.id, { title: e.target.value })}
                          placeholder="阶段名称"
                          className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <select
                          value={stage.examId || ''}
                          onChange={(e) =>
                            updateStage(stage.id, { examId: e.target.value || undefined })
                          }
                          className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="">无关联阶段考试</option>
                          {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              关联考试：{ex.title}
                            </option>
                          ))}
                        </select>
                        <input
                          value={stage.description}
                          onChange={(e) => updateStage(stage.id, { description: e.target.value })}
                          placeholder="阶段目标描述"
                          className="sm:col-span-2 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="sm:col-span-2 space-y-1.5">
                          <p className="text-[11px] text-slate-500">
                            关联课程（已选 {stage.courseIds.length} 门）：
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                            {courses.map((c) => {
                              const checked = stage.courseIds.includes(c.id);
                              return (
                                <label
                                  key={c.id}
                                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border cursor-pointer transition-colors ${
                                    checked
                                      ? 'bg-blue-50 border-blue-400 text-blue-700 font-medium'
                                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleStageCourse(stage.id, c.id)}
                                    className="accent-blue-600 shrink-0"
                                  />
                                  <span className="truncate">{c.title}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                {editingId ? '保存修改' : '创建并发布'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function CompetencyAdminPanel() {
  const {
    learners,
    departments,
    courses,
    competencyModels,
    competencyAssessments,
    updateCompetencyModel,
    saveLearnerCompetency,
    notify,
  } = useApp();

  const [selectedModelId, setSelectedModelId] = useState<string>(competencyModels[0]?.id || '');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [trackFilter, setTrackFilter] = useState<'all' | RoleTrack>('all');
  const [editingModel, setEditingModel] = useState(false);
  const [draftDims, setDraftDims] = useState<CompetencyDimension[]>([]);

  const [assessTarget, setAssessTarget] = useState<LearnerRecord | null>(null);
  const [draftScores, setDraftScores] = useState<Record<string, number>>({});
  const [draftNote, setDraftNote] = useState('');

  const activeModel =
    competencyModels.find((m) => m.id === selectedModelId) || competencyModels[0] || null;

  const filteredLearners = useMemo(() => {
    return learners.filter((l) => {
      if (deptFilter !== 'all' && l.departmentName !== deptFilter) return false;
      if (trackFilter !== 'all' && (l.track || 'general') !== trackFilter) return false;
      return true;
    });
  }, [learners, deptFilter, trackFilter]);

  const modelStats = useMemo(() => {
    if (!activeModel) return { total: 0, assessed: 0, fullPass: 0, avgScore: 0 };
    let assessed = 0;
    let fullPass = 0;
    let scoreSum = 0;
    for (const l of filteredLearners) {
      const rec = competencyAssessments.find(
        (a) => a.learnerId === l.id && a.modelId === activeModel.id,
      );
      if (!rec) continue;
      const vals = activeModel.dimensions
        .map((d) => rec.scores[d.id])
        .filter((v): v is number => typeof v === 'number');
      if (vals.length === 0) continue;
      assessed += 1;
      scoreSum += vals.reduce((s, n) => s + n, 0) / vals.length;
      if (activeModel.dimensions.every((d) => (rec.scores[d.id] ?? 0) >= d.targetScore)) {
        fullPass += 1;
      }
    }
    return {
      total: filteredLearners.length,
      assessed,
      fullPass,
      avgScore: assessed > 0 ? Math.round(scoreSum / assessed) : 0,
    };
  }, [activeModel, filteredLearners, competencyAssessments]);

  const openModelEditor = () => {
    if (!activeModel) return;
    setDraftDims(activeModel.dimensions.map((d) => ({ ...d })));
    setEditingModel(true);
  };

  const saveModelDims = () => {
    if (!activeModel) return;
    updateCompetencyModel(activeModel.id, { dimensions: draftDims });
    setEditingModel(false);
  };

  const openAssessment = (learner: LearnerRecord) => {
    if (!activeModel) return;
    const existing = competencyAssessments.find(
      (a) => a.learnerId === learner.id && a.modelId === activeModel.id,
    );
    const initial: Record<string, number> = {};
    for (const d of activeModel.dimensions) {
      initial[d.id] = existing?.scores[d.id] ?? 70;
    }
    setDraftScores(initial);
    setDraftNote(existing?.note || '');
    setAssessTarget(learner);
  };

  const saveAssessment = () => {
    if (!activeModel || !assessTarget) return;
    saveLearnerCompetency(assessTarget.id, activeModel.id, draftScores, draftNote);
    setAssessTarget(null);
  };

  const previewRadarData = useMemo(() => {
    if (!activeModel) return [];
    return activeModel.dimensions.map((d) => ({
      dimension: d.name,
      评估分: draftScores[d.id] ?? 0,
      目标分: d.targetScore,
    }));
  }, [activeModel, draftScores]);

  const exportMatrixCsv = () => {
    if (!activeModel) return;
    const dimHeaders = activeModel.dimensions
      .map((d) => escapeCsvCell(`${d.name}(目标${d.targetScore})`))
      .join(',');
    const header = `工号,姓名,部门,岗位,序列,${dimHeaders},平均分,待补齐项\n`;
    const rows = filteredLearners
      .map((l) => {
        const rec = competencyAssessments.find(
          (a) => a.learnerId === l.id && a.modelId === activeModel.id,
        );
        const vals = activeModel.dimensions.map((d) => escapeCsvCell(rec?.scores[d.id] ?? ''));
        const numeric = activeModel.dimensions
          .map((d) => rec?.scores[d.id])
          .filter((v): v is number => typeof v === 'number');
        const avg = numeric.length > 0 ? Math.round(numeric.reduce((s, n) => s + n, 0) / numeric.length) : '';
        const gaps = rec
          ? activeModel.dimensions.filter((d) => (rec.scores[d.id] ?? 0) < d.targetScore).length
          : activeModel.dimensions.length;
        return [
          escapeCsvCell(l.employeeId),
          escapeCsvCell(l.name),
          escapeCsvCell(l.departmentName),
          escapeCsvCell(l.position),
          escapeCsvCell(ROLE_TRACK_LABELS[l.track || 'general']),
          ...vals,
          escapeCsvCell(avg),
          escapeCsvCell(gaps),
        ].join(',');
      })
      .join('\n');

    const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HYNNEDU-${sanitizeFilename(activeModel.name, '胜任力')}评估矩阵.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('已导出胜任力矩阵 CSV', 'success');
  };

  if (!activeModel) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
        暂无胜任力模型
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">岗位胜任力模型</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            管理岗与技术岗双通道能力标准，支持达标线调整、补强课程挂接及员工雷达图校准
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openModelEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            编辑模型标准
          </button>
          <button
            type="button"
            onClick={exportMatrixCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            导出矩阵 CSV
          </button>
        </div>
      </div>

      {/* Unified KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200/80 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-100 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">当前范围人数</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{modelStats.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">已完成评估</p>
          <p className="text-2xl font-bold font-mono text-blue-600 tabular-nums">{modelStats.assessed}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">全项达标</p>
          <p className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">{modelStats.fullPass}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">当前均分</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{modelStats.avgScore || '—'}</p>
        </div>
      </div>

      {/* Model Switcher & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-200/60 rounded-xl gap-1">
          {competencyModels.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedModelId(m.id);
                setTrackFilter(m.track);
              }}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                m.id === activeModel.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            aria-label="按部门筛选"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="all">全部部门</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            aria-label="按序列筛选"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as 'all' | RoleTrack)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="all">全部序列</option>
            <option value="technical">技术岗</option>
            <option value="manager">管理岗</option>
            <option value="general">通用岗</option>
          </select>
        </div>
      </div>

      {/* Unified Dimensions Standards Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">{activeModel.name} · 达标基准</h3>
          <span className="text-[11px] text-slate-500">
            {ROLE_TRACK_LABELS[activeModel.track]} · {activeModel.dimensions.length} 个核心维度
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {activeModel.dimensions.map((dim) => {
            const course = dim.linkedCourseId
              ? courses.find((c) => c.id === dim.linkedCourseId)
              : null;
            return (
              <div key={dim.id} className="py-3 md:py-1 md:px-4 first:md:pl-0 last:md:pr-0 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 truncate">{dim.name}</p>
                  <span className="text-sm font-mono font-bold text-blue-600 tabular-nums shrink-0">
                    {dim.targetScore}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500/85 rounded-full"
                    style={{ width: `${dim.targetScore}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2 min-h-[2rem]">
                  {dim.description}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  补强课：{course ? course.title : '未关联'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Employee Competency Matrix Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3.5 px-5 font-medium whitespace-nowrap">员工 / 部门</th>
                <th className="py-3.5 px-3 font-medium whitespace-nowrap">序列</th>
                {activeModel.dimensions.map((d) => (
                  <th key={d.id} className="py-3.5 px-3 font-medium whitespace-nowrap">
                    {d.name}
                    <span className="text-slate-400 font-normal ml-1 tabular-nums">({d.targetScore})</span>
                  </th>
                ))}
                <th className="py-3.5 px-3 font-medium whitespace-nowrap">均分 / 达标</th>
                <th className="py-3.5 px-5 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLearners.map((learner) => {
                const rec = competencyAssessments.find(
                  (a) => a.learnerId === learner.id && a.modelId === activeModel.id,
                );
                const scores = activeModel.dimensions.map((d) => rec?.scores[d.id]);
                const validScores = scores.filter((v): v is number => typeof v === 'number');
                const avg =
                  validScores.length > 0
                    ? Math.round(validScores.reduce((s, n) => s + n, 0) / validScores.length)
                    : null;
                const gapCount = rec
                  ? activeModel.dimensions.filter((d) => (rec.scores[d.id] ?? 0) < d.targetScore)
                      .length
                  : activeModel.dimensions.length;

                return (
                  <tr key={learner.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="text-sm font-semibold text-slate-900">
                        {learner.name}{' '}
                        <span className="text-[11px] font-mono font-normal text-slate-400">
                          {learner.employeeId}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {learner.departmentName} · {learner.position}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-600">
                      {ROLE_TRACK_LABELS[learner.track || 'general']}
                    </td>
                    {activeModel.dimensions.map((d) => {
                      const val = rec?.scores[d.id];
                      const below = typeof val === 'number' && val < d.targetScore;
                      return (
                        <td key={d.id} className="py-3.5 px-3 whitespace-nowrap">
                          {typeof val === 'number' ? (
                            <div className="w-16 space-y-1">
                              <span
                                className={`font-mono font-semibold tabular-nums ${
                                  below ? 'text-amber-700' : 'text-emerald-700'
                                }`}
                              >
                                {val}
                              </span>
                              <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    below ? 'bg-amber-400' : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${val}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300">未评</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono tabular-nums">
                      {avg !== null ? (
                        <span>
                          <strong className="text-slate-900">{avg}</strong>
                          <span className="text-slate-300 mx-1.5">/</span>
                          <span className={gapCount > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                            {gapCount > 0 ? `缺 ${gapCount} 项` : '全达标'}
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">待评估</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openAssessment(learner)}
                        className="px-3.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                      >
                        评估校准
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Dimensions Editor Modal */}
      {editingModel && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">编辑「{activeModel.name}」标准</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">调整维度目标达标分与补强课程映射</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingModel(false)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto divide-y divide-slate-100">
              {draftDims.map((dim, idx) => (
                <div key={dim.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">维度名称</label>
                      <input
                        value={dim.name}
                        onChange={(e) =>
                          setDraftDims((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, name: e.target.value } : d)),
                          )
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">岗位目标分</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={dim.targetScore}
                        onChange={(e) =>
                          setDraftDims((prev) =>
                            prev.map((d, i) =>
                              i === idx
                                ? { ...d, targetScore: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }
                                : d,
                            ),
                          )
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">绑定补强课程</label>
                    <select
                      value={dim.linkedCourseId || ''}
                      onChange={(e) =>
                        setDraftDims((prev) =>
                          prev.map((d, i) =>
                            i === idx ? { ...d, linkedCourseId: e.target.value || undefined } : d,
                          ),
                        )
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="">不绑定课程</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingModel(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={saveModelDims}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                保存模型标准
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Learner Assessment Calibration Modal */}
      {assessTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  胜任力评估校准：{assessTarget.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {assessTarget.departmentName} · {assessTarget.position} · {activeModel.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssessTarget(null)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {activeModel.dimensions.map((dim) => {
                  const val = draftScores[dim.id] ?? 0;
                  const gap = val - dim.targetScore;
                  return (
                    <div key={dim.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{dim.name}</span>
                        <span className="font-mono tabular-nums">
                          <strong className={gap >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                            {val}
                          </strong>
                          <span className="text-slate-400"> / 目标 {dim.targetScore}</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [dim.id]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  );
                })}

                <div className="pt-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">导师校准评语</label>
                  <textarea
                    rows={3}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="填写优势维度、待补强建议或下一步培养计划..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex flex-col items-center justify-center bg-slate-50/70 border border-slate-200/70 rounded-xl p-5 space-y-2">
                <p className="text-xs font-semibold text-slate-700">实时雷达图预览</p>
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={previewRadarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis
                        dataKey="dimension"
                        tick={{ fill: '#334155', fontSize: 11 }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 100]}
                        tick={{ fill: '#94a3b8', fontSize: 10 }}
                      />
                      <Radar
                        name="目标分"
                        dataKey="目标分"
                        stroke="#94a3b8"
                        fill="#cbd5e1"
                        fillOpacity={0.28}
                        strokeDasharray="4 4"
                      />
                      <Radar
                        name="评估分"
                        dataKey="评估分"
                        stroke="#2563eb"
                        fill="#3b82f6"
                        fillOpacity={0.34}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[11px] text-slate-500 text-center">
                  待补强项：
                  {activeModel.dimensions
                    .filter((d) => (draftScores[d.id] ?? 0) < d.targetScore)
                    .map((d) => d.name)
                    .join('、') || '全部达标'}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAssessTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={saveAssessment}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                保存评估并同步学员端
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

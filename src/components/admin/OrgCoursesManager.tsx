import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  Building2,
  Download,
  Edit3,
  Eye,
  FileUp,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { sanitizeMediaUrl } from '../../lib/security';
import {
  GENERATED_IMAGES,
  makeId,
  SAMPLE_VIDEO_URL,
  type Course,
  type CourseLesson,
  type Department,
  type LearnerRecord,
} from '../../types';
import { SafeImage } from '../SafeImage';
import { CourseEditorStudio } from './CourseEditorStudio';
import {
  buildProgressRows,
  LearnerProgressDetailModal,
  LearningProgressTab,
} from './LearningProgressTab';

export function DepartmentsLearnersPanel() {
  const {
    departments,
    learners,
    courses,
    enrollments,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addLearner,
    updateLearner,
    toggleLearnerStatus,
    deleteLearner,
  } = useApp();

  const [subTab, setSubTab] = useState<'depts' | 'learners' | 'progress'>('depts');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [detailLearner, setDetailLearner] = useState<LearnerRecord | null>(null);

  // Dept modal & form
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptLead, setDeptLead] = useState('');
  const [deptMembers, setDeptMembers] = useState('10');

  // Learner modal & form
  const [lrnModalOpen, setLrnModalOpen] = useState(false);
  const [editingLrnId, setEditingLrnId] = useState<string | null>(null);
  const [empId, setEmpId] = useState('');
  const [lrnName, setLrnName] = useState('');
  const [lrnDeptId, setLrnDeptId] = useState('');
  const [lrnPos, setLrnPos] = useState('');
  const [lrnLevel, setLrnLevel] = useState('P5');
  const [lrnTenure, setLrnTenure] = useState('正式员工 · 1年');
  const [lrnSkills, setLrnSkills] = useState('');

  const allProgressRows = useMemo(
    () => buildProgressRows(learners, courses, enrollments),
    [learners, courses, enrollments],
  );

  const overviewStats = useMemo(() => {
    const activeLearners = learners.filter((l) => l.status === 'active').length;
    const completedEnrollments = allProgressRows.filter((r) => r.status === 'completed').length;
    const avgProgress =
      allProgressRows.length > 0
        ? Math.round(
            allProgressRows.reduce((s, r) => s + r.progressPercent, 0) / allProgressRows.length,
          )
        : 0;
    return {
      deptCount: departments.length,
      activeLearners,
      totalLearners: learners.length,
      completedEnrollments,
      avgProgress,
    };
  }, [departments, learners, allProgressRows]);

  const progressByLearner = useMemo(() => {
    const map = new Map<string, { total: number; completed: number; avg: number }>();
    for (const l of learners) {
      const rows = allProgressRows.filter((r) => r.learner.id === l.id);
      const total = rows.length;
      const completed = rows.filter((r) => r.status === 'completed').length;
      const avg =
        total > 0 ? Math.round(rows.reduce((s, r) => s + r.progressPercent, 0) / total) : 0;
      map.set(l.id, { total, completed, avg });
    }
    return map;
  }, [learners, allProgressRows]);

  const resetDeptForm = () => {
    setEditingDeptId(null);
    setDeptName('');
    setDeptCode('');
    setDeptLead('');
    setDeptMembers('10');
  };

  const openCreateDeptModal = () => {
    resetDeptForm();
    setDeptModalOpen(true);
  };

  const openEditDeptModal = (d: Department) => {
    setEditingDeptId(d.id);
    setDeptName(d.name);
    setDeptCode(d.code);
    setDeptLead(d.leadName);
    setDeptMembers(String(d.memberCount));
    setDeptModalOpen(true);
  };

  const closeDeptModal = () => {
    setDeptModalOpen(false);
    resetDeptForm();
  };

  const submitDept = (e: FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !deptCode.trim()) return;
    const payload = {
      name: deptName.trim().slice(0, 80),
      code: deptCode.trim().toUpperCase().slice(0, 32),
      leadName: deptLead.trim().slice(0, 60),
      memberCount: Math.max(0, Number(deptMembers) || 0),
    };
    if (editingDeptId) {
      updateDepartment(editingDeptId, payload);
    } else {
      addDepartment(payload);
    }
    closeDeptModal();
  };

  const resetLrnForm = () => {
    setEditingLrnId(null);
    setEmpId('');
    setLrnName('');
    setLrnDeptId(departments[0]?.id || '');
    setLrnPos('');
    setLrnLevel('P5');
    setLrnTenure('正式员工 · 1年');
    setLrnSkills('');
  };

  const openCreateLrnModal = () => {
    resetLrnForm();
    setLrnModalOpen(true);
  };

  const openEditLrnModal = (l: LearnerRecord) => {
    setEditingLrnId(l.id);
    setEmpId(l.employeeId);
    setLrnName(l.name);
    setLrnDeptId(l.departmentId);
    setLrnPos(l.position);
    setLrnLevel(l.level || 'P5');
    setLrnTenure(l.tenureLabel || '在职员工');
    setLrnSkills((l.skills || []).join(', '));
    setLrnModalOpen(true);
  };

  const closeLrnModal = () => {
    setLrnModalOpen(false);
    resetLrnForm();
  };

  const submitLearner = (e: FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !lrnName.trim()) return;
    const dept = departments.find((d) => d.id === lrnDeptId) || departments[0];
    const skills = lrnSkills
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);
    const payload = {
      employeeId: empId.trim().slice(0, 32),
      name: lrnName.trim().slice(0, 60),
      departmentId: dept?.id || '',
      departmentName: dept?.name || '未分配部门',
      position: lrnPos.trim().slice(0, 60) || '员工',
      level: lrnLevel.trim().slice(0, 20) || 'P4',
      tenureLabel: lrnTenure.trim().slice(0, 40) || '正式员工',
      skills,
    };
    if (editingLrnId) {
      updateLearner(editingLrnId, payload);
    } else {
      addLearner(payload);
    }
    closeLrnModal();
  };

  const filteredLearners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learners.filter((l) => {
      if (deptFilter !== 'all' && l.departmentId !== deptFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.employeeId.toLowerCase().includes(q) ||
        l.position.toLowerCase().includes(q) ||
        l.departmentName.toLowerCase().includes(q) ||
        (l.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [learners, deptFilter, statusFilter, search]);

  const activeDetailRows = useMemo(() => {
    if (!detailLearner) return [];
    return allProgressRows.filter((r) => r.learner.id === detailLearner.id);
  }, [detailLearner, allProgressRows]);

  const jumpToDeptLearners = (deptId: string) => {
    setDeptFilter(deptId);
    setSubTab('learners');
  };

  const jumpToDeptProgress = (deptId: string) => {
    setDeptFilter(deptId);
    setSubTab('progress');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">部门与学员</h2>
          <p className="text-xs text-slate-500 mt-1">
            管理组织架构、员工培训档案，并实时追踪各部门及个人的课程学习进度
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCreateDeptModal}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
              subTab === 'depts'
                ? 'text-white bg-blue-600 hover:bg-blue-700 shadow-sm'
                : 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            新增部门
          </button>
          <button
            type="button"
            onClick={openCreateLrnModal}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
              subTab === 'learners' || subTab === 'progress'
                ? 'text-white bg-blue-600 hover:bg-blue-700 shadow-sm'
                : 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            新增学员
          </button>
        </div>
      </div>

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">部门数量</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {overviewStats.deptCount}
            </span>
            <span className="text-xs text-slate-400">个</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">在岗 / 总学员</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {overviewStats.activeLearners}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              / {overviewStats.totalLearners} 人
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">已完课人次</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-emerald-600 font-mono tabular-nums">
              {overviewStats.completedEnrollments}
            </span>
            <span className="text-xs text-slate-400">人次</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">平均学习进度</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-blue-600 font-mono tabular-nums">
              {overviewStats.avgProgress}%
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Sub-Tab Bar */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit">
        {[
          { id: 'depts' as const, label: '部门架构', count: departments.length, icon: Building2 },
          { id: 'learners' as const, label: '学员台账', count: learners.length, icon: Users },
          {
            id: 'progress' as const,
            label: '学习进度',
            count: allProgressRows.length,
            icon: TrendingUp,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Departments Card Grid */}
      {subTab === 'depts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.map((d) => {
            const deptLearners = learners.filter((l) => l.departmentId === d.id);
            const activeCount = deptLearners.filter((l) => l.status === 'active').length;
            const deptRows = allProgressRows.filter((r) => r.learner.departmentId === d.id);
            const avgPct =
              deptRows.length > 0
                ? Math.round(deptRows.reduce((s, r) => s + r.progressPercent, 0) / deptRows.length)
                : 0;
            const totalMins = deptLearners.reduce((s, l) => s + (l.studyMinutes ?? 0), 0);
            const fillRatio =
              d.memberCount > 0 ? Math.min(100, Math.round((deptLearners.length / d.memberCount) * 100)) : 0;

            return (
              <div
                key={d.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-slate-400">{d.code}</p>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 truncate">{d.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        负责人：{d.leadName || '暂未指定'}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDeptModal(d)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        aria-label={`编辑 ${d.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDepartment(d.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        aria-label={`删除 ${d.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Headcount */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">在册 / 编制人数</span>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {deptLearners.length} / {d.memberCount} 人（在岗 {activeCount}）
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-700 rounded-full transition-all"
                        style={{ width: `${fillRatio}%` }}
                      />
                    </div>
                  </div>

                  {/* Learning Progress Preview */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">平均学习进度</span>
                      <span className="font-mono font-semibold text-blue-600 tabular-nums">
                        {avgPct}% · {totalMins}m
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          avgPct >= 100
                            ? 'bg-emerald-500'
                            : avgPct > 0
                              ? 'bg-blue-600'
                              : 'bg-slate-300'
                        }`}
                        style={{ width: `${avgPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => jumpToDeptLearners(d.id)}
                    className="font-medium text-slate-600 hover:text-slate-900"
                  >
                    查看学员
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToDeptProgress(d.id)}
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    查看学习进度
                  </button>
                </div>
              </div>
            );
          })}

          {departments.length === 0 && (
            <div className="md:col-span-2 xl:col-span-3 bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">暂无部门记录</p>
              <p className="text-xs text-slate-400">点击右上角「新增部门」开始配置组织架构</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Learners Table */}
      {subTab === 'learners' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
              {[
                { key: 'all' as const, label: '全部' },
                { key: 'active' as const, label: '在岗' },
                { key: 'inactive' as const, label: '已停用' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                    statusFilter === tab.key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
              >
                <option value="all">全部部门</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <div className="relative flex-1 min-w-[200px] sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索姓名、工号、岗位或技能..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[880px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-5">员工信息</th>
                  <th className="py-3 px-4">部门 / 岗位</th>
                  <th className="py-3 px-4">司龄 / 能力</th>
                  <th className="py-3 px-4 w-48">学习进度</th>
                  <th className="py-3 px-4 text-right">学时 / 学分</th>
                  <th className="py-3 px-4">状态</th>
                  <th className="py-3 px-5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLearners.map((l) => {
                  const pStats = progressByLearner.get(l.id) || {
                    total: 0,
                    completed: 0,
                    avg: 0,
                  };
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 font-semibold text-xs grid place-items-center shrink-0">
                            {l.name.slice(0, 1)}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{l.name}</p>
                            <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                              {l.employeeId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-slate-800">{l.departmentName}</p>
                        <p className="text-[11px] text-slate-500">
                          {l.position}
                          {l.level ? ` · ${l.level}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs text-slate-700">{l.tenureLabel || '在职员工'}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {(l.skills || []).join(' / ') || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 tabular-nums">
                              {pStats.completed}/{pStats.total} 门
                            </span>
                            <span className="font-mono font-semibold text-slate-700 tabular-nums">
                              {pStats.avg}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pStats.avg >= 100
                                  ? 'bg-emerald-500'
                                  : pStats.avg > 0
                                    ? 'bg-blue-600'
                                    : 'bg-slate-300'
                              }`}
                              style={{ width: `${pStats.avg}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        <span className="text-slate-800">{l.studyMinutes ?? 0}m</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-blue-600 font-semibold">{l.credits ?? 0}分</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleLearnerStatus(l.id)}
                          className={`text-xs font-semibold hover:underline ${
                            l.status === 'active' ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {l.status === 'active' ? '在岗' : '已停用'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailLearner(l)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="查看学习进度详情"
                            aria-label={`查看 ${l.name} 学习进度`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditLrnModal(l)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            aria-label={`编辑 ${l.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLearner(l.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            aria-label={`删除 ${l.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredLearners.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                      未找到匹配的学员记录
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Learning Progress Tracker */}
      {subTab === 'progress' && (
        <LearningProgressTab deptFilter={deptFilter} onDeptFilterChange={setDeptFilter} />
      )}

      {/* Create / Edit Department Modal */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitDept}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingDeptId ? '编辑部门' : '新增部门'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">配置部门名称、编码与编制人数</p>
              </div>
              <button
                type="button"
                onClick={closeDeptModal}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  部门名称 <span className="text-red-500">*</span>
                </label>
                <input
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  required
                  placeholder="如：电池测试部"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    部门编码 <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    required
                    placeholder="如：BAT-05"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    编制人数
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deptMembers}
                    onChange={(e) => setDeptMembers(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">负责人</label>
                <input
                  value={deptLead}
                  onChange={(e) => setDeptLead(e.target.value)}
                  placeholder="部门负责人姓名"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeDeptModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingDeptId ? '保存修改' : '创建部门'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create / Edit Learner Modal */}
      {lrnModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitLearner}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingLrnId ? '编辑学员档案' : '新增学员'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  维护员工工号、归属部门、岗位及能力标签
                </p>
              </div>
              <button
                type="button"
                onClick={closeLrnModal}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    工号 <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={empId}
                    onChange={(e) => setEmpId(e.target.value)}
                    required
                    placeholder="如：1003050"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    姓名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={lrnName}
                    onChange={(e) => setLrnName(e.target.value)}
                    required
                    placeholder="学员姓名"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    所属部门
                  </label>
                  <select
                    value={lrnDeptId}
                    onChange={(e) => setLrnDeptId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                    {departments.length === 0 && <option value="">未分配部门</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">岗位</label>
                  <input
                    value={lrnPos}
                    onChange={(e) => setLrnPos(e.target.value)}
                    placeholder="如：工艺工程师"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">职级</label>
                  <input
                    value={lrnLevel}
                    onChange={(e) => setLrnLevel(e.target.value)}
                    placeholder="如：P5 / M1"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    司龄阶段
                  </label>
                  <input
                    value={lrnTenure}
                    onChange={(e) => setLrnTenure(e.target.value)}
                    placeholder="如：新员工 · 2个月"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  能力标签（用逗号分隔，最多 6 个）
                </label>
                <input
                  value={lrnSkills}
                  onChange={(e) => setLrnSkills(e.target.value)}
                  placeholder="如：SLM工艺, 安全上岗, 质量检验"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeLrnModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingLrnId ? '保存档案' : '新增学员'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Learner Progress Detail Modal */}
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

interface ImportCourseDraft {
  title: string;
  category?: string;
  instructor?: string;
  targetDeptName?: string;
  credits?: number;
  isMandatory?: boolean;
  summary?: string;
  coverUrl?: string;
  visibility?: 'published' | 'draft';
  lessons?: {
    chapter?: string;
    title: string;
    type?: 'video' | 'document';
    durationMinutes?: number;
    videoUrl?: string;
    content?: string;
  }[];
}

const SAMPLE_IMPORT_TEMPLATE: ImportCourseDraft[] = [
  {
    title: '新员工产线安全操作通识',
    category: '安全规范',
    instructor: '李工',
    targetDeptName: '全员必修',
    credits: 3,
    isMandatory: true,
    summary: '掌握厂区基础安全规范、劳保穿戴与紧急疏散流程。',
    lessons: [
      {
        chapter: '第一章 · 安全基础',
        title: '厂区安全红线与劳保规范',
        type: 'video',
        durationMinutes: 15,
      },
      {
        chapter: '第二章 · 应急处置',
        title: '火情与设备急停处置要点',
        type: 'document',
        durationMinutes: 10,
        content: '发现异常第一时间按下急停按钮并上报当班组长。',
      },
    ],
  },
];

export function CoursesManagerPanel() {
  const {
    courses,
    departments,
    addCourse,
    updateCourse,
    toggleCourseVisibility,
    deleteCourse,
    notify,
  } = useApp();

  const [mode, setMode] = useState<'list' | 'studio'>('list');
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [viewLayout, setViewLayout] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'published' | 'draft' | 'mandatory'>('all');
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);

  // Batch import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const parsedImport = useMemo<{ items: ImportCourseDraft[]; error: string | null }>(() => {
    const trimmed = importText.trim();
    if (!trimmed) return { items: [], error: null };
    try {
      const raw = JSON.parse(trimmed);
      const arr = Array.isArray(raw) ? raw : [raw];
      const valid = arr.filter(
        (item): item is ImportCourseDraft =>
          item && typeof item === 'object' && typeof item.title === 'string' && item.title.trim().length > 0,
      );
      if (valid.length === 0) {
        return { items: [], error: '未识别到包含有效 title 字段的课程数据' };
      }
      return { items: valid, error: null };
    } catch {
      return { items: [], error: 'JSON 格式有误，请检查括号、引号或逗号' };
    }
  }, [importText]);

  const stats = useMemo(() => {
    const total = courses.length;
    const published = courses.filter((c) => c.visibility === 'published').length;
    const draft = total - published;
    const totalLessons = courses.reduce((sum, c) => sum + c.lessons.length, 0);
    return { total, published, draft, totalLessons };
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (filterTab === 'published' && c.visibility !== 'published') return false;
      if (filterTab === 'draft' && c.visibility !== 'draft') return false;
      if (filterTab === 'mandatory' && !c.isMandatory) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q)
      );
    });
  }, [courses, filterTab, search]);

  const openCreateStudio = () => {
    setEditingCourse(null);
    setMode('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditStudio = (c: Course) => {
    setEditingCourse(c);
    setMode('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveFromStudio = (
    payload: Omit<Course, 'id' | 'visibility'> & { visibility: 'published' | 'draft' },
    editingId: string | null,
  ) => {
    if (editingId) {
      updateCourse(editingId, payload);
    } else {
      addCourse(payload);
    }
    setEditingCourse(null);
    setMode('list');
  };

  const downloadImportTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_IMPORT_TEMPLATE, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-课程导入模板.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('已下载 JSON 课程导入模板', 'success');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('JSON 文件过大，请控制在 2MB 以内', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const confirmBatchImport = () => {
    if (parsedImport.items.length === 0) return;
    const limitedItems = parsedImport.items.slice(0, 50);
    limitedItems.forEach((item) => {
      const normalizedLessons: CourseLesson[] =
        Array.isArray(item.lessons) && item.lessons.length > 0
          ? item.lessons.slice(0, 100).map((l, idx) => ({
              id: makeId('lsn'),
              chapter: (l.chapter?.trim() || `第${idx + 1}章`).slice(0, 80),
              title: (l.title || `课时 ${idx + 1}`).trim().slice(0, 120),
              durationMinutes: Math.max(1, Math.min(600, Number(l.durationMinutes) || 15)),
              type: l.type === 'document' ? 'document' : 'video',
              videoUrl:
                l.type === 'document'
                  ? undefined
                  : sanitizeMediaUrl(l.videoUrl, SAMPLE_VIDEO_URL),
              content: (l.content || '请认真学习本章节全部规范与实操要点。').slice(0, 3000),
            }))
          : [
              {
                id: makeId('lsn'),
                chapter: '第一章 · 课程导读',
                title: '课程概述',
                durationMinutes: 15,
                type: 'document',
                content: (item.summary || '企业内部培训课程').slice(0, 3000),
              },
            ];

      addCourse({
        title: item.title.trim().slice(0, 120),
        category: (item.category || '专业技术').slice(0, 40),
        instructor: (item.instructor || '培训讲师').slice(0, 60),
        targetDeptName: (item.targetDeptName || '全员必修').slice(0, 60),
        credits: Math.max(0, Math.min(100, Number(item.credits ?? 3))),
        isMandatory: Boolean(item.isMandatory),
        summary: (item.summary || '企业内部培训课程').slice(0, 500),
        coverUrl: sanitizeMediaUrl(item.coverUrl, GENERATED_IMAGES.safetyCourse),
        videoUrl: normalizedLessons.find((l) => l.type === 'video')?.videoUrl || SAMPLE_VIDEO_URL,
        durationMinutes: normalizedLessons.reduce((sum, l) => sum + l.durationMinutes, 0),
        lessons: normalizedLessons,
        visibility: item.visibility === 'draft' ? 'draft' : 'published',
      });
    });

    const extraNote =
      parsedImport.items.length > 50 ? '（单次最多导入 50 门，其余已自动跳过）' : '';
    notify(`已成功导入 ${limitedItems.length} 门课程${extraNote}`, 'success');
    setImportText('');
    setImportOpen(false);
  };

  if (mode === 'studio') {
    return (
      <CourseEditorStudio
        editingCourse={editingCourse}
        departments={departments}
        onCancel={() => {
          setEditingCourse(null);
          setMode('list');
        }}
        onSave={handleSaveFromStudio}
        notify={notify}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">线上课程库</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            管理企业在线课程资源、章节大纲与发布状态，支持单门精编或批量导入
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <FileUp className="w-3.5 h-3.5" />
            批量导入
          </button>
          <button
            type="button"
            onClick={openCreateStudio}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            新建课程
          </button>
        </div>
      </div>

      {/* Unified 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200/80 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-100 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">课程总数</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">已上架</p>
          <p className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">{stats.published}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">草稿箱</p>
          <p className="text-2xl font-bold font-mono text-amber-600 tabular-nums">{stats.draft}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">累计课时</p>
          <p className="text-2xl font-bold font-mono text-blue-600 tabular-nums">{stats.totalLessons}</p>
        </div>
      </div>

      {/* Filter & View Switch Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-200/60 rounded-xl gap-1">
          {[
            { id: 'all', label: '全部' },
            { id: 'published', label: '已发布' },
            { id: 'draft', label: '草稿' },
            { id: 'mandatory', label: '必修课' },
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

        <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索课程名称、分类或讲师..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              aria-label="卡片视图"
              className={`p-1.5 rounded-md ${
                viewLayout === 'grid' ? 'bg-slate-100 text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('table')}
              aria-label="列表视图"
              className={`p-1.5 rounded-md ${
                viewLayout === 'table' ? 'bg-slate-100 text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Course Content: Grid or Table */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">当前筛选条件下暂无课程</p>
          <p className="text-xs text-slate-400">可点击右上角「新建课程」或「批量导入」快速创建</p>
        </div>
      ) : viewLayout === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredCourses.map((c) => (
            <article
              key={c.id}
              className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-blue-300 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition-all"
            >
              <button
                type="button"
                onClick={() => setPreviewCourse(c)}
                className="relative aspect-video bg-slate-100 overflow-hidden text-left"
              >
                <SafeImage
                  src={c.coverUrl}
                  alt={c.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <span className="w-10 h-10 rounded-full bg-white/95 text-slate-900 grid place-items-center shadow">
                    <Eye className="w-4 h-4" />
                  </span>
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className={c.isMandatory ? 'text-amber-600 font-medium' : 'text-blue-600 font-medium'}>
                    {c.isMandatory ? '必修' : '选修'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{c.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{c.targetDeptName || '全员必修'}</span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 line-clamp-2 min-h-[2.5rem] leading-snug">
                  {c.title}
                </h3>

                <p className="text-[11px] text-slate-500 tabular-nums">
                  {c.instructor} · {c.lessons.length} 节 · {c.durationMinutes} 分钟 · {c.credits ?? 3} 学分
                </p>

                <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCourseVisibility(c.id)}
                    className={`text-xs font-medium hover:underline ${
                      c.visibility === 'published' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {c.visibility === 'published' ? '已发布' : '草稿（点击上架）'}
                  </button>

                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditStudio(c)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      aria-label={`编辑 ${c.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCourse(c.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      aria-label={`删除 ${c.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
          <table className="w-full text-sm text-left min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5">课程名称</th>
                <th className="py-3 px-4">分类 / 面向</th>
                <th className="py-3 px-4">讲师</th>
                <th className="py-3 px-4 text-right">课时 / 学分</th>
                <th className="py-3 px-4">状态</th>
                <th className="py-3 px-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCourses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <SafeImage src={c.coverUrl} alt={c.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate max-w-[280px]">{c.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {c.isMandatory ? '必修课' : '选修课'}
                          {c.sourcePlatform ? ` · ${c.sourcePlatform}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-slate-700 text-xs">{c.category}</p>
                    <p className="text-[11px] text-slate-400">{c.targetDeptName || '全员必修'}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs">{c.instructor}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                    {c.lessons.length}节 / <span className="text-blue-600">{c.credits ?? 3}分</span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleCourseVisibility(c.id)}
                      className={`text-xs font-medium hover:underline ${
                        c.visibility === 'published' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {c.visibility === 'published' ? '已发布' : '草稿'}
                    </button>
                  </td>
                  <td className="py-3 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewCourse(c)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                        title="预览课程视频与封面"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditStudio(c)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                        aria-label={`编辑 ${c.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCourse(c.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        aria-label={`删除 ${c.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Batch Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-slate-200 shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">批量导入课程</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  上传或粘贴标准 JSON 课程包，系统自动校验课程标题与章节结构
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 border border-slate-200/70 rounded-xl px-4 py-3">
                <div className="text-xs text-slate-600">
                  支持一次导入单门或多门课程（含多章节视频/图文课时）
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={downloadImportTemplate}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    下载模板
                  </button>
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" />
                    选择 JSON 文件
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">课程包内容（JSON）</label>
                <textarea
                  rows={8}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='[{"title": "示例课程", "category": "安全规范", "instructor": "张工", "credits": 3, "lessons": [{"title": "第一节", "type": "video", "durationMinutes": 15}]}]'
                  className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {parsedImport.error && (
                <p className="text-xs text-rose-600">{parsedImport.error}</p>
              )}

              {parsedImport.items.length > 0 && (
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-emerald-800">
                    解析成功，待导入 {parsedImport.items.length} 门课程：
                  </p>
                  <ul className="space-y-1 text-xs text-emerald-900/90 max-h-28 overflow-y-auto">
                    {parsedImport.items.map((item, idx) => (
                      <li key={`${item.title}-${idx}`} className="truncate">
                        {idx + 1}. {item.title} · {item.category || '专业技术'} ·{' '}
                        {Array.isArray(item.lessons) && item.lessons.length > 0
                          ? `${item.lessons.length} 节课时`
                          : '1 节导读'}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                disabled={parsedImport.items.length === 0}
                onClick={confirmBatchImport}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg"
              >
                确认导入（{parsedImport.items.length} 门）
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course Video & Cover Preview Modal */}
      {previewCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-slate-200 shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900 truncate pr-4">
                预览：{previewCourse.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewCourse(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-slate-950">
              <video
                src={
                  previewCourse.lessons.find((l) => l.type === 'video')?.videoUrl ||
                  previewCourse.videoUrl ||
                  SAMPLE_VIDEO_URL
                }
                poster={previewCourse.coverUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
            </div>
            <div className="p-5 space-y-2 text-xs text-slate-600">
              <p>
                分类：{previewCourse.category} · 讲师：{previewCourse.instructor} · 面向：
                {previewCourse.targetDeptName || '全员必修'} · {previewCourse.credits ?? 3} 学分
              </p>
              <p className="text-slate-700 leading-relaxed">{previewCourse.summary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

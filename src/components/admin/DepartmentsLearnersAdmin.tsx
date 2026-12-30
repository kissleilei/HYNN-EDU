import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  Building2,
  CheckCircle2,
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
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { escapeCsvCell } from '../../lib/security';
import {
  ROLE_TRACK_LABELS,
  type Department,
  type LearnerRecord,
  type RoleTrack,
} from '../../types';
import {
  buildProgressRows,
  LearnerProgressDetailModal,
  LearningProgressTab,
} from './LearningProgressTab';

interface DepartmentsAdminPanelProps {
  onJumpToLearners: (deptId: string) => void;
  onJumpToProgress: (deptId: string) => void;
  tabBar?: ReactNode;
}

const MAX_CSV_BYTES = 1024 * 1024;
const MAX_IMPORT_LEARNERS = 200;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeTrackInput(raw: string): RoleTrack {
  const v = raw.trim().toLowerCase();
  if (v === 'manager' || v.includes('管理')) return 'manager';
  if (v === 'technical' || v.includes('技术') || v.includes('研发') || v.includes('工程')) {
    return 'technical';
  }
  return 'general';
}

export function DepartmentsAdminPanel({
  onJumpToLearners,
  onJumpToProgress,
  tabBar,
}: DepartmentsAdminPanelProps) {
  const {
    departments,
    learners,
    courses,
    enrollments,
    addDepartment,
    updateDepartment,
    toggleDepartmentVisibility,
    deleteDepartment,
    notify,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptLead, setDeptLead] = useState('');
  const [deptMembers, setDeptMembers] = useState('10');

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<Department | null>(null);

  const allProgressRows = useMemo(
    () => buildProgressRows(learners, courses, enrollments),
    [learners, courses, enrollments],
  );

  const stats = useMemo(() => {
    const activeDepts = departments.filter((d) => d.visibility === 'published').length;
    const totalQuota = departments.reduce((s, d) => s + (d.memberCount || 0), 0);
    const assignedCount = learners.filter((l) => Boolean(l.departmentId)).length;
    const avgProgress =
      allProgressRows.length > 0
        ? Math.round(
            allProgressRows.reduce((s, r) => s + r.progressPercent, 0) / allProgressRows.length,
          )
        : 0;
    return {
      totalDepts: departments.length,
      activeDepts,
      totalQuota,
      assignedCount,
      avgProgress,
    };
  }, [departments, learners, allProgressRows]);

  const deptMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      { total: number; active: number; avgPct: number; totalMins: number }
    >();
    for (const d of departments) {
      const members = learners.filter((l) => l.departmentId === d.id);
      const active = members.filter((l) => l.status === 'active').length;
      const rows = allProgressRows.filter((r) => r.learner.departmentId === d.id);
      const avgPct =
        rows.length > 0
          ? Math.round(rows.reduce((s, r) => s + r.progressPercent, 0) / rows.length)
          : 0;
      const totalMins = members.reduce((s, l) => s + (l.studyMinutes ?? 0), 0);
      map.set(d.id, { total: members.length, active, avgPct, totalMins });
    }
    return map;
  }, [departments, learners, allProgressRows]);

  const filteredDepts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((d) => {
      if (statusFilter !== 'all' && d.visibility !== statusFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.leadName || '').toLowerCase().includes(q)
      );
    });
  }, [departments, statusFilter, search]);

  const unassignedCount = useMemo(
    () => learners.filter((l) => !l.departmentId || !departments.some((d) => d.id === l.departmentId)).length,
    [learners, departments],
  );

  const openCreateModal = () => {
    setEditingId(null);
    setDeptName('');
    setDeptCode('');
    setDeptLead('');
    setDeptMembers('10');
    setModalOpen(true);
  };

  const openEditModal = (d: Department) => {
    setEditingId(d.id);
    setDeptName(d.name);
    setDeptCode(d.code);
    setDeptLead(d.leadName);
    setDeptMembers(String(d.memberCount));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !deptCode.trim()) return;
    const payload = {
      name: deptName.trim().slice(0, 80),
      code: deptCode.trim().toUpperCase().slice(0, 32),
      leadName: deptLead.trim().slice(0, 60),
      memberCount: Math.max(0, Math.min(10000, Number(deptMembers) || 0)),
    };
    if (editingId) {
      updateDepartment(editingId, payload);
    } else {
      addDepartment(payload);
    }
    closeModal();
  };

  const exportDepartmentsCsv = () => {
    const header = '部门编码,部门名称,负责人,状态,在册人数,在岗人数,编制人数,平均进度(%),累计学时(分钟)\n';
    const rows = filteredDepts.map((d) => {
      const m = deptMetricsMap.get(d.id) || { total: 0, active: 0, avgPct: 0, totalMins: 0 };
      return [
        escapeCsvCell(d.code),
        escapeCsvCell(d.name),
        escapeCsvCell(d.leadName || '—'),
        escapeCsvCell(d.visibility === 'published' ? '启用中' : '已归档'),
        escapeCsvCell(m.total),
        escapeCsvCell(m.active),
        escapeCsvCell(d.memberCount),
        escapeCsvCell(m.avgPct),
        escapeCsvCell(m.totalMins),
      ].join(',');
    });
    const blob = new Blob([`\uFEFF${header}${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-部门管理台账.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(`已导出 ${filteredDepts.length} 条部门记录`, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Page Header or Embedded Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {tabBar ? (
          tabBar
        ) : (
          <div>
            <h2 className="text-lg font-bold text-slate-900">部门管理</h2>
            <p className="text-xs text-slate-500 mt-1">
              维护企业组织架构、部门编码、负责人与编制人数，并联动学员归属及学习进度统计
            </p>
          </div>
        )}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportDepartmentsCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            导出 CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            新增部门
          </button>
        </div>
      </div>

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">部门总数</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.totalDepts}
            </span>
            <span className="text-xs text-slate-400">个</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">启用中部门</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-emerald-600 font-mono tabular-nums">
              {stats.activeDepts}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              / {stats.totalDepts} 个
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">已归属 / 编制人数</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.assignedCount}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              / {stats.totalQuota} 人
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">整体学习进度</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-blue-600 font-mono tabular-nums">
              {stats.avgProgress}%
            </span>
          </div>
        </div>
      </div>

      {/* Unassigned alert banner if any */}
      {unassignedCount > 0 && (
        <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
          <span>当前有 {unassignedCount} 名学员处于“未分配部门”状态，建议及时归属至对应部门。</span>
          <button
            type="button"
            onClick={() => onJumpToLearners('unassigned')}
            className="font-semibold text-amber-900 hover:underline whitespace-nowrap"
          >
            前往学员管理处理 →
          </button>
        </div>
      )}

      {/* Filter & View Switch Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { id: 'all' as const, label: '全部', count: departments.length },
            {
              id: 'published' as const,
              label: '启用中',
              count: departments.filter((d) => d.visibility === 'published').length,
            },
            {
              id: 'archived' as const,
              label: '已归档',
              count: departments.filter((d) => d.visibility === 'archived').length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索部门名称、编码或负责人..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="卡片视图"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="列表视图"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDepts.map((d) => {
            const m = deptMetricsMap.get(d.id) || { total: 0, active: 0, avgPct: 0, totalMins: 0 };
            const fillRatio =
              d.memberCount > 0 ? Math.min(100, Math.round((m.total / d.memberCount) * 100)) : 0;
            const archived = d.visibility === 'archived';

            return (
              <div
                key={d.id}
                className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  archived
                    ? 'border-slate-200/60 opacity-80'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">{d.code}</span>
                        <span
                          className={`text-[11px] font-medium ${
                            archived ? 'text-slate-400' : 'text-emerald-700'
                          }`}
                        >
                          {archived ? '已归档' : '启用中'}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 truncate">{d.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        负责人：{d.leadName || '暂未指定'}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(d)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        aria-label={`编辑 ${d.name}`}
                        title="编辑部门"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleDepartmentVisibility(d.id)}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        aria-label={archived ? `启用 ${d.name}` : `归档 ${d.name}`}
                        title={archived ? '恢复启用' : '归档部门'}
                      >
                        {archived ? (
                          <ArchiveRestore className="w-4 h-4" />
                        ) : (
                          <Archive className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(d)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        aria-label={`删除 ${d.name}`}
                        title="删除部门"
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
                        {m.total} / {d.memberCount} 人（在岗 {m.active}）
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-700 rounded-full transition-all"
                        style={{ width: `${fillRatio}%` }}
                      />
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">平均学习进度</span>
                      <span className="font-mono font-semibold text-blue-600 tabular-nums">
                        {m.avgPct}% · {m.totalMins}m
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          m.avgPct >= 100
                            ? 'bg-emerald-500'
                            : m.avgPct > 0
                              ? 'bg-blue-600'
                              : 'bg-slate-300'
                        }`}
                        style={{ width: `${m.avgPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onJumpToLearners(d.id)}
                    className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                  >
                    <Users className="w-3.5 h-3.5" />
                    查看学员（{m.total}）
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToProgress(d.id)}
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    学习进度
                  </button>
                </div>
              </div>
            );
          })}

          {filteredDepts.length === 0 && (
            <div className="md:col-span-2 xl:col-span-3 bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-2">
              <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">暂无匹配的部门记录</p>
              <p className="text-xs text-slate-400">可尝试调整筛选条件，或点击右上角「新增部门」</p>
            </div>
          )}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-5">部门名称 / 编码</th>
                <th className="py-3 px-4">负责人</th>
                <th className="py-3 px-4">状态</th>
                <th className="py-3 px-4 text-right">在册 / 编制</th>
                <th className="py-3 px-4 w-44">学习进度</th>
                <th className="py-3 px-4 text-right">累计学时</th>
                <th className="py-3 px-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDepts.map((d) => {
                const m = deptMetricsMap.get(d.id) || { total: 0, active: 0, avgPct: 0, totalMins: 0 };
                const archived = d.visibility === 'archived';
                return (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{d.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{d.code}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      {d.leadName || '暂未指定'}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleDepartmentVisibility(d.id)}
                        className={`text-xs font-semibold hover:underline ${
                          archived ? 'text-slate-400' : 'text-emerald-700'
                        }`}
                      >
                        {archived ? '已归档' : '启用中'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      <span className="font-semibold text-slate-900">{m.total}</span>
                      <span className="text-slate-400"> / {d.memberCount}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              m.avgPct >= 100
                                ? 'bg-emerald-500'
                                : m.avgPct > 0
                                  ? 'bg-blue-600'
                                  : 'bg-slate-300'
                            }`}
                            style={{ width: `${m.avgPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-700 w-9 text-right tabular-nums">
                          {m.avgPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {m.totalMins}m
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onJumpToLearners(d.id)}
                          className="px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-md"
                        >
                          学员
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToProgress(d.id)}
                          className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md"
                        >
                          进度
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(d)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                          aria-label={`编辑 ${d.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(d)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          aria-label={`删除 ${d.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredDepts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                    暂无匹配的部门记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Department Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? '编辑部门' : '新增部门'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">配置部门名称、编码、负责人与编制人数</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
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
                  maxLength={80}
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
                    maxLength={32}
                    placeholder="如：BAT-05"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">编制人数</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={deptMembers}
                    onChange={(e) => setDeptMembers(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">部门负责人</label>
                <input
                  value={deptLead}
                  onChange={(e) => setDeptLead(e.target.value)}
                  maxLength={60}
                  placeholder="负责人姓名"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingId ? '保存修改' : '创建部门'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Department Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-6 space-y-2.5">
              <h3 className="text-base font-bold text-slate-900">确认删除部门？</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                即将删除「<strong className="text-slate-900">{confirmDelete.name}</strong>」。
                {(() => {
                  const count = deptMetricsMap.get(confirmDelete.id)?.total || 0;
                  return count > 0
                    ? `该部门下仍有 ${count} 名在册学员，删除后这些学员将自动归入“未分配部门”，学习记录不受影响。`
                    : '该部门下当前没有在册学员，可安全删除。';
                })()}
              </p>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteDepartment(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface LearnersAdminPanelProps {
  deptFilter: string;
  onDeptFilterChange: (deptId: string) => void;
  tabBar?: ReactNode;
}

interface CsvImportDraft {
  employeeId: string;
  name: string;
  departmentName: string;
  departmentId: string;
  position: string;
  level: string;
  track: RoleTrack;
  tenureLabel: string;
  skills: string[];
  duplicate: boolean;
  invalidReason?: string;
}

export function LearnersAdminPanel({
  deptFilter,
  onDeptFilterChange,
  tabBar,
}: LearnersAdminPanelProps) {
  const {
    departments,
    learners,
    courses,
    enrollments,
    addLearner,
    updateLearner,
    toggleLearnerStatus,
    batchSetLearnerStatus,
    batchUpdateLearnerDepartment,
    importLearnersBatch,
    deleteLearner,
    notify,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [trackFilter, setTrackFilter] = useState<'all' | RoleTrack>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchTargetDeptId, setBatchTargetDeptId] = useState('');

  // Detail & Delete modals
  const [detailLearner, setDetailLearner] = useState<LearnerRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<LearnerRecord | null>(null);

  // Create / Edit learner modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [empId, setEmpId] = useState('');
  const [lrnName, setLrnName] = useState('');
  const [lrnDeptId, setLrnDeptId] = useState('');
  const [lrnPos, setLrnPos] = useState('');
  const [lrnLevel, setLrnLevel] = useState('P5');
  const [lrnTrack, setLrnTrack] = useState<RoleTrack>('general');
  const [lrnTenure, setLrnTenure] = useState('正式员工 · 1年');
  const [lrnSkills, setLrnSkills] = useState('');

  // Batch CSV import modal
  const [importOpen, setImportOpen] = useState(false);
  const [importDrafts, setImportDrafts] = useState<CsvImportDraft[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allProgressRows = useMemo(
    () => buildProgressRows(learners, courses, enrollments),
    [learners, courses, enrollments],
  );

  const stats = useMemo(() => {
    const active = learners.filter((l) => l.status === 'active').length;
    const inactive = learners.length - active;
    const totalCredits = learners.reduce((s, l) => s + (l.credits ?? 0), 0);
    const avgCredits = learners.length > 0 ? Math.round((totalCredits / learners.length) * 10) / 10 : 0;
    const avgProgress =
      allProgressRows.length > 0
        ? Math.round(
            allProgressRows.reduce((s, r) => s + r.progressPercent, 0) / allProgressRows.length,
          )
        : 0;
    return {
      total: learners.length,
      active,
      inactive,
      avgCredits,
      avgProgress,
    };
  }, [learners, allProgressRows]);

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

  const filteredLearners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learners.filter((l) => {
      if (deptFilter === 'unassigned') {
        if (l.departmentId && departments.some((d) => d.id === l.departmentId)) return false;
      } else if (deptFilter !== 'all' && l.departmentId !== deptFilter) {
        return false;
      }
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (trackFilter !== 'all' && (l.track || 'general') !== trackFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.employeeId.toLowerCase().includes(q) ||
        l.position.toLowerCase().includes(q) ||
        l.departmentName.toLowerCase().includes(q) ||
        (l.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [learners, departments, deptFilter, statusFilter, trackFilter, search]);

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => filteredLearners.some((l) => l.id === id)),
    [selectedIds, filteredLearners],
  );
  const allVisibleSelected =
    filteredLearners.length > 0 && validSelectedIds.length === filteredLearners.length;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLearners.map((l) => l.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openCreateModal = () => {
    setEditingId(null);
    setEmpId('');
    setLrnName('');
    setLrnDeptId(
      deptFilter !== 'all' && deptFilter !== 'unassigned'
        ? deptFilter
        : departments[0]?.id || '',
    );
    setLrnPos('');
    setLrnLevel('P5');
    setLrnTrack('general');
    setLrnTenure('正式员工 · 1年');
    setLrnSkills('');
    setModalOpen(true);
  };

  const openEditModal = (l: LearnerRecord) => {
    setEditingId(l.id);
    setEmpId(l.employeeId);
    setLrnName(l.name);
    setLrnDeptId(l.departmentId || '');
    setLrnPos(l.position);
    setLrnLevel(l.level || 'P5');
    setLrnTrack(l.track || 'general');
    setLrnTenure(l.tenureLabel || '在职员工');
    setLrnSkills((l.skills || []).join(', '));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !lrnName.trim()) return;
    const dept = departments.find((d) => d.id === lrnDeptId);
    const skills = lrnSkills
      .split(/[,，、]/)
      .map((s) => s.trim().slice(0, 24))
      .filter(Boolean)
      .slice(0, 6);
    const payload = {
      employeeId: empId.trim().slice(0, 32),
      name: lrnName.trim().slice(0, 60),
      departmentId: dept?.id || '',
      departmentName: dept?.name || '未分配部门',
      position: lrnPos.trim().slice(0, 60) || '员工',
      level: lrnLevel.trim().slice(0, 20) || 'P4',
      track: lrnTrack,
      tenureLabel: lrnTenure.trim().slice(0, 40) || '正式员工',
      skills,
    };
    const ok = editingId ? updateLearner(editingId, payload) : addLearner(payload);
    if (ok) closeModal();
  };

  const exportLearnersCsv = () => {
    const header = '工号,姓名,部门,岗位,职级,岗位序列,司龄阶段,能力标签,状态,累计学时(分钟),年度学分,平均进度(%)\n';
    const rows = filteredLearners.map((l) => {
      const pStats = progressByLearner.get(l.id) || { total: 0, completed: 0, avg: 0 };
      return [
        escapeCsvCell(l.employeeId),
        escapeCsvCell(l.name),
        escapeCsvCell(l.departmentName),
        escapeCsvCell(l.position),
        escapeCsvCell(l.level || ''),
        escapeCsvCell(ROLE_TRACK_LABELS[l.track || 'general']),
        escapeCsvCell(l.tenureLabel || '在职员工'),
        escapeCsvCell((l.skills || []).join('/')),
        escapeCsvCell(l.status === 'active' ? '在岗' : '已停用'),
        escapeCsvCell(l.studyMinutes ?? 0),
        escapeCsvCell(l.credits ?? 0),
        escapeCsvCell(pStats.avg),
      ].join(',');
    });
    const blob = new Blob([`\uFEFF${header}${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-学员管理台账.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(`已导出 ${filteredLearners.length} 条学员记录`, 'success');
  };

  const downloadImportTemplate = () => {
    const sampleDept = departments[0]?.name || '综合管理部';
    const header = '工号,姓名,部门,岗位,职级,岗位序列,司龄阶段,能力标签\n';
    const sample = `1003901,林致远,${sampleDept},工艺工程师,P5,技术岗,新员工 · 3个月,SLM工艺/安全上岗\n`;
    const blob = new Blob([`\uFEFF${header}${sample}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-学员导入模板.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('已下载学员 CSV 导入模板', 'success');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      notify('CSV 文件不能超过 1MB', 'error');
      return;
    }
    try {
      const text = await file.text();
      const lines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        notify('未检测到有效的学员数据行（需包含表头与至少一条数据）', 'error');
        return;
      }
      const dataLines = lines.slice(1, MAX_IMPORT_LEARNERS + 1);
      if (lines.length - 1 > MAX_IMPORT_LEARNERS) {
        notify(`单次最多导入 ${MAX_IMPORT_LEARNERS} 条，已截取前 ${MAX_IMPORT_LEARNERS} 条预览`, 'info');
      }

      const existingIds = new Set(learners.map((l) => l.employeeId.trim().toLowerCase()));
      const seenBatch = new Set<string>();
      const drafts: CsvImportDraft[] = dataLines.map((line) => {
        const cols = parseCsvLine(line);
        const empCode = (cols[0] || '').slice(0, 32);
        const name = (cols[1] || '').slice(0, 60);
        const rawDept = (cols[2] || '').slice(0, 80);
        const position = (cols[3] || '员工').slice(0, 60);
        const level = (cols[4] || 'P4').slice(0, 20);
        const track = normalizeTrackInput(cols[5] || '');
        const tenureLabel = (cols[6] || '正式员工').slice(0, 40);
        const skills = (cols[7] || '')
          .split(/[/|、，]/)
          .map((s) => s.trim().slice(0, 24))
          .filter(Boolean)
          .slice(0, 6);

        const matchedDept = departments.find(
          (d) => d.name === rawDept || d.code.toLowerCase() === rawDept.toLowerCase(),
        );
        const normKey = empCode.toLowerCase();
        const duplicate = Boolean(normKey && (existingIds.has(normKey) || seenBatch.has(normKey)));
        if (normKey) seenBatch.add(normKey);

        let invalidReason: string | undefined;
        if (!empCode) invalidReason = '缺少工号';
        else if (!name) invalidReason = '缺少姓名';
        else if (duplicate) invalidReason = '工号已存在';

        return {
          employeeId: empCode,
          name,
          departmentId: matchedDept?.id || '',
          departmentName: matchedDept?.name || '未分配部门',
          position,
          level,
          track,
          tenureLabel,
          skills,
          duplicate,
          invalidReason,
        };
      });
      setImportDrafts(drafts);
      setImportOpen(true);
    } catch {
      notify('文件读取失败，请确认使用 UTF-8 编码的 CSV 文件', 'error');
    }
  };

  const confirmBatchImport = () => {
    const valid = importDrafts.filter((d) => !d.invalidReason);
    if (valid.length === 0) {
      notify('没有可导入的有效学员记录', 'info');
      return;
    }
    importLearnersBatch(
      valid.map((d) => ({
        employeeId: d.employeeId,
        name: d.name,
        departmentId: d.departmentId,
        departmentName: d.departmentName,
        position: d.position,
        level: d.level,
        track: d.track,
        tenureLabel: d.tenureLabel,
        skills: d.skills,
      })),
    );
    setImportOpen(false);
    setImportDrafts([]);
  };

  const activeDetailRows = useMemo(() => {
    if (!detailLearner) return [];
    return allProgressRows.filter((r) => r.learner.id === detailLearner.id);
  }, [detailLearner, allProgressRows]);

  const validImportCount = importDrafts.filter((d) => !d.invalidReason).length;

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Page Header or Embedded Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {tabBar ? (
          tabBar
        ) : (
          <div>
            <h2 className="text-lg font-bold text-slate-900">学员管理</h2>
            <p className="text-xs text-slate-500 mt-1">
              管理全员培训档案、岗位序列与在岗状态，支持批量导入导出及跨部门调动
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <FileUp className="w-3.5 h-3.5" />
            导入 CSV
          </button>
          <button
            type="button"
            onClick={exportLearnersCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            导出 CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            新增学员
          </button>
        </div>
      </div>

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">学员总数</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-slate-400">人</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">在岗学员</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-emerald-600 font-mono tabular-nums">
              {stats.active}
            </span>
            <span className="text-xs text-slate-400">人</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">已停用</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-500 font-mono tabular-nums">
              {stats.inactive}
            </span>
            <span className="text-xs text-slate-400">人</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">人均学分 / 进度</p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-blue-600 font-mono tabular-nums">
              {stats.avgCredits}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              分 · {stats.avgProgress}%
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { key: 'all' as const, label: '全部', count: learners.length },
            { key: 'active' as const, label: '在岗', count: stats.active },
            { key: 'inactive' as const, label: '已停用', count: stats.inactive },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                statusFilter === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={deptFilter}
            onChange={(e) => onDeptFilterChange(e.target.value)}
            aria-label="筛选部门"
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">全部部门</option>
            <option value="unassigned">未分配部门</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as 'all' | RoleTrack)}
            aria-label="筛选岗位序列"
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">全部序列</option>
            <option value="technical">技术岗</option>
            <option value="manager">管理岗</option>
            <option value="general">通用岗</option>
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
          <button
            type="button"
            onClick={downloadImportTemplate}
            className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
          >
            下载导入模板
          </button>
        </div>
      </div>

      {/* Contextual Batch Action Bar */}
      {validSelectedIds.length > 0 && (
        <div className="bg-blue-50/90 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            已选择 <span className="font-mono tabular-nums">{validSelectedIds.length}</span> 名学员
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <select
                value={batchTargetDeptId}
                onChange={(e) => setBatchTargetDeptId(e.target.value)}
                aria-label="选择目标部门"
                className="text-xs bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-slate-700"
              >
                <option value="">调整至未分配部门</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  batchUpdateLearnerDepartment(validSelectedIds, batchTargetDeptId);
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                应用调动
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                batchSetLearnerStatus(validSelectedIds, 'active');
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-white border border-emerald-200 hover:bg-emerald-50 rounded-lg"
            >
              <UserCheck className="w-3.5 h-3.5" />
              批量启用
            </button>
            <button
              type="button"
              onClick={() => {
                batchSetLearnerStatus(validSelectedIds, 'inactive');
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              <UserX className="w-3.5 h-3.5" />
              批量停用
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-500 hover:text-slate-800 px-2"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Learner Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[940px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 pl-5 pr-2 w-10">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAll}
                  aria-label="全选当前列表学员"
                  className="rounded border-slate-300 accent-blue-600"
                />
              </th>
              <th className="py-3 px-3">员工信息</th>
              <th className="py-3 px-4">部门 / 岗位</th>
              <th className="py-3 px-4">序列 / 能力</th>
              <th className="py-3 px-4 w-44">学习进度</th>
              <th className="py-3 px-4 text-right">学时 / 学分</th>
              <th className="py-3 px-4">状态</th>
              <th className="py-3 px-5 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLearners.map((l) => {
              const pStats = progressByLearner.get(l.id) || { total: 0, completed: 0, avg: 0 };
              const checked = validSelectedIds.includes(l.id);
              return (
                <tr key={l.id} className={checked ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}>
                  <td className="py-3.5 pl-5 pr-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelectOne(l.id)}
                      aria-label={`选择 ${l.name}`}
                      className="rounded border-slate-300 accent-blue-600"
                    />
                  </td>
                  <td className="py-3.5 px-3">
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
                    <p className="text-xs text-slate-700">
                      {ROLE_TRACK_LABELS[l.track || 'general']}
                      {l.tenureLabel ? ` · ${l.tenureLabel}` : ''}
                    </p>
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
                        onClick={() => openEditModal(l)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        aria-label={`编辑 ${l.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(l)}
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
                <td colSpan={8} className="py-10 text-center text-slate-400 text-sm">
                  未找到匹配的学员记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Learner Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? '编辑学员档案' : '新增学员'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  维护员工工号、归属部门、岗位序列及能力标签
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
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
                    maxLength={32}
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
                    maxLength={60}
                    placeholder="学员姓名"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">所属部门</label>
                  <select
                    value={lrnDeptId}
                    onChange={(e) => setLrnDeptId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="">未分配部门</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">岗位</label>
                  <input
                    value={lrnPos}
                    onChange={(e) => setLrnPos(e.target.value)}
                    maxLength={60}
                    placeholder="如：工艺工程师"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">岗位序列</label>
                  <select
                    value={lrnTrack}
                    onChange={(e) => setLrnTrack(e.target.value as RoleTrack)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="technical">技术岗</option>
                    <option value="manager">管理岗</option>
                    <option value="general">通用岗</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">职级</label>
                  <input
                    value={lrnLevel}
                    onChange={(e) => setLrnLevel(e.target.value)}
                    maxLength={20}
                    placeholder="如：P5 / M1"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">司龄阶段</label>
                  <input
                    value={lrnTenure}
                    onChange={(e) => setLrnTenure(e.target.value)}
                    maxLength={40}
                    placeholder="如：新员工 · 2个月"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    能力标签（逗号分隔，最多 6 个）
                  </label>
                  <input
                    value={lrnSkills}
                    onChange={(e) => setLrnSkills(e.target.value)}
                    placeholder="如：SLM工艺, 安全上岗"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingId ? '保存档案' : '新增学员'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Batch CSV Import Preview Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">批量导入学员预览</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  共解析 {importDrafts.length} 条记录，其中可导入{' '}
                  <strong className="text-emerald-700">{validImportCount}</strong> 条，自动跳过{' '}
                  <strong className="text-slate-700">{importDrafts.length - validImportCount}</strong>{' '}
                  条重复或无效行
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImportOpen(false);
                  setImportDrafts([]);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto flex-1">
              <table className="w-full text-xs text-left min-w-[600px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4">工号</th>
                    <th className="py-2.5 px-3">姓名</th>
                    <th className="py-2.5 px-3">部门</th>
                    <th className="py-2.5 px-3">岗位 / 序列</th>
                    <th className="py-2.5 px-4">校验状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importDrafts.map((row, idx) => (
                    <tr
                      key={`${row.employeeId}-${idx}`}
                      className={row.invalidReason ? 'bg-slate-50/70 text-slate-400' : ''}
                    >
                      <td className="py-2.5 px-4 font-mono">{row.employeeId || '—'}</td>
                      <td className="py-2.5 px-3 font-medium">{row.name || '—'}</td>
                      <td className="py-2.5 px-3">{row.departmentName}</td>
                      <td className="py-2.5 px-3">
                        {row.position} · {ROLE_TRACK_LABELS[row.track]}
                      </td>
                      <td className="py-2.5 px-4">
                        {row.invalidReason ? (
                          <span className="text-amber-700 font-medium">跳过：{row.invalidReason}</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">可导入</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setImportOpen(false);
                  setImportDrafts([]);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                disabled={validImportCount === 0}
                onClick={confirmBatchImport}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg"
              >
                确认导入（{validImportCount}）
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Learner Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-6 space-y-2.5">
              <h3 className="text-base font-bold text-slate-900">确认移除学员？</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                即将从台账移除「<strong className="text-slate-900">{confirmDelete.name}</strong>」（工号{' '}
                <span className="font-mono">{confirmDelete.employeeId}</span>）。移除后无法在学员列表中检索，可先导出备份或改用“停用”状态保留档案。
              </p>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLearner(confirmDelete.id);
                  setSelectedIds((prev) => prev.filter((id) => id !== confirmDelete.id));
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                确认移除
              </button>
            </div>
          </div>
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

interface ProgressAdminPanelProps {
  deptFilter: string;
  onDeptFilterChange: (deptId: string) => void;
}

export function ProgressAdminPanel({
  deptFilter,
  onDeptFilterChange,
}: ProgressAdminPanelProps) {
  const { learners, courses, enrollments } = useApp();

  const allProgressRows = useMemo(
    () => buildProgressRows(learners, courses, enrollments),
    [learners, courses, enrollments],
  );

  const stats = useMemo(() => {
    const total = allProgressRows.length;
    const completed = allProgressRows.filter((r) => r.status === 'completed').length;
    const inProgress = allProgressRows.filter((r) => r.status === 'in_progress').length;
    const avg =
      total > 0
        ? Math.round(allProgressRows.reduce((s, r) => s + r.progressPercent, 0) / total)
        : 0;
    return { total, completed, inProgress, avg };
  }, [allProgressRows]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">学习进度</h2>
        <p className="text-xs text-slate-500 mt-1">
          按部门、课程或学员维度实时追踪完课率与课时完成情况，支持导出明细报表
        </p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">追踪任务人次</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-slate-400">人次</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">已完课人次</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-emerald-600 font-mono tabular-nums">
              {stats.completed}
            </span>
            <span className="text-xs text-slate-400">人次</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">学习中人次</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-amber-600 font-mono tabular-nums">
              {stats.inProgress}
            </span>
            <span className="text-xs text-slate-400">人次</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">平均学习进度</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-blue-600 font-mono tabular-nums">
              {stats.avg}%
            </span>
          </div>
        </div>
      </div>

      <LearningProgressTab deptFilter={deptFilter} onDeptFilterChange={onDeptFilterChange} />
    </div>
  );
}

interface PeopleAdminPanelProps {
  activeTab: 'learners' | 'depts';
  onTabChange: (tab: 'learners' | 'depts') => void;
  deptFilter: string;
  onDeptFilterChange: (deptId: string) => void;
  onJumpToProgress: (deptId: string) => void;
}

export function PeopleAdminPanel({
  activeTab,
  onTabChange,
  deptFilter,
  onDeptFilterChange,
  onJumpToProgress,
}: PeopleAdminPanelProps) {
  const { learners, departments } = useApp();

  const tabBar = (
    <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit">
      {[
        { id: 'learners' as const, label: '学员管理', count: learners.length, icon: Users },
        { id: 'depts' as const, label: '部门管理', count: departments.length, icon: Building2 },
      ].map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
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
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">人员管理</h2>
        <p className="text-xs text-slate-500 mt-1">
          统一管理学员档案与部门组织架构，支持批量导入导出、跨部门调动与状态维护
        </p>
      </div>

      {activeTab === 'learners' ? (
        <LearnersAdminPanel
          deptFilter={deptFilter}
          onDeptFilterChange={onDeptFilterChange}
          tabBar={tabBar}
        />
      ) : (
        <DepartmentsAdminPanel
          onJumpToLearners={(deptId) => {
            onDeptFilterChange(deptId);
            onTabChange('learners');
          }}
          onJumpToProgress={onJumpToProgress}
          tabBar={tabBar}
        />
      )}
    </div>
  );
}

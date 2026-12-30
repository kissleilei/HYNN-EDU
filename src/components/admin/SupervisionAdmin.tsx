import { useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Download, Search, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { escapeCsvCell } from '../../lib/security';
import type { LearnerRecord, ReminderRecord, TrainingTask } from '../../types';

type MatrixStatus = 'completed' | 'in_progress' | 'not_started';

interface SupervisionRow {
  key: string;
  task: TrainingTask;
  learner: LearnerRecord;
  coursePct: number | null;
  examStatus: 'passed' | 'pending_grade' | 'failed' | 'none' | 'not_required';
  status: MatrixStatus;
  latestReminder: ReminderRecord | null;
}

const CHANNELS: ReminderRecord['channel'][] = ['企微消息', '钉钉通知', '飞书提醒', '站内通知'];

export function SupervisionAdminPanel() {
  const {
    learners,
    departments,
    trainingTasks,
    enrollments,
    submissions,
    reminders,
    sendReminders,
    deleteReminder,
    notify,
  } = useApp();

  const publishedTasks = useMemo(
    () => trainingTasks.filter((t) => t.visibility === 'published'),
    [trainingTasks],
  );

  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | MatrixStatus>('all');
  const [keyword, setKeyword] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const [remindModalOpen, setRemindModalOpen] = useState(false);
  const [remindTargets, setRemindTargets] = useState<
    { taskId: string; taskTitle: string; learner: LearnerRecord }[]
  >([]);
  const [channel, setChannel] = useState<ReminderRecord['channel']>('企微消息');
  const [message, setMessage] = useState('');

  // Compute real-time completion matrix across active learners × published tasks
  const allRows = useMemo<SupervisionRow[]>(() => {
    const activeLearners = learners.filter((l) => l.status === 'active');
    const out: SupervisionRow[] = [];

    for (const task of publishedTasks) {
      const targetLearners =
        task.targetDeptName === '全员必修'
          ? activeLearners
          : activeLearners.filter((l) => l.departmentName === task.targetDeptName);

      for (const learner of targetLearners) {
        const hasCourse = Boolean(task.linkedCourseId);
        const coursePct = hasCourse
          ? enrollments.find(
              (e) => e.userId === learner.id && e.courseId === task.linkedCourseId,
            )?.progressPercent || 0
          : null;

        let examStatus: SupervisionRow['examStatus'] = 'not_required';
        if (task.linkedExamId) {
          const userSubs = submissions.filter(
            (s) => s.userId === learner.id && s.examId === task.linkedExamId,
          );
          if (userSubs.some((s) => s.status === 'passed')) examStatus = 'passed';
          else if (userSubs.some((s) => s.status === 'pending_grade')) examStatus = 'pending_grade';
          else if (userSubs.some((s) => s.status === 'failed')) examStatus = 'failed';
          else examStatus = 'none';
        }

        const courseDone = !hasCourse || (coursePct ?? 0) >= 100;
        const examDone = examStatus === 'not_required' || examStatus === 'passed';

        let status: MatrixStatus = 'not_started';
        if (courseDone && examDone) status = 'completed';
        else if ((coursePct ?? 0) > 0 || examStatus !== 'none' && examStatus !== 'not_required') {
          status = 'in_progress';
        }

        const latestReminder =
          reminders.find((r) => r.taskId === task.id && r.learnerId === learner.id) || null;

        out.push({
          key: `${task.id}__${learner.id}`,
          task,
          learner,
          coursePct,
          examStatus,
          status,
          latestReminder,
        });
      }
    }
    return out;
  }, [learners, publishedTasks, enrollments, submissions, reminders]);

  const kpis = useMemo(() => {
    const total = allRows.length;
    const completed = allRows.filter((r) => r.status === 'completed').length;
    const inProgress = allRows.filter((r) => r.status === 'in_progress').length;
    const notStarted = allRows.filter((r) => r.status === 'not_started').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, notStarted, rate };
  }, [allRows]);

  const filteredRows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return allRows.filter((row) => {
      if (taskFilter !== 'all' && row.task.id !== taskFilter) return false;
      if (deptFilter !== 'all' && row.learner.departmentName !== deptFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (
        kw &&
        !row.learner.name.toLowerCase().includes(kw) &&
        !row.learner.employeeId.toLowerCase().includes(kw) &&
        !row.task.title.toLowerCase().includes(kw)
      ) {
        return false;
      }
      return true;
    });
  }, [allRows, taskFilter, deptFilter, statusFilter, keyword]);

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    const incomplete = filteredRows.filter((r) => r.status !== 'completed');
    const allSelected = incomplete.length > 0 && incomplete.every((r) => selectedKeys.has(r.key));
    if (allSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(incomplete.map((r) => r.key)));
    }
  };

  const openRemindModal = (rows: SupervisionRow[]) => {
    const targets = rows.map((r) => ({
      taskId: r.task.id,
      taskTitle: r.task.title,
      learner: r.learner,
    }));
    if (targets.length === 0) {
      notify('当前没有需要催学的未完成学员', 'info');
      return;
    }
    setRemindTargets(targets);
    setMessage(
      targets.length === 1
        ? `您好，请尽快完成必修任务「${targets[0].taskTitle}」，注意截止日期并及时完成关联考核。`
        : '温馨提示：您有尚未完成的培训任务，请尽快登录 HYNNEDU 学员端完成课程学习与考试验收。',
    );
    setRemindModalOpen(true);
  };

  const confirmSendReminders = () => {
    sendReminders(remindTargets, channel, message);
    setRemindModalOpen(false);
    setSelectedKeys(new Set());
  };

  const exportIncompleteCsv = () => {
    const rows = filteredRows.filter((r) => r.status !== 'completed');
    if (rows.length === 0) {
      notify('当前筛选条件下无未完成记录', 'info');
      return;
    }
    const header = '任务名称,截止日期,工号,姓名,部门,岗位,课程进度,考试状态,当前状态,最近催学状态\n';
    const body = rows
      .map((r) => {
        const examText =
          r.examStatus === 'passed'
            ? '已通过'
            : r.examStatus === 'pending_grade'
              ? '待阅卷'
              : r.examStatus === 'failed'
                ? '未通过'
                : r.examStatus === 'not_required'
                  ? '无考试'
                  : '未参加';
        const stText = r.status === 'in_progress' ? '进行中' : '未开始';
        const remText = r.latestReminder
          ? r.latestReminder.status === 'completed'
            ? '已核销'
            : r.latestReminder.status === 'acknowledged'
              ? '已签收'
              : '待响应'
          : '未催学';
        return [
          escapeCsvCell(r.task.title),
          escapeCsvCell(r.task.deadline),
          escapeCsvCell(r.learner.employeeId),
          escapeCsvCell(r.learner.name),
          escapeCsvCell(r.learner.departmentName),
          escapeCsvCell(r.learner.position),
          escapeCsvCell(r.coursePct !== null ? `${r.coursePct}%` : '无需'),
          escapeCsvCell(examText),
          escapeCsvCell(stText),
          escapeCsvCell(remText),
        ].join(',');
      })
      .join('\n');

    const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HYNNEDU-未完成培训督学名单.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(`已导出 ${rows.length} 条未完成督学名单`, 'success');
  };

  const selectedRows = filteredRows.filter((r) => selectedKeys.has(r.key));
  const incompleteFiltered = filteredRows.filter((r) => r.status !== 'completed');

  const statusMeta = (status: MatrixStatus) => {
    if (status === 'completed') return { label: '已完成', cls: 'text-emerald-700 font-medium' };
    if (status === 'in_progress') return { label: '进行中', cls: 'text-blue-600 font-medium' };
    return { label: '未开始', cls: 'text-rose-600 font-medium' };
  };

  const examText = (st: SupervisionRow['examStatus']) => {
    if (st === 'passed') return '已通过';
    if (st === 'pending_grade') return '待阅卷';
    if (st === 'failed') return '未通过';
    if (st === 'not_required') return '无考试';
    return '未参加';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">督学催学闭环中心</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            实时追踪员工 × 任务完成率，支持批量推送提醒、学员端一键签收及完工自动核销
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportIncompleteCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            导出未完成名单 CSV
          </button>
          <button
            type="button"
            onClick={() =>
              openRemindModal(selectedRows.length > 0 ? selectedRows : incompleteFiltered)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {selectedRows.length > 0
              ? `批量催学已选 (${selectedRows.length})`
              : `一键催学未完成 (${incompleteFiltered.length})`}
          </button>
        </div>
      </div>

      {/* Unified 5-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
        {[
          { label: '应训总人次', value: kpis.total, cls: 'text-slate-900', unit: '人次' },
          { label: '已完成', value: kpis.completed, cls: 'text-emerald-600', unit: '人次' },
          { label: '进行中', value: kpis.inProgress, cls: 'text-blue-600', unit: '人次' },
          { label: '未开始', value: kpis.notStarted, cls: 'text-rose-600', unit: '人次' },
          { label: '整体完成率', value: `${kpis.rate}%`, cls: 'text-slate-900', unit: '' },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`text-2xl font-bold font-mono tabular-nums ${item.cls}`}>
                {item.value}
              </span>
              {item.unit && <span className="text-xs text-slate-400">{item.unit}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { key: 'all' as const, label: '全部', count: kpis.total },
            { key: 'not_started' as const, label: '未开始', count: kpis.notStarted },
            { key: 'in_progress' as const, label: '进行中', count: kpis.inProgress },
            { key: 'completed' as const, label: '已完成', count: kpis.completed },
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
              <span className="ml-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="筛选任务"
            value={taskFilter}
            onChange={(e) => setTaskFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 max-w-[200px]"
          >
            <option value="all">全部已发布任务</option>
            {publishedTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <select
            aria-label="筛选部门"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="all">全部部门</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
          <div className="relative min-w-[190px] flex-1 sm:flex-initial sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索姓名 / 工号 / 任务..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>
        </div>
      </div>

      {/* Supervision Tracking Matrix Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 pl-5 pr-2 w-10">
                  <input
                    type="checkbox"
                    aria-label="全选未完成学员"
                    checked={
                      incompleteFiltered.length > 0 &&
                      incompleteFiltered.every((r) => selectedKeys.has(r.key))
                    }
                    onChange={toggleSelectAllFiltered}
                    className="accent-blue-600"
                  />
                </th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">学员 / 部门</th>
                <th className="py-3 px-4 font-medium">培训任务 / 截止日期</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">课程进度</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">考试状态</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">任务状态</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">最近催学</th>
                <th className="py-3 px-5 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    当前筛选条件下暂无督学明细
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const st = statusMeta(row.status);
                  const canRemind = row.status !== 'completed';
                  return (
                    <tr key={row.key} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pl-5 pr-2">
                        {canRemind && (
                          <input
                            type="checkbox"
                            checked={selectedKeys.has(row.key)}
                            onChange={() => toggleSelect(row.key)}
                            className="accent-blue-600"
                          />
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {row.learner.name}{' '}
                          <span className="font-mono font-normal text-slate-400">
                            {row.learner.employeeId}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.learner.departmentName} · {row.learner.position}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-800 truncate">{row.task.title}</p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                          截止 {row.task.deadline}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {row.coursePct !== null ? (
                          <div className="flex items-center gap-2 w-28">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  row.coursePct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${row.coursePct}%` }}
                              />
                            </div>
                            <span className="font-mono tabular-nums text-slate-600 w-9 text-right">
                              {row.coursePct}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">无关联课</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                        {examText(row.examStatus)}
                      </td>
                      <td className={`py-3.5 px-4 whitespace-nowrap ${st.cls}`}>{st.label}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                        {row.latestReminder ? (
                          <span
                            className={
                              row.latestReminder.status === 'completed'
                                ? 'text-emerald-700'
                                : row.latestReminder.status === 'acknowledged'
                                  ? 'text-blue-600'
                                  : 'text-amber-700'
                            }
                          >
                            {row.latestReminder.status === 'completed'
                              ? '已完成核销'
                              : row.latestReminder.status === 'acknowledged'
                                ? '学员已签收'
                                : '待学员响应'}
                          </span>
                        ) : (
                          <span className="text-slate-300">未催学</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {canRemind ? (
                          <button
                            type="button"
                            onClick={() => openRemindModal([row])}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            催学
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-600 text-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            已达标
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reminder History & Closed-Loop Log */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">催学记录与回执闭环日志</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              学员在“培训任务”页点击签收后变为“已签收”，完成关联课程与考试后自动核销
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            共 {reminders.length} 条
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5 font-medium whitespace-nowrap">推送日期</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">学员 / 部门</th>
                <th className="py-3 px-4 font-medium">关联任务与提醒内容</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">渠道</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">闭环状态</th>
                <th className="py-3 px-5 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reminders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    暂无催学推送记录
                  </td>
                </tr>
              ) : (
                reminders.map((rem) => (
                  <tr key={rem.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {rem.sentAtLabel}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{rem.learnerName}</span>
                      <span className="text-slate-400"> · {rem.departmentName}</span>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <p className="font-medium text-slate-800">{rem.taskTitle}</p>
                      <p className="text-slate-500 truncate mt-0.5">{rem.message}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">{rem.channel}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={
                          rem.status === 'completed'
                            ? 'text-emerald-700 font-medium'
                            : rem.status === 'acknowledged'
                              ? 'text-blue-600 font-medium'
                              : 'text-rose-600 font-medium'
                        }
                      >
                        {rem.status === 'completed'
                          ? '已完成核销'
                          : rem.status === 'acknowledged'
                            ? '已签收'
                            : '待响应'}
                      </span>
                      {rem.respondedAtLabel && (
                        <span className="text-slate-400 font-mono text-[11px] ml-1.5 tabular-nums">
                          {rem.respondedAtLabel}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => deleteReminder(rem.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        aria-label="删除催学记录"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Send Reminder Modal */}
      {remindModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  发送督学催学提醒
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  本次将向 {remindTargets.length} 名未完成学员同步推送提醒
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemindModalOpen(false)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-700 mb-2">接收对象预览</p>
                <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-700">
                  {remindTargets.map((t, idx) => (
                    <span key={`${t.taskId}-${t.learner.id}-${idx}`} className="bg-white border border-slate-200 rounded-md px-2 py-0.5">
                      {t.learner.name}（{t.learner.departmentName}）
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 mb-2">推送渠道（同步写入学员端提醒箱）</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHANNELS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannel(ch)}
                      className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                        channel === ch
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">提醒文案</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRemindModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmSendReminders}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                立即发送提醒
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Clock, Eye, EyeOff, Info, Send, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DingTalkPushMode } from '../../types';

export function DingTalkPushAdminPanel() {
  const {
    trainingTasks,
    learners,
    enrollments,
    submissions,
    dingTalkConfig,
    dingTalkLogs,
    saveDingTalkConfig,
    sendDingTalkTest,
    sendDingTalkTaskReminder,
    deleteDingTalkLog,
  } = useApp();

  // Config form state synced from persisted config
  const [mode, setMode] = useState<DingTalkPushMode>(dingTalkConfig.mode);
  const [enabled, setEnabled] = useState<boolean>(dingTalkConfig.enabled);
  const [appKey, setAppKey] = useState(dingTalkConfig.appKey);
  const [appSecret, setAppSecret] = useState(dingTalkConfig.appSecret);
  const [agentId, setAgentId] = useState(dingTalkConfig.agentId);
  const [webhookUrl, setWebhookUrl] = useState(dingTalkConfig.webhookUrl);
  const [webhookSecret, setWebhookSecret] = useState(dingTalkConfig.webhookSecret);
  const [autoPushTime, setAutoPushTime] = useState(dingTalkConfig.autoPushTime || '09:30');
  const [autoPushDays, setAutoPushDays] = useState<'daily' | 'workdays'>(
    dingTalkConfig.autoPushDays || 'daily',
  );

  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);

  // Test message inputs
  const [testEmployeeId, setTestEmployeeId] = useState('');
  const [testWebhookMsg, setTestWebhookMsg] = useState('');

  // Manual push state
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [manualMessage, setManualMessage] = useState('');

  useEffect(() => {
    setMode(dingTalkConfig.mode);
    setEnabled(dingTalkConfig.enabled);
    setAppKey(dingTalkConfig.appKey);
    setAppSecret(dingTalkConfig.appSecret);
    setAgentId(dingTalkConfig.agentId);
    setWebhookUrl(dingTalkConfig.webhookUrl);
    setWebhookSecret(dingTalkConfig.webhookSecret);
    setAutoPushTime(dingTalkConfig.autoPushTime || '09:30');
    setAutoPushDays(dingTalkConfig.autoPushDays || 'daily');
  }, [dingTalkConfig]);

  const publishedTasks = useMemo(
    () => trainingTasks.filter((t) => t.visibility === 'published'),
    [trainingTasks],
  );

  const isConfigured = useMemo(() => {
    if (mode === 'work_notice') {
      return Boolean(
        dingTalkConfig.appKey.trim() &&
          dingTalkConfig.appSecret.trim() &&
          dingTalkConfig.agentId.trim(),
      );
    }
    return Boolean(dingTalkConfig.webhookUrl.trim());
  }, [dingTalkConfig, mode]);

  const selectedTask = useMemo(
    () => publishedTasks.find((t) => t.id === selectedTaskId) || null,
    [publishedTasks, selectedTaskId],
  );

  const incompleteLearners = useMemo(() => {
    if (!selectedTask) return [];
    const activeLearners = learners.filter((l) => l.status === 'active');
    const targets =
      selectedTask.targetDeptName === '全员必修'
        ? activeLearners
        : activeLearners.filter((l) => l.departmentName === selectedTask.targetDeptName);

    return targets.filter((learner) => {
      const courseDone =
        !selectedTask.linkedCourseId ||
        (enrollments.find(
          (e) => e.userId === learner.id && e.courseId === selectedTask.linkedCourseId,
        )?.progressPercent || 0) >= 100;
      const examDone =
        !selectedTask.linkedExamId ||
        submissions.some(
          (s) =>
            s.userId === learner.id &&
            s.examId === selectedTask.linkedExamId &&
            s.status === 'passed',
        );
      return !(courseDone && examDone);
    });
  }, [selectedTask, learners, enrollments, submissions]);

  const handleSaveConfig = () => {
    saveDingTalkConfig({
      mode,
      enabled,
      appKey: appKey.trim(),
      appSecret: appSecret.trim(),
      agentId: agentId.trim(),
      webhookUrl: webhookUrl.trim(),
      webhookSecret: webhookSecret.trim(),
      autoPushTime: autoPushTime || '09:30',
      autoPushDays,
    });
  };

  const handleSendTest = () => {
    sendDingTalkTest(
      testEmployeeId,
      mode === 'webhook' ? testWebhookMsg : undefined,
    );
  };

  const handleManualPush = () => {
    if (!selectedTaskId) return;
    sendDingTalkTaskReminder(selectedTaskId, manualMessage);
    setManualMessage('');
  };

  const scheduleText = `${autoPushDays === 'daily' ? '每天' : '工作日'} ${autoPushTime} 自动提醒未完成学员`;

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">钉钉推送</h2>
          <p className="text-xs text-slate-500 mt-1">
            自动提醒未完成线上学习的学员，支持「工作通知一对一推送」或「群机器人汇总推送」
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveConfig}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm shrink-0"
        >
          保存配置
        </button>
      </div>

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">当前模式</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {mode === 'work_notice' ? '工作通知（一对一）' : '群机器人'}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">参数状态</p>
          <p className={`mt-1 text-base font-bold ${isConfigured ? 'text-emerald-600' : 'text-amber-600'}`}>
            {isConfigured ? '已配置' : '待完善参数'}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">自动提醒计划</p>
          <p className="mt-1 text-base font-bold text-slate-900 font-mono tabular-nums">
            {enabled ? `${autoPushDays === 'daily' ? '每天' : '工作日'} ${autoPushTime}` : '已暂停'}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-slate-500">累计推送记录</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-blue-600 font-mono tabular-nums">
              {dingTalkLogs.length}
            </span>
            <span className="text-xs text-slate-400">条</span>
          </div>
        </div>
      </div>

      {/* Card 1: Push Mode & Configuration */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">一、推送方式与参数配置</h3>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => {
              const next = !enabled;
              setEnabled(next);
              saveDingTalkConfig({ enabled: next });
            }}
            className="inline-flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer"
          >
            <span className="font-medium">{enabled ? '自动提醒已开启' : '自动提醒已暂停'}</span>
            <span
              className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                enabled ? 'bg-blue-600 justify-end' : 'bg-slate-200 justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </div>

        {/* Segmented Mode Selector */}
        <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { key: 'work_notice' as const, label: '直接推送给对应的人（推荐）' },
            { key: 'webhook' as const, label: '群机器人（发到钉钉群）' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                mode === item.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Setup Guide */}
        {mode === 'work_notice' ? (
          <ol className="space-y-1.5 text-xs text-slate-600 leading-relaxed bg-slate-50/70 border border-slate-100 rounded-xl p-4">
            <li>
              1. 请公司钉钉管理员在 <span className="font-mono text-slate-800">open.dingtalk.com</span>（钉钉开放平台）→ 登录 →「企业内部开发」→ 创建「企业内部应用」，记录{' '}
              <strong className="text-slate-900">AppKey / AppSecret</strong>
            </li>
            <li>
              2. 在该应用里开启「工作通知」消息权限（发消息到个人），并复制{' '}
              <strong className="text-slate-900">AgentId</strong>
            </li>
            <li>
              3. 把三个参数填到下面保存；推送时平台按员工工号自动找到对应的钉钉账号并一对一发送（钉钉通讯录需已维护工号）
            </li>
          </ol>
        ) : (
          <ol className="space-y-1.5 text-xs text-slate-600 leading-relaxed bg-slate-50/70 border border-slate-100 rounded-xl p-4">
            <li>
              1. 打开目标钉钉群 → 群设置 →「机器人」→ 添加「自定义」机器人，设置名称与头像
            </li>
            <li>
              2. 安全设置推荐勾选「加签」并保存生成的密钥，如无加签需求可留空
            </li>
            <li>
              3. 复制生成的 <strong className="text-slate-900">Webhook 地址</strong> 填入下方保存，平台将按计划向群内发送未完成提醒汇总
            </li>
          </ol>
        )}

        {/* Credential Inputs */}
        {mode === 'work_notice' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">AppKey</label>
              <input
                type="text"
                value={appKey}
                onChange={(e) => setAppKey(e.target.value)}
                placeholder="请输入 AppKey"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">AppSecret</label>
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={appSecret}
                  onChange={(e) => setAppSecret(e.target.value)}
                  placeholder="请输入 AppSecret"
                  autoComplete="off"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  aria-label={showSecret ? '隐藏密钥' : '显示密钥'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">AgentId</label>
              <input
                type="text"
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                placeholder="请输入 AgentId"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div className="md:col-span-1">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl whitespace-nowrap transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-7 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">Webhook 地址</label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://oapi.dingtalk.com/robot/send?access_token=..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">加签密钥（Secret，可选）</label>
              <div className="relative">
                <input
                  type={showWebhookSecret ? 'text' : 'password'}
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder="SEC..."
                  autoComplete="off"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowWebhookSecret((v) => !v)}
                  aria-label={showWebhookSecret ? '隐藏密钥' : '显示密钥'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showWebhookSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="md:col-span-1">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl whitespace-nowrap transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        )}

        {/* Test Message Row */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
          {mode === 'work_notice' ? (
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">
                测试工号（给自己发一条验证）
              </label>
              <input
                type="text"
                value={testEmployeeId}
                onChange={(e) => setTestEmployeeId(e.target.value)}
                placeholder="如 1003044"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          ) : (
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">
                测试群消息内容（可选）
              </label>
              <input
                type="text"
                value={testWebhookMsg}
                onChange={(e) => setTestWebhookMsg(e.target.value)}
                placeholder="如：【HYNNEDU】钉钉群机器人连通性测试"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
          <button
            type="button"
            onClick={handleSendTest}
            className="px-5 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl whitespace-nowrap shrink-0 transition-colors"
          >
            发送测试消息
          </button>
        </div>

        {/* Auto-Push Status & Schedule Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`px-2 py-0.5 rounded font-medium ${
                isConfigured
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {isConfigured ? '已配置' : '待配置'}
            </span>
            <span className="text-slate-600">
              {enabled ? scheduleText : '自动提醒已暂停'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500 tabular-nums font-mono">
              上次推送 {dingTalkConfig.lastPushDate || '暂无'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <select
              aria-label="自动推送频率"
              value={autoPushDays}
              onChange={(e) => setAutoPushDays(e.target.value as 'daily' | 'workdays')}
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="daily">每天</option>
              <option value="workdays">仅工作日</option>
            </select>
            <input
              type="time"
              aria-label="自动推送时间"
              value={autoPushTime}
              onChange={(e) => setAutoPushTime(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-mono"
            />
          </div>
        </div>

        {/* Security & deployment note */}
        <p className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 rounded-lg px-3 py-2 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
          <span>
            安全保护：AppSecret 与加签密钥仅保留在当前页面会话内存中，不会写入浏览器本地存储（刷新页面后需重新输入）；Webhook 仅允许 https://oapi.dingtalk.com 官方地址。正式向员工钉钉客户端真实下发消息时，请接入服务端转发接口统一托管密钥。
          </span>
        </p>
      </section>

      {/* Card 2: Manual Push Learning Reminder */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">二、手动推送学习提醒</h3>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600">
            选择培训项目（推送该项目未完成学员名单）
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">请选择</option>
              {publishedTasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}（{task.targetDeptName} · 截止 {task.deadline}）
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedTaskId || incompleteLearners.length === 0}
              onClick={handleManualPush}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl whitespace-nowrap shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
              立即推送
            </button>
          </div>
        </div>

        {selectedTask && (
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800">
                当前未完成学员：
                <strong className={`ml-1 font-mono ${incompleteLearners.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {incompleteLearners.length} 人
                </strong>
              </span>
              <span className="text-slate-500">
                推送渠道：{mode === 'work_notice' ? '工作通知（按工号一对一）' : '钉钉群机器人'}
              </span>
            </div>

            {incompleteLearners.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {incompleteLearners.map((l) => (
                    <span
                      key={l.id}
                      className="text-xs bg-white border border-slate-200 rounded-md px-2 py-0.5 text-slate-700"
                    >
                      {l.name}（{l.employeeId}）
                    </span>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={manualMessage}
                  onChange={(e) => setManualMessage(e.target.value)}
                  placeholder={`可选自定义提醒文案，留空默认：温馨提示：请尽快完成培训项目「${selectedTask.title}」，截止日期 ${selectedTask.deadline}...`}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </>
            ) : (
              <p className="text-xs text-emerald-700">该项目下所有应训员工已完成课程与考核。</p>
            )}
          </div>
        )}
      </section>

      {/* Card 3: Push History Log */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-slate-900">三、推送记录</h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            共 {dingTalkLogs.length} 条
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5 font-medium whitespace-nowrap">推送时间</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">方式 / 类型</th>
                <th className="py-3 px-4 font-medium">培训项目 / 主题</th>
                <th className="py-3 px-4 font-medium">接收对象</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">状态</th>
                <th className="py-3 px-5 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dingTalkLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    暂无钉钉推送记录
                  </td>
                </tr>
              ) : (
                dingTalkLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {log.sentAtLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                      {log.mode === 'work_notice' ? '工作通知' : '群机器人'}
                      <span className="text-slate-400">
                        {' '}
                        · {log.triggerType === 'auto' ? '自动' : log.triggerType === 'test' ? '测试' : '手动'}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-medium text-slate-800 truncate">{log.taskTitle}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">{log.detail}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs text-slate-600">
                      <span className="truncate block">{log.recipientSummary}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={
                          log.status === 'sent'
                            ? 'text-emerald-700 font-medium'
                            : 'text-rose-600 font-medium'
                        }
                      >
                        {log.status === 'sent' ? '已记录' : '失败'}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => deleteDingTalkLog(log.id)}
                        aria-label="删除推送记录"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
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
      </section>
    </div>
  );
}

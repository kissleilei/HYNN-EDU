import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Award, CheckCircle2, Clock, FileCheck2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { extractOptionKey, normalizeMultiAnswer } from '../../lib/security';
import {
  QUESTION_TYPE_LABELS,
  type ExamTask,
  type Question,
} from '../../types';

interface ExamCenterProps {
  initialExamId?: string | null;
  onClearInitialExam?: () => void;
  mobile?: boolean;
}

export function ExamCenter({ initialExamId, onClearInitialExam, mobile = false }: ExamCenterProps) {
  const { user, exams, questions, submissions, systemConfig, submitExamAttempt, notify } = useApp();
  const [activeExam, setActiveExam] = useState<ExamTask | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tabWarnings, setTabWarnings] = useState(0);
  const autoSubmittedRef = useRef(false);

  const visibleExams = useMemo(
    () => exams.filter((e) => e.visibility === 'published'),
    [exams],
  );

  const startExam = useCallback((exam: ExamTask) => {
    autoSubmittedRef.current = false;
    setActiveExam(exam);
    setAnswers({});
    setSecondsLeft(Math.max(1, exam.durationMinutes) * 60);
    setTabWarnings(0);
  }, []);

  useEffect(() => {
    if (initialExamId && visibleExams.length > 0) {
      const target = visibleExams.find((e) => e.id === initialExamId);
      if (target) {
        startExam(target);
      }
      onClearInitialExam?.();
    }
  }, [initialExamId, onClearInitialExam, startExam, visibleExams]);

  const examQuestions: Question[] = useMemo(() => {
    if (!activeExam) return [];
    return activeExam.questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter((q): q is Question => Boolean(q));
  }, [activeExam, questions]);

  const handleSubmitExam = useCallback(() => {
    if (!activeExam || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;

    let objectiveScore = 0;
    let hasEssay = false;

    for (const q of examQuestions) {
      const userAns = (answers[q.id] || '').trim();
      if (q.type === 'essay') {
        hasEssay = true;
      } else if (q.type === 'multi') {
        const expected = normalizeMultiAnswer(q.answer);
        const actual = normalizeMultiAnswer(userAns);
        if (expected && actual === expected) objectiveScore += q.points;
      } else {
        if (userAns.toUpperCase() === q.answer.trim().toUpperCase()) {
          objectiveScore += q.points;
        }
      }
    }

    submitExamAttempt(activeExam, answers, objectiveScore, hasEssay, tabWarnings);
    setActiveExam(null);
  }, [activeExam, answers, examQuestions, submitExamAttempt, tabWarnings]);

  useEffect(() => {
    if (!activeExam) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!autoSubmittedRef.current) {
            notify('考试时间已到，系统正在自动交卷', 'info');
            window.setTimeout(() => handleSubmitExam(), 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, handleSubmitExam, notify]);

  useEffect(() => {
    if (!activeExam || !systemConfig?.antiCheatEnabled) return;
    const onVis = () => {
      if (document.hidden) {
        setTabWarnings((w) => w + 1);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [activeExam, systemConfig?.antiCheatEnabled]);

  const toggleMultiOption = (qId: string, optionKey: string) => {
    const normalizedKey = optionKey.trim().toUpperCase();
    const current = answers[qId] ? answers[qId].split(',').filter(Boolean) : [];
    const exists = current.includes(normalizedKey);
    const next = exists
      ? current.filter((k) => k !== normalizedKey)
      : [...current, normalizedKey].sort();
    setAnswers((prev) => ({ ...prev, [qId]: next.join(',') }));
  };

  if (activeExam) {
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const realTotalScore = examQuestions.reduce((sum, q) => sum + q.points, 0);
    const answeredCount = examQuestions.filter((q) => (answers[q.id] || '').trim().length > 0).length;

    return (
      <div className={`${mobile ? 'space-y-4' : 'space-y-6'} w-full max-w-6xl mx-auto`}>
        <div
          className={`bg-white border border-slate-200 ${
            mobile
              ? 'sticky top-0 z-20 rounded-xl p-3.5 shadow-sm space-y-2'
              : 'rounded-xl p-5 flex flex-wrap items-center justify-between gap-4'
          }`}
        >
          <div className={mobile ? 'flex items-center justify-between gap-2' : ''}>
            <button
              type="button"
              onClick={() => {
                autoSubmittedRef.current = false;
                setActiveExam(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {mobile ? '返回列表' : '放弃并返回列表'}
            </button>
            {mobile && (
              <span
                className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                  secondsLeft < 60 ? 'text-red-600' : 'text-blue-600'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {mins}:{secs}
              </span>
            )}
            {!mobile && (
              <h2 className="text-lg font-semibold text-slate-900 mt-1">{activeExam.title}</h2>
            )}
          </div>
          {mobile ? (
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 truncate">{activeExam.title}</h2>
              <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                {answeredCount}/{examQuestions.length}题
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-4 text-sm tabular-nums">
              <span
                className={`inline-flex items-center gap-1.5 font-mono font-medium ${
                  secondsLeft < 60 ? 'text-red-600' : 'text-slate-700'
                }`}
              >
                <Clock className="w-4 h-4 text-blue-600" />
                {mins}:{secs}
              </span>
              <span className="text-xs text-slate-500">
                及格 {activeExam.passScore} / 总分 {realTotalScore}
              </span>
            </div>
          )}
        </div>

        {tabWarnings > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            防切屏提醒：本次考试已检测到 {tabWarnings} 次离开当前页面，记录将同步至管理端阅卷页。
          </div>
        )}

        <div className={mobile ? 'space-y-3' : 'space-y-4'}>
          {examQuestions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              本试卷暂未配置有效题目，请联系管理员补充题库后发布。
            </div>
          ) : (
            examQuestions.map((q, idx) => (
              <div
                key={q.id}
                className={`bg-white border border-slate-200 ${
                  mobile ? 'rounded-2xl p-4 space-y-3' : 'rounded-xl p-6 space-y-4'
                }`}
              >
                <div className={mobile ? 'space-y-1' : 'flex items-start justify-between gap-4'}>
                  <p className={`${mobile ? 'text-sm' : 'text-sm'} font-medium text-slate-900 leading-relaxed`}>
                    <span className="font-mono text-blue-600 mr-2 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {q.stem}
                  </p>
                  <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                    {QUESTION_TYPE_LABELS[q.type]} · {q.points} 分
                  </span>
                </div>

                {(q.type === 'single' || q.type === 'judge') && (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const val = q.type === 'single' ? extractOptionKey(opt) : opt;
                      const selected = answers[q.id] === val;
                      return (
                        <label
                          key={opt}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                            selected
                              ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={selected}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                            className="accent-blue-600"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'multi' && (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const key = extractOptionKey(opt);
                      const chosenList = (answers[q.id] || '').split(',').filter(Boolean);
                      const checked = chosenList.includes(key);
                      return (
                        <label
                          key={opt}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMultiOption(q.id, key)}
                            className="accent-blue-600 rounded"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'essay' && (
                  <textarea
                    rows={4}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="请输入您的作答要点，提交后由管理员导师阅卷评分..."
                    className="w-full px-4 py-3 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>
            ))
          )}
        </div>

        <div
          className={
            mobile
              ? 'sticky bottom-2 z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-3 shadow-md flex items-center justify-between gap-3'
              : 'flex items-center justify-end gap-3 pt-2'
          }
        >
          {mobile && (
            <span className="text-xs text-slate-600 tabular-nums pl-1">
              已答 <strong className="text-slate-900">{answeredCount}</strong> / {examQuestions.length}
            </span>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                autoSubmittedRef.current = false;
                setActiveExam(null);
              }}
              className={`${mobile ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm'} font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50`}
            >
              {mobile ? '退出' : '暂不提交'}
            </button>
            <button
              type="button"
              disabled={examQuestions.length === 0}
              onClick={handleSubmitExam}
              className={`${mobile ? 'px-5 py-2 text-xs' : 'px-6 py-2.5 text-sm'} font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors`}
            >
              确认交卷
            </button>
          </div>
        </div>
      </div>
    );
  }

  const mySubs = submissions.filter((s) => s.userId === user?.uid);

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">考试任务</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            点击开始作答即可进入限时考试，到时自动交卷并同步阅卷与证书状态
          </p>
        </div>

        {visibleExams.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            暂无已发布的考试任务
          </div>
        ) : (
          <div className={mobile ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
            {visibleExams.map((exam) => {
              const latestSub = mySubs.find((s) => s.examId === exam.id);
              const liveQuestions = exam.questionIds
                .map((id) => questions.find((q) => q.id === id))
                .filter((q): q is Question => Boolean(q));
              const liveTotal = liveQuestions.reduce((s, q) => s + q.points, 0);

              return (
                <div
                  key={exam.id}
                  className={`bg-white border border-slate-200 flex flex-col justify-between gap-4 ${
                    mobile ? 'rounded-2xl p-4' : 'rounded-xl p-6'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                      <span>{exam.targetDeptName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">截止 {exam.deadline}</span>
                      {exam.issueCertificate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-blue-600">
                            <Award className="w-3.5 h-3.5" />
                            含证书
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className={`${mobile ? 'text-sm' : 'text-base'} font-semibold text-slate-900 mb-1.5`}>{exam.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{exam.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {exam.durationMinutes}分钟 · {liveQuestions.length}题 · 及格 {exam.passScore}/{liveTotal}
                    </div>
                    <button
                      type="button"
                      onClick={() => startExam(exam)}
                      className={`${mobile ? 'w-full py-2.5 text-xs' : 'px-4 py-2 text-xs'} font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0`}
                    >
                      {latestSub ? '再次参加' : '开始考试'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h3 className="text-base font-semibold text-slate-900 mb-3">我的交卷记录</h3>
        {mySubs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            暂无考试提交记录
          </div>
        ) : mobile ? (
          <div className="space-y-3">
            {mySubs.map((sub) => (
              <div
                key={sub.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">{sub.examTitle}</p>
                  <span className="shrink-0">
                    {sub.status === 'passed' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        通过
                      </span>
                    ) : sub.status === 'failed' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                        <AlertCircle className="w-3.5 h-3.5" />
                        未过
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        待阅卷
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
                  <span>客观 {sub.objectiveScore}</span>
                  <span>主观 {sub.subjectiveScore}</span>
                  <span className="font-semibold text-slate-900">总分 {sub.totalScore}</span>
                </div>
                {sub.feedback && (
                  <p className="text-xs text-slate-500 pt-1.5 border-t border-slate-100">
                    评语：{sub.feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[600px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 font-medium">
                <tr>
                  <th className="py-3 px-4">考试名称</th>
                  <th className="py-3 px-4 text-right">客观题</th>
                  <th className="py-3 px-4 text-right">主观题</th>
                  <th className="py-3 px-4 text-right">总分</th>
                  <th className="py-3 px-4">状态</th>
                  <th className="py-3 px-4">评语</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mySubs.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-900">{sub.examTitle}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {sub.objectiveScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {sub.subjectiveScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {sub.totalScore}
                    </td>
                    <td className="py-3 px-4">
                      {sub.status === 'passed' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已通过
                        </span>
                      ) : sub.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                          <AlertCircle className="w-3.5 h-3.5" />
                          未通过
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          待阅卷审核
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-[200px] truncate">
                      {sub.feedback || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

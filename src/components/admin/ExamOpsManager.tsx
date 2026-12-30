import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  FileText,
  FolderPlus,
  LayoutGrid,
  List,
  Play,
  Plus,
  Search,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { sanitizeMediaUrl } from '../../lib/security';
import {
  DIFFICULTY_LABELS,
  GENERATED_IMAGES,
  KNOWLEDGE_TYPE_LABELS,
  QUESTION_TYPE_LABELS,
  SAMPLE_VIDEO_URL,
  type Certificate,
  type ExamSubmission,
  type ExamTask,
  type KnowledgeItem,
  type KnowledgeType,
  type Question,
  type QuestionType,
} from '../../types';
import { BrandMark } from '../BrandMark';
import { SafeImage } from '../SafeImage';

const UNASSIGNED_POOL_ID = '__unassigned__';

export function ExamsManagerPanel() {
  const {
    exams,
    questions,
    departments,
    addExam,
    updateExam,
    toggleExamVisibility,
    deleteExam,
    addQuestion,
    updateQuestion,
    deleteQuestion,
  } = useApp();

  // Top-level view: null = paper cards grid; examId = managing questions of that paper; UNASSIGNED_POOL_ID = orphan questions
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [examSearch, setExamSearch] = useState('');

  // Question workspace filters
  const [qSearch, setQSearch] = useState('');
  const [qTypeFilter, setQTypeFilter] = useState<'all' | QuestionType>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  // Exam create/edit modal state
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [exTitle, setExTitle] = useState('');
  const [exDesc, setExDesc] = useState('');
  const [exDept, setExDept] = useState('全员必修');
  const [exDuration, setExDuration] = useState('30');
  const [exPassScore, setExPassScore] = useState('60');
  const [exDeadline, setExDeadline] = useState('2027-03-31');
  const [exCertTitle, setExCertTitle] = useState('');

  // Question create/edit modal state
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qStem, setQStem] = useState('');
  const [qType, setQType] = useState<QuestionType>('single');
  const [qCategory, setQCategory] = useState('安全规范');
  const [qPoints, setQPoints] = useState('20');
  const [qDifficulty, setQDifficulty] = useState<Question['difficulty']>('medium');
  const [qAnswer, setQAnswer] = useState('A');
  const [qOptionsText, setQOptionsText] = useState('A. 选项一\nB. 选项二\nC. 选项三\nD. 选项四');

  // Import existing questions modal state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importSelectedIds, setImportSelectedIds] = useState<string[]>([]);
  const [importSearch, setImportSearch] = useState('');
  const [importTypeFilter, setImportTypeFilter] = useState<'all' | QuestionType>('all');

  // Preview exam modal
  const [previewExam, setPreviewExam] = useState<ExamTask | null>(null);

  // Map questionId -> exams referencing it
  const questionUsageMap = useMemo(() => {
    const map = new Map<string, ExamTask[]>();
    exams.forEach((ex) => {
      ex.questionIds.forEach((qid) => {
        const list = map.get(qid) || [];
        list.push(ex);
        map.set(qid, list);
      });
    });
    return map;
  }, [exams]);

  const unassignedQuestions = useMemo(
    () => questions.filter((q) => (questionUsageMap.get(q.id)?.length ?? 0) === 0),
    [questions, questionUsageMap],
  );

  const activeExam = useMemo(
    () =>
      activeExamId && activeExamId !== UNASSIGNED_POOL_ID
        ? exams.find((ex) => ex.id === activeExamId) || null
        : null,
    [activeExamId, exams],
  );

  // If the active exam was deleted, fall back gracefully to the list
  const isUnassignedView = activeExamId === UNASSIGNED_POOL_ID;
  const inWorkspace = Boolean(activeExam) || isUnassignedView;

  const stats = useMemo(
    () => ({
      totalExams: exams.length,
      publishedExams: exams.filter((e) => e.visibility === 'published').length,
      totalQuestions: questions.length,
      unassignedCount: unassignedQuestions.length,
    }),
    [exams, questions, unassignedQuestions],
  );

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    return exams.filter((ex) => {
      if (statusFilter !== 'all' && ex.visibility !== statusFilter) return false;
      if (!q) return true;
      return (
        ex.title.toLowerCase().includes(q) ||
        ex.targetDeptName.toLowerCase().includes(q) ||
        (ex.certTitle || '').toLowerCase().includes(q)
      );
    });
  }, [exams, statusFilter, examSearch]);

  const workspaceQuestions = useMemo(() => {
    if (isUnassignedView) return unassignedQuestions;
    if (!activeExam) return [];
    return activeExam.questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter((q): q is Question => Boolean(q));
  }, [isUnassignedView, unassignedQuestions, activeExam, questions]);

  const filteredWorkspaceQuestions = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    return workspaceQuestions.filter((item) => {
      if (qTypeFilter !== 'all' && item.type !== qTypeFilter) return false;
      if (!q) return true;
      return (
        item.stem.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [workspaceQuestions, qTypeFilter, qSearch]);

  const workspaceTypeCounts = useMemo(() => {
    const counts: Record<QuestionType, number> = { single: 0, multi: 0, judge: 0, essay: 0 };
    workspaceQuestions.forEach((q) => {
      counts[q.type] += 1;
    });
    return counts;
  }, [workspaceQuestions]);

  const workspaceTotalScore = useMemo(
    () => workspaceQuestions.reduce((s, q) => s + q.points, 0),
    [workspaceQuestions],
  );

  const importCandidates = useMemo(() => {
    if (!activeExam) return [];
    const currentSet = new Set(activeExam.questionIds);
    const q = importSearch.trim().toLowerCase();
    return questions.filter((item) => {
      if (currentSet.has(item.id)) return false;
      if (importTypeFilter !== 'all' && item.type !== importTypeFilter) return false;
      if (!q) return true;
      return item.stem.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [activeExam, questions, importSearch, importTypeFilter]);

  const getTypeBreakdownText = (qs: Question[]) => {
    const counts: Record<QuestionType, number> = { single: 0, multi: 0, judge: 0, essay: 0 };
    qs.forEach((q) => {
      counts[q.type] += 1;
    });
    const parts = [
      counts.single ? `单选 ${counts.single}` : '',
      counts.multi ? `多选 ${counts.multi}` : '',
      counts.judge ? `判断 ${counts.judge}` : '',
      counts.essay ? `简答 ${counts.essay}` : '',
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : '暂无题目';
  };

  const isOptionCorrect = (q: Question, option: string) => {
    if (q.type === 'judge') {
      return option.trim() === q.answer.trim();
    }
    const prefix = option.trim().match(/^([A-H])[\.、\s]/i)?.[1]?.toUpperCase();
    if (!prefix) return false;
    const answers = q.answer
      .toUpperCase()
      .split(/[,，\s/]+/)
      .filter(Boolean);
    return answers.includes(prefix);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openPaperWorkspace = (examId: string) => {
    setActiveExamId(examId);
    setQSearch('');
    setQTypeFilter('all');
    setExpandedIds([]);
  };

  // --- Exam Create / Edit Modal ---
  const openCreateExamModal = () => {
    setEditingExamId(null);
    setExTitle('');
    setExDesc('');
    setExDept('全员必修');
    setExDuration('30');
    setExPassScore('60');
    setExDeadline('2027-03-31');
    setExCertTitle('');
    setIsExamModalOpen(true);
  };

  const openEditExamModal = (ex: ExamTask) => {
    setEditingExamId(ex.id);
    setExTitle(ex.title);
    setExDesc(ex.description || '');
    setExDept(ex.targetDeptName);
    setExDuration(String(ex.durationMinutes));
    setExPassScore(String(ex.passScore));
    setExDeadline(ex.deadline || '2027-03-31');
    setExCertTitle(ex.certTitle || '');
    setIsExamModalOpen(true);
  };

  const closeExamModal = () => {
    setIsExamModalOpen(false);
    setEditingExamId(null);
  };

  const submitExamForm = (e: FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    const basePayload = {
      title: exTitle.trim().slice(0, 120),
      description:
        exDesc.trim().slice(0, 300) ||
        '在线综合测评任务，支持自动判分、防切屏提醒与证书签发。',
      durationMinutes: Math.max(1, Number(exDuration) || 30),
      passScore: Math.max(0, Number(exPassScore) || 60),
      targetDeptName: exDept,
      deadline: exDeadline || '2027-03-31',
      issueCertificate: Boolean(exCertTitle.trim()),
      certTitle: exCertTitle.trim().slice(0, 120),
    };

    if (editingExamId) {
      updateExam(editingExamId, basePayload);
    } else {
      addExam({
        ...basePayload,
        totalScore: 0,
        questionIds: [],
      });
    }
    closeExamModal();
  };

  // --- Question Create / Edit Modal ---
  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQStem('');
    setQType('single');
    setQCategory('安全规范');
    setQPoints('20');
    setQDifficulty('medium');
    setQAnswer('A');
    setQOptionsText('A. 选项一\nB. 选项二\nC. 选项三\nD. 选项四');
  };

  const openCreateQuestionModal = () => {
    resetQuestionForm();
    setIsQuestionModalOpen(true);
  };

  const openEditQuestionModal = (q: Question) => {
    setEditingQuestionId(q.id);
    setQStem(q.stem);
    setQType(q.type);
    setQCategory(q.category);
    setQPoints(String(q.points));
    setQDifficulty(q.difficulty);
    setQAnswer(q.answer);
    setQOptionsText(q.options.join('\n'));
    setIsQuestionModalOpen(true);
  };

  const closeQuestionModal = () => {
    setIsQuestionModalOpen(false);
    resetQuestionForm();
  };

  const submitQuestionForm = (e: FormEvent) => {
    e.preventDefault();
    if (!qStem.trim()) return;
    const options =
      qType === 'essay'
        ? []
        : qType === 'judge'
          ? ['正确', '错误']
          : qOptionsText
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 8);

    const payload = {
      stem: qStem.trim().slice(0, 600),
      type: qType,
      category: (qCategory.trim() || '通用规范').slice(0, 40),
      options,
      answer: qAnswer.trim().slice(0, 300),
      points: Math.max(1, Math.min(200, Number(qPoints) || 20)),
      difficulty: qDifficulty,
    };

    if (editingQuestionId) {
      updateQuestion(editingQuestionId, payload);
    } else {
      addQuestion(payload, activeExam?.id);
    }
    closeQuestionModal();
  };

  // --- Paper question ordering & membership ---
  const moveQuestionInExam = (questionId: string, direction: -1 | 1) => {
    if (!activeExam) return;
    const idx = activeExam.questionIds.indexOf(questionId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= activeExam.questionIds.length) return;
    const nextIds = [...activeExam.questionIds];
    [nextIds[idx], nextIds[targetIdx]] = [nextIds[targetIdx], nextIds[idx]];
    updateExam(activeExam.id, { questionIds: nextIds });
  };

  const removeQuestionFromExam = (questionId: string) => {
    if (!activeExam) return;
    const nextIds = activeExam.questionIds.filter((id) => id !== questionId);
    const totalScore = nextIds.reduce(
      (sum, qid) => sum + (questions.find((q) => q.id === qid)?.points || 0),
      0,
    );
    updateExam(activeExam.id, { questionIds: nextIds, totalScore });
  };

  const assignQuestionToExam = (questionId: string, targetExamId: string) => {
    if (!targetExamId) return;
    const target = exams.find((ex) => ex.id === targetExamId);
    if (!target || target.questionIds.includes(questionId)) return;
    const nextIds = [...target.questionIds, questionId];
    const totalScore = nextIds.reduce(
      (sum, qid) => sum + (questions.find((q) => q.id === qid)?.points || 0),
      0,
    );
    updateExam(target.id, { questionIds: nextIds, totalScore });
  };

  const openImportModal = () => {
    setImportSelectedIds([]);
    setImportSearch('');
    setImportTypeFilter('all');
    setIsImportModalOpen(true);
  };

  const confirmImportQuestions = () => {
    if (!activeExam || importSelectedIds.length === 0) return;
    const nextIds = Array.from(new Set([...activeExam.questionIds, ...importSelectedIds]));
    const totalScore = nextIds.reduce(
      (sum, qid) => sum + (questions.find((q) => q.id === qid)?.points || 0),
      0,
    );
    updateExam(activeExam.id, { questionIds: nextIds, totalScore });
    setIsImportModalOpen(false);
    setImportSelectedIds([]);
  };

  const canReorder = Boolean(activeExam) && qTypeFilter === 'all' && !qSearch.trim();
  const activePassRatio =
    activeExam && workspaceTotalScore > 0
      ? Math.min(100, Math.round((activeExam.passScore / workspaceTotalScore) * 100))
      : 0;
  const activeScoreMismatch =
    Boolean(activeExam) && workspaceQuestions.length > 0 && (activeExam?.passScore ?? 0) > workspaceTotalScore;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">试卷与题库</h2>
          <p className="text-xs text-slate-500 mt-1">
            每份试卷独立管理下属题目，支持新建题目、跨卷引用、排序调分与发布控制
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateExamModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          新建试卷
        </button>
      </div>

      {/* Unified KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        {[
          { label: '试卷总数', value: stats.totalExams, unit: '份' },
          { label: '已发布试卷', value: stats.publishedExams, unit: '份' },
          { label: '题目总数', value: stats.totalQuestions, unit: '题' },
          { label: '未归卷备用题', value: stats.unassignedCount, unit: '题' },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {item.value}
              </span>
              <span className="text-xs text-slate-400">{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {!inWorkspace ? (
        /* ============ VIEW 1: PAPER CARDS GRID ============ */
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
                {[
                  { key: 'all' as const, label: '全部试卷', count: exams.length },
                  {
                    key: 'published' as const,
                    label: '已发布',
                    count: exams.filter((e) => e.visibility === 'published').length,
                  },
                  {
                    key: 'draft' as const,
                    label: '草稿',
                    count: exams.filter((e) => e.visibility === 'draft').length,
                  },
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

              {stats.unassignedCount > 0 && (
                <button
                  type="button"
                  onClick={() => openPaperWorkspace(UNASSIGNED_POOL_ID)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-xl transition-colors"
                >
                  未归卷备用题
                  <span className="font-mono tabular-nums">{stats.unassignedCount}</span>
                </button>
              )}
            </div>

            <div className="relative min-w-[200px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={examSearch}
                onChange={(e) => setExamSearch(e.target.value)}
                placeholder="搜索试卷名称、部门或证书..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
          </div>

          {/* Exam Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredExams.map((ex) => {
              const liveQs = ex.questionIds
                .map((id) => questions.find((q) => q.id === id))
                .filter((q): q is Question => Boolean(q));
              const liveTotal = liveQs.reduce((s, q) => s + q.points, 0);
              const passRatio =
                liveTotal > 0 ? Math.min(100, Math.round((ex.passScore / liveTotal) * 100)) : 0;
              const isPublished = ex.visibility === 'published';

              return (
                <div
                  key={ex.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Meta header */}
                    <div className="flex items-start justify-between gap-2 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                        <span className="truncate">{ex.targetDeptName}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {ex.durationMinutes}分钟
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums">{ex.deadline}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleExamVisibility(ex.id)}
                        className={`text-[11px] font-semibold shrink-0 hover:underline ${
                          isPublished ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isPublished ? '已发布' : '草稿'}
                      </button>
                    </div>

                    {/* Title & Certificate */}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{ex.title}</h3>
                      <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
                        <Award
                          className={`w-3.5 h-3.5 shrink-0 ${
                            ex.issueCertificate ? 'text-amber-500' : 'text-slate-300'
                          }`}
                        />
                        <span className="truncate">
                          {ex.issueCertificate
                            ? `通过颁发：${ex.certTitle || '合格证'}`
                            : '不颁发证书'}
                        </span>
                      </p>
                    </div>

                    {/* Score ratio bar */}
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">及格线 / 卷面总分</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {ex.passScore} / {liveTotal} 分
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            liveQs.length === 0
                              ? 'bg-slate-200'
                              : ex.passScore > liveTotal
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                          }`}
                          style={{ width: `${passRatio}%` }}
                        />
                      </div>
                    </div>

                    {/* Question type breakdown */}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums shrink-0 font-semibold text-slate-700">
                        {liveQs.length} 题
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="truncate">{getTypeBreakdownText(liveQs)}</span>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openPaperWorkspace(ex.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      管理题目
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditExamModal(ex)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        title="编辑试卷规则"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewExam(ex)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="预览整卷"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteExam(ex.id);
                          if (activeExamId === ex.id) setActiveExamId(null);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="删除试卷"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredExams.length === 0 && (
              <div className="md:col-span-2 xl:col-span-3 bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">暂无符合条件的试卷</p>
                <p className="text-xs text-slate-400">可调整筛选或点击右上角「新建试卷」</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ============ VIEW 2: PAPER-SCOPED QUESTION WORKSPACE ============ */
        <div className="space-y-4">
          {/* Paper Switcher Breadcrumb Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveExamId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回试卷列表
            </button>
            <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
              {exams.map((ex) => {
                const selected = activeExam?.id === ex.id;
                const count = ex.questionIds.filter((qid) =>
                  questions.some((q) => q.id === qid),
                ).length;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => openPaperWorkspace(ex.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors border ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {ex.title}
                    <span
                      className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                        selected ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
              {stats.unassignedCount > 0 && (
                <button
                  type="button"
                  onClick={() => openPaperWorkspace(UNASSIGNED_POOL_ID)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors border ${
                    isUnassignedView
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  未归卷备用题
                  <span
                    className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                      isUnassignedView ? 'text-amber-100' : 'text-amber-600'
                    }`}
                  >
                    {stats.unassignedCount}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Active Paper Summary Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {isUnassignedView ? '未归卷备用题库' : activeExam?.title}
                  </h3>
                  {activeExam && (
                    <button
                      type="button"
                      onClick={() => toggleExamVisibility(activeExam.id)}
                      className={`text-[11px] font-semibold hover:underline ${
                        activeExam.visibility === 'published'
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {activeExam.visibility === 'published' ? '已发布' : '草稿'}
                    </button>
                  )}
                </div>
                {isUnassignedView ? (
                  <p className="text-xs text-slate-500">
                    以下题目尚未加入任何试卷，可点击「归入试卷」快速分配，或直接编辑/删除
                  </p>
                ) : (
                  activeExam && (
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{activeExam.targetDeptName}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono tabular-nums">
                        限时 {activeExam.durationMinutes} 分钟
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono tabular-nums">截止 {activeExam.deadline}</span>
                      <span className="text-slate-300">·</span>
                      <span>
                        {activeExam.issueCertificate
                          ? `通过颁发：${activeExam.certTitle || '合格证'}`
                          : '不颁发证书'}
                      </span>
                    </p>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openCreateQuestionModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isUnassignedView ? '新增备用题' : '新增题目到此卷'}
                </button>
                {activeExam && (
                  <>
                    <button
                      type="button"
                      onClick={openImportModal}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      从其他试卷引入
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditExamModal(activeExam)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      编辑规则
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewExam(activeExam)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      预览整卷
                    </button>
                  </>
                )}
              </div>
            </div>

            {activeExam && (
              <div className="pt-3.5 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-4 items-center">
                <div>
                  <p className="text-[11px] text-slate-500">本卷题数</p>
                  <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    {workspaceQuestions.length}{' '}
                    <span className="text-xs font-sans font-normal text-slate-400">题</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">卷面总分</p>
                  <p className="text-lg font-bold font-mono text-blue-600 tabular-nums">
                    {workspaceTotalScore}{' '}
                    <span className="text-xs font-sans font-normal text-slate-400">分</span>
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">及格分</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        activeScoreMismatch ? 'text-amber-600' : 'text-slate-700'
                      }`}
                    >
                      {activeExam.passScore} 分
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        activeScoreMismatch ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${activePassRatio}%` }}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">题型分布</p>
                  <p className="text-xs font-medium text-slate-700 mt-0.5 truncate">
                    {getTypeBreakdownText(workspaceQuestions)}
                  </p>
                </div>
              </div>
            )}

            {activeExam && activeScoreMismatch && (
              <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  当前及格分（{activeExam.passScore} 分）高于本卷总分（{workspaceTotalScore}{' '}
                  分），请补充题目或点击「编辑规则」调整及格线。
                </span>
              </div>
            )}
          </div>

          {/* Question Filter Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
              {(
                [
                  { key: 'all', label: '全部', count: workspaceQuestions.length },
                  { key: 'single', label: '单选题', count: workspaceTypeCounts.single },
                  { key: 'multi', label: '多选题', count: workspaceTypeCounts.multi },
                  { key: 'judge', label: '判断题', count: workspaceTypeCounts.judge },
                  { key: 'essay', label: '简答题', count: workspaceTypeCounts.essay },
                ] as { key: 'all' | QuestionType; label: string; count: number }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQTypeFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                    qTypeFilter === tab.key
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

            <div className="relative min-w-[200px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="搜索题干、分类或答案..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
          </div>

          {/* Paper Question Cards */}
          <div className="space-y-3">
            {filteredWorkspaceQuestions.map((q, idx) => {
              const isExpanded = expandedIds.includes(q.id);
              const sharedCount = questionUsageMap.get(q.id)?.length ?? 0;
              const orderIndex = activeExam ? activeExam.questionIds.indexOf(q.id) : idx;

              return (
                <div
                  key={q.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 transition-colors hover:border-slate-300"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700 tabular-nums">
                          {activeExam ? `第 ${orderIndex + 1} 题` : `#${String(idx + 1).padStart(2, '0')}`}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-medium text-blue-700">
                          {QUESTION_TYPE_LABELS[q.type]}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>{q.category}</span>
                        <span className="text-slate-300">·</span>
                        <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {q.points} 分
                        </span>
                        {sharedCount > 1 && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-amber-700">共被 {sharedCount} 份试卷引用</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.stem}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      {canReorder && activeExam && (
                        <>
                          <button
                            type="button"
                            disabled={orderIndex <= 0}
                            onClick={() => moveQuestionInExam(q.id, -1)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:pointer-events-none"
                            title="上移"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={orderIndex >= activeExam.questionIds.length - 1}
                            onClick={() => moveQuestionInExam(q.id, 1)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:pointer-events-none"
                            title="下移"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {isUnassignedView && exams.length > 0 && (
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              assignQuestionToExam(q.id, e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-2 py-1 mr-1 font-medium cursor-pointer"
                        >
                          <option value="" disabled>
                            + 归入试卷
                          </option>
                          {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.title}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(q.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        {isExpanded ? (
                          <>
                            收起
                            <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            解析
                            <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditQuestionModal(q)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="编辑题目"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      {activeExam ? (
                        <button
                          type="button"
                          onClick={() => removeQuestionFromExam(q.id)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="移出本卷"
                        >
                          <Unlink className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => deleteQuestion(q.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="彻底删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                      {q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const correct = isOptionCorrect(q, opt);
                            return (
                              <div
                                key={`${q.id}-opt-${optIdx}`}
                                className={`px-3 py-2 rounded-lg text-xs border ${
                                  correct
                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-medium'
                                    : 'bg-slate-50 border-slate-100 text-slate-600'
                                }`}
                              >
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div className="flex items-start gap-2 text-xs bg-emerald-50/50 border border-emerald-100 rounded-lg px-3 py-2">
                        <span className="font-medium text-emerald-800 shrink-0">参考答案：</span>
                        <span className="text-emerald-700 leading-relaxed">
                          {q.answer || '暂未填写参考答案（阅卷时人工评定）'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredWorkspaceQuestions.length === 0 && (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  {workspaceQuestions.length === 0
                    ? isUnassignedView
                      ? '当前没有未归卷的备用题目'
                      : '当前试卷还没有添加题目'
                    : '未找到符合筛选条件的题目'}
                </p>
                {workspaceQuestions.length === 0 && activeExam && (
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={openCreateQuestionModal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      新增第一道题
                    </button>
                    <button
                      type="button"
                      onClick={openImportModal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      从其他试卷引入
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============ MODAL: CREATE / EDIT EXAM SETTINGS ============ */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitExamForm}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingExamId ? '编辑试卷规则' : '新建试卷'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingExamId
                    ? '更新考试基础信息、时长、及格线与证书签发规则'
                    : '创建完成后，可进入「管理题目」直接录入或引入本卷题目'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeExamModal}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  试卷名称 <span className="text-red-500">*</span>
                </label>
                <input
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  required
                  placeholder="如：2027 Q1 质量体系复训考核"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  考试说明（选填）
                </label>
                <textarea
                  rows={2}
                  value={exDesc}
                  onChange={(e) => setExDesc(e.target.value)}
                  placeholder="简述考核范围、注意事项或适用场景..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    时长（分钟）
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={exDuration}
                    onChange={(e) => setExDuration(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">及格分</label>
                  <input
                    type="number"
                    min={0}
                    value={exPassScore}
                    onChange={(e) => setExPassScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    截止日期
                  </label>
                  <input
                    type="date"
                    value={exDeadline}
                    onChange={(e) => setExDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    面向部门
                  </label>
                  <select
                    value={exDept}
                    onChange={(e) => setExDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="全员必修">全员必修</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    通过颁发证书（留空不发证）
                  </label>
                  <input
                    value={exCertTitle}
                    onChange={(e) => setExCertTitle(e.target.value)}
                    placeholder="如：质量合规认证证书"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeExamModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingExamId ? '保存规则' : '创建试卷'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============ MODAL: CREATE / EDIT QUESTION ============ */}
      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitQuestionForm}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingQuestionId
                    ? '编辑题目'
                    : activeExam
                      ? '新增题目至当前试卷'
                      : '新增备用题目'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingQuestionId
                    ? (questionUsageMap.get(editingQuestionId)?.length ?? 0) > 1
                      ? `该题被 ${questionUsageMap.get(editingQuestionId)?.length} 份试卷共用，修改后将同步更新各卷总分`
                      : '保存后自动同步所属试卷的卷面总分'
                    : activeExam
                      ? `将直接加入「${activeExam.title}」并自动重算总分`
                      : '暂存于未归卷备用题库，可随时分配至任意试卷'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeQuestionModal}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  题干描述 <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={qStem}
                  onChange={(e) => setQStem(e.target.value)}
                  required
                  placeholder="请输入清晰完整的题干内容..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">题型</label>
                  <select
                    value={qType}
                    onChange={(e) => {
                      const next = e.target.value as QuestionType;
                      setQType(next);
                      if (next === 'judge') setQAnswer('正确');
                      else if (next === 'single') setQAnswer('A');
                      else if (next === 'multi') setQAnswer('A,B');
                      else setQAnswer('');
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="single">单选题</option>
                    <option value="multi">多选题</option>
                    <option value="judge">判断题</option>
                    <option value="essay">简答题</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">分类</label>
                  <input
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    placeholder="如：安全规范、质量体系"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">分值</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={qPoints}
                    onChange={(e) => setQPoints(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">难度</label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as Question['difficulty'])}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="easy">{DIFFICULTY_LABELS.easy}</option>
                    <option value="medium">{DIFFICULTY_LABELS.medium}</option>
                    <option value="hard">{DIFFICULTY_LABELS.hard}</option>
                  </select>
                </div>
              </div>

              {(qType === 'single' || qType === 'multi') && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    选项列表（每行一个，建议以 A. / B. 开头）
                  </label>
                  <textarea
                    rows={4}
                    value={qOptionsText}
                    onChange={(e) => setQOptionsText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">参考答案</label>
                {qType === 'judge' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {['正确', '错误'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQAnswer(opt)}
                        className={`py-2.5 text-sm font-medium rounded-lg border transition-colors ${
                          qAnswer === opt
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : qType === 'essay' ? (
                  <textarea
                    rows={3}
                    value={qAnswer}
                    onChange={(e) => setQAnswer(e.target.value)}
                    placeholder="填写评分要点或参考回答（选填）"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                ) : (
                  <input
                    value={qAnswer}
                    onChange={(e) => setQAnswer(e.target.value)}
                    placeholder={
                      qType === 'multi' ? '多个答案用英文逗号分隔，如 A,B,C' : '填写正确选项字母，如 A'
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeQuestionModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                {editingQuestionId ? '保存修改' : activeExam ? '加入当前试卷' : '保存备用题'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============ MODAL: IMPORT EXISTING QUESTIONS INTO ACTIVE PAPER ============ */}
      {isImportModalOpen && activeExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">从已有题目引入</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  勾选题目快速加入「{activeExam.title}」，自动跳过本卷已有题目
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 border-b border-slate-100 flex flex-wrap items-center gap-2 shrink-0 bg-slate-50/50">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={importSearch}
                  onChange={(e) => setImportSearch(e.target.value)}
                  placeholder="搜索题干或分类..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
              <select
                value={importTypeFilter}
                onChange={(e) => setImportTypeFilter(e.target.value as 'all' | QuestionType)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
              >
                <option value="all">全部题型</option>
                <option value="single">单选题</option>
                <option value="multi">多选题</option>
                <option value="judge">判断题</option>
                <option value="essay">简答题</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {importCandidates.map((q) => {
                const checked = importSelectedIds.includes(q.id);
                const refs = questionUsageMap.get(q.id) || [];
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-3 px-6 py-3.5 text-xs cursor-pointer transition-colors ${
                      checked ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setImportSelectedIds((prev) =>
                          prev.includes(q.id)
                            ? prev.filter((id) => id !== q.id)
                            : [...prev, q.id],
                        )
                      }
                      className="mt-0.5 accent-blue-600 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm text-slate-900 leading-snug">{q.stem}</p>
                      <p className="text-[11px] text-slate-500">
                        {QUESTION_TYPE_LABELS[q.type]} · {q.category} ·{' '}
                        {DIFFICULTY_LABELS[q.difficulty]} ·{' '}
                        {refs.length > 0
                          ? `来自：${refs.map((r) => r.title).join('、')}`
                          : '未归卷备用题'}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-slate-700 shrink-0 tabular-nums">
                      {q.points} 分
                    </span>
                  </label>
                );
              })}

              {importCandidates.length === 0 && (
                <div className="py-12 text-center text-xs text-slate-400">
                  没有更多可引入的题目，请直接点击「新增题目到此卷」创建
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">
                已选择{' '}
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {importSelectedIds.length}
                </span>{' '}
                道题
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={importSelectedIds.length === 0}
                  onClick={confirmImportQuestions}
                  className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg shadow-sm"
                >
                  确认引入
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ MODAL: PREVIEW EXAM ============ */}
      {previewExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h4 className="text-base font-bold text-slate-900 truncate">
                  {previewExam.title}
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  {previewExam.targetDeptName} · {previewExam.durationMinutes} 分钟 · 及格{' '}
                  {previewExam.passScore} / 总分{' '}
                  {previewExam.questionIds.reduce((sum, qid) => {
                    const found = questions.find((item) => item.id === qid);
                    return sum + (found?.points || 0);
                  }, 0)}{' '}
                  分 · 截止 {previewExam.deadline}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewExam(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 overflow-y-auto">
              {previewExam.questionIds.map((qid, i) => {
                const q = questions.find((item) => item.id === qid);
                if (!q) return null;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">
                        第 {i + 1} 题
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-blue-700">
                        {QUESTION_TYPE_LABELS[q.type]}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span>{q.category}</span>
                      <span className="text-slate-300">·</span>
                      <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {q.points} 分
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.stem}</p>
                    {q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={`${q.id}-p-${optIdx}`}
                            className="text-xs text-slate-600 bg-white border border-slate-200/60 rounded-lg px-3 py-1.5"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="text-xs bg-emerald-50/70 border border-emerald-100 text-emerald-800 rounded-lg px-3 py-2">
                      <span className="font-semibold">参考答案：</span>
                      <span>{q.answer || '人工评阅'}</span>
                    </div>
                  </div>
                );
              })}

              {previewExam.questionIds.filter((qid) => questions.some((item) => item.id === qid))
                .length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">
                  该试卷暂未添加题目，点击「管理题目」开始录入
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function GradingPanel() {
  const { submissions, questions, gradeSubmission } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_grade' | 'passed' | 'failed'>('all');
  const [search, setSearch] = useState('');
  const [activeSub, setActiveSub] = useState<ExamSubmission | null>(null);
  const [subjScore, setSubjScore] = useState('18');
  const [feedback, setFeedback] = useState('要点完整，表述规范');

  const stats = useMemo(() => {
    return {
      total: submissions.length,
      pending: submissions.filter((s) => s.status === 'pending_grade').length,
      passed: submissions.filter((s) => s.status === 'passed').length,
      failed: submissions.filter((s) => s.status === 'failed').length,
    };
  }, [submissions]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.userName.toLowerCase().includes(q) ||
        s.employeeId.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q) ||
        s.examTitle.toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, search]);

  const finalizeGrade = () => {
    if (!activeSub) return;
    const sScore = Math.max(0, Number(subjScore) || 0);
    gradeSubmission(activeSub, sScore, feedback.trim().slice(0, 400));
    setActiveSub(null);
  };

  const previewSubj = Math.max(0, Number(subjScore) || 0);
  const previewTotal = activeSub ? activeSub.objectiveScore + previewSubj : 0;
  const willPass = activeSub ? previewTotal >= activeSub.passScore : false;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">阅卷评分</h2>
        <p className="text-xs text-slate-500 mt-1">
          核验学员交卷记录与切屏监控状态，完成主观题评分后自动同步考核结果及证书归档
        </p>
      </div>

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        {[
          { label: '交卷总数', value: stats.total, cls: 'text-slate-900', unit: '份' },
          { label: '待阅卷', value: stats.pending, cls: 'text-amber-600', unit: '份' },
          { label: '已通过', value: stats.passed, cls: 'text-emerald-600', unit: '份' },
          { label: '未通过', value: stats.failed, cls: 'text-rose-600', unit: '份' },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`text-2xl font-bold font-mono tabular-nums ${item.cls}`}>
                {item.value}
              </span>
              <span className="text-xs text-slate-400">{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { key: 'all' as const, label: '全部', count: stats.total },
            { key: 'pending_grade' as const, label: '待阅卷', count: stats.pending },
            { key: 'passed' as const, label: '已通过', count: stats.passed },
            { key: 'failed' as const, label: '未通过', count: stats.failed },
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

        <div className="relative min-w-[200px] sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索学员、工号或考试..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
          />
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[820px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 px-5">学员</th>
              <th className="py-3 px-4">考试名称</th>
              <th className="py-3 px-4 text-right">客观 / 主观 / 总分</th>
              <th className="py-3 px-4">切屏监控</th>
              <th className="py-3 px-4">状态</th>
              <th className="py-3 px-5 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSubs.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 font-semibold text-xs grid place-items-center shrink-0">
                      {s.userName.slice(0, 1)}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{s.userName}</p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {s.employeeId} · {s.departmentName}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <p className="text-xs font-medium text-slate-900">{s.examTitle}</p>
                  {s.submittedAtLabel && (
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5 tabular-nums">
                      交卷 {s.submittedAtLabel}
                    </p>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                  <span className="text-slate-500">{s.objectiveScore}</span>
                  <span className="text-slate-300 mx-1">/</span>
                  <span className="text-slate-500">{s.subjectiveScore}</span>
                  <span className="text-slate-300 mx-1">/</span>
                  <strong className="text-slate-900 text-sm">{s.totalScore}</strong>
                </td>
                <td className="py-3.5 px-4 text-xs">
                  {(s.tabWarnings || 0) > 0 ? (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium tabular-nums">
                      <AlertCircle className="w-3.5 h-3.5" />
                      切屏 {s.tabWarnings} 次
                    </span>
                  ) : (
                    <span className="text-slate-400">正常</span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                  {s.status === 'pending_grade' ? (
                    <span className="text-amber-700">待阅卷</span>
                  ) : s.status === 'passed' ? (
                    <span className="text-emerald-700">已通过</span>
                  ) : (
                    <span className="text-rose-600">未通过</span>
                  )}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSub(s);
                      setSubjScore(String(s.subjectiveScore || 18));
                      setFeedback(s.feedback || '回答要点准确，符合规范要求。');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      s.status === 'pending_grade'
                        ? 'text-white bg-blue-600 hover:bg-blue-700'
                        : 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                    }`}
                  >
                    {s.status === 'pending_grade' ? '批改并颁证' : '复核'}
                  </button>
                </td>
              </tr>
            ))}
            {filteredSubs.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                  暂无符合条件的交卷记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Grading Modal */}
      {activeSub && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  批改试卷：{activeSub.examTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeSub.userName}（{activeSub.employeeId} · {activeSub.departmentName}）· 及格线{' '}
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {activeSub.passScore}
                  </span>{' '}
                  分
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSub(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Score Preview Bar */}
            <div className="grid grid-cols-4 bg-slate-50/70 border-b border-slate-100 divide-x divide-slate-200/60 shrink-0 text-center">
              <div className="px-3 py-3">
                <p className="text-[11px] text-slate-500">客观题得分</p>
                <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  {activeSub.objectiveScore}
                </p>
              </div>
              <div className="px-3 py-3">
                <p className="text-[11px] text-slate-500">主观题给分</p>
                <p className="text-lg font-bold font-mono text-blue-600 tabular-nums">
                  {previewSubj}
                </p>
              </div>
              <div className="px-3 py-3">
                <p className="text-[11px] text-slate-500">预计总分</p>
                <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  {previewTotal}
                </p>
              </div>
              <div className="px-3 py-3">
                <p className="text-[11px] text-slate-500">判定结果</p>
                <p
                  className={`text-sm font-bold mt-1 ${
                    willPass ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {willPass ? '通过' : '未通过'}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-500">答卷明细</p>
                {Object.entries(activeSub.answers).map(([qId, ans], idx) => {
                  const q = questions.find((item) => item.id === qId);
                  return (
                    <div
                      key={qId}
                      className="bg-slate-50 border border-slate-200/70 rounded-xl p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700">第 {idx + 1} 题</span>
                        {q && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-blue-700 font-medium">
                              {QUESTION_TYPE_LABELS[q.type]}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono tabular-nums">{q.points} 分</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-900">{q?.stem || qId}</p>
                      <p className="text-slate-700 bg-white border border-slate-200/60 rounded-lg px-3 py-2">
                        <span className="text-slate-400">学员作答：</span>
                        {ans || '（未作答）'}
                      </p>
                      {q && (
                        <p className="text-emerald-800 bg-emerald-50/70 border border-emerald-100 rounded-lg px-3 py-2">
                          <span className="font-semibold">参考答案：</span>
                          {q.answer || '人工评定'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    主观题给分
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={subjScore}
                    onChange={(e) => setSubjScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    导师评语
                  </label>
                  <input
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSub(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={finalizeGrade}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                确认评分并同步结果
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TasksKbCertsPanel({ mode }: { mode: 'tasks' | 'kb' | 'certs' }) {
  const {
    trainingTasks,
    departments,
    courses,
    exams,
    knowledgeItems,
    certificates,
    addTrainingTask,
    toggleTaskVisibility,
    deleteTrainingTask,
    addKnowledgeItem,
    toggleKbVisibility,
    deleteKnowledgeItem,
    toggleCertStatus,
    notify,
  } = useApp();

  // Task state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'published' | 'draft' | 'mandatory'>('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDept, setTaskDept] = useState('全员必修');
  const [taskDeadline, setTaskDeadline] = useState('2027-02-28');
  const [linkedCourseId, setLinkedCourseId] = useState('');
  const [linkedExamId, setLinkedExamId] = useState('');
  const [mandatory, setMandatory] = useState(true);

  // KB & Media Resource state
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [kbLayout, setKbLayout] = useState<'grid' | 'table'>('grid');
  const [kbSearch, setKbSearch] = useState('');
  const [kbTypeFilter, setKbTypeFilter] = useState<'all' | KnowledgeType>('all');
  const [kbTitle, setKbTitle] = useState('');
  const [kbType, setKbType] = useState<KnowledgeType>('video');
  const [kbCategory, setKbCategory] = useState('实操视频');
  const [kbSummary, setKbSummary] = useState('');
  const [kbContent, setKbContent] = useState('');
  const [kbCoverUrl, setKbCoverUrl] = useState<string>(GENERATED_IMAGES.kbVideoCover);
  const [kbVideoUrl, setKbVideoUrl] = useState<string>(SAMPLE_VIDEO_URL);
  const [previewKb, setPreviewKb] = useState<KnowledgeItem | null>(null);

  // Cert search, filter & preview
  const [certSearch, setCertSearch] = useState('');
  const [certStatusFilter, setCertStatusFilter] = useState<'all' | 'valid' | 'revoked'>('all');
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTrainingTask({
      title: taskTitle.trim().slice(0, 120),
      description: '请在截止日期前完成关联课程学习及考核。',
      targetDeptName: taskDept,
      deadline: taskDeadline,
      linkedCourseId: linkedCourseId || courses[0]?.id || '',
      linkedExamId: linkedExamId || exams[0]?.id || '',
      mandatory,
    });
    setTaskTitle('');
    setTaskModalOpen(false);
  };

  const handleKbImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('请选择图片格式文件（JPG / PNG / WebP）', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('封面图片请控制在 5MB 以内', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setKbCoverUrl(reader.result);
        notify('已加载本地图片作为资源封面', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleKbVideoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      notify('请选择视频格式文件（MP4 / WebM / MOV）', 'error');
      e.target.value = '';
      return;
    }
    setKbVideoUrl(URL.createObjectURL(file));
    notify(`已挂载本地测试视频：${file.name}`, 'success');
    e.target.value = '';
  };

  const handleKbSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim()) return;
    addKnowledgeItem({
      title: kbTitle.trim().slice(0, 120),
      type: kbType,
      category: kbCategory,
      summary: kbSummary.trim().slice(0, 400) || '企业内部知识库资料',
      content: kbContent.trim().slice(0, 3000) || kbSummary.trim() || '详情请联系综合管理部获取。',
      coverUrl: sanitizeMediaUrl(kbCoverUrl, GENERATED_IMAGES.kbVideoCover),
      videoUrl:
        kbType === 'video' ? sanitizeMediaUrl(kbVideoUrl, SAMPLE_VIDEO_URL) : undefined,
      durationLabel: kbType === 'video' ? '视频播放' : '5 分钟阅读',
    });
    setKbTitle('');
    setKbSummary('');
    setKbContent('');
    setKbModalOpen(false);
  };

  const taskStats = useMemo(() => {
    return {
      total: trainingTasks.length,
      published: trainingTasks.filter((t) => t.visibility === 'published').length,
      draft: trainingTasks.filter((t) => t.visibility === 'draft').length,
      mandatory: trainingTasks.filter((t) => t.mandatory).length,
    };
  }, [trainingTasks]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return trainingTasks.filter((t) => {
      if (taskFilter === 'published' && t.visibility !== 'published') return false;
      if (taskFilter === 'draft' && t.visibility !== 'draft') return false;
      if (taskFilter === 'mandatory' && !t.mandatory) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.targetDeptName.toLowerCase().includes(q)
      );
    });
  }, [trainingTasks, taskFilter, taskSearch]);

  const kbStats = useMemo(() => {
    return {
      total: knowledgeItems.length,
      video: knowledgeItems.filter((i) => i.type === 'video').length,
      material: knowledgeItems.filter((i) => i.type === 'material').length,
      kb: knowledgeItems.filter((i) => i.type === 'kb').length,
    };
  }, [knowledgeItems]);

  const filteredKb = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    return knowledgeItems.filter((item) => {
      if (kbTypeFilter !== 'all' && item.type !== kbTypeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [knowledgeItems, kbTypeFilter, kbSearch]);

  const certStats = useMemo(() => {
    const total = certificates.length;
    const valid = certificates.filter((c) => c.status === 'valid').length;
    const revoked = total - valid;
    const avgScore =
      total > 0 ? Math.round(certificates.reduce((s, c) => s + c.score, 0) / total) : 0;
    return { total, valid, revoked, avgScore };
  }, [certificates]);

  const filteredCerts = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    return certificates.filter((c) => {
      if (certStatusFilter !== 'all' && c.status !== certStatusFilter) return false;
      if (!q) return true;
      return (
        c.userName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.departmentName.toLowerCase().includes(q)
      );
    });
  }, [certificates, certStatusFilter, certSearch]);

  if (mode === 'tasks') {
    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">培训任务</h2>
            <p className="text-xs text-slate-500 mt-1">
              编排并下发必修或选修培训计划，关联线上课程与验收考试并同步至督学催学
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            发布新任务
          </button>
        </div>

        {/* Unified KPI Strip */}
        <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {[
            { label: '任务总数', value: taskStats.total, cls: 'text-slate-900', unit: '项' },
            { label: '已发布', value: taskStats.published, cls: 'text-emerald-600', unit: '项' },
            { label: '草稿箱', value: taskStats.draft, cls: 'text-amber-600', unit: '项' },
            { label: '必修任务', value: taskStats.mandatory, cls: 'text-blue-600', unit: '项' },
          ].map((item) => (
            <div key={item.label} className="px-5 py-4">
              <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className={`text-2xl font-bold font-mono tabular-nums ${item.cls}`}>
                  {item.value}
                </span>
                <span className="text-xs text-slate-400">{item.unit}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
            {[
              { key: 'all' as const, label: '全部' },
              { key: 'published' as const, label: '已发布' },
              { key: 'draft' as const, label: '草稿' },
              { key: 'mandatory' as const, label: '必修' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTaskFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  taskFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="搜索任务标题或部门..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>
        </div>

        {/* Task Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTasks.map((t) => {
            const linkedCourse = courses.find((c) => c.id === t.linkedCourseId);
            const linkedExam = exams.find((ex) => ex.id === t.linkedExamId);
            const isPublished = t.visibility === 'published';

            return (
              <div
                key={t.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                      <span
                        className={
                          t.mandatory ? 'text-amber-700 font-semibold' : 'text-blue-600 font-medium'
                        }
                      >
                        {t.mandatory ? '必修' : '选修'}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="truncate">{t.targetDeptName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTaskVisibility(t.id)}
                      className={`text-[11px] font-semibold shrink-0 hover:underline ${
                        isPublished ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {isPublished ? '已发布' : '草稿'}
                    </button>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{t.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      截止 {t.deadline}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">
                        {linkedCourse ? linkedCourse.title : '未关联线上课程'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {linkedExam ? linkedExam.title : '未关联验收考试'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleTaskVisibility(t.id)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    {isPublished ? '转为草稿' : '立即发布'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTrainingTask(t.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    aria-label={`删除 ${t.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="md:col-span-2 xl:col-span-3 bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">暂无符合条件的培训任务</p>
              <p className="text-xs text-slate-400">点击右上角「发布新任务」创建培训计划</p>
            </div>
          )}
        </div>

        {/* Create Task Modal */}
        {taskModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleTaskSubmit}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">发布培训任务</h3>
                  <p className="text-xs text-slate-500 mt-0.5">配置任务对象、截止时间及关联课程/考试</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    任务标题 <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    required
                    placeholder="如：2027 Q1 新员工产线安全必修"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      目标部门
                    </label>
                    <select
                      value={taskDept}
                      onChange={(e) => setTaskDept(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="全员必修">全员必修</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      截止日期
                    </label>
                    <input
                      type="date"
                      value={taskDeadline}
                      onChange={(e) => setTaskDeadline(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      关联课程
                    </label>
                    <select
                      value={linkedCourseId}
                      onChange={(e) => setLinkedCourseId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      关联考试
                    </label>
                    <select
                      value={linkedExamId}
                      onChange={(e) => setLinkedExamId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mandatory}
                    onChange={(e) => setMandatory(e.target.checked)}
                    className="accent-blue-600"
                  />
                  设为必修任务（计入督学催学考核名单）
                </label>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  发布任务
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'kb') {
    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">知识库与视频</h2>
            <p className="text-xs text-slate-500 mt-1">
              集中维护实操视频、图片素材与标准知识库文档，支持卡片/列表切换及实时预览
            </p>
          </div>
          <button
            type="button"
            onClick={() => setKbModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            上传资源
          </button>
        </div>

        {/* Unified KPI Strip */}
        <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {[
            { label: '资源总数', value: kbStats.total, cls: 'text-slate-900', unit: '项' },
            { label: '视频学习', value: kbStats.video, cls: 'text-blue-600', unit: '项' },
            { label: '学习素材', value: kbStats.material, cls: 'text-amber-600', unit: '项' },
            { label: '标准知识库', value: kbStats.kb, cls: 'text-emerald-600', unit: '项' },
          ].map((item) => (
            <div key={item.label} className="px-5 py-4">
              <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className={`text-2xl font-bold font-mono tabular-nums ${item.cls}`}>
                  {item.value}
                </span>
                <span className="text-xs text-slate-400">{item.unit}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
            {[
              { key: 'all' as const, label: '全部', count: kbStats.total },
              { key: 'video' as const, label: '视频学习', count: kbStats.video },
              { key: 'material' as const, label: '学习素材', count: kbStats.material },
              { key: 'kb' as const, label: '知识库', count: kbStats.kb },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setKbTypeFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  kbTypeFilter === tab.key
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

          <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="搜索标题、分类或摘要..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
            <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setKbLayout('grid')}
                aria-label="卡片视图"
                className={`p-1.5 rounded-md ${
                  kbLayout === 'grid' ? 'bg-slate-100 text-blue-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setKbLayout('table')}
                aria-label="列表视图"
                className={`p-1.5 rounded-md ${
                  kbLayout === 'table' ? 'bg-slate-100 text-blue-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content: Grid or Table */}
        {filteredKb.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">暂无匹配资源</p>
            <p className="text-xs text-slate-400">可调整筛选或点击右上角「上传资源」添加内容</p>
          </div>
        ) : kbLayout === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filteredKb.map((item) => (
              <article
                key={item.id}
                className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-blue-300 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition-all"
              >
                <button
                  type="button"
                  onClick={() => setPreviewKb(item)}
                  className="relative aspect-video bg-slate-100 overflow-hidden text-left"
                >
                  <SafeImage
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <span className="w-10 h-10 rounded-full bg-white/95 text-slate-900 grid place-items-center shadow">
                      {item.type === 'video' ? (
                        <Play className="w-4 h-4 ml-0.5" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </span>
                  </span>
                </button>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-medium text-blue-600">
                      {KNOWLEDGE_TYPE_LABELS[item.type]}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>{item.category}</span>
                    <span className="text-slate-300">·</span>
                    <span className="truncate">{item.durationLabel}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{item.summary}</p>
                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleKbVisibility(item.id)}
                      className={`text-xs font-semibold hover:underline ${
                        item.visibility === 'published' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {item.visibility === 'published' ? '已发布' : '草稿'}
                    </button>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewKb(item)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="预览"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteKnowledgeItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="删除"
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
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-5">资源标题</th>
                  <th className="py-3 px-4">类型</th>
                  <th className="py-3 px-4">分类</th>
                  <th className="py-3 px-4">状态</th>
                  <th className="py-3 px-5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredKb.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage
                            src={item.coverUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="font-semibold text-slate-900 text-xs">{item.title}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {KNOWLEDGE_TYPE_LABELS[item.type]}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{item.category}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleKbVisibility(item.id)}
                        className={`text-xs font-semibold hover:underline ${
                          item.visibility === 'published' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {item.visibility === 'published' ? '已发布' : '草稿'}
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewKb(item)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                          title="预览视频/图片/正文"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteKnowledgeItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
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

        {/* Create KB Resource Modal */}
        {kbModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleKbSubmit}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-base font-bold text-slate-900">上传资源到知识库</h3>
                  <p className="text-xs text-slate-500 mt-0.5">支持实操视频、图片素材与标准规范文档</p>
                </div>
                <button
                  type="button"
                  onClick={() => setKbModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    资源标题 <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={kbTitle}
                    onChange={(e) => setKbTitle(e.target.value)}
                    required
                    placeholder="输入资源名称"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">类型</label>
                    <select
                      value={kbType}
                      onChange={(e) => {
                        const v = e.target.value as KnowledgeType;
                        setKbType(v);
                        if (v === 'video') setKbCategory('实操视频');
                        else if (v === 'material') setKbCategory('标准文档');
                        else setKbCategory('安全规范');
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="video">视频学习（MP4 实播）</option>
                      <option value="material">图片/学习素材</option>
                      <option value="kb">标准知识库</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      分类标签
                    </label>
                    <input
                      value={kbCategory}
                      onChange={(e) => setKbCategory(e.target.value)}
                      placeholder="分类标签"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                  <div className="w-24 h-14 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                    <SafeImage src={kbCoverUrl} alt="封面" className="w-full h-full object-cover" />
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    上传本地图片封面
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleKbImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {kbType === 'video' && (
                  <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                    <input
                      value={kbVideoUrl}
                      onChange={(e) => setKbVideoUrl(e.target.value)}
                      placeholder="MP4 视频地址"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      选视频
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        onChange={handleKbVideoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    摘要说明
                  </label>
                  <input
                    value={kbSummary}
                    onChange={(e) => setKbSummary(e.target.value)}
                    placeholder="一句话说明资源内容与适用对象"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    正文或要点
                  </label>
                  <textarea
                    rows={3}
                    value={kbContent}
                    onChange={(e) => setKbContent(e.target.value)}
                    placeholder="详细正文、规范条款或视频观看要点..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setKbModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  发布资源
                </button>
              </div>
            </form>
          </div>
        )}

        {previewKb && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[86vh] overflow-y-auto border border-slate-200">
              <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {KNOWLEDGE_TYPE_LABELS[previewKb.type]} · {previewKb.category}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewKb(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                {previewKb.type === 'video' ? (
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-950">
                    <video
                      src={previewKb.videoUrl || SAMPLE_VIDEO_URL}
                      poster={previewKb.coverUrl}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-100">
                    <SafeImage
                      src={previewKb.coverUrl}
                      alt={previewKb.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <h4 className="text-base font-bold text-slate-900">{previewKb.title}</h4>
                <p className="text-xs text-slate-600">{previewKb.summary}</p>
                <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {previewKb.content}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">证书管理</h2>
        <p className="text-xs text-slate-500 mt-1">
          查询企业内部考核电子证书档案，支持预览证书样式、核验编号及吊销/恢复操作
        </p>
      </div>

      {/* Unified KPI Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        {[
          { label: '归档总数', value: certStats.total, cls: 'text-slate-900', unit: '张' },
          { label: '有效证书', value: certStats.valid, cls: 'text-emerald-600', unit: '张' },
          { label: '已吊销', value: certStats.revoked, cls: 'text-amber-600', unit: '张' },
          { label: '平均考核分', value: certStats.avgScore, cls: 'text-blue-600', unit: '分' },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`text-2xl font-bold font-mono tabular-nums ${item.cls}`}>
                {item.value}
              </span>
              <span className="text-xs text-slate-400">{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl gap-0.5 w-fit">
          {[
            { key: 'all' as const, label: '全部', count: certStats.total },
            { key: 'valid' as const, label: '有效', count: certStats.valid },
            { key: 'revoked' as const, label: '已吊销', count: certStats.revoked },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCertStatusFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                certStatusFilter === tab.key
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

        <div className="relative min-w-[220px] sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={certSearch}
            onChange={(e) => setCertSearch(e.target.value)}
            placeholder="搜索持证人、部门、证书名或编号..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
          />
        </div>
      </div>

      {/* Certificates Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[740px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 px-5">证书编号</th>
              <th className="py-3 px-4">证书名称</th>
              <th className="py-3 px-4">持证人</th>
              <th className="py-3 px-4 text-right">考核成绩</th>
              <th className="py-3 px-4">签发日期</th>
              <th className="py-3 px-4">状态</th>
              <th className="py-3 px-5 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredCerts.map((cert) => (
              <tr key={cert.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-5 font-mono text-xs text-slate-700">{cert.code}</td>
                <td className="py-3.5 px-4 font-semibold text-slate-900 text-xs">{cert.title}</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-amber-50 text-amber-700 font-semibold text-xs grid place-items-center shrink-0">
                      {cert.userName.slice(0, 1)}
                    </span>
                    <div className="text-xs">
                      <p className="font-medium text-slate-900">{cert.userName}</p>
                      <p className="text-[11px] text-slate-400">{cert.departmentName}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {cert.score} 分
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                  {cert.issuedDate}
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold">
                  {cert.status === 'valid' ? (
                    <span className="text-emerald-700">有效</span>
                  ) : (
                    <span className="text-amber-700">已吊销</span>
                  )}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                      title="预览证书"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCertStatus(cert.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      {cert.status === 'valid' ? '吊销' : '恢复'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredCerts.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                  暂无匹配证书
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {previewCert && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-xl w-full p-6 space-y-5">
            <div className="border border-slate-300 rounded-xl p-8 text-center bg-gradient-to-b from-blue-50/40 via-white to-white">
              <div className="flex justify-center mb-4">
                <BrandMark size="sm" />
              </div>
              <p className="text-xs tracking-widest text-slate-500 mb-2">恒翼能（翼声）内部认证档案</p>
              <h2 className="text-xl font-bold text-slate-900 mb-5">{previewCert.title}</h2>
              <p className="text-lg font-semibold text-blue-700 mb-1">{previewCert.userName}</p>
              <p className="text-xs text-slate-600 mb-6">
                {previewCert.employeeId} · {previewCert.departmentName} · {previewCert.score} 分
              </p>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono">
                <span>{previewCert.issuedDate}</span>
                <span>{previewCert.code}</span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

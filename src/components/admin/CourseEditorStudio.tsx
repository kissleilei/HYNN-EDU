import { useMemo, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Circle,
  FileText,
  Film,
  ImagePlus,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GENERATED_IMAGES,
  makeId,
  SAMPLE_VIDEO_URL,
  type Course,
  type CourseLesson,
  type Department,
} from '../../types';
import { SafeImage } from '../SafeImage';

export const COURSE_COVER_PRESETS = [
  { label: '安全生产', url: GENERATED_IMAGES.safetyCourse },
  { label: '增材制造', url: GENERATED_IMAGES.additiveCourse },
  { label: '管理规范', url: GENERATED_IMAGES.leadershipCourse },
  { label: '企业园区', url: GENERATED_IMAGES.heroCampus },
  { label: '实操视频', url: GENERATED_IMAGES.kbVideoCover },
];

export const COURSE_CATEGORIES = [
  '安全规范',
  '增材制造',
  '专业技术',
  '项目管理',
  '管理赋能',
  '企业文化',
];

interface CourseEditorStudioProps {
  editingCourse: Course | null;
  departments: Department[];
  onCancel: () => void;
  onSave: (
    payload: Omit<Course, 'id' | 'visibility'> & { visibility: 'published' | 'draft' },
    editingId: string | null,
  ) => void;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function CourseEditorStudio({
  editingCourse,
  departments,
  onCancel,
  onSave,
  notify,
}: CourseEditorStudioProps) {
  const [title, setTitle] = useState(editingCourse?.title || '');
  const [category, setCategory] = useState(editingCourse?.category || '安全规范');
  const [targetDeptName, setTargetDeptName] = useState(editingCourse?.targetDeptName || '全员必修');
  const [credits, setCredits] = useState(String(editingCourse?.credits ?? 3));
  const [isMandatory, setIsMandatory] = useState(Boolean(editingCourse?.isMandatory));
  const [instructor, setInstructor] = useState(editingCourse?.instructor || '');
  const [summary, setSummary] = useState(editingCourse?.summary || '');
  const [coverUrl, setCoverUrl] = useState<string>(
    editingCourse?.coverUrl || GENERATED_IMAGES.safetyCourse,
  );
  const [dragOverCover, setDragOverCover] = useState(false);

  const [lessons, setLessons] = useState<CourseLesson[]>(
    editingCourse?.lessons && editingCourse.lessons.length > 0
      ? editingCourse.lessons
      : [
          {
            id: makeId('lsn'),
            chapter: '第一章 · 核心课程',
            title: '课程概述与操作要点',
            durationMinutes: 15,
            type: 'video',
            videoUrl: SAMPLE_VIDEO_URL,
            content: '请认真学习本章节全部规范与实操要点。',
          },
        ],
  );
  // Tracks which lessons have the external video URL input expanded
  const [expandedUrlLessonIds, setExpandedUrlLessonIds] = useState<Record<string, boolean>>({});
  const [uploadedFileNames, setUploadedFileNames] = useState<Record<string, string>>({});

  const totalMinutes = useMemo(
    () => lessons.reduce((sum, l) => sum + (Number(l.durationMinutes) || 0), 0),
    [lessons],
  );

  const videoCount = useMemo(() => lessons.filter((l) => l.type === 'video').length, [lessons]);
  const docCount = useMemo(() => lessons.filter((l) => l.type === 'document').length, [lessons]);

  const checklist = useMemo(
    () => [
      { label: '已填写课程标题', ok: title.trim().length > 0 },
      { label: '已配置课程封面', ok: Boolean(coverUrl) },
      { label: '至少包含 1 节有效课时', ok: lessons.length > 0 && lessons.every((l) => l.title.trim().length > 0) },
      {
        label: '视频课时均已关联资源',
        ok: lessons.filter((l) => l.type === 'video').every((l) => Boolean(l.videoUrl?.trim())),
      },
    ],
    [title, coverUrl, lessons],
  );

  const applyImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('请选择图片格式文件（JPG / PNG / WebP）', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setCoverUrl(URL.createObjectURL(file));
      notify('图片较大，已使用本地预览地址', 'info');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverUrl(reader.result);
        notify('已更新课程封面', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCoverInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) applyImageFile(file);
    e.target.value = '';
  };

  const handleCoverDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOverCover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) applyImageFile(file);
  };

  const handleLessonVideoUpload = (lessonId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      notify('请选择视频格式文件（MP4 / WebM / MOV）', 'error');
      e.target.value = '';
      return;
    }
    const objUrl = URL.createObjectURL(file);
    setLessons((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, type: 'video', videoUrl: objUrl } : l)),
    );
    setUploadedFileNames((prev) => ({ ...prev, [lessonId]: file.name }));
    notify(`已挂载本地视频：${file.name}`, 'success');
    e.target.value = '';
  };

  const addLesson = (type: 'video' | 'document') => {
    const nextNum = lessons.length + 1;
    setLessons((prev) => [
      ...prev,
      {
        id: makeId('lsn'),
        chapter: `第${nextNum}章`,
        title: type === 'video' ? `新视频课时 ${nextNum}` : `新图文课件 ${nextNum}`,
        durationMinutes: type === 'video' ? 15 : 10,
        type,
        videoUrl: type === 'video' ? SAMPLE_VIDEO_URL : undefined,
        content: type === 'document' ? '' : '请观看完整教学视频并掌握关键操作规范。',
      },
    ]);
  };

  const moveLesson = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= lessons.length) return;
    setLessons((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const updateLesson = (id: string, patch: Partial<CourseLesson>) => {
    setLessons((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleSubmit = (visibility: 'published' | 'draft') => {
    if (!title.trim()) {
      notify('请先填写课程标题', 'error');
      return;
    }
    const validLessons =
      lessons.length > 0
        ? lessons
        : [
            {
              id: makeId('lsn'),
              chapter: '第一章 · 课程导读',
              title: '课程概述',
              durationMinutes: 15,
              type: 'document' as const,
              content: summary.trim() || '本课程包含核心规范与实践案例。',
            },
          ];

    onSave(
      {
        title: title.trim().slice(0, 120),
        category: category.slice(0, 40),
        targetDeptName,
        credits: Math.max(0, Number(credits) || 0),
        summary: summary.trim().slice(0, 500) || '企业内部培训课程',
        instructor: instructor.trim().slice(0, 60) || '培训讲师',
        durationMinutes: validLessons.reduce((acc, l) => acc + (Number(l.durationMinutes) || 0), 0),
        coverUrl,
        videoUrl: validLessons.find((l) => l.type === 'video')?.videoUrl || SAMPLE_VIDEO_URL,
        lessons: validLessons,
        isMandatory,
        visibility,
      },
      editingCourse?.id || null,
    );
  };

  const getVideoSourceLabel = (lesson: CourseLesson) => {
    if (uploadedFileNames[lesson.id]) return uploadedFileNames[lesson.id];
    if (!lesson.videoUrl) return '未关联视频文件';
    if (lesson.videoUrl === SAMPLE_VIDEO_URL) return '默认企业教学示例视频';
    if (lesson.videoUrl.startsWith('blob:')) return '已选择本地视频文件';
    try {
      const seg = lesson.videoUrl.split('/').pop();
      return seg || lesson.videoUrl;
    } catch {
      return lesson.videoUrl;
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Action Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            返回列表
          </button>
          <span className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 truncate">
              {editingCourse ? '编辑线上课程' : '新建线上课程'}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              配置基本信息、封面视觉与章节课时，右侧实时预览学员端呈现效果
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSubmit('draft')}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            保存草稿
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('published')}
            className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            {editingCourse ? '保存并发布' : '创建并上架'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Authoring Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Form Sections */}
        <div className="xl:col-span-8 space-y-6">
          {/* 01. Basic Information */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">01. 基本信息</h3>
              <span className="text-[11px] text-slate-400">带 * 为必填项</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  课程标题 <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {title.length}/120
                </span>
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 120))}
                placeholder="例如：产线激光设备安全操作与应急处置规范"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">课程分类</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-slate-800 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {COURSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">授课讲师</label>
                <input
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  placeholder="讲师姓名"
                  className="w-full px-3 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">面向对象</label>
                <select
                  value={targetDeptName}
                  onChange={(e) => setTargetDeptName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-slate-800 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="全员必修">全员必修</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">完成学分</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">课程简介</label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value.slice(0, 500))}
                placeholder="简要说明课程适用对象、学习目标与考核要求，帮助员工快速了解课程价值"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <label className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-800">设为必修课程</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  开启后将计入员工必修课完成率统计及对应部门培养要求
                </p>
              </div>
              <input
                type="checkbox"
                checked={isMandatory}
                onChange={(e) => setIsMandatory(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
          </section>

          {/* 02. Cover Visual */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">02. 课程封面</h3>
              <span className="text-[11px] text-slate-400">建议比例 16:9，支持拖拽上传</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Drag & Drop Cover Box */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCover(true);
                }}
                onDragLeave={() => setDragOverCover(false)}
                onDrop={handleCoverDrop}
                className={`md:col-span-5 group relative aspect-video rounded-xl overflow-hidden cursor-pointer border-2 border-dashed transition-colors ${
                  dragOverCover
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:border-blue-400 bg-slate-100'
                }`}
              >
                <SafeImage
                  src={coverUrl}
                  alt="课程封面预览"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/50 transition-colors flex flex-col items-center justify-center gap-1.5 text-white opacity-0 group-hover:opacity-100">
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-xs font-medium">点击或拖拽替换封面</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverInput}
                  className="hidden"
                />
              </label>

              {/* Preset Thumbnail Picker */}
              <div className="md:col-span-7 space-y-3">
                <p className="text-xs font-medium text-slate-700">快速选用企业主题封面</p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {COURSE_COVER_PRESETS.map((preset) => {
                    const selected = coverUrl === preset.url;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setCoverUrl(preset.url)}
                        className="group text-left space-y-1.5 focus-visible:outline-none"
                      >
                        <div
                          className={`aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                            selected
                              ? 'border-blue-600 ring-2 ring-blue-100'
                              : 'border-transparent group-hover:border-slate-300'
                          }`}
                        >
                          <SafeImage
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p
                          className={`text-[11px] text-center truncate ${
                            selected ? 'text-blue-600 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {preset.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="pt-1">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    从本地上传图片
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverInput}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* 03. Curriculum & Lesson Builder */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">03. 课程大纲与课时资源</h3>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  共 {lessons.length} 节（视频 {videoCount} · 图文 {docCount}）· 预计总时长 {totalMinutes} 分钟
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addLesson('video')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  视频课时
                </button>
                <button
                  type="button"
                  onClick={() => addLesson('document')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  图文课件
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {lessons.map((lesson, idx) => {
                const isVideo = lesson.type === 'video';
                const showUrlInput = Boolean(expandedUrlLessonIds[lesson.id]);
                return (
                  <div
                    key={lesson.id}
                    className="py-4 first:pt-0 last:pb-0 space-y-3"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 font-mono text-xs font-semibold grid place-items-center shrink-0 mt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          value={lesson.chapter}
                          onChange={(e) => updateLesson(lesson.id, { chapter: e.target.value })}
                          placeholder="所属章节"
                          className="sm:col-span-3 px-3 py-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                        />
                        <input
                          value={lesson.title}
                          onChange={(e) => updateLesson(lesson.id, { title: e.target.value })}
                          placeholder="课时标题"
                          className="sm:col-span-5 px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <select
                          value={lesson.type}
                          onChange={(e) =>
                            updateLesson(lesson.id, {
                              type: e.target.value as 'video' | 'document',
                              videoUrl:
                                e.target.value === 'video'
                                  ? lesson.videoUrl || SAMPLE_VIDEO_URL
                                  : undefined,
                            })
                          }
                          className="sm:col-span-2 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="video">视频</option>
                          <option value="document">图文</option>
                        </select>
                        <div className="sm:col-span-2 relative">
                          <input
                            type="number"
                            min={1}
                            value={lesson.durationMinutes}
                            onChange={(e) =>
                              updateLesson(lesson.id, {
                                durationMinutes: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            aria-label="课时时长（分钟）"
                            className="w-full pl-2.5 pr-7 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                            分
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveLesson(idx, -1)}
                          aria-label="上移课时"
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded-md hover:bg-slate-100"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === lessons.length - 1}
                          onClick={() => moveLesson(idx, 1)}
                          aria-label="下移课时"
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded-md hover:bg-slate-100"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {lessons.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setLessons((prev) => prev.filter((item) => item.id !== lesson.id))}
                            aria-label="删除课时"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Resource Attachment Bar */}
                    <div className="sm:pl-10">
                      {isVideo ? (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                            <div className="flex items-center gap-2 min-w-0 text-xs text-slate-700">
                              <Film className="w-4 h-4 text-blue-600 shrink-0" />
                              <span className="truncate font-medium">
                                {getVideoSourceLabel(lesson)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedUrlLessonIds((prev) => ({
                                    ...prev,
                                    [lesson.id]: !prev[lesson.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md"
                              >
                                <Link2 className="w-3 h-3" />
                                填写外链
                              </button>
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-600 bg-white border border-blue-200 hover:bg-blue-50 rounded-md cursor-pointer">
                                <Upload className="w-3 h-3" />
                                上传视频
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm"
                                  onChange={(e) => handleLessonVideoUpload(lesson.id, e)}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          </div>
                          {showUrlInput && (
                            <input
                              value={lesson.videoUrl || ''}
                              onChange={(e) => updateLesson(lesson.id, { videoUrl: e.target.value })}
                              placeholder="粘贴 MP4 / WebM 视频地址"
                              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <FileText className="w-3.5 h-3.5" />
                            <span>图文课件正文 / 核心阅读要点</span>
                          </div>
                          <textarea
                            rows={2}
                            value={lesson.content}
                            onChange={(e) => updateLesson(lesson.id, { content: e.target.value })}
                            placeholder="填写本节图文学习的重点摘要、操作步骤或制度条款"
                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white resize-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Student Card Preview & Publish Checklist */}
        <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">学员端卡片预览</h3>
              <span className="text-[11px] text-slate-400">实时同步</span>
            </div>

            <div className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
              <div className="aspect-video bg-slate-100 overflow-hidden">
                <SafeImage
                  src={coverUrl}
                  alt="学员端封面预览"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-2.5">
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <span className={isMandatory ? 'text-amber-600 font-medium' : 'text-blue-600 font-medium'}>
                    {isMandatory ? '必修课' : '选修课'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{credits || 0} 学分</span>
                </div>
                <p className="text-sm font-bold text-slate-900 line-clamp-2 min-h-[2.5rem]">
                  {title.trim() || '在此显示课程标题'}
                </p>
                <p className="text-xs text-slate-500 line-clamp-2">
                  {summary.trim() || '填写课程简介后，将在这里展示学习目标摘要'}
                </p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>{instructor.trim() || '授课讲师'}</span>
                  <span>
                    {lessons.length} 节 · {totalMinutes} 分钟
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
            <h3 className="text-xs font-bold text-slate-900">上架前检查</h3>
            <ul className="space-y-2.5 text-xs">
              {checklist.map((item) => (
                <li
                  key={item.label}
                  className={`flex items-center gap-2 ${
                    item.ok ? 'text-slate-800' : 'text-slate-400'
                  }`}
                >
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

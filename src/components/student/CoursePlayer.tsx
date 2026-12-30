import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  PlayCircle,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CURATED_WEB_COURSES } from '../../lib/curatedCourses';
import { sanitizeExternalHttpUrl, sanitizeMediaUrl } from '../../lib/security';
import { SAMPLE_VIDEO_URL, type Course, type CourseLesson } from '../../types';
import { SafeImage } from '../SafeImage';

interface CoursePlayerProps {
  course: Course;
  onBack: () => void;
  mobile?: boolean;
}

export function CoursePlayer({ course, onBack, mobile = false }: CoursePlayerProps) {
  const { user, enrollments, completeLesson, notify } = useApp();
  const existingEnrollment = enrollments.find(
    (e) => e.userId === user.uid && e.courseId === course.id,
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(
    course.lessons[0]?.id || '',
  );

  useEffect(() => {
    setActiveLessonId(course.lessons[0]?.id || '');
  }, [course.id, course.lessons]);

  const activeIndex = Math.max(
    0,
    course.lessons.findIndex((l) => l.id === activeLessonId),
  );
  const activeLesson: CourseLesson | undefined =
    course.lessons[activeIndex] || course.lessons[0];
  const nextLesson = course.lessons[activeIndex + 1];

  const curatedSource = CURATED_WEB_COURSES.find((wc) => wc.id === course.id);
  const safeSourceUrl = sanitizeExternalHttpUrl(curatedSource?.sourceSearchUrl);
  const completedIds = existingEnrollment?.completedLessonIds || [];
  const progressPercent = existingEnrollment?.progressPercent || 0;
  const videoSrc = sanitizeMediaUrl(
    activeLesson?.videoUrl || course.videoUrl || SAMPLE_VIDEO_URL,
    SAMPLE_VIDEO_URL,
  );
  const safeCoverUrl = sanitizeMediaUrl(course.coverUrl);

  const markLessonCompleted = (lesson: CourseLesson) => {
    completeLesson(course, lesson);
  };

  return (
    <div className={mobile ? 'space-y-4' : 'space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 ${
            mobile ? 'text-xs' : 'text-sm'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          返回课程
        </button>

        <div className={`flex flex-wrap items-center text-xs text-slate-500 tabular-nums ${mobile ? 'gap-2.5' : 'gap-4'}`}>
          {course.credits ? (
            <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
              <Award className="w-3.5 h-3.5" />
              {course.credits} 学分
            </span>
          ) : null}
          <span>进度 {progressPercent}%</span>
          {!mobile && (
            <span>
              已完成 {completedIds.length} / {course.lessons.length} 课时
            </span>
          )}
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            progressPercent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className={mobile ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
        {/* Main Stage */}
        <div
          className={`bg-white border border-slate-200 overflow-hidden ${
            mobile ? 'rounded-2xl' : 'lg:col-span-8 rounded-xl'
          }`}
        >
          {activeLesson?.type === 'video' ? (
            <div className="aspect-video bg-slate-950 relative">
              <video
                key={activeLesson.id + videoSrc}
                src={videoSrc}
                poster={safeCoverUrl || undefined}
                controls
                playsInline
                preload="metadata"
                onEnded={() => {
                  if (!completedIds.includes(activeLesson.id)) {
                    completeLesson(course, activeLesson);
                    notify('视频播放结束，已自动标记本课时完成', 'success');
                  }
                }}
                className="w-full h-full object-contain bg-slate-950"
              />
            </div>
          ) : (
            <div className="aspect-video bg-slate-900 relative">
              <SafeImage
                src={safeCoverUrl}
                alt={course.title}
                fallbackTitle={course.title}
                className="w-full h-full object-cover opacity-85"
              />
              <div
                className={`absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end ${
                  mobile ? 'p-4' : 'p-6'
                }`}
              >
                <p className="text-[11px] text-blue-200 mb-1">
                  {activeLesson?.chapter || course.category} · 图文规范课件
                </p>
                <h2 className={`${mobile ? 'text-base' : 'text-xl sm:text-2xl'} font-semibold text-white leading-snug`}>
                  {activeLesson?.title || course.title}
                </h2>
              </div>
            </div>
          )}

          <div className={mobile ? 'p-4 space-y-4' : 'p-6 space-y-5'}>
            <div className="space-y-1.5">
              <h1 className={`${mobile ? 'text-base' : 'text-lg'} font-bold text-slate-900 leading-snug`}>
                {activeLesson?.title || course.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pb-4 border-b border-slate-100">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  讲师：{course.instructor}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  预计 {activeLesson?.durationMinutes || course.durationMinutes} 分钟
                </span>
                <span aria-hidden="true">·</span>
                <span>{course.category}</span>
                {course.targetDeptName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>面向：{course.targetDeptName}</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">课时学习要点</h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {activeLesson?.content || course.summary}
              </p>
            </div>

            {activeLesson && (
              <div className={mobile ? 'pt-2 grid grid-cols-1 gap-2.5' : 'pt-3 flex flex-wrap items-center gap-3'}>
                <button
                  type="button"
                  onClick={() => markLessonCompleted(activeLesson)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors ${
                    mobile ? 'w-full py-3 text-sm' : 'px-5 py-2.5 text-sm rounded-lg'
                  } ${
                    completedIds.includes(activeLesson.id)
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {completedIds.includes(activeLesson.id)
                    ? '本课时已完成'
                    : '标记本课时已完成'}
                </button>
                <div className={mobile ? 'flex items-center gap-2.5' : 'contents'}>
                  {nextLesson && (
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(nextLesson.id)}
                      className={`inline-flex items-center justify-center gap-1 font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors ${
                        mobile ? 'flex-1 py-2.5 rounded-xl text-xs' : 'px-4 py-2.5 rounded-lg text-sm'
                      }`}
                    >
                      下一课时
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                  {curatedSource && safeSourceUrl && (
                    <a
                      href={safeSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center justify-center gap-1.5 font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors ${
                        mobile ? 'flex-1 py-2.5 rounded-xl text-xs' : 'px-4 py-2.5 rounded-lg text-sm'
                      }`}
                    >
                      {mobile ? '访问原课源' : `访问原课源（${curatedSource.schoolName}）`}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Lesson Directory */}
        <aside
          className={`bg-white border border-slate-200 ${
            mobile ? 'rounded-2xl p-4' : 'lg:col-span-4 rounded-xl p-5'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">课程目录</h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {completedIds.length} / {course.lessons.length} 课时
            </span>
          </div>
          {course.lessons.length === 0 ? (
            <p className="text-xs text-slate-500">暂无课时内容</p>
          ) : (
            <ul className="space-y-2">
              {course.lessons.map((lesson, idx) => {
                const isActive = lesson.id === activeLesson?.id;
                const isDone = completedIds.includes(lesson.id);
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        isActive
                          ? 'border-blue-500 bg-blue-50/60'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        ) : lesson.type === 'video' ? (
                          <PlayCircle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-slate-500 mb-0.5">
                            {lesson.chapter} · {lesson.type === 'video' ? '视频' : '图文'}
                          </p>
                          <p
                            className={`text-sm font-medium leading-snug ${
                              isActive ? 'text-blue-700' : 'text-slate-900'
                            }`}
                          >
                            {idx + 1}. {lesson.title}
                          </p>
                          <p className="text-xs text-slate-400 mt-1 tabular-nums">
                            {lesson.durationMinutes} 分钟
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

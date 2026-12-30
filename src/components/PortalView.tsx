import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, Layers, Smartphone, Monitor } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GENERATED_IMAGES, type PlatformView } from '../types';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';

export function PortalView() {
  const { setView, setStudentDeviceMode } = useApp();

  const handleEnter = (target: PlatformView, deviceMode?: 'desktop' | 'mobile') => {
    if (target === 'student' && deviceMode) {
      setStudentDeviceMode(deviceMode);
    }
    setView(target);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="w-full max-w-[1760px] mx-auto px-6 lg:px-10 xl:px-12 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('portal')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <BrandMark />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleEnter('student', 'desktop')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              进入学员端
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="w-full max-w-[1760px] mx-auto px-6 lg:px-10 xl:px-12 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-600 mb-3">
                恒翼能 · 翼声企业培训体系
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-slate-900 leading-[1.2] mb-5">
                学员学习与后台教务，
                <br className="hidden sm:inline" />
                一套数据双端协同
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl mb-8">
                将在线课程、考试中心、培训任务、知识库与电子证书统一收拢在两个清晰的工作台内。学员端适配 PC 与手机 H5 随时学练考，管理端完成组织、课程、题库、阅卷与数据导出闭环。
              </p>

              {/* Primary Triple Platform Switcher (Desktop Student / Mobile Student / Admin) */}
              <div id="entrances" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
                <button
                  type="button"
                  onClick={() => handleEnter('student', 'desktop')}
                  className="group text-left bg-white border border-slate-200 hover:border-blue-500 rounded-xl p-4 sm:p-5 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 grid place-items-center">
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mb-1">学员端 · 桌面版</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    宽屏工作台 · 课程、成长地图、考试、任务与个人中心
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleEnter('student', 'mobile')}
                  className="group text-left bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-4 sm:p-5 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 grid place-items-center">
                      <Smartphone className="w-5 h-5" />
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mb-1">学员端 · 手机版</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    H5 同步适配 · 随时刷课、签收催学、掌上考试
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleEnter('admin')}
                  className="group text-left bg-white border border-slate-200 hover:border-slate-900 rounded-xl p-4 sm:p-5 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-10 h-10 rounded-lg bg-slate-100 text-slate-800 grid place-items-center">
                      <Layers className="w-5 h-5" />
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mb-1">后台管理平台</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    组织学员、路径胜任力、督学催学与阅卷颁证
                  </p>
                </button>
              </div>

              <p className="text-xs text-slate-500">
                请选择对应平台入口进入工作台，课程、考试与档案数据双端实时同步
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-200">
                <SafeImage
                  src={GENERATED_IMAGES.heroCampus}
                  alt="HYNNEDU 现代企业培训中心"
                  fallbackTitle="HYNNEDU 企业培训中心"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Capability Strip */}
        <section className="w-full max-w-[1760px] mx-auto px-6 lg:px-10 xl:px-12 pb-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-white rounded-xl overflow-hidden border">
            <div className="p-6">
              <p className="text-xs text-slate-500 mb-1.5">终端覆盖</p>
              <p className="text-lg font-semibold text-slate-900 tabular-nums">PC + H5 + 管理端</p>
              <p className="text-xs text-slate-500 mt-1">自适应布局，考试中心内置无需跳转</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500 mb-1.5">考试与阅卷</p>
              <p className="text-lg font-semibold text-slate-900 tabular-nums">4 类题型闭环</p>
              <p className="text-xs text-slate-500 mt-1">单选 / 多选 / 判断自动判分，简答人工阅卷</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500 mb-1.5">知识沉淀</p>
              <p className="text-lg font-semibold text-slate-900 tabular-nums">3 大内容形态</p>
              <p className="text-xs text-slate-500 mt-1">学习素材 · 标准知识库 · 实操视频</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500 mb-1.5">企业与员工属性</p>
              <p className="text-lg font-semibold text-slate-900 tabular-nums">部门 · 岗位 · 学分</p>
              <p className="text-xs text-slate-500 mt-1">按组织与职级指派必修计划并累计档案</p>
            </div>
          </div>
        </section>

        {/* Architecture Breakdown */}
        <section id="modules" className="w-full max-w-[1760px] mx-auto px-6 lg:px-10 xl:px-12 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 grid place-items-center">
                  <Monitor className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">学员入口 · 培训平台</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    桌面顶部导航 / 手机底部 Tab 自适应
                  </p>
                </div>
              </div>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <span>在线课程与学习进度：章节目录浏览、学习时长记录、断点继续学习。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <span>考试中心：限时答题、倒计时防遗漏、交卷后客观题即时预览得分。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <span>培训任务与知识库：必学任务一键直达课程与考试，查阅 SOP 文档与实操视频。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <span>个人学习档案：绑定工号、部门、岗位职级与学分，查看及打印已获认证证书。</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 grid place-items-center">
                  <ClipboardCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">管理端口 · 后台管理平台</h3>
                  <p className="text-xs text-slate-500">侧边栏教务工作台 · 全流程数据实时同步</p>
                </div>
              </div>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                  <span>组织与学员：部门架构维护、员工工号台账、在岗状态管理。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                  <span>课程与知识库：新增/编辑线上课程章节、发布或草稿控制、视频与 SOP 维护。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                  <span>题库、组卷与人工阅卷：灵活组卷发布考试任务，批改简答题并一键签发证书。</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
                  <span>统计报表与系统配置：部门培训统计图、CSV 报表导出、考试防作弊与颁证开关。</span>
                </li>
              </ul>
            </div>
          </div>

        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="w-full max-w-[1760px] mx-auto px-6 lg:px-10 xl:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>HYNNEDU 培训与管理双端平台 · 恒翼能（翼声）</span>
          <span>数据实时持久化保存于当前浏览器</span>
        </div>
      </footer>
    </div>
  );
}

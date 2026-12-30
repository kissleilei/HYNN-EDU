import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalView } from './components/PortalView';
import { StudentPortal } from './components/student/StudentPortal';
import { AdminConsole } from './components/admin/AdminConsole';

function ToastStack() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium shadow-lg bg-white ${
            toast.tone === 'success'
              ? 'border-emerald-200 text-emerald-800'
              : toast.tone === 'error'
                ? 'border-red-200 text-red-700'
                : 'border-slate-200 text-slate-800'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : toast.tone === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
          )}
          <span className="flex-1 leading-relaxed">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-slate-400 hover:text-slate-700 shrink-0"
            aria-label="关闭提示"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { view, authReady } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500 text-sm">
          <span className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-blue-600 animate-spin" />
          <span>正在加载 HYNNEDU 双端平台...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {view === 'portal' && <PortalView />}
      {view === 'student' && <StudentPortal />}
      {view === 'admin' && <AdminConsole />}
      <ToastStack />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}

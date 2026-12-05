import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Calendar, Code2, MonitorPlay, RotateCcw } from 'lucide-react';
import { DisastersWarningPanel } from './components/DisastersWarningPanel';
import { TauMiniPanel } from './components/TauMiniPanel';
import { SourceViewer } from './components/SourceViewer';
import { DisastersStudioLoader } from './components/DisastersStudioLoader';
import { ScriptId, ScriptNotification } from './types';
import { resolveSeasonalTheme } from './utils/seasonalTheme';

const PARTICLES = [
  { left: '8%', duration: '12s', delay: '0s' },
  { left: '22%', duration: '15s', delay: '-4s' },
  { left: '39%', duration: '11s', delay: '-7s' },
  { left: '58%', duration: '14s', delay: '-2s' },
  { left: '76%', duration: '13s', delay: '-5s' },
  { left: '91%', duration: '16s', delay: '-9s' },
];

const DATE_PRESETS: Array<{ label: string; iso: string }> = [
  { label: '当前日期', iso: '' },
  { label: '12月25日 · 圣诞节', iso: '2026-12-25' },
  { label: '1月1日 · 元旦新年', iso: '2026-01-01' },
  { label: '2月14日 · 情人节', iso: '2026-02-14' },
  { label: '5月1日 · 春季', iso: '2026-05-01' },
  { label: '7月15日 · 盛夏', iso: '2026-07-15' },
  { label: '10月31日 · 万圣夜', iso: '2026-10-31' },
];

export const App: React.FC = () => {
  const [activeScript, setActiveScript] = useState<ScriptId>('tau');
  const [viewMode, setViewMode] = useState<'ui' | 'source'>('ui');
  const [previewIsoDate, setPreviewIsoDate] = useState<string>('');
  const [bootDone, setBootDone] = useState(false);
  const [bootKey, setBootKey] = useState(0);
  const [notifications, setNotifications] = useState<ScriptNotification[]>([]);
  const nextIdRef = useRef(1);

  const handleBootComplete = useCallback(() => {
    setBootDone(true);
  }, []);

  const activeDate = useMemo(() => {
    if (!previewIsoDate) return new Date();
    const [y, m, d] = previewIsoDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [previewIsoDate]);

  const seasonal = useMemo(() => resolveSeasonalTheme(activeDate), [activeDate]);

  const pushNotification = useCallback((title: string, text: string) => {
    const id = nextIdRef.current++;
    setNotifications((prev) => [...prev.slice(-3), { id, title, text }]);
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  return (
    <div
      className={`relative min-h-screen overflow-x-clip ${seasonal.pageBg} text-[#eceff4] transition-colors duration-300`}
    >
      {/* Seasonal Atmospheric Drift (reduced-motion safe) */}
      {seasonal.particleChar && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="seasonal-particle absolute top-0 text-xs text-white/20"
              style={{
                left: p.left,
                animationDuration: p.duration,
                animationDelay: p.delay,
              }}
            >
              {seasonal.particleChar}
            </span>
          ))}
        </div>
      )}

      {/* Clean 3-Zone Top Bar Contract */}
      <header className={`relative z-10 border-b ${seasonal.border} ${seasonal.surfaceBg}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-white">
            EDF Workbench
          </span>

          {/* Zone 2: Clean Text Nav Links */}
          <nav className="flex items-center gap-4 text-sm font-medium sm:gap-6">
            <button
              type="button"
              onClick={() => {
                setActiveScript('tau');
                setViewMode('ui');
              }}
              className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                activeScript === 'tau' && viewMode === 'ui'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#94a3b8] hover:text-white'
              }`}
            >
              tau mini+
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveScript('disasters');
                setViewMode('ui');
              }}
              className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                activeScript === 'disasters' && viewMode === 'ui'
                  ? 'border-white text-white'
                  : 'border-transparent text-[#94a3b8] hover:text-white'
              }`}
            >
              灾难警告 · VIP
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'ui' ? 'source' : 'ui'))}
            className={`flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 ${seasonal.accentBg}`}
          >
            {viewMode === 'ui' ? (
              <>
                <Code2 className="h-3.5 w-3.5" />
                查看 Lua 源码
              </>
            ) : (
              <>
                <MonitorPlay className="h-3.5 w-3.5" />
                返回控制台
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {/* Workspace Toolbar: Unboxed Date Metadata & Optional Date Preview */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94a3b8]">
            <span className={`font-semibold ${seasonal.highlightText}`}>
              {seasonal.dateLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{seasonal.festivalName}主题</span>
            <span aria-hidden="true">·</span>
            <span>
              {activeScript === 'tau'
                ? 'Tornado Alley Ultimate'
                : 'Disaster Warning VIP'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setBootDone(false);
                setBootKey((k) => k + 1);
              }}
              className={`flex items-center gap-1 rounded-lg border ${seasonal.border} ${seasonal.surfaceBg} px-2.5 py-1.5 text-xs text-[#cbd5e1] transition hover:text-white`}
            >
              <RotateCcw className="h-3 w-3" />
              重播启动加载
            </button>
            <Calendar className="h-3.5 w-3.5 text-[#94a3b8]" />
            <label htmlFor="date-theme-select" className="text-[#94a3b8]">
              日期主题:
            </label>
            <select
              id="date-theme-select"
              value={previewIsoDate}
              onChange={(e) => setPreviewIsoDate(e.target.value)}
              className={`rounded-lg border ${seasonal.border} ${seasonal.surfaceBg} px-2.5 py-1.5 text-xs text-white outline-none`}
            >
              {DATE_PRESETS.map((preset) => (
                <option key={preset.label} value={preset.iso}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!bootDone ? (
          <DisastersStudioLoader
            key={bootKey}
            seasonal={seasonal}
            onComplete={handleBootComplete}
          />
        ) : (
          <div className="tab-reveal">
            {viewMode === 'source' ? (
              <SourceViewer activeScript={activeScript} seasonal={seasonal} />
            ) : (
              <>
                {activeScript === 'tau' && (
                  <TauMiniPanel onNotify={pushNotification} seasonal={seasonal} />
                )}
                {activeScript === 'disasters' && (
                  <DisastersWarningPanel onNotify={pushNotification} seasonal={seasonal} />
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Notification Toasts */}
      <div className="pointer-events-none fixed right-3 bottom-3 left-3 z-50 flex flex-col gap-2 sm:right-5 sm:bottom-5 sm:left-auto sm:w-72">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-lg border ${seasonal.border} ${seasonal.surfaceBg} px-4 py-3 shadow-xl`}
          >
            <div className="text-xs font-semibold text-white">{n.title}</div>
            <div className="mt-0.5 text-xs text-[#cbd5e1]">{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;

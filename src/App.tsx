import React, { useCallback, useRef, useState } from 'react';
import { Code2, MonitorPlay, Snowflake, Sparkles, TreePine } from 'lucide-react';
import { DisastersWarningPanel } from './components/DisastersWarningPanel';
import { PressureFarmPanel } from './components/PressureFarmPanel';
import { TauMiniPanel } from './components/TauMiniPanel';
import { SourceViewer } from './components/SourceViewer';
import { ScriptId, ScriptNotification, UiTheme } from './types';

const SCRIPTS: Array<{ id: ScriptId; label: string; subtitle: string }> = [
  { id: 'tau', label: 'tau mini+', subtitle: 'TAU · PlaceId 2313058949' },
  { id: 'disasters', label: '灾难警告 · VIP', subtitle: 'PlaceId 7479931846' },
  { id: 'pressure', label: 'Pressure 刷钱', subtitle: 'Modifiers Lobby' },
];

const SNOWFLAKES = [
  { left: '6%', duration: '11s', delay: '0s', size: 'text-xs' },
  { left: '16%', duration: '14s', delay: '-3s', size: 'text-sm' },
  { left: '28%', duration: '10s', delay: '-6s', size: 'text-[10px]' },
  { left: '41%', duration: '13s', delay: '-2s', size: 'text-xs' },
  { left: '54%', duration: '15s', delay: '-8s', size: 'text-sm' },
  { left: '67%', duration: '11s', delay: '-4s', size: 'text-[10px]' },
  { left: '79%', duration: '13s', delay: '-7s', size: 'text-xs' },
  { left: '91%', duration: '12s', delay: '-1s', size: 'text-sm' },
];

export const App: React.FC = () => {
  const [activeScript, setActiveScript] = useState<ScriptId>('tau');
  const [viewMode, setViewMode] = useState<'ui' | 'source'>('ui');
  const [theme, setTheme] = useState<UiTheme>('christmas');
  const [notifications, setNotifications] = useState<ScriptNotification[]>([]);
  const nextIdRef = useRef(1);

  const pushNotification = useCallback((title: string, text: string) => {
    const id = nextIdRef.current++;
    setNotifications((prev) => [...prev.slice(-3), { id, title, text }]);
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  const isXmas = theme === 'christmas';

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden text-[#ebf0fa] transition-colors ${
        isXmas
          ? 'bg-gradient-to-b from-[#0b1412] via-[#0a0f12] to-[#0b0d14]'
          : 'bg-[#0b0d14]'
      }`}
    >
      {/* Subtle December Snowfall Overlay */}
      {isXmas && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {SNOWFLAKES.map((flake, idx) => (
            <span
              key={idx}
              className={`snowflake absolute top-0 text-white/25 ${flake.size}`}
              style={{
                left: flake.left,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      )}

      {/* Top Navigation */}
      <header
        className={`relative z-10 border-b ${
          isXmas
            ? 'border-[#d97706]/30 bg-gradient-to-r from-[#1a1014] via-[#101c17] to-[#10151d]'
            : 'border-white/10 bg-[#10131d]'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {isXmas && (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fbbf24]/30 bg-[#7f1d1d]/60">
                <TreePine className="h-5 w-5 text-[#fbbf24]" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">
                  EDF Script Workbench
                </h1>
                {isXmas && (
                  <span className="rounded-md border border-[#fbbf24]/40 bg-[#b91c1c]/80 px-1.5 py-0.5 text-[10px] font-bold text-[#fef3c7]">
                    12月 · 圣诞限定 UI
                  </span>
                )}
              </div>
              <p className="text-xs text-[#96a0b4]">
                tiimydddd/edf · 交互式 UI 模拟与 Lua 脚本查看
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SCRIPTS.map((script) => {
              const active = activeScript === script.id;
              return (
                <button
                  key={script.id}
                  onClick={() => setActiveScript(script.id)}
                  className={`rounded-lg px-3 py-1.5 text-left transition ${
                    active
                      ? isXmas
                        ? 'bg-[#b91c1c] text-white ring-1 ring-[#fbbf24]/40'
                        : 'bg-[#3778dc] text-white'
                      : 'bg-[#1a1e2c]/90 text-[#96a0b4] hover:bg-[#23293b] hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">{script.label}</div>
                  <div className="text-[10px] opacity-80">{script.subtitle}</div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              onClick={() =>
                setTheme((t) => (t === 'christmas' ? 'classic' : 'christmas'))
              }
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                isXmas
                  ? 'border-[#fbbf24]/40 bg-[#172821] text-[#fde68a] hover:brightness-110'
                  : 'border-white/10 bg-[#1a1e2c] text-[#96a0b4] hover:text-white'
              }`}
              title="切换 12月圣诞 / 经典主题"
            >
              {isXmas ? (
                <>
                  <Snowflake className="h-3.5 w-3.5 text-[#93c5fd]" />
                  圣诞主题
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  经典主题
                </>
              )}
            </button>

            <div className="flex items-center rounded-lg bg-[#1a1e2c] p-1">
              <button
                onClick={() => setViewMode('ui')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'ui'
                    ? isXmas
                      ? 'bg-[#15803d] text-white'
                      : 'bg-[#2b344d] text-white'
                    : 'text-[#96a0b4] hover:text-white'
                }`}
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                交互界面
              </button>
              <button
                onClick={() => setViewMode('source')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'source'
                    ? isXmas
                      ? 'bg-[#15803d] text-white'
                      : 'bg-[#2b344d] text-white'
                    : 'text-[#96a0b4] hover:text-white'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Lua 源码
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 py-6">
        {viewMode === 'source' ? (
          <SourceViewer activeScript={activeScript} />
        ) : (
          <>
            {activeScript === 'tau' && (
              <TauMiniPanel onNotify={pushNotification} theme={theme} />
            )}
            {activeScript === 'disasters' && (
              <DisastersWarningPanel onNotify={pushNotification} theme={theme} />
            )}
            {activeScript === 'pressure' && (
              <PressureFarmPanel onNotify={pushNotification} theme={theme} />
            )}
          </>
        )}
      </main>

      {/* SendNotification Toast Stack */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-72 flex-col gap-2">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-lg border px-3.5 py-2.5 shadow-xl backdrop-blur ${
              isXmas
                ? 'border-[#fbbf24]/35 bg-[#12201b]/95'
                : 'border-white/15 bg-[#161a26]/95'
            }`}
          >
            <div className="text-xs font-bold text-white">{n.title}</div>
            <div className="mt-0.5 text-xs text-[#cfd6e6]">{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;

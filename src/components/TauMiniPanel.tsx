import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  Glasses,
  KeyRound,
  Package,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  Zap,
} from 'lucide-react';
import { UiTheme } from '../types';

const SAVE_KEY = 'tau_mini_save.json';
const NEED_FRAG = 5;

const SPECIAL_NO_FRAG_MODES = ['Trollnado', 'Skirmish', 'Doomsday'] as const;
const ROUND_MODES = [
  'Standard',
  'Krampus',
  'Blizzard',
  'Tartarus',
  'Trollnado',
  'Skirmish',
  'Doomsday',
] as const;

type RoundMode = (typeof ROUND_MODES)[number];

interface TauConfig {
  Auto: boolean;
  OnlyFrag: boolean;
  AutoIdol: boolean;
  Fullbright: boolean;
  SkipSpecialMode: boolean;
  FastHop: boolean;
  MinStaySec: number;
  LobbyProtectAt: number;
  ESP: boolean;
  AutoHop: boolean;
  AFK: boolean;
  Rejoin: boolean;
  AutoHelp: boolean;
}

const DEFAULT_CONFIG: TauConfig = {
  Auto: false,
  OnlyFrag: false,
  AutoIdol: true,
  Fullbright: true,
  SkipSpecialMode: false,
  FastHop: true,
  MinStaySec: 20,
  LobbyProtectAt: 1,
  ESP: true,
  AutoHop: true,
  AFK: true,
  Rejoin: true,
  AutoHelp: true,
};

const SIMULATED_PLAYERS = ['Alex_RBX', 'NekoWatcher', 'KiroDev', 'Luna_77', 'SoraMin'];

interface Props {
  onNotify: (title: string, text: string) => void;
  theme: UiTheme;
}

type TauTab = '主页' | '地图物品' | '传送/求救' | '储存';

const ToggleRow: React.FC<{
  label: string;
  on: boolean;
  onToggle: () => void;
  theme: UiTheme;
}> = ({ label, on, onToggle, theme }) => {
  const activeBg = theme === 'christmas' ? 'bg-[#16a34a]' : 'bg-[#dc3c50]';
  return (
    <div className="flex h-[22px] items-center justify-between">
      <span className="truncate pr-2 text-[11px] text-[#dcdce6]">{label}</span>
      <button
        onClick={onToggle}
        className={`relative h-4 w-[36px] shrink-0 rounded-full transition-colors ${
          on ? activeBg : 'bg-[#373741]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
            on ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </div>
  );
};

export const TauMiniPanel: React.FC<Props> = ({ onNotify, theme }) => {
  const [config, setConfig] = useState<TauConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<TauTab>('主页');
  const [isMin, setIsMin] = useState(false);
  const [isClosed, setIsClosed] = useState(false);

  // Simulated map & round state
  const [roundMode, setRoundMode] = useState<RoundMode>('Krampus');
  const [mapFragments, setMapFragments] = useState(1);
  const [mapGlasses, setMapGlasses] = useState(1);
  const [mapIdols, setMapIdols] = useState(0);
  const [mapCursedIdols, setMapCursedIdols] = useState(0);
  const [mapKeys, setMapKeys] = useState(1);
  const [mapNormalLoot, setMapNormalLoot] = useState(8);

  const [myFrag, setMyFrag] = useState(0);
  const [gotGlasses, setGotGlasses] = useState(false);
  const [gotIdol, setGotIdol] = useState(false);
  const [serverFrag, setServerFrag] = useState(2);
  const [shelterAvailable, setShelterAvailable] = useState(true);
  const [currentJobId, setCurrentJobId] = useState('srv-1042');
  const [hopCount, setHopCount] = useState(0);

  const [emptyScanStreak, setEmptyScanStreak] = useState(0);
  const [sawLootThisRound, setSawLootThisRound] = useState(true);
  const [foundThisRound, setFoundThisRound] = useState(false);
  const [lockNoHop, setLockNoHop] = useState(false);
  const [stayElapsed, setStayElapsed] = useState(0);

  const [helpText, setHelpText] = useState('求救: 待命');
  const [helpColorClass, setHelpColorClass] = useState('text-[#8cc8ff]');
  const [saveText, setSaveText] = useState('储存: 未操作');
  const [saveColorClass, setSaveColorClass] = useState('text-[#b4b4c3]');
  const [players, setPlayers] = useState<string[]>(SIMULATED_PLAYERS);

  const notify = (msg: string) =>
    onNotify(theme === 'christmas' ? '🎄 tau mini+ 圣诞版' : 'tau mini+', msg);

  const isSpecialNoFragMode = (SPECIAL_NO_FRAG_MODES as readonly string[]).includes(roundMode);
  const hasFragLock = lockNoHop || foundThisRound || myFrag > 0 || gotGlasses;
  const lobbyProtected = serverFrag >= config.LobbyProtectAt;
  const hopBlocked = hasFragLock || lobbyProtected;

  const toggleKey = (
    key: Exclude<keyof TauConfig, 'LobbyProtectAt' | 'MinStaySec'>,
  ) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'Auto') {
        notify(next.Auto ? 'Auto ON' : 'Auto OFF');
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { C?: Partial<TauConfig> };
      if (parsed && parsed.C) {
        setConfig((prev) => ({ ...prev, ...parsed.C }));
        setSaveText('储存: 已读取');
        setSaveColorClass('text-[#64c8ff]');
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const simRef = useRef({
    config,
    roundMode,
    isSpecialNoFragMode,
    mapFragments,
    mapGlasses,
    mapIdols,
    mapNormalLoot,
    gotGlasses,
    gotIdol,
    hasFragLock,
    lobbyProtected,
    hopBlocked,
    sawLootThisRound,
    emptyScanStreak,
    stayElapsed,
    serverFrag,
    notify,
  });
  simRef.current = {
    config,
    roundMode,
    isSpecialNoFragMode,
    mapFragments,
    mapGlasses,
    mapIdols,
    mapNormalLoot,
    gotGlasses,
    gotIdol,
    hasFragLock,
    lobbyProtected,
    hopBlocked,
    sawLootThisRound,
    emptyScanStreak,
    stayElapsed,
    serverFrag,
    notify,
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setStayElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const triggerSimulatedSmartHop = (reason: string) => {
    const nextJob = `srv-${Math.floor(1000 + Math.random() * 8999)}`;
    setCurrentJobId(nextJob);
    setHopCount((c) => c + 1);
    setStayElapsed(0);
    setEmptyScanStreak(0);
    notify(`避重换服 → ${nextJob} (${reason})`);
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      const s = simRef.current;

      if (s.config.Auto) {
        if (s.mapFragments > 0) {
          setMapFragments((v) => Math.max(0, v - 1));
          setMyFrag((f) => {
            const nextF = f + 1;
            setServerFrag((sf) => Math.min(NEED_FRAG, Math.max(sf, nextF)));
            s.notify(`血月碎片 +${nextF}`);
            return nextF;
          });
          setFoundThisRound(true);
          setSawLootThisRound(true);
          setLockNoHop(true);
          setEmptyScanStreak(0);
          return;
        }
        if (!s.config.OnlyFrag && !s.gotGlasses && s.mapGlasses > 0) {
          setMapGlasses((v) => Math.max(0, v - 1));
          setGotGlasses(true);
          setFoundThisRound(true);
          setSawLootThisRound(true);
          setLockNoHop(true);
          s.notify('已捡神秘眼镜（留意 Chad 掉落碎片）');
          return;
        }
        if (s.config.AutoIdol && !s.gotIdol && s.mapIdols > 0) {
          setMapIdols((v) => Math.max(0, v - 1));
          setGotIdol(true);
          s.notify('已捡 Idol（已避开 Cursed Idol）');
          return;
        }
      }

      const stillHasLoot =
        s.mapFragments > 0 || (!s.config.OnlyFrag && s.mapGlasses > 0);

      // Guard 1: Fragment lock or Lobby progress protection ALWAYS blocks hopping
      if (s.hopBlocked || stillHasLoot || !s.config.Auto) {
        setEmptyScanStreak(0);
        return;
      }

      // Guard 2: Safe special-mode skip only when 0 loot, no frag lock, and lobby < threshold
      if (s.config.AutoHop && s.config.SkipSpecialMode && s.isSpecialNoFragMode) {
        triggerSimulatedSmartHop(`跳过${s.roundMode}`);
        return;
      }

      // Guard 3: FastHop — if normal loot spawned > 0 and 0 fragments, don't wait 65s!
      const fastReady =
        s.config.FastHop && s.mapNormalLoot > 0 && s.stayElapsed >= 4;
      const stayReady = s.stayElapsed >= s.config.MinStaySec;

      if (s.config.AutoHop && (fastReady || stayReady)) {
        setEmptyScanStreak((prev) => {
          const next = prev + 1;
          if (next >= 2 && !s.hopBlocked) {
            triggerSimulatedSmartHop(fastReady ? '物资已刷且0碎片' : '空图超时');
            return 0;
          }
          return next;
        });
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!config.AutoHelp) return;
    const id = window.setInterval(() => {
      setHelpText('求救: 已 FireServer');
      setHelpColorClass('text-[#64ff8c]');
    }, 4000);
    return () => window.clearInterval(id);
  }, [config.AutoHelp]);

  const handleSaveConfig = () => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ C: config }));
      setSaveText('储存: 已保存');
      setSaveColorClass('text-[#64dc8c]');
      notify('已保存');
    } catch {
      setSaveText('储存失败');
      setSaveColorClass('text-[#ff7864]');
    }
  };

  const handleLoadConfig = () => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        setSaveText('无存档/失败');
        setSaveColorClass('text-[#ffa064]');
        return;
      }
      const parsed = JSON.parse(raw) as { C?: Partial<TauConfig> };
      if (parsed && parsed.C) {
        setConfig((prev) => ({ ...prev, ...parsed.C }));
        setSaveText('储存: 已读取');
        setSaveColorClass('text-[#64c8ff]');
        notify('已读取');
      }
    } catch {
      setSaveText('无存档/失败');
      setSaveColorClass('text-[#ffa064]');
    }
  };

  const handleNextRoundReset = () => {
    setMapFragments(0);
    setMapGlasses(0);
    setMapIdols(0);
    setMapCursedIdols(0);
    setMapKeys(1);
    setMapNormalLoot(8);
    setMyFrag(0);
    setGotGlasses(false);
    setGotIdol(false);
    setSawLootThisRound(false);
    setFoundThisRound(false);
    setLockNoHop(false);
    setEmptyScanStreak(0);
    setStayElapsed(0);
    notify(`进入下一局：已清本局锁（保留大厅 ${serverFrag}/${NEED_FRAG}）`);
  };

  let hopBannerText = '待命';
  let hopBannerClass = 'border-white/10 bg-[#1a2421] text-[#93c5fd]';
  const stillLoot = mapFragments > 0 || (!config.OnlyFrag && mapGlasses > 0);

  if (hasFragLock) {
    hopBannerText = '🔒 有碎片/眼镜锁 → 禁止换服与重进';
    hopBannerClass = 'border-[#16a34a]/50 bg-[#132a1c] text-[#86efac]';
  } else if (lobbyProtected) {
    hopBannerText = `🔒 大厅 ${serverFrag}/${NEED_FRAG} ≥ ${config.LobbyProtectAt} → 保房不跳`;
    hopBannerClass = 'border-[#fbbf24]/50 bg-[#2a2212] text-[#fde68a]';
  } else if (stillLoot) {
    hopBannerText = '地图有目标物资 → 准备拾取';
    hopBannerClass = 'border-[#38bdf8]/40 bg-[#132530] text-[#7dd3fc]';
  } else if (!config.Auto) {
    hopBannerText = '请开启 Auto 自动捡取';
  } else if (config.AutoHop && config.SkipSpecialMode && isSpecialNoFragMode) {
    hopBannerText = `⚡ ${roundMode} 无碎片且未达保底 → 准备安全跳服`;
    hopBannerClass = 'border-[#fbbf24]/40 bg-[#2a1f12] text-[#fcd34d]';
  } else if (config.FastHop && mapNormalLoot > 0) {
    hopBannerText = `⚡ 普通物资已刷(${mapNormalLoot})且0碎片 → 快速确认 ${emptyScanStreak}/2`;
    hopBannerClass = 'border-[#38bdf8]/40 bg-[#132530] text-[#7dd3fc]';
  } else if (stayElapsed < config.MinStaySec) {
    hopBannerText = `等待刷新 ${config.MinStaySec - stayElapsed}s`;
  } else {
    hopBannerText = `空图确认 ${emptyScanStreak}/2`;
  }

  const isXmas = theme === 'christmas';

  if (isClosed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border p-8 text-center ${
          isXmas
            ? 'border-[#b91c1c]/60 bg-[#141a18]'
            : 'border-white/10 bg-[#16161c]'
        }`}
      >
        <p className="mb-3 text-sm text-[#b4b4c3]">tau_mini 面板已关闭</p>
        <button
          onClick={() => setIsClosed(false)}
          className={`rounded-lg px-4 py-2 text-xs font-bold text-white hover:brightness-110 ${
            isXmas ? 'bg-[#b91c1c]' : 'bg-[#dc3c50]'
          }`}
        >
          {isXmas ? '🎄 重新加载 tau mini+ · 圣诞防坑版' : '重新加载 tau mini+'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Main Roblox ScreenGui Replica (320x510) */}
      <div
        className={`overflow-hidden rounded-[12px] border shadow-2xl transition-all duration-150 select-none ${
          isMin ? 'h-[32px] w-[180px]' : 'h-[515px] w-[320px]'
        } ${
          isXmas
            ? 'border-[#d97706]/50 bg-[#121817]'
            : 'border-white/10 bg-[#16161c]'
        }`}
      >
        {/* Title Bar */}
        <div
          className={`flex h-[32px] items-center justify-between px-2.5 ${
            isXmas
              ? 'border-b border-[#d97706]/30 bg-gradient-to-r from-[#7f1d1d] via-[#1b3a2b] to-[#1b2d24]'
              : 'bg-[#1c1c24]'
          }`}
        >
          <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#fef3c7]">
            {isXmas && <TreePine className="h-3.5 w-3.5 text-[#fbbf24]" />}
            {isXmas ? 'tau mini+ · 圣诞防坑版' : 'tau mini+'}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMin((v) => !v)}
              className="flex h-[22px] w-[22px] items-center justify-center rounded-[5px] bg-[#2d2d37] text-sm font-bold text-white"
            >
              {isMin ? '+' : '-'}
            </button>
            <button
              onClick={() => setIsClosed(true)}
              className="flex h-[22px] w-[22px] items-center justify-center rounded-[5px] bg-[#b43232] text-sm font-bold text-white"
            >
              x
            </button>
          </div>
        </div>

        {!isMin && (
          <div className="p-2">
            {/* TabBar */}
            <div
              className={`mb-2 flex h-[28px] items-center gap-1 rounded-[7px] p-0.5 ${
                isXmas ? 'bg-[#1a2421]' : 'bg-[#202028]'
              }`}
            >
              {(['主页', '地图物品', '传送/求救', '储存'] as TauTab[]).map((tab) => {
                const active = activeTab === tab;
                const activeTabCls = isXmas
                  ? 'bg-[#b91c1c] text-white'
                  : 'bg-[#373746] text-white';
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`h-[24px] flex-1 rounded-[5px] text-[11px] font-bold transition ${
                      active ? activeTabCls : 'text-[#a0a0af] hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Content */}
            <div className="h-[438px] overflow-y-auto pr-0.5">
              {activeTab === '主页' && (
                <div className="flex flex-col gap-1.5">
                  {/* Structured Clear Status Cards */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded-lg border border-white/10 bg-[#1a2220] p-2">
                      <div className="text-[10px] text-[#9ca3af]">血月碎片 (大厅)</div>
                      <div className="mt-0.5 flex items-baseline justify-between">
                        <span className="text-sm font-bold text-[#fca5a5]">
                          地图 {mapFragments}
                        </span>
                        <span className="text-[11px] font-semibold text-[#fde68a]">
                          {serverFrag}/{NEED_FRAG}
                        </span>
                      </div>
                      <div className="mt-1 flex gap-1">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <span
                            key={i}
                            className={`h-1 flex-1 rounded-full ${
                              i <= serverFrag ? 'bg-[#ef4444]' : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#1a2220] p-2">
                      <div className="text-[10px] text-[#9ca3af]">神秘眼镜 / 模式</div>
                      <div className="mt-0.5 flex items-baseline justify-between">
                        <span
                          className={`text-sm font-bold ${
                            gotGlasses || mapGlasses > 0
                              ? 'text-[#67e8f9]'
                              : 'text-[#9ca3af]'
                          }`}
                        >
                          {gotGlasses
                            ? '已捡'
                            : mapGlasses > 0
                            ? `有 (${mapGlasses})`
                            : '无'}
                        </span>
                        <span className="text-[10px] text-[#cbd5e1]">{roundMode}</span>
                      </div>
                      <div className="mt-1 truncate text-[10px] text-[#9ca3af]">
                        本局碎片: {myFrag} · 服 {currentJobId}
                      </div>
                    </div>
                  </div>

                  {/* Guard & Hop Status Banner */}
                  <div
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium ${hopBannerClass}`}
                  >
                    {hopBannerText}
                  </div>

                  {/* Feature Toggles */}
                  <div className="mt-0.5 flex flex-col gap-1">
                    <ToggleRow
                      label="Auto 自动捡取"
                      on={config.Auto}
                      onToggle={() => toggleKey('Auto')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="只捡碎片 (关=也捡眼镜招Chad)"
                      on={config.OnlyFrag}
                      onToggle={() => toggleKey('OnlyFrag')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="自动捡 Idol (避开 Cursed)"
                      on={config.AutoIdol}
                      onToggle={() => toggleKey('AutoIdol')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="Fullbright (夜视去暗光)"
                      on={config.Fullbright}
                      onToggle={() => toggleKey('Fullbright')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="物品 ESP 高亮"
                      on={config.ESP}
                      onToggle={() => toggleKey('ESP')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="空图自动换服 (过滤同服)"
                      on={config.AutoHop}
                      onToggle={() => toggleKey('AutoHop')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="FastHop (物资已刷且0碎片快跳)"
                      on={config.FastHop}
                      onToggle={() => toggleKey('FastHop')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="跳过覆盖模式 (带保底防坑)"
                      on={config.SkipSpecialMode}
                      onToggle={() => toggleKey('SkipSpecialMode')}
                      theme={theme}
                    />
                    <ToggleRow
                      label="Anti-AFK · 断线重进(有碎片锁)"
                      on={config.AFK && config.Rejoin}
                      onToggle={() => {
                        const next = !(config.AFK && config.Rejoin);
                        setConfig((p) => ({ ...p, AFK: next, Rejoin: next }));
                      }}
                      theme={theme}
                    />
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        if (mapKeys > 0) {
                          setMapKeys((k) => Math.max(0, k - 1));
                          notify('已先拿钥匙 → 已到避难所');
                        } else {
                          notify(shelterAvailable ? '已到避难所' : '没找到避难所');
                        }
                      }}
                      className={`h-7 rounded-[6px] text-[11px] font-bold text-white hover:brightness-110 ${
                        isXmas ? 'bg-[#15803d]' : 'bg-[#2d2d3a]'
                      }`}
                    >
                      钥匙→避难所
                    </button>
                    <button
                      onClick={() => {
                        if (hopBlocked) {
                          notify(
                            hasFragLock
                              ? '防坑拦截: 检测到碎片/眼镜锁，禁止换服'
                              : `防坑拦截: 大厅已有 ${serverFrag}/5 进度，禁止换服`,
                          );
                        } else {
                          triggerSimulatedSmartHop('手动安全换服');
                        }
                      }}
                      className={`h-7 rounded-[6px] text-[11px] font-bold text-white hover:brightness-110 ${
                        isXmas ? 'bg-[#991b1b]' : 'bg-[#3b3b4f]'
                      }`}
                    >
                      安全换服
                    </button>
                  </div>
                </div>
              )}

              {activeTab === '地图物品' && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#fde68a]">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      当前地图扫描清单
                    </span>
                    <span className="text-[10px] font-normal text-[#9ca3af]">
                      {currentJobId}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-[#1a2220] px-2.5 py-2">
                      <span className="flex items-center gap-1.5 text-[#fca5a5]">
                        <Sparkles className="h-3.5 w-3.5" />
                        血月碎片 (Fragment)
                      </span>
                      <span className="font-bold text-white">{mapFragments} 个</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#1a2220] px-2.5 py-2">
                      <span className="flex items-center gap-1.5 text-[#67e8f9]">
                        <Glasses className="h-3.5 w-3.5" />
                        神秘眼镜 (Sunglasses)
                      </span>
                      <span className="font-bold text-white">{mapGlasses} 个</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#1a2220] px-2.5 py-2">
                      <span className="text-[#c4b5fd]">🗿 Idol / Cursed Idol</span>
                      <span className="font-bold text-white">
                        {mapIdols} / {mapCursedIdols}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#1a2220] px-2.5 py-2">
                      <span className="flex items-center gap-1.5 text-[#86efac]">
                        <KeyRound className="h-3.5 w-3.5" />
                        钥匙 / 避难所门
                      </span>
                      <span className="font-bold text-white">
                        {mapKeys} 把 / {shelterAvailable ? '有门 ✓' : '未发现'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#1a2220] px-2.5 py-2">
                      <span className="flex items-center gap-1.5 text-[#cbd5e1]">
                        <Package className="h-3.5 w-3.5" />
                        普通物资点 (判断已刷图)
                      </span>
                      <span className="font-bold text-white">{mapNormalLoot} 个</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#141c1a] px-2.5 py-2 text-[11px] text-[#cbd5e1]">
                    当前模式: <strong className="text-white">{roundMode}</strong>{' '}
                    {isSpecialNoFragMode
                      ? '（覆盖标准物资池）'
                      : '（可正常刷血月碎片）'}
                  </div>

                  <button
                    onClick={() =>
                      notify(
                        `扫描: 碎片${mapFragments} 眼镜${mapGlasses} 普通物资${mapNormalLoot}`,
                      )
                    }
                    className="mt-1 flex h-7 w-full items-center justify-center gap-1.5 rounded-lg bg-[#15803d] text-xs font-bold text-white hover:brightness-110"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    立即全图扫描
                  </button>
                </div>
              )}

              {activeTab === '传送/求救' && (
                <div className="flex flex-col gap-1.5">
                  <div className="text-[11px] text-[#ffa064]">=== CallForHelp ===</div>
                  <ToggleRow
                    label="自动求救"
                    on={config.AutoHelp}
                    onToggle={() => toggleKey('AutoHelp')}
                    theme={theme}
                  />
                  <button
                    onClick={() => {
                      setHelpText('求救: 已 FireServer');
                      setHelpColorClass('text-[#64ff8c]');
                      notify('CallForHelp');
                    }}
                    className="h-6 w-full rounded-[6px] bg-[#7f1d1d] text-[11px] font-bold text-white hover:brightness-110"
                  >
                    立即 CallForHelp
                  </button>
                  <div className={`text-[11px] ${helpColorClass}`}>{helpText}</div>

                  <div className="mt-1 text-[11px] text-[#c8b464]">玩家 (点击传送)</div>
                  <div className="flex h-[210px] flex-col gap-0.5 overflow-y-auto rounded-[6px] bg-[#191f1d] p-1">
                    {players.map((pl) => (
                      <button
                        key={pl}
                        onClick={() => notify(`已传到 ${pl}`)}
                        className="h-[22px] w-full shrink-0 rounded-[4px] bg-[#242e2b] px-2 text-left text-[11px] text-[#dcdce6] hover:bg-[#313f3b]"
                      >
                        {pl}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setPlayers((prev) => [...prev].sort((a, b) => a.localeCompare(b)));
                      notify('玩家列表已刷新');
                    }}
                    className="mt-0.5 h-6 w-full rounded-[6px] bg-[#2d3b36] text-[11px] font-bold text-white hover:brightness-110"
                  >
                    刷新玩家列表
                  </button>
                </div>
              )}

              {activeTab === '储存' && (
                <div className="flex flex-col gap-2">
                  <div className="text-[11px] text-[#8cc8ff]">保存 / 读取配置</div>
                  <button
                    onClick={handleSaveConfig}
                    className="h-7 w-full rounded-[6px] bg-[#16a34a] text-[11px] font-bold text-white hover:brightness-110"
                  >
                    保存设置
                  </button>
                  <button
                    onClick={handleLoadConfig}
                    className="h-7 w-full rounded-[6px] bg-[#1e3a2f] text-[11px] font-bold text-white hover:brightness-110"
                  >
                    读取储存
                  </button>
                  <div className={`text-[11px] ${saveColorClass}`}>{saveText}</div>
                  <div className="text-[11px] text-[#8c8c9b]">
                    文件: {SAVE_KEY} (浏览器 localStorage)
                  </div>
                  <div className="text-[11px] text-[#8c8c9b]">
                    完整 Lua 增强脚本请在顶部切换「Lua 源码」查看/复制
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Map, Fast-Hop & Guard Simulator */}
      <div
        className={`w-full max-w-sm space-y-3 rounded-xl border p-4 ${
          isXmas
            ? 'border-[#d97706]/35 bg-[#121817]'
            : 'border-white/10 bg-[#16161c]'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#f0f0f5]">
            {isXmas && <Snowflake className="h-4 w-4 text-[#93c5fd]" />}
            Tartarus 与快速换服防坑模拟
          </h3>
          <span className="text-[11px] text-[#a0a0af]">已换服 {hopCount} 次</span>
        </div>

        {/* Round Mode */}
        <div>
          <label className="mb-1 block text-xs text-[#a0a0af]">
            当前回合模式
          </label>
          <select
            value={roundMode}
            onChange={(e) => setRoundMode(e.target.value as RoundMode)}
            className="w-full rounded-lg border border-white/10 bg-[#1c2321] px-2.5 py-2 text-xs text-[#f0f0f5] outline-none"
          >
            {ROUND_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
                {(SPECIAL_NO_FRAG_MODES as readonly string[]).includes(m)
                  ? '（覆盖物资模式）'
                  : m === 'Krampus' || m === 'Blizzard'
                  ? '（12月冬季活动）'
                  : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Spawn loot test controls */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            onClick={() => {
              setMapFragments((v) => v + 1);
              setSawLootThisRound(true);
              setLockNoHop(true);
              setFoundThisRound(true);
            }}
            className="rounded-lg bg-[#282834] px-3 py-2 font-medium text-[#dcdce6] hover:bg-[#343446]"
          >
            +1 血月碎片
          </button>
          <button
            onClick={() => {
              setMapGlasses((v) => v + 1);
              setSawLootThisRound(true);
            }}
            className="rounded-lg bg-[#282834] px-3 py-2 font-medium text-[#dcdce6] hover:bg-[#343446]"
          >
            +1 神秘眼镜
          </button>
          <button
            onClick={() => setMapIdols((v) => v + 1)}
            className="rounded-lg bg-[#282834] px-3 py-2 font-medium text-[#dcdce6] hover:bg-[#343446]"
          >
            +1 Idol
          </button>
          <button
            onClick={() => setMapCursedIdols((v) => v + 1)}
            className="rounded-lg bg-[#282834] px-3 py-2 font-medium text-[#dcdce6] hover:bg-[#343446]"
          >
            +1 Cursed Idol
          </button>
          <button
            onClick={() => {
              setMapFragments(0);
              setMapGlasses(0);
              setMapNormalLoot(8);
              setSawLootThisRound(false);
              setFoundThisRound(false);
              setLockNoHop(false);
              setMyFrag(0);
              setGotGlasses(false);
            }}
            className="rounded-lg bg-[#1d2b3a] px-3 py-2 font-medium text-[#93c5fd] hover:brightness-110"
          >
            模拟无碎片新图
          </button>
          <button
            onClick={handleNextRoundReset}
            className={`rounded-lg px-3 py-2 font-medium text-white hover:brightness-110 ${
              isXmas ? 'bg-[#15803d]' : 'bg-[#2d2d3a]'
            }`}
          >
            进入下一局(清锁)
          </button>
        </div>

        {/* Fast Hop Timing */}
        <div>
          <label className="mb-1 flex justify-between text-xs text-[#a0a0af]">
            <span className="flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-[#38bdf8]" />
              空图最短停留秒数 (原版 65s 太慢)
            </span>
            <span className="font-bold text-[#7dd3fc]">{config.MinStaySec}s</span>
          </label>
          <input
            type="range"
            min={10}
            max={65}
            step={5}
            value={config.MinStaySec}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                MinStaySec: Number(e.target.value),
              }))
            }
            className="w-full accent-[#38bdf8]"
          />
        </div>

        {/* Lobby Forecast Slider */}
        <div>
          <label className="mb-1 flex justify-between text-xs text-[#a0a0af]">
            <span>大厅 TartarusForecast 进度</span>
            <span>
              {serverFrag}/{NEED_FRAG}
            </span>
          </label>
          <input
            type="range"
            min={0}
            max={5}
            value={serverFrag}
            onChange={(e) => setServerFrag(Number(e.target.value))}
            className="w-full accent-[#16a34a]"
          />
        </div>

        {/* Lobby Protection Threshold */}
        <div>
          <label className="mb-1 flex justify-between text-xs text-[#a0a0af]">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#fbbf24]" />
              大厅保底阈值（≥ N 碎片时不跳服）
            </span>
            <span className="font-bold text-[#fbbf24]">{config.LobbyProtectAt}/5</span>
          </label>
          <input
            type="range"
            min={1}
            max={5}
            value={config.LobbyProtectAt}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                LobbyProtectAt: Number(e.target.value),
              }))
            }
            className="w-full accent-[#fbbf24]"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1c2321] px-3 py-2 text-xs">
          <span className="text-[#dcdce6]">地图存在避难所门 (Shelter)</span>
          <input
            type="checkbox"
            checked={shelterAvailable}
            onChange={(e) => setShelterAvailable(e.target.checked)}
            className="accent-[#16a34a]"
          />
        </label>
      </div>
    </div>
  );
};

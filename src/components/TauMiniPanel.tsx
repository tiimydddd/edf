import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RefreshCw, RotateCcw, Search, Snowflake, Sparkles, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SeasonalTheme } from '../utils/seasonalTheme';
import { FunPhysicsSandbox } from './FunPhysicsSandbox';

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
  TweenMove: boolean;
  Noclip: boolean;
  InfJump: boolean;
  SpeedBoost: boolean;
  AutoDodge: boolean;
  SafePad: boolean;
  AutoReload: boolean;
  MinStaySec: number;
  LobbyProtectAt: number;
  ESP: boolean;
  AutoHop: boolean;
  AFK: boolean;
  Rejoin: boolean;
  AutoHelp: boolean;
  BlackHole: boolean;
  PartTornado: boolean;
  LowGravity: boolean;
  SpinRainbow: boolean;
  FakeNado: boolean;
  FunRadius: number;
}

const DEFAULT_CONFIG: TauConfig = {
  Auto: false,
  OnlyFrag: false,
  AutoIdol: true,
  Fullbright: true,
  SkipSpecialMode: false,
  FastHop: false,
  TweenMove: true,
  Noclip: false,
  InfJump: false,
  SpeedBoost: false,
  AutoDodge: false,
  SafePad: false,
  AutoReload: true,
  MinStaySec: 69,
  LobbyProtectAt: 1,
  ESP: true,
  AutoHop: true,
  AFK: true,
  Rejoin: true,
  AutoHelp: true,
  BlackHole: false,
  PartTornado: false,
  LowGravity: false,
  SpinRainbow: false,
  FakeNado: false,
  FunRadius: 110,
};

const SIMULATED_PLAYERS = ['Alex_RBX', 'NekoWatcher', 'KiroDev', 'Luna_77', 'SoraMin'];

interface Props {
  onNotify: (title: string, text: string) => void;
  seasonal: SeasonalTheme;
}

interface FragTrendPoint {
  time: string;
  serverFrag: number;
  myFrag: number;
  mapFrag: number;
}

const formatTrendTime = (date: Date) =>
  date.toLocaleTimeString('zh-CN', { hour12: false });

const createInitialTrendHistory = (): FragTrendPoint[] => {
  const now = Date.now();
  return [12, 9, 6, 3, 0].map((secAgo) => ({
    time: formatTrendTime(new Date(now - secAgo * 1000)),
    serverFrag: 0,
    myFrag: 0,
    mapFrag: 0,
  }));
};

interface TooltipEntry {
  dataKey?: string | number;
  name?: string;
  value?: number | string;
  color?: string;
  payload?: FragTrendPoint;
}

const FragTrendTooltip: React.FC<{
  active?: boolean;
  label?: string | number;
  payload?: TooltipEntry[];
}> = ({ active, label, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  const serverVal = point?.serverFrag ?? 0;
  const pct = Math.min(100, Math.round((serverVal / NEED_FRAG) * 100));
  const unlocked = serverVal >= NEED_FRAG;

  return (
    <div className="min-w-[188px] rounded-xl border border-white/15 bg-[#0b1220]/95 p-3 shadow-2xl shadow-black/50 backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/10 pb-1.5 text-[11px]">
        <span className="font-mono font-medium tabular-nums text-[#94a3b8]">
          {label}
        </span>
        <span
          className={`font-semibold ${
            unlocked ? 'text-[#4ade80]' : 'text-[#7dd3fc]'
          }`}
        >
          {unlocked ? 'Tartarus 已解锁' : `进度 ${pct}%`}
        </span>
      </div>

      <div className="space-y-1.5 text-xs">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-2 text-[#cbd5e1]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {entry.value} 枚
            </span>
          </div>
        ))}
      </div>

      <div className="mt-2 border-t border-white/10 pt-1.5 text-[11px] text-[#94a3b8]">
        {unlocked
          ? '本大厅已集齐 5 枚雪域碎片'
          : `距离解锁还差 ${Math.max(0, NEED_FRAG - serverVal)} 枚`}
      </div>
    </div>
  );
};

type TauTab = '总览与控制' | '地图物品清单' | '传送与求救' | '好玩' | '存档';

const ToggleControl: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
  seasonal: SeasonalTheme;
}> = ({ label, description, checked, onToggle, seasonal }) => (
  <div className="flex items-center justify-between gap-4 py-2.5">
    <div className="min-w-0">
      <div className="text-sm font-medium text-[#eceff4]">{label}</div>
      {description && (
        <div className="truncate text-xs text-[#94a3b8]">{description}</div>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 ${seasonal.accentRing} ${
        checked ? seasonal.switchOnBg : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);

export const TauMiniPanel: React.FC<Props> = ({ onNotify, seasonal }) => {
  const [config, setConfig] = useState<TauConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<TauTab>('总览与控制');
  const [playerQuery, setPlayerQuery] = useState('');
  const [consoleMin, setConsoleMin] = useState(false);
  const [simMin, setSimMin] = useState(false);

  // Simulated map & round state
  const [roundMode, setRoundMode] = useState<RoundMode>('Krampus');
  const [mapFragments, setMapFragments] = useState(0);
  const [mapGlasses, setMapGlasses] = useState(0);
  const [mapChadActive, setMapChadActive] = useState(false);
  const [mapIdols, setMapIdols] = useState(0);
  const [mapCursedIdols, setMapCursedIdols] = useState(0);
  const [mapKeys, setMapKeys] = useState(1);
  const [mapNormalLoot, setMapNormalLoot] = useState(8);

  const [myFrag, setMyFrag] = useState(0);
  const [gotGlasses, setGotGlasses] = useState(false);
  const [gotIdol, setGotIdol] = useState(false);
  const [serverFrag, setServerFrag] = useState(0);
  const [shelterAvailable, setShelterAvailable] = useState(true);
  const currentJobId = 'srv-1042';
  const [hopCount, setHopCount] = useState(0);

  const [emptyScanStreak, setEmptyScanStreak] = useState(0);
  const [sawLootThisRound, setSawLootThisRound] = useState(false);
  const [foundThisRound, setFoundThisRound] = useState(false);
  const [lockNoHop, setLockNoHop] = useState(false);
  const [rejoinCountdown, setRejoinCountdown] = useState(DEFAULT_CONFIG.MinStaySec);
  const [rejoinBusy, setRejoinBusy] = useState(false);
  const [lastRejoinMeta, setLastRejoinMeta] = useState<{ time: string; reason: string } | null>(null);
  const rejoiningRef = useRef(false);
  const rejoinTimeoutRef = useRef<number | null>(null);

  const [helpStatus, setHelpStatus] = useState('待命');
  const [saveStatus, setSaveStatus] = useState('未操作');
  const [players, setPlayers] = useState<string[]>(SIMULATED_PLAYERS);
  const [shockwaveTick, setShockwaveTick] = useState(0);

  // Snowfield fragment live auto-refresh timer state
  const [autoFragSim, setAutoFragSim] = useState(true);
  const [simRefreshCountdown, setSimRefreshCountdown] = useState(3);
  const [simPhaseLabel, setSimPhaseLabel] = useState('实时进度追踪已开启');
  const [lastRefreshLabel, setLastRefreshLabel] = useState('刚刚');
  const [simPulse, setSimPulse] = useState(0);
  const [fragHistory, setFragHistory] = useState<FragTrendPoint[]>(createInitialTrendHistory);
  const unlockHoldRef = useRef(0);
  const didMountTrendRef = useRef(false);

  const notify = (msg: string) => onNotify('tau mini+', msg);

  const isSpecialNoFragMode = (SPECIAL_NO_FRAG_MODES as readonly string[]).includes(roundMode);
  const hasFragLock = lockNoHop || foundThisRound || myFrag > 0 || gotGlasses || mapChadActive;
  const lobbyProtected = serverFrag >= config.LobbyProtectAt;
  const hopBlocked = hasFragLock || lobbyProtected;

  const toggleKey = (
    key: Exclude<keyof TauConfig, 'LobbyProtectAt' | 'MinStaySec' | 'FunRadius'>,
  ) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'BlackHole' && next.BlackHole) next.PartTornado = false;
      if (key === 'PartTornado' && next.PartTornado) next.BlackHole = false;
      if (key === 'Auto') {
        if (next.Auto) setRejoinCountdown(next.MinStaySec);
        notify(next.Auto ? 'Auto 已开启（已重置重进倒计时）' : 'Auto 已关闭');
      } else if (key === 'AutoHop') {
        if (next.AutoHop) setRejoinCountdown(next.MinStaySec);
        notify(
          next.AutoHop
            ? `已开启 ${next.MinStaySec}s 无碎片自动重进当前服`
            : '已关闭自动重进当前服',
        );
      } else if (key === 'SafePad') {
        notify(next.SafePad ? '已升空至高空安全观战台' : '已收起安全观战台');
      }
      return next;
    });
  };

  const applyLoadedConfig = (parsed: { V?: number; C?: Partial<TauConfig> }, source: string) => {
    if (!parsed || !parsed.C) return false;
    setConfig((prev) => {
      const next: TauConfig = { ...prev, ...parsed.C };
      if (parsed.V !== 4) {
        next.MinStaySec = 69;
        next.FastHop = false;
        try {
          window.localStorage.setItem(SAVE_KEY, JSON.stringify({ V: 4, C: next }));
        } catch {
          // ignore storage quota errors
        }
      }
      setRejoinCountdown(next.MinStaySec);
      return next;
    });
    setSaveStatus(source);
    return true;
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { V?: number; C?: Partial<TauConfig> };
      applyLoadedConfig(parsed, '已从浏览器缓存自动恢复');
    } catch {
      // ignore invalid storage
    }
    return () => {
      if (rejoinTimeoutRef.current !== null) {
        window.clearTimeout(rejoinTimeoutRef.current);
      }
    };
  }, []);

  const simRef = useRef({
    config,
    roundMode,
    isSpecialNoFragMode,
    mapFragments,
    mapGlasses,
    mapIdols,
    mapNormalLoot,
    myFrag,
    gotGlasses,
    gotIdol,
    hasFragLock,
    lobbyProtected,
    hopBlocked,
    sawLootThisRound,
    emptyScanStreak,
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
    myFrag,
    gotGlasses,
    gotIdol,
    hasFragLock,
    lobbyProtected,
    hopBlocked,
    sawLootThisRound,
    emptyScanStreak,
    serverFrag,
    notify,
  };

  const triggerSimulatedRejoin = (reason: string, bypassCountdown = false) => {
    const s = simRef.current;
    if (rejoiningRef.current) return;
    if (s.hopBlocked) {
      s.notify(
        s.hasFragLock
          ? '防坑拦截：当前有碎片、眼镜或 Chad 锁，禁止重进'
          : `防坑拦截：大厅进度 ${s.serverFrag}/${NEED_FRAG} 达到保底，禁止重进`,
      );
      return;
    }
    if (!bypassCountdown && !s.config.AutoHop) return;

    rejoiningRef.current = true;
    setRejoinBusy(true);
    setEmptyScanStreak(0);
    setHopCount((c) => c + 1);
    const nowTime = formatTrendTime(new Date());
    setLastRejoinMeta({ time: nowTime, reason });
    s.notify(`精确重进当前服 → ${currentJobId} (${reason})`);

    if (rejoinTimeoutRef.current !== null) {
      window.clearTimeout(rejoinTimeoutRef.current);
    }
    rejoinTimeoutRef.current = window.setTimeout(() => {
      rejoinTimeoutRef.current = null;
      rejoiningRef.current = false;
      setRejoinBusy(false);
      setRejoinCountdown(simRef.current.config.MinStaySec);
    }, 1200);
  };

  const rejoinFnRef = useRef(triggerSimulatedRejoin);
  rejoinFnRef.current = triggerSimulatedRejoin;

  const stepSnowfieldSimulation = (manual = false) => {
    const s = simRef.current;
    const nowTime = formatTrendTime(new Date());
    setLastRefreshLabel(nowTime);
    setSimPulse((p) => p + 1);

    if (s.isSpecialNoFragMode && s.mapFragments === 0) {
      setSimPhaseLabel(`${s.roundMode} 覆盖模式 · 暂不刷新雪域碎片`);
      if (manual) notify(`${s.roundMode} 为覆盖模式，当前无雪域碎片刷新`);
      return;
    }

    if (s.serverFrag >= NEED_FRAG) {
      unlockHoldRef.current += 1;
      if (manual || unlockHoldRef.current >= 2) {
        unlockHoldRef.current = 0;
        setServerFrag(0);
        setMyFrag(0);
        setMapFragments(1);
        setFoundThisRound(true);
        setLockNoHop(true);
        setSimPhaseLabel('新一轮雪域碎片已刷新 (1 枚待拾)');
        if (manual) notify('已重置并开启新一轮雪域碎片收集');
      } else {
        setSimPhaseLabel('Tartarus 已解锁 (5/5)，即将开启下一轮');
      }
      return;
    }

    unlockHoldRef.current = 0;
    if (s.mapFragments > 0) {
      const nextMy = s.myFrag + 1;
      const nextServer = Math.min(NEED_FRAG, s.serverFrag + 1);
      setMapFragments((v) => Math.max(0, v - 1));
      setMyFrag(nextMy);
      setServerFrag(nextServer);
      setFoundThisRound(true);
      setSawLootThisRound(true);
      setLockNoHop(true);
      setEmptyScanStreak(0);
      setSimPhaseLabel(
        nextServer >= NEED_FRAG
          ? '雪域碎片集齐 5/5，Tartarus 已解锁！'
          : `已拾取雪域碎片 (+1)，大厅进度 ${nextServer}/${NEED_FRAG}`,
      );
      if (manual) notify(`手动刷新进度：已收集 ${nextServer}/${NEED_FRAG}`);
    } else {
      setMapFragments(1);
      setSawLootThisRound(true);
      setFoundThisRound(true);
      setLockNoHop(true);
      setSimPhaseLabel('雷达扫描到 1 枚雪域碎片，等待拾取');
      if (manual) notify('雷达刷新：地图出现 1 枚雪域碎片');
    }
  };

  const simStepRef = useRef(stepSnowfieldSimulation);
  simStepRef.current = stepSnowfieldSimulation;

  useEffect(() => {
    if (!autoFragSim) return;
    const id = window.setInterval(() => {
      setSimRefreshCountdown((prev) => {
        if (prev <= 1) {
          simStepRef.current(false);
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [autoFragSim]);

  useEffect(() => {
    if (!didMountTrendRef.current) {
      didMountTrendRef.current = true;
      return;
    }
    const time = formatTrendTime(new Date());
    setFragHistory((prev) => {
      const nextPoint: FragTrendPoint = {
        time,
        serverFrag,
        myFrag,
        mapFrag: mapFragments,
      };
      const last = prev[prev.length - 1];
      if (last && last.time === nextPoint.time) {
        return [...prev.slice(0, -1), nextPoint];
      }
      return [...prev.slice(-23), nextPoint];
    });
  }, [serverFrag, myFrag, mapFragments, simPulse]);

  // Unified 1000ms auto-loot & precise 69-second current-server rejoin timer
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = simRef.current;
      if (rejoiningRef.current) return;

      if (s.config.Auto) {
        if (s.mapFragments > 0) {
          const nextF = s.myFrag + 1;
          setMapFragments((v) => Math.max(0, v - 1));
          setMyFrag(nextF);
          setServerFrag((sf) => Math.min(NEED_FRAG, sf + 1));
          s.notify(`已拾取血月碎片 +${nextF}`);
          setFoundThisRound(true);
          setSawLootThisRound(true);
          setLockNoHop(true);
          setEmptyScanStreak(0);
          setRejoinCountdown(s.config.MinStaySec);
          return;
        }
        if (!s.config.OnlyFrag && !s.gotGlasses && s.mapGlasses > 0) {
          setMapGlasses((v) => Math.max(0, v - 1));
          setGotGlasses(true);
          setFoundThisRound(true);
          setSawLootThisRound(true);
          setLockNoHop(true);
          setRejoinCountdown(s.config.MinStaySec);
          s.notify('已拾取神秘眼镜（留意 Chad 掉落碎片）');
          return;
        }
        if (s.config.AutoIdol && !s.gotIdol && s.mapIdols > 0) {
          setMapIdols((v) => Math.max(0, v - 1));
          setGotIdol(true);
          s.notify('已拾取 Idol（已自动避开 Cursed Idol）');
          return;
        }
      }

      const stillHasLoot =
        s.mapFragments > 0 || (!s.config.OnlyFrag && s.mapGlasses > 0);

      if (s.hopBlocked || stillHasLoot || !s.config.Auto || !s.config.AutoHop) {
        setEmptyScanStreak(0);
        setRejoinCountdown(s.config.MinStaySec);
        return;
      }

      if (s.config.SkipSpecialMode && s.isSpecialNoFragMode) {
        rejoinFnRef.current(`覆盖模式 ${s.roundMode} 无碎片，重进当前服`);
        return;
      }

      if (s.config.FastHop && s.mapNormalLoot > 0) {
        setEmptyScanStreak((prev) => {
          const next = prev + 1;
          if (next >= 2 && !s.hopBlocked) {
            rejoinFnRef.current('物资已刷且 0 碎片，重进当前服');
            return 0;
          }
          return next;
        });
        return;
      }

      setEmptyScanStreak(0);
      setRejoinCountdown((prev) => {
        const clamped = Math.min(prev, s.config.MinStaySec);
        if (clamped <= 1) {
          rejoinFnRef.current(`倒数 ${s.config.MinStaySec}s 无碎片自动重进`);
          return 0;
        }
        return clamped - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!config.AutoHelp) return;
    const id = window.setInterval(() => {
      setHelpStatus('已触发 CallForHelp');
    }, 4000);
    return () => window.clearInterval(id);
  }, [config.AutoHelp]);

  const handleSaveConfig = () => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ V: 4, C: config }));
      setSaveStatus('已保存至 localStorage');
      notify('设置已保存');
    } catch {
      setSaveStatus('保存失败');
    }
  };

  const handleLoadConfig = () => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        setSaveStatus('暂无本地存档');
        return;
      }
      const parsed = JSON.parse(raw) as { V?: number; C?: Partial<TauConfig> };
      if (applyLoadedConfig(parsed, '已读取本地存档')) {
        notify('设置已读取');
      }
    } catch {
      setSaveStatus('读取失败');
    }
  };

  const handleNextRoundReset = () => {
    setMapFragments(0);
    setMapGlasses(0);
    setMapChadActive(false);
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
    setRejoinCountdown(config.MinStaySec);
    unlockHoldRef.current = 0;
    setSimPhaseLabel('新回合已开始，等待扫描雪域碎片');
    notify(`进入下一局：已清本局锁（保留大厅 ${serverFrag}/${NEED_FRAG}）`);
  };

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return players;
    return players.filter((p) => p.toLowerCase().includes(q));
  }, [players, playerQuery]);

  let hopGuardMessage = '待命';
  let hopGuardColor = 'text-[#94a3b8]';
  const stillLoot = mapFragments > 0 || (!config.OnlyFrag && mapGlasses > 0);
  const rejoinCountingDown =
    !rejoinBusy &&
    !hasFragLock &&
    !lobbyProtected &&
    !stillLoot &&
    config.Auto &&
    config.AutoHop &&
    !(config.SkipSpecialMode && isSpecialNoFragMode) &&
    !(config.FastHop && mapNormalLoot > 0);
  const rejoinProgressPct = rejoinCountingDown
    ? Math.min(100, Math.max(0, ((config.MinStaySec - rejoinCountdown) / Math.max(1, config.MinStaySec)) * 100))
    : 0;

  if (rejoinBusy) {
    hopGuardMessage = `正在精确重进当前服务器 (${currentJobId})...`;
    hopGuardColor = 'text-[#38bdf8]';
  } else if (hasFragLock) {
    hopGuardMessage = mapChadActive
      ? '已锁定：Chad Boss 在场或持有碎片/眼镜，已暂停倒计时并禁止重进'
      : '已锁定：检测到碎片或眼镜，已暂停倒计时并禁止重进当前服';
    hopGuardColor = 'text-[#4ade80]';
  } else if (lobbyProtected) {
    hopGuardMessage = `已保房：大厅进度 ${serverFrag}/${NEED_FRAG} 达到保底阈值 ${config.LobbyProtectAt}/5，禁止重进`;
    hopGuardColor = seasonal.highlightText;
  } else if (stillLoot) {
    hopGuardMessage = '地图存在目标物资，等待自动拾取（已重置倒计时）';
    hopGuardColor = 'text-[#38bdf8]';
  } else if (!config.Auto) {
    hopGuardMessage = `Auto 未开启（开启后开始 ${config.MinStaySec}s 重进倒计时）`;
  } else if (!config.AutoHop) {
    hopGuardMessage = '自动重进当前服已关闭';
  } else if (config.SkipSpecialMode && isSpecialNoFragMode) {
    hopGuardMessage = `${roundMode} 无碎片且未达保底阈值，准备重进当前服 (${currentJobId})`;
    hopGuardColor = seasonal.highlightText;
  } else if (config.FastHop && mapNormalLoot > 0) {
    hopGuardMessage = `普通物资点已刷新 (${mapNormalLoot}) 且 0 碎片，快速确认 ${emptyScanStreak}/2 → 重进 ${currentJobId}`;
    hopGuardColor = 'text-[#38bdf8]';
  } else if (rejoinCountdown > 0) {
    hopGuardMessage = `无碎片倒数 ${rejoinCountdown}s → 精确重进当前服 (${currentJobId})`;
  } else {
    hopGuardMessage = `倒数结束，正在重进当前服 (${currentJobId})...`;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Main Refurbished Console */}
      <section
        className={`rounded-xl border ${seasonal.border} ${seasonal.surfaceBg} p-4 sm:p-6 lg:col-span-8`}
      >
        {/* Console Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${
            consoleMin ? '' : 'border-b border-white/10 pb-4'
          }`}
        >
          <div>
            <h2 className="text-lg font-semibold text-white">
              tau mini+ · Tornado Alley Ultimate
            </h2>
            <p className="mt-0.5 text-xs text-[#94a3b8]">
              PlaceId 2313058949 · {seasonal.dateLabel} · {seasonal.festivalName} · 当前服{' '}
              <span className="font-mono tabular-nums">{currentJobId}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!consoleMin && (
              <div
                className={`flex flex-wrap items-center gap-1 rounded-lg p-1 ${seasonal.subSurfaceBg}`}
              >
                {(['总览与控制', '地图物品清单', '传送与求救', '好玩', '存档'] as TauTab[]).map(
                  (tab) => {
                    const active = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                          active
                            ? `${seasonal.accentBg} text-white`
                            : 'text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        {tab}
                      </button>
                    );
                  },
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => setConsoleMin((v) => !v)}
              aria-label={consoleMin ? '展开控制台' : '缩小控制台'}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-2.5 py-1.5 text-xs font-semibold text-[#e2e8f0] hover:brightness-110`}
            >
              {consoleMin ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
              {consoleMin ? '展开' : '缩小'}
            </button>
          </div>
        </div>

        {!consoleMin && (
          <div className="tab-reveal">

        {/* Snowfield Fragment Progress Module (Refactored UI + Auto-Refresh Timer) */}
        <div className="border-b border-white/10 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Snowflake className="h-4 w-4 text-[#7dd3fc]" />
              <span className="text-sm font-semibold text-white">雪域碎片收集进度</span>
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  serverFrag >= NEED_FRAG ? 'text-[#4ade80]' : 'text-[#7dd3fc]'
                }`}
              >
                {serverFrag}/{NEED_FRAG} ({Math.round((Math.min(NEED_FRAG, serverFrag) / NEED_FRAG) * 100)}%)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono tabular-nums text-[#94a3b8]">
                {autoFragSim ? `${simRefreshCountdown}s 后自动刷新` : '自动刷新已暂停'}
              </span>
              <button
                type="button"
                onClick={() => setAutoFragSim((v) => !v)}
                className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-2.5 py-1 font-medium text-[#e2e8f0] hover:brightness-110`}
              >
                {autoFragSim ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoFragSim ? '暂停' : '继续'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimRefreshCountdown(3);
                  stepSnowfieldSimulation(true);
                }}
                className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
              >
                <RefreshCw className="h-3 w-3" />
                立即刷新
              </button>
            </div>
          </div>

          {/* Continuous + 5-Milestone Segmented Progress Bar */}
          <div className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                serverFrag >= NEED_FRAG
                  ? 'bg-gradient-to-r from-[#38bdf8] via-[#34d399] to-[#4ade80]'
                  : 'bg-gradient-to-r from-[#38bdf8] to-[#818cf8]'
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, (serverFrag / NEED_FRAG) * 100))}%`,
              }}
            />
            <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
              {[1, 2, 3, 4, 5].map((seg) => (
                <div
                  key={seg}
                  className={seg < 5 ? 'border-r border-[#0f172a]/70' : ''}
                />
              ))}
            </div>
          </div>

          {/* Clear Sub-metrics */}
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <div className="text-[#94a3b8]">地图待拾雪域碎片</div>
              <div
                className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                  mapFragments > 0 ? 'text-[#7dd3fc]' : 'text-white'
                }`}
              >
                {mapFragments} 枚
              </div>
            </div>
            <div>
              <div className="text-[#94a3b8]">本局已收集</div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                {myFrag} 枚
              </div>
            </div>
            <div>
              <div className="text-[#94a3b8]">Tartarus 解锁状态</div>
              <div
                className={`mt-0.5 text-sm font-semibold ${
                  serverFrag >= NEED_FRAG ? 'text-[#4ade80]' : 'text-[#cbd5e1]'
                }`}
              >
                {serverFrag >= NEED_FRAG
                  ? '已解锁 (5/5)'
                  : `还差 ${NEED_FRAG - serverFrag} 枚`}
              </div>
            </div>
            <div>
              <div className="text-[#94a3b8]">实时追踪 ({lastRefreshLabel})</div>
              <div className="mt-0.5 truncate text-xs font-medium text-[#cbd5e1]" title={simPhaseLabel}>
                {simPhaseLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Telemetry Strip */}
        <div className="grid grid-cols-2 gap-4 border-b border-white/10 py-3.5 sm:grid-cols-3">
          <div>
            <div className="text-xs text-[#94a3b8]">神秘眼镜状态</div>
            <div
              className={`mt-1 text-sm font-semibold ${
                gotGlasses || mapGlasses > 0 ? 'text-[#38bdf8]' : 'text-[#cbd5e1]'
              }`}
            >
              {gotGlasses ? '本局已捡' : mapGlasses > 0 ? `地图有 ${mapGlasses} 个` : '暂无'}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94a3b8]">Chad Boss 状态</div>
            <div
              className={`mt-1 text-sm font-semibold ${
                mapChadActive ? 'text-[#fde047]' : 'text-[#cbd5e1]'
              }`}
            >
              {mapChadActive ? '在场 (已锁换服)' : '未出现'}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94a3b8]">当前回合模式</div>
            <div className="mt-1 text-sm font-semibold text-white">
              {roundMode}
            </div>
          </div>
        </div>

        {/* Guard Status Line & Precise Rejoin Countdown Bar */}
        <div className="space-y-2 border-b border-white/10 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`font-medium ${hopGuardColor}`}>{hopGuardMessage}</span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-[#94a3b8]">
              {lastRejoinMeta && (
                <span title={lastRejoinMeta.reason}>
                  上次 {lastRejoinMeta.time}
                </span>
              )}
              <span>已重进当前服 {hopCount} 次</span>
            </div>
          </div>
          {rejoinCountingDown && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] to-[#818cf8] transition-all duration-700 ease-linear"
                style={{ width: `${rejoinProgressPct}%` }}
              />
            </div>
          )}
        </div>

        {/* Active Tab Content */}
        <div key={activeTab} className="tab-reveal pt-5">
          {activeTab === '总览与控制' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-x-8 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0">
                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="Auto 自动捡取"
                    description="自动扫描并拾取碎片、眼镜与 Idol"
                    checked={config.Auto}
                    onToggle={() => toggleKey('Auto')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="只捡碎片（关闭 = 也捡眼镜招 Chad）"
                    description="拾取神秘眼镜有概率触发 Chad 掉落额外碎片"
                    checked={config.OnlyFrag}
                    onToggle={() => toggleKey('OnlyFrag')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="自动捡 Idol（避开 Cursed Idol）"
                    description="免疫 Tartarus 局精神控制问答"
                    checked={config.AutoIdol}
                    onToggle={() => toggleKey('AutoIdol')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="Fullbright 夜视去暗光"
                    description="消除血月红雾与暗光视野障碍"
                    checked={config.Fullbright}
                    onToggle={() => toggleKey('Fullbright')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="物品/Chad ESP + 距离标签"
                    description="高亮碎片、眼镜、Chad 与钥匙并附带实时米数"
                    checked={config.ESP}
                    onToggle={() => toggleKey('ESP')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="Tween 平滑移动"
                    description="拾取与传送使用 TweenService 缓动过渡，防瞬移拉回"
                    checked={config.TweenMove}
                    onToggle={() => toggleKey('TweenMove')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="穿墙 Noclip + 无限跳 + 疾跑32"
                    description="方便进入废墟拿卡死碎片及空中躲避龙卷风"
                    checked={config.Noclip}
                    onToggle={() => {
                      setConfig((prev) => {
                        const nextVal = !prev.Noclip;
                        return { ...prev, Noclip: nextVal, InfJump: nextVal, SpeedBoost: nextVal };
                      });
                    }}
                    seasonal={seasonal}
                  />
                </div>

                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="自动避风 AutoDodge"
                    description="监测到附近龙卷风危险距离时自动升空避险"
                    checked={config.AutoDodge}
                    onToggle={() => toggleKey('AutoDodge')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="高空安全观战台 SafePad"
                    description="在头顶 +72 Studs 生成悬浮玻璃台并传上去观战"
                    checked={config.SafePad}
                    onToggle={() => toggleKey('SafePad')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="69秒无碎片自动重进当前服 (Rejoin)"
                    description="倒数结束后重进当前 JobId，不会切换到其他服务器"
                    checked={config.AutoHop}
                    onToggle={() => toggleKey('AutoHop')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="重进自动续跑 (Loadstring)"
                    description="重进时通过 queue_on_teleport 自动重连 GitHub Raw 脚本"
                    checked={config.AutoReload}
                    onToggle={() => toggleKey('AutoReload')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="FastHop 提前重进"
                    description="默认关闭；开启后发现普通物资且 0 碎片会提前重进当前服"
                    checked={config.FastHop}
                    onToggle={() => toggleKey('FastHop')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="跳过覆盖模式（带保底防坑）"
                    description="仅在无碎片/Chad锁且大厅低于阈值时跳过 Trollnado 等模式"
                    checked={config.SkipSpecialMode}
                    onToggle={() => toggleKey('SkipSpecialMode')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="Anti-AFK & 断线重进"
                    description="防 277 空闲踢出；持碎片或 Chad 在场时绝不重进"
                    checked={config.AFK && config.Rejoin}
                    onToggle={() =>
                      setConfig((prev) => {
                        const nextVal = !(prev.AFK && prev.Rejoin);
                        return { ...prev, AFK: nextVal, Rejoin: nextVal };
                      })
                    }
                    seasonal={seasonal}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    if (mapKeys > 0) {
                      setMapKeys((k) => Math.max(0, k - 1));
                      notify('已先拿钥匙 → 已传到避难所');
                    } else {
                      notify(shelterAvailable ? '已传到避难所' : '未找到避难所');
                    }
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 ${seasonal.accentBg}`}
                >
                  先拿钥匙 → 传送避难所
                </button>
                <button
                  type="button"
                  disabled={rejoinBusy}
                  onClick={() => triggerSimulatedRejoin('手动重进当前服', true)}
                  className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {rejoinBusy ? '正在重进当前服...' : '立即重进当前服（Rejoin）'}
                </button>
              </div>
            </div>
          )}

          {activeTab === '地图物品清单' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#94a3b8]">
                  实时枚举当前地图探测到的交互物体与物资点
                </div>
                <button
                  type="button"
                  onClick={() =>
                    notify(
                      `全图扫描完成：碎片 ${mapFragments} · 眼镜 ${mapGlasses} · 普通物资 ${mapNormalLoot}`,
                    )
                  }
                  className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  立即全图扫描
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className={`${seasonal.subSurfaceBg} text-xs text-[#94a3b8]`}>
                    <tr>
                      <th className="px-4 py-2.5 font-medium">物品类别</th>
                      <th className="px-4 py-2.5 font-medium">作用与规则</th>
                      <th className="px-4 py-2.5 text-right font-medium">地图数量</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#7dd3fc]">雪域 / 血月碎片 (Fragment)</td>
                      <td className="px-4 py-3 text-[#94a3b8]">触发碎片锁，凑齐 5 枚解锁 Tartarus</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapFragments}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#7dd3fc]">神秘眼镜 (Sunglasses)</td>
                      <td className="px-4 py-3 text-[#94a3b8]">概率召唤 Chad 并额外掉落血月碎片</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapGlasses}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#fde047]">Chad Boss</td>
                      <td className="px-4 py-3 text-[#94a3b8]">在场期间自动触发防坑锁禁止换服</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapChadActive ? '在场 (已锁)' : '未出现'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#c4b5fd]">Idol / Cursed Idol</td>
                      <td className="px-4 py-3 text-[#94a3b8]">自动捡普通 Idol，跳过 Cursed</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapIdols} / {mapCursedIdols}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#86efac]">避难所钥匙 / 门</td>
                      <td className="px-4 py-3 text-[#94a3b8]">进避难所前自动检测钥匙并交互门</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapKeys} 把 · {shelterAvailable ? '有门' : '未发现'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#e2e8f0]">普通物资点 (Loot)</td>
                      <td className="px-4 py-3 text-[#94a3b8]">用于判断地图已刷新完毕，加快空图换服</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {mapNormalLoot}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === '传送与求救' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="text-sm font-medium text-white">
                    CallForHelp（当前状态：{helpStatus}）
                  </div>
                  <div className="text-xs text-[#94a3b8]">
                    自动每 4 秒调用 Assets.Signals.CallForHelp:FireServer()
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleKey('AutoHelp')}
                    className={`whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                      config.AutoHelp
                        ? `${seasonal.accentBg} border-transparent text-white`
                        : `${seasonal.border} ${seasonal.subSurfaceBg} text-[#cbd5e1]`
                    }`}
                  >
                    {config.AutoHelp ? '自动求救：开' : '自动求救：关'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHelpStatus('已手动触发 FireServer');
                      notify('CallForHelp 已发送');
                    }}
                    className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110`}
                  >
                    立即求救
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">玩家传送列表</span>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
                      <input
                        type="text"
                        value={playerQuery}
                        onChange={(e) => setPlayerQuery(e.target.value)}
                        placeholder="搜索玩家..."
                        className={`w-40 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} py-1.5 pr-3 pl-8 text-xs text-white outline-none placeholder:text-[#64748b]`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPlayers((prev) => [...prev].sort((a, b) => a.localeCompare(b)));
                        notify('玩家列表已刷新');
                      }}
                      className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-1.5 text-xs font-semibold text-white`}
                    >
                      刷新
                    </button>
                  </div>
                </div>

                {filteredPlayers.length === 0 ? (
                  <div className="rounded-lg border border-white/10 py-6 text-center text-xs text-[#94a3b8]">
                    没有匹配的在线玩家
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {filteredPlayers.map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => notify(`已传送到玩家 ${pl}`)}
                        className={`flex items-center justify-between rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3.5 py-2.5 text-left text-xs font-medium text-white transition hover:brightness-125`}
                      >
                        <span>{pl}</span>
                        <span className="text-[#94a3b8]">传送</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === '好玩' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                    <Sparkles className="h-4 w-4 text-[#c084fc]" />
                    趣味物理娱乐（已自动保护碎片 / 眼镜 / 钥匙）
                  </div>
                  <div className="mt-0.5 text-xs text-[#94a3b8]">
                    支持黑洞吸方块、人形龙卷风、震波弹飞、低重力月球跳与彩虹旋风自转
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShockwaveTick((v) => v + 1);
                    notify('💥 震波已弹飞周围散落方块');
                  }}
                  className="whitespace-nowrap shrink-0 rounded-lg bg-[#7e22ce] px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  💥 震波弹飞周围方块
                </button>
              </div>

              <FunPhysicsSandbox
                blackHole={config.BlackHole}
                partTornado={config.PartTornado}
                lowGravity={config.LowGravity}
                spinRainbow={config.SpinRainbow}
                fakeNado={config.FakeNado}
                funRadius={config.FunRadius}
                shockwaveTick={shockwaveTick}
              />

              <div className="grid grid-cols-1 gap-x-8 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0">
                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="黑洞吸方块"
                    description="头顶生成发光奇点，周围散落方块螺旋吸入并环绕"
                    checked={config.BlackHole}
                    onToggle={() => toggleKey('BlackHole')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="人形龙卷风"
                    description="自己化身小龙卷风，周围未锚定方块螺旋上升"
                    checked={config.PartTornado}
                    onToggle={() => toggleKey('PartTornado')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="本地 3D 迷你旋风漏斗云"
                    description="在角色周围生成半透明旋转漏斗云特效"
                    checked={config.FakeNado}
                    onToggle={() => toggleKey('FakeNado')}
                    seasonal={seasonal}
                  />
                </div>
                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="低重力月球模式"
                    description="降低 Gravity=48，在灾难中体验太空滞空跳"
                    checked={config.LowGravity}
                    onToggle={() => toggleKey('LowGravity')}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="彩虹拖尾 + 小旋风自转"
                    description="角色附带炫光彩虹尾迹并高速旋风旋转"
                    checked={config.SpinRainbow}
                    onToggle={() => toggleKey('SpinRainbow')}
                    seasonal={seasonal}
                  />
                  <div className="py-2.5">
                    <div className="mb-1 flex justify-between text-xs text-[#94a3b8]">
                      <span>吸物影响半径</span>
                      <span className="font-mono tabular-nums text-white">
                        {config.FunRadius} Studs
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={220}
                      step={10}
                      value={config.FunRadius}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          FunRadius: Number(e.target.value),
                        }))
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === '存档' && (
            <div className="space-y-5">
              <div className="border-b border-white/10 pb-4">
                <div className="text-sm font-medium text-white">本地配置持久化</div>
                <div className="mt-1 text-xs text-[#94a3b8]">
                  存储路径：{SAVE_KEY}（浏览器 localStorage）· 状态：{saveStatus}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
                >
                  保存当前配置
                </button>
                <button
                  type="button"
                  onClick={handleLoadConfig}
                  className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                >
                  读取已保存配置
                </button>
              </div>
            </div>
          )}
        </div>
          </div>
        )}
      </section>

      {/* Right Simulation & Guard Parameters */}
      <aside
        className={`rounded-xl border ${seasonal.border} ${seasonal.surfaceBg} p-4 sm:p-6 lg:col-span-4`}
      >
        <div
          className={`flex items-center justify-between gap-3 ${
            simMin ? '' : 'border-b border-white/10 pb-3'
          }`}
        >
          <div>
            <h3 className="text-sm font-semibold text-white">防坑参数与局内模拟</h3>
            <p className="mt-0.5 text-xs text-[#94a3b8]">
              自由模拟地图刷新、模式切换与保底阈值
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSimMin((v) => !v)}
            aria-label={simMin ? '展开模拟面板' : '缩小模拟面板'}
            className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-2.5 py-1 text-xs font-semibold text-[#e2e8f0] hover:brightness-110`}
          >
            {simMin ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
            {simMin ? '展开' : '缩小'}
          </button>
        </div>

        {!simMin && (
        <div className="tab-reveal mt-4 space-y-4 text-xs">
          <div>
            <label className="mb-1.5 block text-[#94a3b8]">当前回合模式</label>
            <select
              value={roundMode}
              onChange={(e) => setRoundMode(e.target.value as RoundMode)}
              className={`w-full rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 text-xs text-white outline-none`}
            >
              {ROUND_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                  {(SPECIAL_NO_FRAG_MODES as readonly string[]).includes(m)
                    ? '（覆盖物资模式）'
                    : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMapFragments((v) => v + 1);
                setSawLootThisRound(true);
                setLockNoHop(true);
                setFoundThisRound(true);
              }}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-white hover:brightness-125`}
            >
              +1 血月碎片
            </button>
            <button
              type="button"
              onClick={() => {
                setMapGlasses((v) => v + 1);
                setSawLootThisRound(true);
              }}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-white hover:brightness-125`}
            >
              +1 神秘眼镜
            </button>
            <button
              type="button"
              onClick={() => setMapIdols((v) => v + 1)}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-white hover:brightness-125`}
            >
              +1 Idol
            </button>
            <button
              type="button"
              onClick={() => setMapCursedIdols((v) => v + 1)}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-white hover:brightness-125`}
            >
              +1 Cursed Idol
            </button>
            <button
              type="button"
              onClick={() => {
                setMapChadActive((v) => !v);
                if (!mapChadActive) {
                  setLockNoHop(true);
                  setFoundThisRound(true);
                  notify('模拟 Chad 登场：已锁定换服防跳丢');
                }
              }}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-[#fde047] hover:brightness-125`}
            >
              {mapChadActive ? '移除 Chad' : '召唤 Chad 锁服'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoFragSim(false);
                setMapFragments(0);
                setMapGlasses(0);
                setMapChadActive(false);
                setMapNormalLoot(8);
                setSawLootThisRound(false);
                setFoundThisRound(false);
                setLockNoHop(false);
                setMyFrag(0);
                setGotGlasses(false);
                setEmptyScanStreak(0);
                setRejoinCountdown(config.MinStaySec);
                notify(`已进入无碎片模拟：已暂停自动刷碎片，开启 ${config.MinStaySec}s 重进倒计时`);
              }}
              className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-medium text-[#7dd3fc] hover:brightness-125`}
            >
              模拟无碎片图
            </button>
            <button
              type="button"
              onClick={handleNextRoundReset}
              className={`col-span-2 rounded-lg px-3 py-2 font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
            >
              下一局 (清本局锁保留大厅)
            </button>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-3">
            <div>
              <div className="mb-1 flex justify-between text-[#94a3b8]">
                <span>重进倒数秒数（默认 69s）</span>
                <span className="font-mono tabular-nums text-white">{config.MinStaySec}s</span>
              </div>
              <input
                type="range"
                min={16}
                max={120}
                step={1}
                value={config.MinStaySec}
                onChange={(e) => {
                  const nextSec = Number(e.target.value);
                  setConfig((prev) => ({
                    ...prev,
                    MinStaySec: nextSec,
                  }));
                  setRejoinCountdown(nextSec);
                }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[#94a3b8]">
                <span>大厅 Tartarus 进度</span>
                <span className="font-mono tabular-nums text-white">
                  {serverFrag}/{NEED_FRAG}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                value={serverFrag}
                onChange={(e) => setServerFrag(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[#94a3b8]">
                <span>大厅保底不跳服阈值</span>
                <span className={`font-mono font-semibold tabular-nums ${seasonal.highlightText}`}>
                  {config.LobbyProtectAt}/5
                </span>
              </div>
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
                className="w-full"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between border-t border-white/10 pt-3">
            <span className="text-[#e2e8f0]">地图存在避难所门</span>
            <input
              type="checkbox"
              checked={shelterAvailable}
              onChange={(e) => setShelterAvailable(e.target.checked)}
              className="h-4 w-4"
            />
          </label>
        </div>
        )}
      </aside>

      {/* Bottom Recharts Snowfield Fragment Collection Trend Chart */}
      <section
        className={`rounded-xl border ${seasonal.border} ${seasonal.surfaceBg} p-4 sm:p-6 lg:col-span-12`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-start gap-2.5">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#38bdf8]" />
            <div>
              <h3 className="text-sm font-semibold text-white">雪域碎片收集趋势分析图</h3>
              <p className="mt-0.5 text-xs text-[#94a3b8]">
                通过时间序列折线实时观测大厅累计进度、本局拾取与地图待拾碎片的变化规律
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="text-[#94a3b8]">
              采样点{' '}
              <span className="font-mono font-semibold tabular-nums text-white">
                {fragHistory.length}
              </span>
            </div>
            <div className="text-[#94a3b8]">
              当前大厅{' '}
              <span
                className={`font-mono font-semibold tabular-nums ${
                  serverFrag >= NEED_FRAG ? 'text-[#4ade80]' : 'text-[#38bdf8]'
                }`}
              >
                {serverFrag}/{NEED_FRAG}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setFragHistory([
                  {
                    time: formatTrendTime(new Date()),
                    serverFrag,
                    myFrag,
                    mapFrag: mapFragments,
                  },
                ])
              }
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-2.5 py-1.5 font-medium text-[#e2e8f0] hover:brightness-110`}
            >
              <RotateCcw className="h-3 w-3" />
              清空记录
            </button>
          </div>
        </div>

        <div className="mt-4 h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={fragHistory} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="gradServerFrag" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.42} />
                  <stop offset="65%" stopColor="#38bdf8" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradMyFrag" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4ade80" stopOpacity={0.34} />
                  <stop offset="70%" stopColor="#4ade80" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#4ade80" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="gradMapFrag" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="rgba(255,255,255,0.14)"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, 6]}
                width={28}
                stroke="rgba(255,255,255,0.14)"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: 'rgba(148,163,184,0.35)', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={<FragTrendTooltip />}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px', color: '#cbd5e1', paddingTop: '8px' }}
              />
              <ReferenceLine
                y={NEED_FRAG}
                stroke="#4ade80"
                strokeDasharray="4 4"
                strokeOpacity={0.8}
                label={{
                  value: 'Tartarus 解锁线 (5)',
                  position: 'insideTopRight',
                  fill: '#4ade80',
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="serverFrag"
                name="大厅累计进度"
                stroke="#38bdf8"
                strokeWidth={2.5}
                fill="url(#gradServerFrag)"
                dot={{ r: 3, fill: '#0b1220', stroke: '#38bdf8', strokeWidth: 2 }}
                activeDot={{ r: 5.5, fill: '#38bdf8', stroke: '#e0f2fe', strokeWidth: 2 }}
                animationDuration={320}
              />
              <Area
                type="monotone"
                dataKey="myFrag"
                name="本局已收集"
                stroke="#4ade80"
                strokeWidth={2}
                fill="url(#gradMyFrag)"
                dot={{ r: 2.5, fill: '#0b1220', stroke: '#4ade80', strokeWidth: 1.8 }}
                activeDot={{ r: 5, fill: '#4ade80', stroke: '#dcfce7', strokeWidth: 2 }}
                animationDuration={320}
              />
              <Area
                type="monotone"
                dataKey="mapFrag"
                name="地图待拾碎片"
                stroke="#fbbf24"
                strokeWidth={1.8}
                strokeDasharray="4 3"
                fill="url(#gradMapFrag)"
                dot={false}
                activeDot={{ r: 4.5, fill: '#fbbf24', stroke: '#fef3c7', strokeWidth: 2 }}
                animationDuration={320}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};

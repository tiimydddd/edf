import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Search, Volume2, VolumeX } from 'lucide-react';
import { SeasonalTheme } from '../utils/seasonalTheme';

const DISASTER_LIST: Array<[string, string]> = [
  ['Meteors', 'Meteors'],
  ['Hurricane', 'Hurricane'],
  ['Tornado', 'Tornado'],
  ['Solar Flares', 'SolarFlares'],
  ['Hostile Planes', 'HostilePlanes'],
  ['Volcano', 'Volcano'],
  ['Tsunamis', 'Tsunamis'],
  ['Limnic Eruptions', 'LimnicEruptions'],
  ['Avalanche', 'Avalanche'],
  ['Dust Bowl', 'DustBowl'],
  ['Gamma Rays', 'GammaRays'],
  ['Blizzard', 'Blizzard'],
  ['Krampus', 'Krampus'],
  ['Krampus 2021', 'Krampus2021'],
  ['Nian', 'Nian'],
  ['Jellybean', 'Jellybean'],
  ['Hoshi Attack', 'HoshiAttack'],
  ['Air Strikes', 'AirStrikes'],
  ['Acid Rain', 'AcidRain'],
  ['Toast Attack', 'ToastAttack'],
  ['Ritual Storm', 'RitualStorm'],
  ['Battleship', 'Battleship'],
  ['Chemical Storm', 'ChemicalStorm'],
  ['Typhoon', 'Typhoon'],
  ['Homing Rays', 'HomingRays'],
  ['Comet Shower', 'CometShower'],
  ['Stonenado', 'Stonenado'],
  ['Random', 'Random'],
];

const DANGER_DISASTERS = [
  'Tornado',
  'Tsunami',
  'The End',
  'Meteor',
  'Volcano',
  'Avalanche',
  'Mothership',
  'Flood',
  'Lethal Smog',
  'Wild Card',
  'Berserk',
  'Solar Flare',
  'Dust Bowl',
];

const DUST_BOWL_NAMES = ['Dust Bowl', 'DustBowl', '沙尘暴', 'dust bowl'];

const WORLD_DISASTER_PRESETS = [
  'Unknown',
  'Krampus',
  'Krampus 2021',
  'Blizzard',
  'Dust Bowl',
  'Tornado',
  'Tsunamis',
  'The End',
  'Meteors',
  'Solar Flares',
  'Volcano',
  'Acid Rain',
];

interface Props {
  onNotify: (title: string, text: string) => void;
  seasonal: SeasonalTheme;
}

type TabName = 'Farm' | 'Extra' | 'Tool' | 'Save' | 'Music';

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

export const DisastersWarningPanel: React.FC<Props> = ({ onNotify, seasonal }) => {
  const [activeTab, setActiveTab] = useState<TabName>('Farm');
  const [disasterQuery, setDisasterQuery] = useState('');
  const [consoleMin, setConsoleMin] = useState(false);
  const [simMin, setSimMin] = useState(false);

  // Script settings mirroring DISASTERS WARNING
  const [autoFarm, setAutoFarm] = useState(false);
  const [dangerAuto, setDangerAuto] = useState(false);
  const [rejoinUntilDanger, setRejoinUntilDanger] = useState(false);
  const [rejoinSecondsLeft, setRejoinSecondsLeft] = useState(0);

  const [antiAfk, setAntiAfk] = useState(false);
  const [godMode, setGodMode] = useState(false);
  const [chestEsp, setChestEsp] = useState(false);
  const [cardEsp, setCardEsp] = useState(false);
  const [autoCard, setAutoCard] = useState(false);

  const [spdOn, setSpdOn] = useState(false);
  const [spd, setSpd] = useState(24);
  const [jumpOn, setJumpOn] = useState(false);

  const [pointsText, setPointsText] = useState('10000');
  const [pointsAmount, setPointsAmount] = useState(10000);
  const [lastQueued, setLastQueued] = useState<string | null>(null);

  const [savedPos, setSavedPos] = useState<{ x: number; y: number; z: number } | null>(null);
  const [musicMuted, setMusicMuted] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5);

  // Simulated Roblox Workspace.Values & Map state
  const [currentDisaster, setCurrentDisaster] = useState('Dust Bowl');
  const [dangerAlert, setDangerAlert] = useState(false);
  const [onBlueMoonMall, setOnBlueMoonMall] = useState(true);
  const [flaresFound, setFlaresFound] = useState(true);
  const [shelterFound, setShelterFound] = useState(true);
  const [vip31Mode, setVip31Mode] = useState(true);

  const notify = (msg: string) => onNotify('灾难警告 · VIP', msg);

  const isDustBowl = (name: string) => {
    const low = name.toLowerCase();
    return DUST_BOWL_NAMES.some((v) => low.includes(v.toLowerCase()));
  };

  const isDangerDisaster = (name: string) => {
    const low = name.toLowerCase();
    return DANGER_DISASTERS.some((d) => low.includes(d.toLowerCase()));
  };

  const theEndActive = currentDisaster.toLowerCase().includes('the end');

  const goToShelterDoorOnly = () => {
    if (shelterFound) {
      notify('已到避难所门');
      return true;
    }
    notify('未找到避难所门');
    return false;
  };

  const keyAndEnterShelter = () => {
    if (isDustBowl(currentDisaster)) {
      notify('沙尘暴分支：寻找 Flares...');
      if (flaresFound) {
        notify('已到 Flares');
      } else {
        notify('未找到 Flares');
      }
      goToShelterDoorOnly();
      return;
    }

    notify('1. 拿钥匙...');
    if (onBlueMoonMall) {
      notify('2. Blue Moon Mall → 找卡...');
    } else {
      notify('2. 非商场地图，跳过找卡');
    }
    notify('3. 到门并开门...');
    goToShelterDoorOnly();
  };

  const stateRef = useRef({
    autoFarm,
    dangerAuto,
    autoCard,
    onBlueMoonMall,
    dangerAlert,
    theEndActive,
    currentDisaster,
    keyAndEnterShelter,
    notify,
  });
  stateRef.current = {
    autoFarm,
    dangerAuto,
    autoCard,
    onBlueMoonMall,
    dangerAlert,
    theEndActive,
    currentDisaster,
    keyAndEnterShelter,
    notify,
  };

  useEffect(() => {
    if (!autoFarm) return;
    const id = window.setInterval(() => {
      stateRef.current.notify('Auto Farm 周期触发');
      stateRef.current.keyAndEnterShelter();
    }, 10000);
    return () => window.clearInterval(id);
  }, [autoFarm]);

  useEffect(() => {
    if (!dangerAuto) return;
    const check = () => {
      const s = stateRef.current;
      if (s.dangerAlert || s.theEndActive || isDangerDisaster(s.currentDisaster)) {
        s.keyAndEnterShelter();
      }
    };
    check();
    const id = window.setInterval(check, 12000);
    return () => window.clearInterval(id);
  }, [dangerAuto]);

  useEffect(() => {
    if (!autoCard) return;
    const id = window.setInterval(() => {
      if (stateRef.current.onBlueMoonMall) {
        stateRef.current.notify('Blue Moon Mall → 自动尝试捡卡');
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [autoCard]);

  useEffect(() => {
    if (!rejoinUntilDanger) return;
    if (dangerAlert) {
      setRejoinUntilDanger(false);
      setRejoinSecondsLeft(0);
      notify('Danger Alert 已启动，停止重进');
      return;
    }

    const id = window.setInterval(() => {
      setRejoinSecondsLeft((prev) => {
        if (prev <= 1) {
          stateRef.current.notify('倒数结束，执行重进 PlaceId: 7479931846');
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [rejoinUntilDanger, dangerAlert]);

  const handleToggleRejoin = () => {
    if (!rejoinUntilDanger) {
      if (dangerAlert) {
        notify('Danger Alert 已经是开启状态');
        return;
      }
      setRejoinUntilDanger(true);
      setRejoinSecondsLeft(30);
      notify('危险警报未开，30 秒后重进');
    } else {
      setRejoinUntilDanger(false);
      setRejoinSecondsLeft(0);
      notify('已停止重进倒数');
    }
  };

  const handleQueueDisaster = (displayName: string) => {
    setLastQueued(displayName);
    notify(vip31Mode ? `已排队: ${displayName}` : '排队失败（需 3.1 / VIP服）');
    window.setTimeout(() => {
      setLastQueued((prev) => (prev === displayName ? null : prev));
    }, 800);
  };

  const filteredDisasters = useMemo(() => {
    const q = disasterQuery.trim().toLowerCase();
    if (!q) return DISASTER_LIST;
    return DISASTER_LIST.filter(([name]) => name.toLowerCase().includes(q));
  }, [disasterQuery]);

  let statusLabel = autoFarm ? 'Auto Farm 运行中' : '就绪';
  if (rejoinUntilDanger) {
    statusLabel = `重进倒数 ${rejoinSecondsLeft}s`;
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
            <h2 className="text-lg font-semibold text-white">灾难警告 · VIP</h2>
            <p className="mt-0.5 text-xs text-[#94a3b8]">
              PlaceId 7479931846 · {seasonal.dateLabel} · {seasonal.festivalName}
            </p>
          </div>

          {/* Segmented Tab Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {!consoleMin && (
              <div
                className={`flex flex-wrap items-center gap-1 rounded-lg p-1 ${seasonal.subSurfaceBg}`}
              >
                {(['Farm', 'Extra', 'Tool', 'Save', 'Music'] as TabName[]).map((tab) => {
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
                })}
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

        {/* Live Telemetry Summary Strip (Clean Typographic Grid, No Nested Boxes) */}
        <div className="grid grid-cols-2 gap-4 border-b border-white/10 py-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[#94a3b8]">运行状态</div>
            <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
              {statusLabel}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#94a3b8]">当前灾难</div>
            <div className="mt-1 text-sm font-semibold text-white">
              {currentDisaster}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#94a3b8]">Danger Alert</div>
            <div
              className={`mt-1 text-sm font-semibold ${
                dangerAlert ? 'text-[#f87171]' : 'text-[#cbd5e1]'
              }`}
            >
              {dangerAlert ? '已启动 ⚠' : '未开启'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#94a3b8]">当前地图</div>
            <div
              className={`mt-1 text-sm font-semibold ${
                onBlueMoonMall ? 'text-[#4ade80]' : 'text-[#cbd5e1]'
              }`}
            >
              {onBlueMoonMall ? 'Blue Moon Mall' : '非商场'}
            </div>
          </div>
        </div>

        {/* Active Tab Content */}
        <div key={activeTab} className="tab-reveal pt-5">
          {activeTab === 'Farm' && (
            <div className="space-y-6">
              <div className="divide-y divide-white/10">
                <ToggleControl
                  label="Auto Farm（10秒周期自动进所）"
                  description="自动拿钥匙，商场检测找卡，沙尘暴优先找 Flares"
                  checked={autoFarm}
                  onToggle={() => {
                    const next = !autoFarm;
                    setAutoFarm(next);
                    if (next) {
                      notify('Auto Farm 已启动');
                      keyAndEnterShelter();
                    }
                  }}
                  seasonal={seasonal}
                />
                <ToggleControl
                  label="危险时自动进所"
                  description="监测到 DangerAlert / The End / 高危灾难时自动前往避难所门"
                  checked={dangerAuto}
                  onToggle={() => setDangerAuto((v) => !v)}
                  seasonal={seasonal}
                />
                <ToggleControl
                  label="自动捡卡（仅 Blue Moon Mall）"
                  description="每隔 3 秒检测商场卡店与卡牌触发"
                  checked={autoCard}
                  onToggle={() => setAutoCard((v) => !v)}
                  seasonal={seasonal}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={keyAndEnterShelter}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 ${seasonal.accentBg}`}
                >
                  拿钥匙 → 开门（只到门）
                </button>
                <button
                  type="button"
                  onClick={handleToggleRejoin}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-4 py-2.5 text-xs font-semibold tabular-nums transition ${
                    rejoinUntilDanger
                      ? 'border-[#ef4444]/60 bg-[#7f1d1d]/60 text-white'
                      : `${seasonal.border} ${seasonal.subSurfaceBg} text-[#e2e8f0] hover:brightness-110`
                  }`}
                >
                  {rejoinUntilDanger
                    ? `停止重进倒数 (${rejoinSecondsLeft}s)`
                    : '重进直到危险警报开启 (30s)'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'Extra' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-x-8 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0">
                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="Anti-AFK"
                    description="每 45 秒自动跳跃防止挂机掉线"
                    checked={antiAfk}
                    onToggle={() => setAntiAfk((v) => !v)}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="God / 锁血"
                    description="Heartbeat 实时保持生命值满血"
                    checked={godMode}
                    onToggle={() => setGodMode((v) => !v)}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="Jump 增强"
                    description="启用自定义跳跃高度/力度"
                    checked={jumpOn}
                    onToggle={() => setJumpOn((v) => !v)}
                    seasonal={seasonal}
                  />
                </div>
                <div className="divide-y divide-white/10">
                  <ToggleControl
                    label="宝箱 ESP"
                    description="高亮显示 Chest / Crate / 宝箱"
                    checked={chestEsp}
                    onToggle={() => setChestEsp((v) => !v)}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="卡牌 ESP"
                    description="高亮显示 Wild Card / Cursed Card"
                    checked={cardEsp}
                    onToggle={() => setCardEsp((v) => !v)}
                    seasonal={seasonal}
                  />
                  <ToggleControl
                    label="WalkSpeed 自定义速度"
                    description="覆盖默认移动速度 (16–80)"
                    checked={spdOn}
                    onToggle={() => setSpdOn((v) => !v)}
                    seasonal={seasonal}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div>
                  <div className="text-sm font-medium text-white">移动速度调节</div>
                  <div className="font-mono text-xs tabular-nums text-[#94a3b8]">
                    当前速度: {spd}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSpd((v) => Math.max(16, v - 4))}
                    className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 font-mono text-xs font-semibold text-white hover:brightness-110`}
                  >
                    -4
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpd((v) => Math.min(80, v + 4))}
                    className={`rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 font-mono text-xs font-semibold text-white hover:brightness-110`}
                  >
                    +4
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Tool' && (
            <div className="space-y-6">
              {/* Remote & Points Row */}
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => notify('已拿钥匙')}
                    className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                  >
                    只拿钥匙
                  </button>
                  <button
                    type="button"
                    onClick={() => notify('已拿急救包')}
                    className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                  >
                    拿急救包
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={pointsText}
                    onChange={(e) => setPointsText(e.target.value)}
                    onBlur={() => {
                      const n = Number(pointsText);
                      if (n > 0) {
                        const floored = Math.floor(n);
                        setPointsAmount(floored);
                        setPointsText(String(floored));
                      } else {
                        setPointsText(String(pointsAmount));
                      }
                    }}
                    aria-label="积分数量"
                    className={`w-28 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 font-mono text-xs tabular-nums text-white outline-none`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.floor(Number(pointsText) || pointsAmount || 10000);
                      notify(`已加积分 +${amt}`);
                    }}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
                  >
                    加积分
                  </button>
                </div>
              </div>

              {/* Searchable 4-Column Disaster Grid */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      排队灾难（仅 VIP / 3.1 服务器有效）
                    </h3>
                    <p className="text-xs text-[#94a3b8]">
                      共 {DISASTER_LIST.length} 种预设灾难，点击即可触发排队
                    </p>
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
                    <input
                      type="text"
                      value={disasterQuery}
                      onChange={(e) => setDisasterQuery(e.target.value)}
                      placeholder="筛选灾难..."
                      className={`w-44 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} py-1.5 pr-3 pl-8 text-xs text-white outline-none placeholder:text-[#64748b]`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {filteredDisasters.map(([displayName]) => {
                    const isQueued = lastQueued === displayName;
                    return (
                      <button
                        key={displayName}
                        type="button"
                        onClick={() => handleQueueDisaster(displayName)}
                        className={`truncate rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                          isQueued
                            ? vip31Mode
                              ? `${seasonal.accentBg} border-transparent text-white`
                              : 'border-[#ef4444] bg-[#7f1d1d] text-white'
                            : `${seasonal.border} ${seasonal.subSurfaceBg} text-[#e2e8f0] hover:brightness-125`
                        }`}
                      >
                        {displayName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Save' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs text-[#94a3b8]">已保存坐标 (CFrame)</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                    {savedPos
                      ? `X: ${savedPos.x}  ·  Y: ${savedPos.y}  ·  Z: ${savedPos.z}`
                      : '暂未保存任何坐标'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => notify('Server Hopping (PlaceId: 7479931846)')}
                  className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                >
                  Server Hop（换服）
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const pos = {
                      x: Math.round((Math.random() * 200 - 100) * 10) / 10,
                      y: Math.round((12 + Math.random() * 25) * 10) / 10,
                      z: Math.round((Math.random() * 200 - 100) * 10) / 10,
                    };
                    setSavedPos(pos);
                    notify('位置已保存');
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
                >
                  保存当前位置
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (savedPos) {
                      notify(`已传送到 (${savedPos.x}, ${savedPos.y}, ${savedPos.z})`);
                    } else {
                      notify('没有保存的位置');
                    }
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                >
                  传送到已保存位置
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSavedPos(null);
                    notify('已清除保存位置');
                  }}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-[#94a3b8] hover:text-white"
                >
                  清除位置
                </button>
              </div>
            </div>
          )}

          {activeTab === 'Music' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  {musicMuted ? (
                    <VolumeX className="h-5 w-5 text-[#f87171]" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[#e2e8f0]" />
                  )}
                  <div>
                    <div className="text-sm font-medium text-white">SoundService 主音量</div>
                    <div className="font-mono text-xs tabular-nums text-[#94a3b8]">
                      {musicMuted ? '已静音 (0%)' : `${Math.round(musicVolume * 100)}%`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !musicMuted;
                      setMusicMuted(next);
                      notify(next ? '已静音' : '已取消静音');
                    }}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                      musicMuted
                        ? seasonal.accentBg
                        : `border ${seasonal.border} ${seasonal.subSurfaceBg}`
                    }`}
                  >
                    {musicMuted ? '取消静音' : '静音'}
                  </button>
                  <button
                    type="button"
                    onClick={() => notify('已停止所有正在播放的 Sound')}
                    className={`whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-4 py-2 text-xs font-semibold text-white hover:brightness-110`}
                  >
                    停止全部声音
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs text-[#94a3b8]">调节游戏音量</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                  className="w-full accent-current"
                />
              </div>
            </div>
          )}
        </div>
          </div>
        )}
      </section>

      {/* Right Simulation Parameters Panel */}
      <aside
        className={`rounded-xl border ${seasonal.border} ${seasonal.surfaceBg} p-4 sm:p-6 lg:col-span-4`}
      >
        <div
          className={`flex items-center justify-between gap-3 ${
            simMin ? '' : 'border-b border-white/10 pb-3'
          }`}
        >
          <div>
            <h3 className="text-sm font-semibold text-white">模拟游戏环境</h3>
            <p className="mt-0.5 text-xs text-[#94a3b8]">
              用于测试不同灾难与地图分支逻辑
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
            <label className="mb-1.5 block text-[#94a3b8]">CurrentDisaster</label>
            <select
              value={currentDisaster}
              onChange={(e) => setCurrentDisaster(e.target.value)}
              className={`w-full rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 text-xs text-white outline-none`}
            >
              {WORLD_DISASTER_PRESETS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-white/10">
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#e2e8f0]">DangerAlert（危险警报）</span>
              <input
                type="checkbox"
                checked={dangerAlert}
                onChange={(e) => setDangerAlert(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#e2e8f0]">Blue Moon Mall 地图</span>
              <input
                type="checkbox"
                checked={onBlueMoonMall}
                onChange={(e) => setOnBlueMoonMall(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#e2e8f0]">地图存在 Flares</span>
              <input
                type="checkbox"
                checked={flaresFound}
                onChange={(e) => setFlaresFound(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#e2e8f0]">地图存在 ShelterDoor</span>
              <input
                type="checkbox"
                checked={shelterFound}
                onChange={(e) => setShelterFound(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#e2e8f0]">VIP / 3.1 服务器模式</span>
              <input
                type="checkbox"
                checked={vip31Mode}
                onChange={(e) => setVip31Mode(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
          </div>
        </div>
        )}
      </aside>
    </div>
  );
};

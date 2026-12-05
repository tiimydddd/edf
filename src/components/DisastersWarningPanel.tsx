import React, { useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { UiTheme } from '../types';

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
  theme: UiTheme;
}

type TabName = 'Farm' | 'Extra' | 'Tool' | 'Save' | 'Music';

export const DisastersWarningPanel: React.FC<Props> = ({ onNotify, theme }) => {
  const [activeTab, setActiveTab] = useState<TabName>('Farm');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isClosed, setIsClosed] = useState(false);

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
  const [queueBtnState, setQueueBtnState] = useState<Record<string, 'idle' | 'on'>>({});

  const [savedPos, setSavedPos] = useState<{ x: number; y: number; z: number } | null>(null);
  const [musicMuted, setMusicMuted] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5);

  const [flashBtn, setFlashBtn] = useState<string | null>(null);

  // Simulated Roblox Workspace.Values & Map state
  const [currentDisaster, setCurrentDisaster] = useState('Dust Bowl');
  const [dangerAlert, setDangerAlert] = useState(false);
  const [onBlueMoonMall, setOnBlueMoonMall] = useState(true);
  const [flaresFound, setFlaresFound] = useState(true);
  const [shelterFound, setShelterFound] = useState(true);
  const [vip31Mode, setVip31Mode] = useState(true);

  const notify = (msg: string) => onNotify('灾难警告 VIP', msg);

  const isDustBowl = (name: string) => {
    const low = name.toLowerCase();
    return DUST_BOWL_NAMES.some((v) => low.includes(v.toLowerCase()));
  };

  const isDangerDisaster = (name: string) => {
    const low = name.toLowerCase();
    return DANGER_DISASTERS.some((d) => low.includes(d.toLowerCase()));
  };

  const theEndActive = currentDisaster.toLowerCase().includes('the end');

  const triggerFlash = (id: string) => {
    setFlashBtn(id);
    window.setTimeout(() => {
      setFlashBtn((prev) => (prev === id ? null : prev));
    }, 800);
  };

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
      notify('沙尘暴！寻找 Flares...');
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
      notify('2. 非商场，跳过找卡');
    }
    notify('3. 到门并开门...');
    goToShelterDoorOnly();
  };

  // Refs for interval callbacks so we don't restart timers unnecessarily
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

  // Auto Farm loop (10s)
  useEffect(() => {
    if (!autoFarm) return;
    const id = window.setInterval(() => {
      stateRef.current.notify('★ Auto Farm 周期触发');
      stateRef.current.keyAndEnterShelter();
    }, 10000);
    return () => window.clearInterval(id);
  }, [autoFarm]);

  // Danger Auto loop (12s)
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

  // Auto Card loop (3s when on Blue Moon Mall)
  useEffect(() => {
    if (!autoCard) return;
    const id = window.setInterval(() => {
      if (stateRef.current.onBlueMoonMall) {
        stateRef.current.notify('Blue Moon Mall → 自动尝试捡卡');
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [autoCard]);

  // Rejoin until danger countdown (30s)
  useEffect(() => {
    if (!rejoinUntilDanger) return;
    if (dangerAlert) {
      setRejoinUntilDanger(false);
      setRejoinSecondsLeft(0);
      notify('Danger Alert 已开，停止重进');
      return;
    }

    const id = window.setInterval(() => {
      setRejoinSecondsLeft((prev) => {
        if (prev <= 1) {
          stateRef.current.notify('倒數结束，模拟重进 PlaceId: 7479931846...');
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
        notify('Danger Alert 已经是开的');
        return;
      }
      setRejoinUntilDanger(true);
      setRejoinSecondsLeft(30);
      notify('危险警报未开，30 秒后重进');
    } else {
      setRejoinUntilDanger(false);
      setRejoinSecondsLeft(0);
      notify('已停止重进');
    }
  };

  const handleQueueDisaster = (displayName: string) => {
    setQueueBtnState((prev) => ({ ...prev, [displayName]: vip31Mode ? 'on' : 'idle' }));
    notify(vip31Mode ? `已排队: ${displayName}` : '排队失败（需 3.1 / VIP服）');
    window.setTimeout(() => {
      setQueueBtnState((prev) => ({ ...prev, [displayName]: 'idle' }));
    }, 800);
  };

  let statusText = `Status: ${autoFarm ? '★ Auto Farm ON' : 'Ready'}`;
  if (rejoinUntilDanger) {
    statusText = `Status: 危险警报未开，${rejoinSecondsLeft} 秒后重进`;
  }

  if (isClosed) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#324678]/50 bg-[#10121a] p-8 text-center">
        <p className="mb-3 text-sm text-[#96a0b4]">DisasterWarning_VIP 面板已关闭</p>
        <button
          onClick={() => setIsClosed(false)}
          className="rounded-lg bg-[#3778dc] px-4 py-2 text-xs font-bold text-[#ebf0fa] transition hover:brightness-110"
        >
          重新加载 灾难警告 · VIP
        </button>
      </div>
    );
  }

  const isXmas = theme === 'christmas';

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Main Roblox ScreenGui Replica */}
      <div
        className={`overflow-hidden rounded-[14px] border shadow-2xl transition-all duration-150 select-none ${
          isMinimized ? 'h-[42px] w-[210px]' : 'h-[540px] w-[420px]'
        } ${
          isXmas
            ? 'border-[#d97706]/50 bg-[#101614]'
            : 'border-[#324678]/60 bg-[#10121a]'
        }`}
      >
        {/* TitleBar */}
        <div
          className={`flex h-[42px] items-center justify-between px-4 ${
            isXmas
              ? 'border-b border-[#d97706]/30 bg-gradient-to-r from-[#7f1d1d] via-[#1b3a2b] to-[#16221e]'
              : 'bg-[#161a26]'
          }`}
        >
          <span className="flex items-center gap-1.5 text-[15px] font-bold text-[#ebf0fa]">
            {isXmas && <Snowflake className="h-4 w-4 text-[#93c5fd]" />}
            {isMinimized ? '灾难警告 VIP' : '灾难警告  ·  VIP'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsMinimized((v) => !v)}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#283246] text-base font-bold text-[#ebf0fa] hover:brightness-110"
              title="最小化"
            >
              {isMinimized ? '+' : '–'}
            </button>
            <button
              onClick={() => {
                setAutoFarm(false);
                setDangerAuto(false);
                setRejoinUntilDanger(false);
                setGodMode(false);
                setIsClosed(true);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#be3737] text-sm font-bold text-[#ebf0fa] hover:brightness-110"
              title="关闭"
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        {!isMinimized && (
          <div className="flex h-[498px]">
            {/* Sidebar */}
            <div className="flex w-[108px] shrink-0 flex-col gap-1.5 bg-[#0c0e16] p-1.5 pt-2.5">
              {(['Farm', 'Extra', 'Tool', 'Save', 'Music'] as TabName[]).map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`h-9 w-full rounded-lg px-2.5 text-left text-xs font-bold transition ${
                      active
                        ? isXmas
                          ? 'bg-[#b91c1c] text-[#ebf0fa]'
                          : 'bg-[#3778dc] text-[#ebf0fa]'
                        : 'bg-[#0c0e16] text-[#96a0b4] hover:bg-[#161a26]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Content ScrollingFrame */}
            <div className="flex-1 overflow-y-auto bg-[#121620] p-3.5">
              {activeTab === 'Farm' && (
                <div className="flex flex-col gap-2">
                  <div className="flex min-h-[28px] items-center rounded-lg bg-[#1a1e2c] px-2.5 py-1 text-[13px] font-bold text-[#ebf0fa]">
                    {statusText}
                  </div>
                  <div className="text-xs text-[#ebf0fa]">当前灾难: {currentDisaster}</div>
                  <div
                    className={`text-xs ${
                      dangerAlert ? 'text-[#ff6450]' : 'text-[#96a0b4]'
                    }`}
                  >
                    Danger Alert: {dangerAlert ? '已启动 ⚠' : '未开启'}
                  </div>
                  <div
                    className={`text-xs ${
                      onBlueMoonMall ? 'text-[#32b46e]' : 'text-[#96a0b4]'
                    }`}
                  >
                    地图: {onBlueMoonMall ? 'Blue Moon Mall ✓' : '非商场'}
                  </div>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">自动</div>
                  <button
                    onClick={() => {
                      const next = !autoFarm;
                      setAutoFarm(next);
                      if (next) {
                        notify('★ Auto Farm 启动');
                        keyAndEnterShelter();
                      }
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] transition ${
                      autoFarm ? 'bg-[#5a32b4]' : 'bg-[#262c3e]'
                    }`}
                  >
                    {autoFarm ? '★ Auto Farm ON' : '★ Auto Farm'}
                  </button>

                  <button
                    onClick={() => setDangerAuto((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] transition ${
                      dangerAuto ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    {dangerAuto ? '危险时自动进所 ON' : '危险时自动进所'}
                  </button>

                  <button
                    onClick={handleToggleRejoin}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] transition ${
                      rejoinUntilDanger ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    {rejoinUntilDanger
                      ? `重进倒數 ${rejoinSecondsLeft} 秒（再点停止）`
                      : '重进直到危险警报 ON'}
                  </button>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">手动</div>
                  <button
                    onClick={() => {
                      triggerFlash('getKey');
                      keyAndEnterShelter();
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] transition ${
                      flashBtn === 'getKey' ? 'bg-[#141419]' : 'bg-[#262c3e]'
                    }`}
                  >
                    拿钥匙 → 开门（只到门）
                  </button>
                  <button
                    onClick={() => setAutoCard((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] transition ${
                      autoCard ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    {autoCard ? '自动捡卡 ON' : '自动捡卡（仅商场）'}
                  </button>
                </div>
              )}

              {activeTab === 'Extra' && (
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-bold text-[#96a0b4]">基础</div>
                  <button
                    onClick={() => setAntiAfk((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      antiAfk ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    Anti-AFK
                  </button>
                  <button
                    onClick={() => setGodMode((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      godMode ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    God / 锁血
                  </button>
                  <button
                    onClick={() => setChestEsp((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      chestEsp ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    宝箱 ESP
                  </button>
                  <button
                    onClick={() => setCardEsp((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      cardEsp ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    卡牌 ESP
                  </button>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">移动</div>
                  <button
                    onClick={() => setSpdOn((v) => !v)}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      spdOn ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    WalkSpeed
                  </button>
                  <div className="text-xs text-[#96a0b4]">Speed: {spd}</div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setSpd((v) => Math.max(16, v - 4))}
                      className="h-[30px] rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                    >
                      -4
                    </button>
                    <button
                      onClick={() => setSpd((v) => Math.min(80, v + 4))}
                      className="h-[30px] rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                    >
                      +4
                    </button>
                  </div>
                  <button
                    onClick={() => setJumpOn((v) => !v)}
                    className={`mt-1 h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      jumpOn ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    Jump
                  </button>
                </div>
              )}

              {activeTab === 'Tool' && (
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-bold text-[#96a0b4]">Remote</div>
                  <button
                    onClick={() => {
                      triggerFlash('keyOnly');
                      notify('已拿钥匙');
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      flashBtn === 'keyOnly' ? 'bg-[#141419]' : 'bg-[#262c3e]'
                    }`}
                  >
                    只拿钥匙
                  </button>
                  <button
                    onClick={() => {
                      triggerFlash('firstAid');
                      notify('已拿急救包');
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      flashBtn === 'firstAid' ? 'bg-[#141419]' : 'bg-[#262c3e]'
                    }`}
                  >
                    拿急救包
                  </button>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">积分</div>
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
                    placeholder="输入积分数量"
                    className="h-8 w-full rounded-lg bg-[#1a1e2c] px-2.5 text-sm text-[#ebf0fa] outline-none placeholder:text-[#96a0b4]"
                  />
                  <button
                    onClick={() => {
                      triggerFlash('points');
                      const amt = Math.floor(Number(pointsText) || pointsAmount || 10000);
                      notify(`已加积分 +${amt}`);
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      flashBtn === 'points' ? 'bg-[#141419]' : 'bg-[#262c3e]'
                    }`}
                  >
                    加积分
                  </button>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">
                    排队灾难（仅VIP / 3.1才有用）
                  </div>
                  <div className="text-xs font-bold text-[#ffa050]">⚠ 排队功能仅 3.1 有效</div>
                  <div className="flex flex-col gap-1">
                    {DISASTER_LIST.map(([displayName]) => {
                      const st = queueBtnState[displayName] || 'idle';
                      return (
                        <button
                          key={displayName}
                          onClick={() => handleQueueDisaster(displayName)}
                          className={`h-7 w-full rounded-md text-xs text-[#ebf0fa] transition ${
                            st === 'on'
                              ? vip31Mode
                                ? 'bg-[#3778dc]'
                                : 'bg-[#be3737]'
                              : 'bg-[#262c3e] hover:brightness-110'
                          }`}
                        >
                          {displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'Save' && (
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-bold text-[#96a0b4]">位置保存</div>
                  <button
                    onClick={() => {
                      const pos = {
                        x: Math.round((Math.random() * 200 - 100) * 10) / 10,
                        y: Math.round((12 + Math.random() * 25) * 10) / 10,
                        z: Math.round((Math.random() * 200 - 100) * 10) / 10,
                      };
                      setSavedPos(pos);
                      notify('位置已保存');
                    }}
                    className="h-[34px] w-full rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                  >
                    保存当前位置
                  </button>
                  <button
                    onClick={() => {
                      if (savedPos) {
                        notify(`已传送到保存位置 (${savedPos.x}, ${savedPos.y}, ${savedPos.z})`);
                      } else {
                        notify('没有保存的位置');
                      }
                    }}
                    className="h-[34px] w-full rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                  >
                    传送到已保存位置
                  </button>
                  <button
                    onClick={() => {
                      setSavedPos(null);
                      notify('已清除保存位置');
                    }}
                    className="h-[34px] w-full rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                  >
                    清除已保存位置
                  </button>
                  <div
                    className={`mt-1 flex h-9 items-center rounded-lg bg-[#1a1e2c] px-2.5 text-[13px] ${
                      savedPos ? 'text-[#32b46e]' : 'text-[#96a0b4]'
                    }`}
                  >
                    {savedPos
                      ? `位置: 已保存 (${savedPos.x}, ${savedPos.y}, ${savedPos.z})`
                      : '位置: 未保存'}
                  </div>

                  <div className="mt-2 text-xs font-bold text-[#96a0b4]">其他</div>
                  <button
                    onClick={() => notify('Server Hopping... (PlaceId: 7479931846)')}
                    className="h-[34px] w-full rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                  >
                    Server Hop（换服）
                  </button>
                </div>
              )}

              {activeTab === 'Music' && (
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-bold text-[#96a0b4]">游戏音乐</div>
                  <button
                    onClick={() => {
                      const next = !musicMuted;
                      setMusicMuted(next);
                      notify(next ? '已静音' : '已取消静音');
                    }}
                    className={`h-[34px] w-full rounded-lg text-[13px] font-bold text-[#ebf0fa] ${
                      musicMuted ? 'bg-[#3778dc]' : 'bg-[#262c3e]'
                    }`}
                  >
                    {musicMuted ? '取消静音' : '静音 / 取消静音'}
                  </button>
                  <button
                    onClick={() => notify('已停止 4 个声音')}
                    className="h-[34px] w-full rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                  >
                    停止全部声音
                  </button>
                  <div className="mt-1 text-xs text-[#96a0b4]">
                    音量: {Math.floor(musicVolume * 100)}%
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setMusicVolume((v) => Math.max(0, Math.round((v - 0.1) * 10) / 10))}
                      className="h-8 rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                    >
                      音量 -
                    </button>
                    <button
                      onClick={() => setMusicVolume((v) => Math.min(1, Math.round((v + 0.1) * 10) / 10))}
                      className="h-8 rounded-lg bg-[#262c3e] text-[13px] font-bold text-[#ebf0fa] hover:brightness-110"
                    >
                      音量 +
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#96a0b4]">
                    静音会关闭 SoundService 主音量
                    <br />
                    停止全部声音会 Stop 所有正在播放的 Sound
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Simulated Workspace / Game State Controls */}
      <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#121620] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#ebf0fa]">模拟环境参数 (Workspace.Values)</h3>
          <span className="text-[11px] text-[#96a0b4]">PlaceId: 7479931846</span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-[#96a0b4]">CurrentDisaster</label>
            <select
              value={currentDisaster}
              onChange={(e) => setCurrentDisaster(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1a1e2c] px-2.5 py-2 text-xs text-[#ebf0fa] outline-none"
            >
              {WORLD_DISASTER_PRESETS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1a1e2c] px-3 py-2">
            <span className="text-[#ebf0fa]">DangerAlert (危险警报)</span>
            <input
              type="checkbox"
              checked={dangerAlert}
              onChange={(e) => setDangerAlert(e.target.checked)}
              className="accent-[#3778dc]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1a1e2c] px-3 py-2">
            <span className="text-[#ebf0fa]">Blue Moon Mall (商场地图)</span>
            <input
              type="checkbox"
              checked={onBlueMoonMall}
              onChange={(e) => setOnBlueMoonMall(e.target.checked)}
              className="accent-[#32b46e]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1a1e2c] px-3 py-2">
            <span className="text-[#ebf0fa]">地图存在 Flares (沙尘暴分支)</span>
            <input
              type="checkbox"
              checked={flaresFound}
              onChange={(e) => setFlaresFound(e.target.checked)}
              className="accent-[#ffa050]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1a1e2c] px-3 py-2">
            <span className="text-[#ebf0fa]">地图存在 ShelterDoor (避难所门)</span>
            <input
              type="checkbox"
              checked={shelterFound}
              onChange={(e) => setShelterFound(e.target.checked)}
              className="accent-[#3778dc]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-[#1a1e2c] px-3 py-2">
            <span className="text-[#ebf0fa]">VIP / 3.1 服务器 (排队功能可用)</span>
            <input
              type="checkbox"
              checked={vip31Mode}
              onChange={(e) => setVip31Mode(e.target.checked)}
              className="accent-[#3778dc]"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

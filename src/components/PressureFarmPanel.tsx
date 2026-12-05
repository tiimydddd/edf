import React, { useMemo, useState } from 'react';
import { Gift } from 'lucide-react';
import { UiTheme } from '../types';

const BASE_MODIFIERS = ['NightLightOff', 'DoorStuck', 'SquiddlePlus', 'Sitcom', 'NoodleLegs'];

interface Props {
  onNotify: (title: string, text: string) => void;
  theme: UiTheme;
}

export const PressureFarmPanel: React.FC<Props> = ({ onNotify, theme }) => {
  const [modifiers, setModifiers] = useState<string[]>(BASE_MODIFIERS);
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(BASE_MODIFIERS.map((m) => [m, true])),
  );
  const [repeatText, setRepeatText] = useState('2000');
  const [customMod, setCustomMod] = useState('');
  const [status, setStatus] = useState<{ text: string; color: string }>({
    text: '',
    color: 'rgb(180, 180, 190)',
  });
  const [isClosed, setIsClosed] = useState(false);
  const [lastPayload, setLastPayload] = useState<{
    LobbyAccess: string;
    LobbySize: number;
    Gamemode: string;
    totalModifiers: number;
    sample: string[];
  } | null>(null);

  const selectedList = useMemo(
    () => modifiers.filter((m) => selected[m]),
    [modifiers, selected],
  );

  const repeatNum = Number(repeatText) || 0;
  const totalCount = selectedList.length * (repeatNum > 0 ? Math.floor(repeatNum) : 0);

  const handleCreateLobby = () => {
    const parsed = Number(repeatText);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setStatus({ text: '请输入有效的重复次数', color: 'rgb(255, 100, 100)' });
      return;
    }
    if (selectedList.length === 0) {
      setStatus({ text: '请至少勾选一个修改器', color: 'rgb(255, 100, 100)' });
      return;
    }

    const cleanRepeat = Math.floor(parsed);
    const total = selectedList.length * cleanRepeat;

    setStatus({ text: '正在发送大量修改器请求...', color: 'rgb(255, 200, 80)' });

    const sample: string[] = [];
    for (let i = 0; i < Math.min(cleanRepeat, 2); i += 1) {
      for (const mod of selectedList) {
        sample.push(mod);
      }
    }

    window.setTimeout(() => {
      setLastPayload({
        LobbyAccess: 'Friends',
        LobbySize: 1,
        Gamemode: 'Modifiers',
        totalModifiers: total,
        sample,
      });
      setStatus({
        text: `已发送！总修改器: ${total}`,
        color: 'rgb(80, 255, 120)',
      });
      onNotify('Pressure 刷钱UI', `CreateLobby:InvokeServer 已生成 ${total} 个修改器`);
    }, 180);
  };

  const handleAddModifier = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customMod.trim();
    if (!trimmed) return;
    if (!modifiers.includes(trimmed)) {
      setModifiers((prev) => [...prev, trimmed]);
    }
    setSelected((prev) => ({ ...prev, [trimmed]: true }));
    setCustomMod('');
  };

  if (isClosed) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#46465f] bg-[#14141a] p-8 text-center">
        <p className="mb-3 text-sm text-[#c8c8d2]">PressureFarmUI 面板已关闭</p>
        <button
          onClick={() => setIsClosed(false)}
          className="rounded-lg bg-[#328cff] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
        >
          重新加载 Pressure 大量修改器刷钱
        </button>
      </div>
    );
  }

  const isXmas = theme === 'christmas';

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Main Roblox ScreenGui Replica (440x560) */}
      <div
        className={`flex h-[560px] w-full max-w-[440px] flex-col overflow-hidden rounded-[12px] border-[1.5px] shadow-2xl select-none ${
          isXmas
            ? 'border-[#d97706]/50 bg-[#141716]'
            : 'border-[#46465f] bg-[#14141a]'
        }`}
      >
        {/* TitleBar */}
        <div
          className={`flex h-12 shrink-0 items-center justify-between rounded-t-[12px] px-4 ${
            isXmas
              ? 'border-b border-[#d97706]/30 bg-gradient-to-r from-[#7f1d1d] via-[#1b3a2b] to-[#202030]'
              : 'bg-[#202030]'
          }`}
        >
          <span className="flex items-center gap-2 text-[18px] font-bold text-white">
            {isXmas && <Gift className="h-5 w-5 text-[#fbbf24]" />}
            Pressure 大量修改器刷钱
          </span>
          <button
            onClick={() => setIsClosed(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#b42828] text-lg font-bold text-white hover:brightness-110"
            title="关闭"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-1 flex-col p-[15px]">
          {/* Modifier ScrollingFrame */}
          <div className="h-[280px] overflow-y-auto rounded-lg bg-[#1e1e28] p-2">
            <div className="flex flex-col gap-1.5">
              {modifiers.map((modName) => {
                const isOn = Boolean(selected[modName]);
                return (
                  <div
                    key={modName}
                    className="flex h-9 shrink-0 items-center gap-2.5 rounded-md bg-[#2d2d3c] px-1.5"
                  >
                    <button
                      onClick={() =>
                        setSelected((prev) => ({ ...prev, [modName]: !prev[modName] }))
                      }
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-base font-bold text-white transition ${
                        isOn ? 'bg-[#32aa50]' : 'bg-[#464655]'
                      }`}
                    >
                      {isOn ? '✓' : ''}
                    </button>
                    <span className="text-[15px] text-[#e6e6f0]">{modName}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Repeat Count */}
          <div className="mt-3 flex items-center gap-3">
            <span className="text-sm text-[#c8c8d2]">每个修改器重复次数：</span>
            <input
              type="number"
              value={repeatText}
              onChange={(e) => setRepeatText(e.target.value)}
              className="h-8 w-[110px] rounded-md bg-[#282837] px-2.5 text-base text-white outline-none"
            />
          </div>

          {/* Total Label */}
          <div className="mt-3 text-base font-bold text-[#64d2ff]">
            预计总修改器数量: {totalCount}
          </div>

          {/* Status Label */}
          <div className="mt-2 min-h-[20px] text-[13px]" style={{ color: status.color }}>
            {status.text}
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateLobby}
            className="mt-auto h-[52px] w-full rounded-lg bg-[#328cff] text-[18px] font-bold text-white transition hover:brightness-110 active:scale-[0.99]"
          >
            创建大量修改器房间 (刷钱)
          </button>
        </div>
      </div>

      {/* Config & Payload Inspector */}
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-white/10 bg-[#14141a] p-4">
        <div>
          <h3 className="mb-2 text-sm font-bold text-white">添加自定义修改器</h3>
          <form onSubmit={handleAddModifier} className="flex gap-2">
            <input
              type="text"
              value={customMod}
              onChange={(e) => setCustomMod(e.target.value)}
              placeholder="例如: LightsOut"
              className="flex-1 rounded-lg border border-white/10 bg-[#1e1e28] px-3 py-1.5 text-xs text-white outline-none placeholder:text-[#828296]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#328cff] px-3 py-1.5 text-xs font-bold text-white hover:brightness-110"
            >
              添加
            </button>
          </form>
        </div>

        <div className="border-t border-white/10 pt-3">
          <h4 className="mb-2 text-xs font-bold text-[#64d2ff]">
            CreateLobby:InvokeServer 负载预览
          </h4>
          {lastPayload ? (
            <pre className="overflow-x-auto rounded-lg bg-[#0d0d12] p-3 text-[11px] leading-relaxed text-[#c8c8d2]">
              {JSON.stringify(
                {
                  LobbyAccess: lastPayload.LobbyAccess,
                  LobbySize: lastPayload.LobbySize,
                  Gamemode: lastPayload.Gamemode,
                  Modifiers: [
                    ...lastPayload.sample,
                    `... (${lastPayload.totalModifiers} items total)`,
                  ],
                },
                null,
                2,
              )}
            </pre>
          ) : (
            <p className="text-xs text-[#828296]">
              点击“创建大量修改器房间 (刷钱)”后将在此显示生成的 RemoteFunction 参数。
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

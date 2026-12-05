import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, Terminal } from 'lucide-react';
import sources from '../data/sources.json';
import { TAU_UPGRADED_LUA } from '../data/tauUpgradedScript';
import { DISASTERS_UPGRADED_LUA } from '../data/disastersUpgradedScript';
import { ScriptId } from '../types';
import { SeasonalTheme } from '../utils/seasonalTheme';

interface Props {
  activeScript: ScriptId;
  seasonal: SeasonalTheme;
}

export const SourceViewer: React.FC<Props> = ({ activeScript, seasonal }) => {
  const [copied, setCopied] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [variant, setVariant] = useState<'upgraded' | 'original'>('upgraded');

  const isUpgraded = variant === 'upgraded';

  const code =
    activeScript === 'tau'
      ? isUpgraded
        ? TAU_UPGRADED_LUA
        : sources.tau
      : isUpgraded
      ? DISASTERS_UPGRADED_LUA
      : sources.disastersWarning;

  const meta =
    activeScript === 'tau'
      ? isUpgraded
        ? {
            filename: 'tau_mini_seasonal_v2.lua',
            downloadName: 'tau_mini_seasonal_v2.lua',
          }
        : {
            filename: 'tau.txt',
            downloadName: 'tau_mini_plus.lua',
          }
      : isUpgraded
      ? {
          filename: 'disasters_warning_v2.lua',
          downloadName: 'disasters_warning_v2.lua',
        }
      : {
          filename: 'DISASTERS WARNING',
          downloadName: 'DISASTERS_WARNING.lua',
        };

  const localLoaderCmd = `loadstring(readfile("${meta.downloadName}"))()`;
  const lines = code.split('\n').length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleCopyLoader = async () => {
    try {
      await navigator.clipboard.writeText(localLoaderCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.downloadName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className={`overflow-hidden rounded-xl border ${seasonal.border} ${seasonal.surfaceBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-white">{meta.filename}</span>
              <span aria-hidden="true" className="text-[#64748b]">·</span>
              <span className="font-mono tabular-nums text-[#94a3b8]">{lines} lines</span>
            </div>

            <div className={`flex items-center gap-1 rounded-lg p-1 ${seasonal.subSurfaceBg}`}>
              <button
                type="button"
                onClick={() => setVariant('upgraded')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition ${
                  isUpgraded ? `${seasonal.accentBg} text-white` : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                翻新随日期版 (含 Tween)
              </button>
              <button
                type="button"
                onClick={() => setVariant('original')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition ${
                  !isUpgraded ? `${seasonal.accentBg} text-white` : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                原始源码
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3 py-2 text-xs font-semibold text-[#e2e8f0] hover:brightness-110`}
            >
              <Terminal className="h-3.5 w-3.5" />
              加载教程
              {showGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border ${seasonal.border} ${seasonal.subSurfaceBg} px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110`}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#4ade80]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? '已复制' : '复制源码'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 ${seasonal.accentBg}`}
            >
              <Download className="h-3.5 w-3.5" />
              下载 .lua
            </button>
          </div>
        </div>

        {/* Roblox Executor Loading Guide */}
        {showGuide && (
          <div className={`tab-reveal border-b border-white/10 ${seasonal.subSurfaceBg} px-4 py-4 sm:px-6`}>
            <h3 className="text-xs font-semibold text-white">
              如何在 Roblox Executor（注入器）中加载运行
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 text-xs leading-relaxed text-[#cbd5e1] md:grid-cols-3">
              <div>
                <div className="font-semibold text-white">方法 1 · 直接粘贴执行（推荐）</div>
                <p className="mt-1 text-[#94a3b8]">
                  点上方「复制源码」→ 打开游戏并注入 Executor（手机端如 Delta / Codex / Arceus X；电脑端如 Solara / Wave / Swift）→ 粘贴到编辑框点 <span className="text-white">Execute</span> 即可。
                </p>
              </div>
              <div>
                <div className="font-semibold text-white">方法 2 · 放入 Workspace / AutoExec</div>
                <p className="mt-1 text-[#94a3b8]">
                  点「下载 .lua」保存到注入器的 <span className="font-mono text-[#e2e8f0]">autoexec</span>（进服自动运行）或 <span className="font-mono text-[#e2e8f0]">workspace</span> 文件夹，在脚本框执行下方命令：
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-white/10 bg-black/30 px-2.5 py-1.5">
                  <code className="truncate font-mono text-[11px] text-[#7dd3fc]">
                    {localLoaderCmd}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyLoader}
                    className="shrink-0 font-medium text-white hover:underline"
                  >
                    {copiedCmd ? '已复制' : '复制'}
                  </button>
                </div>
              </div>
              <div>
                <div className="font-semibold text-white">方法 3 · 换服后自动重载</div>
                <p className="mt-1 text-[#94a3b8]">
                  若在 <span className="font-mono text-[#e2e8f0]">tau</span> 中开启了自动换服，可将下载的 <span className="font-mono text-[#e2e8f0]">.lua</span> 上传到 GitHub Gist / Pastebin Raw，并把 Raw 链接填进第 38 行 <span className="font-mono text-[#e2e8f0]">ReloadUrl</span>，换服会自动重载。
                </p>
              </div>
            </div>
          </div>
        )}

        <pre className="max-h-[600px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[#cbd5e1] sm:p-6">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

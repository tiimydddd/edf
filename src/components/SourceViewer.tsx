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
  const [copiedHub, setCopiedHub] = useState(false);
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
            filename: 'src/data/tauUpgradedScript.lua',
            downloadName: 'tauUpgradedScript.lua',
            rawPath: 'src/data/tauUpgradedScript.lua',
          }
        : {
            filename: 'tau.txt',
            downloadName: 'tau_mini_plus.lua',
            rawPath: 'tau.txt',
          }
      : isUpgraded
      ? {
          filename: 'src/data/disastersUpgradedScript.lua',
          downloadName: 'disastersUpgradedScript.lua',
          rawPath: 'src/data/disastersUpgradedScript.lua',
        }
      : {
          filename: 'DISASTERS WARNING',
          downloadName: 'DISASTERS_WARNING.lua',
          rawPath: 'DISASTERS%20WARNING',
        };

  const remoteLoaderCmd = `loadstring(game:HttpGet("https://raw.githubusercontent.com/tiimydddd/edf/main/${meta.rawPath}"))()`;
  const hubLoaderCmd = `loadstring(game:HttpGet("https://raw.githubusercontent.com/tiimydddd/edf/main/loader.lua"))()`;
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
      await navigator.clipboard.writeText(remoteLoaderCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleCopyHub = async () => {
    try {
      await navigator.clipboard.writeText(hubLoaderCmd);
      setCopiedHub(true);
      window.setTimeout(() => setCopiedHub(false), 1500);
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
                <div className="font-semibold text-white">方法 1 · 直接执行 GitHub Raw（你的指定命令）</div>
                <p className="mt-1 text-[#94a3b8]">
                  已把纯 Lua 源码放到仓库对应路径，推送到 <span className="font-mono text-[#e2e8f0]">tiimydddd/edf (main)</span> 并设为 Public 后即可直接 Execute：
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-white/10 bg-black/30 px-2.5 py-1.5">
                  <code className="truncate font-mono text-[11px] text-[#7dd3fc]">
                    {remoteLoaderCmd}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyLoader}
                    className="shrink-0 font-medium text-white hover:underline"
                  >
                    {copiedCmd ? '已复制' : '复制命令'}
                  </button>
                </div>
              </div>
              <div>
                <div className="font-semibold text-white">方法 2 · 更好的全能 Hub Loader（自动识别+去缓存）</div>
                <p className="mt-1 text-[#94a3b8]">
                  仓库根目录已附带 <span className="font-mono text-[#e2e8f0]">loader.lua</span>，自动按 PlaceId 启动对应脚本并绕过 GitHub Raw 5 分钟缓存，且换服会自动续跑：
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-white/10 bg-black/30 px-2.5 py-1.5">
                  <code className="truncate font-mono text-[11px] text-[#86efac]">
                    {hubLoaderCmd}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHub}
                    className="shrink-0 font-medium text-white hover:underline"
                  >
                    {copiedHub ? '已复制' : '复制入口'}
                  </button>
                </div>
              </div>
              <div>
                <div className="font-semibold text-white">方法 3 · 直接粘贴源码 / autoexec</div>
                <p className="mt-1 text-[#94a3b8]">
                  无需上传 GitHub 也能立刻用：点「<span className="text-white">复制源码</span>」粘贴进注入器点 Execute；或点「<span className="text-white">下载 .lua</span>」放进注入器的 <span className="font-mono text-[#e2e8f0]">autoexec</span> 文件夹自动加载。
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

import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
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
    <div className={`overflow-hidden rounded-xl border ${seasonal.border} ${seasonal.surfaceBg}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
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
              翻新随日期版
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

        <div className="flex items-center gap-2">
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

      <pre className="max-h-[600px] overflow-auto p-6 font-mono text-xs leading-relaxed text-[#cbd5e1]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

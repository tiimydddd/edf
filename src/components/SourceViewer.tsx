import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import sources from '../data/sources.json';
import { TAU_UPGRADED_LUA } from '../data/tauUpgradedScript';
import { ScriptId } from '../types';

interface Props {
  activeScript: ScriptId;
}

const META: Record<ScriptId, { filename: string; downloadName: string; lines: number }> = {
  disasters: {
    filename: 'DISASTERS WARNING',
    downloadName: 'DISASTERS_WARNING.lua',
    lines: 1234,
  },
  pressure: {
    filename: 'Prsueeure',
    downloadName: 'Pressure_Modifiers.lua',
    lines: 339,
  },
  tau: {
    filename: 'tau.txt',
    downloadName: 'tau_mini_plus.lua',
    lines: 1145,
  },
};

export const SourceViewer: React.FC<Props> = ({ activeScript }) => {
  const [copied, setCopied] = useState(false);
  const [tauVariant, setTauVariant] = useState<'upgraded' | 'original'>('upgraded');

  const isTauUpgraded = activeScript === 'tau' && tauVariant === 'upgraded';

  const codeMap: Record<ScriptId, string> = {
    disasters: sources.disastersWarning,
    pressure: sources.prsueeure,
    tau: isTauUpgraded ? TAU_UPGRADED_LUA : sources.tau,
  };

  const code = codeMap[activeScript];
  const meta = isTauUpgraded
    ? {
        filename: 'tau_mini_xmas_v2.lua',
        downloadName: 'tau_mini_xmas_v2.lua',
        lines: TAU_UPGRADED_LUA.split('\n').length,
      }
    : META[activeScript];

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
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0e1119]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#141824] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-[#ebf0fa]">{meta.filename}</span>
          <span className="text-[#96a0b4]">({meta.lines} lines · Luau)</span>

          {activeScript === 'tau' && (
            <div className="ml-2 flex items-center rounded-md bg-[#1f2637] p-0.5">
              <button
                onClick={() => setTauVariant('upgraded')}
                className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                  tauVariant === 'upgraded'
                    ? 'bg-[#15803d] text-white'
                    : 'text-[#96a0b4] hover:text-white'
                }`}
              >
                🎄 圣诞防坑增强版
              </button>
              <button
                onClick={() => setTauVariant('original')}
                className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                  tauVariant === 'original'
                    ? 'bg-[#3778dc] text-white'
                    : 'text-[#96a0b4] hover:text-white'
                }`}
              >
                原始 tau.txt
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg bg-[#262c3e] px-3 py-1.5 text-xs font-medium text-[#ebf0fa] hover:bg-[#323a52]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#32b46e]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? '已复制' : '复制源码'}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-[#3778dc] px-3 py-1.5 text-xs font-medium text-white hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            下载 .lua
          </button>
        </div>
      </div>
      <pre className="max-h-[560px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[#cfd6e6]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

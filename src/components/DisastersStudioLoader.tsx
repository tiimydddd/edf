import React, { useEffect, useState } from 'react';
import { SeasonalTheme } from '../utils/seasonalTheme';

interface Props {
  seasonal: SeasonalTheme;
  onComplete: () => void;
}

const LOAD_STEPS = [
  { pct: 32, text: '正在初始化 Disasters Studio 环境...' },
  { pct: 72, text: '正在装载防坑模块与物理引擎...' },
  { pct: 100, text: 'Disasters Studio 加载完成！' },
];

export const DisastersStudioLoader: React.FC<Props> = ({ seasonal, onComplete }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStepIdx(1), 360);
    const t2 = window.setTimeout(() => setStepIdx(2), 780);
    const t3 = window.setTimeout(() => setClosing(true), 1180);
    const t4 = window.setTimeout(() => onComplete(), 1440);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onComplete]);

  const current = LOAD_STEPS[stepIdx] ?? LOAD_STEPS[0];

  return (
    <div className="flex min-h-[65vh] items-center justify-center px-4">
      <div
        className={`w-full max-w-sm rounded-xl border ${seasonal.border} ${seasonal.surfaceBg} p-6 shadow-2xl transition-all duration-300 ease-out ${
          closing ? 'scale-95 opacity-0' : 'tab-reveal scale-100 opacity-100'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-white">
            Disasters Studio
          </h2>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#cbd5e1]">
            {current.pct}%
          </span>
        </div>

        <p className={`mt-1 text-xs font-medium ${seasonal.highlightText}`}>
          {seasonal.dateLabel} · {seasonal.festivalName}
        </p>

        <div className={`mt-4 h-2 w-full overflow-hidden rounded-full ${seasonal.subSurfaceBg}`}>
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${seasonal.accentBg}`}
            style={{ width: `${current.pct}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#94a3b8]">
          <span>{current.text}</span>
        </div>
      </div>
    </div>
  );
};

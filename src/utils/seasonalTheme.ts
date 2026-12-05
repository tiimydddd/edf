export type SeasonalId =
  | 'christmas'
  | 'newyear'
  | 'valentine'
  | 'spring'
  | 'summer'
  | 'halloween'
  | 'autumn'
  | 'winter';

export interface SeasonalTheme {
  id: SeasonalId;
  dateLabel: string;
  festivalName: string;
  particleChar: string | null;
  pageBg: string;
  surfaceBg: string;
  subSurfaceBg: string;
  border: string;
  accentBg: string;
  accentText: string;
  accentRing: string;
  switchOnBg: string;
  highlightText: string;
}

export function resolveSeasonalTheme(date: Date): SeasonalTheme {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dateLabel = `${month}月${day}日`;

  // 12月：圣诞雪夜季（24~26日高亮圣诞节）
  if (month === 12) {
    const festivalName =
      day >= 24 && day <= 26 ? '圣诞节' : day === 31 ? '跨年夜' : '圣诞冬季';
    return {
      id: 'christmas',
      dateLabel,
      festivalName,
      particleChar: '❄',
      pageBg: 'bg-[#0b1110]',
      surfaceBg: 'bg-[#111917]',
      subSurfaceBg: 'bg-[#17221f]',
      border: 'border-[#2b3f39]',
      accentBg: 'bg-[#b91c1c]',
      accentText: 'text-[#fca5a5]',
      accentRing: 'focus-visible:ring-[#f59e0b]',
      switchOnBg: 'bg-[#16a34a]',
      highlightText: 'text-[#fbbf24]',
    };
  }

  // 1月1日~3日 或 1月20日~2月20日：元旦 / 新春红金
  if ((month === 1 && (day <= 3 || day >= 20)) || (month === 2 && day <= 20 && day !== 14)) {
    const festivalName = month === 1 && day <= 3 ? '元旦新年' : '新春佳节';
    return {
      id: 'newyear',
      dateLabel,
      festivalName,
      particleChar: '✦',
      pageBg: 'bg-[#130b0c]',
      surfaceBg: 'bg-[#1b1113]',
      subSurfaceBg: 'bg-[#241619]',
      border: 'border-[#45262a]',
      accentBg: 'bg-[#dc2626]',
      accentText: 'text-[#fca5a5]',
      accentRing: 'focus-visible:ring-[#f59e0b]',
      switchOnBg: 'bg-[#d97706]',
      highlightText: 'text-[#fbbf24]',
    };
  }

  // 2月14日：情人节
  if (month === 2 && day === 14) {
    return {
      id: 'valentine',
      dateLabel,
      festivalName: '情人节',
      particleChar: '✿',
      pageBg: 'bg-[#130c12]',
      surfaceBg: 'bg-[#1b121a]',
      subSurfaceBg: 'bg-[#241822]',
      border: 'border-[#43293e]',
      accentBg: 'bg-[#be185d]',
      accentText: 'text-[#f9a8d4]',
      accentRing: 'focus-visible:ring-[#f472b6]',
      switchOnBg: 'bg-[#db2777]',
      highlightText: 'text-[#f9a8d4]',
    };
  }

  // 10月24日~11月2日：万圣节
  if ((month === 10 && day >= 24) || (month === 11 && day <= 2)) {
    return {
      id: 'halloween',
      dateLabel,
      festivalName: '万圣夜',
      particleChar: '✦',
      pageBg: 'bg-[#120e0b]',
      surfaceBg: 'bg-[#1a1410]',
      subSurfaceBg: 'bg-[#231b15]',
      border: 'border-[#443124]',
      accentBg: 'bg-[#ea580c]',
      accentText: 'text-[#fdba74]',
      accentRing: 'focus-visible:ring-[#fb923c]',
      switchOnBg: 'bg-[#ea580c]',
      highlightText: 'text-[#fb923c]',
    };
  }

  // 3月~5月：春季
  if (month >= 3 && month <= 5) {
    const festivalName =
      month === 4 && day >= 4 && day <= 6
        ? '清明踏青'
        : month === 5 && day <= 5
        ? '五一假日'
        : '春季';
    return {
      id: 'spring',
      dateLabel,
      festivalName,
      particleChar: '❀',
      pageBg: 'bg-[#0b1210]',
      surfaceBg: 'bg-[#111b18]',
      subSurfaceBg: 'bg-[#172420]',
      border: 'border-[#273d36]',
      accentBg: 'bg-[#059669]',
      accentText: 'text-[#6ee7b7]',
      accentRing: 'focus-visible:ring-[#34d399]',
      switchOnBg: 'bg-[#10b981]',
      highlightText: 'text-[#6ee7b7]',
    };
  }

  // 6月~8月：盛夏晴空
  if (month >= 6 && month <= 8) {
    const festivalName = month === 6 && day === 1 ? '六一儿童节' : '盛夏';
    return {
      id: 'summer',
      dateLabel,
      festivalName,
      particleChar: null,
      pageBg: 'bg-[#0b1017]',
      surfaceBg: 'bg-[#111822]',
      subSurfaceBg: 'bg-[#17202e]',
      border: 'border-[#26354a]',
      accentBg: 'bg-[#0284c7]',
      accentText: 'text-[#7dd3fc]',
      accentRing: 'focus-visible:ring-[#38bdf8]',
      switchOnBg: 'bg-[#0ea5e9]',
      highlightText: 'text-[#7dd3fc]',
    };
  }

  // 9月~11月：金秋
  if (month >= 9 && month <= 11) {
    const festivalName =
      month === 10 && day <= 7 ? '国庆假期' : month === 9 && day >= 15 ? '金秋九月' : '秋季';
    return {
      id: 'autumn',
      dateLabel,
      festivalName,
      particleChar: null,
      pageBg: 'bg-[#110f0c]',
      surfaceBg: 'bg-[#181511]',
      subSurfaceBg: 'bg-[#211d17]',
      border: 'border-[#3a3227]',
      accentBg: 'bg-[#d97706]',
      accentText: 'text-[#fcd34d]',
      accentRing: 'focus-visible:ring-[#f59e0b]',
      switchOnBg: 'bg-[#d97706]',
      highlightText: 'text-[#fcd34d]',
    };
  }

  // 1月~2月常规冬季
  return {
    id: 'winter',
    dateLabel,
    festivalName: '冬季',
    particleChar: '❄',
    pageBg: 'bg-[#0b1016]',
    surfaceBg: 'bg-[#111821]',
    subSurfaceBg: 'bg-[#18212d]',
    border: 'border-[#293647]',
    accentBg: 'bg-[#2563eb]',
    accentText: 'text-[#93c5fd]',
    accentRing: 'focus-visible:ring-[#60a5fa]',
    switchOnBg: 'bg-[#2563eb]',
    highlightText: 'text-[#93c5fd]',
  };
}

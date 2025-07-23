// 범례 아이템 타입
interface LegendItem {
  color: string;
  label: string;
  isDashed?: boolean;
}

// 범례 아이템 컴포넌트
function LegendItem({ color, label, isDashed = false }: LegendItem) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-gray-600 text-xs">
      <span className={`relative h-3 w-3 rounded-sm opacity-70 ${color}`}>
        {isDashed && (
          <span className="absolute inset-0 rounded-sm border border-gray-600 border-dashed" />
        )}
      </span>
      <span>{label}</span>
    </div>
  );
}

// 미니맵 범례 컴포넌트
export function MinimapLegend() {
  const legendItems: LegendItem[] = [
    { color: 'bg-blue-600', label: '디자인 시스템' },
    { color: 'bg-red-400', label: '일반 요소' },
    { color: 'bg-gray-300', label: '프레임', isDashed: true },
  ];

  return (
    <div className="mt-3 flex flex-wrap justify-center gap-3">
      {legendItems.map((item) => (
        <LegendItem
          key={item.label}
          color={item.color}
          label={item.label}
          isDashed={item.isDashed}
        />
      ))}
    </div>
  );
}

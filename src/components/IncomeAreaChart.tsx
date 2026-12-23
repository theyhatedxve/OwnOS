import { Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import type { IncomeMonthPoint } from '../logic/dashboard/dashboardOverview';

export type IncomeAreaChartProps = {
  data: IncomeMonthPoint[];
  currencyCode: string;
  strokeColor: string;
  gridColor: string;
  labelColor: string;
};

function formatCompactMoney(minor: number, currencyCode: string): string {
  const major = minor / 100;
  if (major >= 1_000_000) return `${currencyCode} ${(major / 1_000_000).toFixed(1)}M`;
  if (major >= 1_000) return `${currencyCode} ${Math.round(major / 1_000)}K`;
  return `${currencyCode} ${Math.round(major)}`;
}

export function IncomeAreaChart({
  data,
  currencyCode,
  strokeColor,
  gridColor,
  labelColor,
}: IncomeAreaChartProps) {
  const width = 260;
  const height = 84;
  const padTop = 10;
  const padBottom = 8;
  const usableHeight = height - padTop - padBottom;

  const maxMinor = Math.max(
    100_00,
    ...data.map((point) => point.amountMinor)
  );

  const coords = data.map((point, index) => {
    const x =
      data.length > 1 ? (index / (data.length - 1)) * width : width / 2;
    const ratio = point.amountMinor / maxMinor;
    const y = padTop + usableHeight - ratio * usableHeight;
    return { x, y };
  });

  let linePath = '';
  coords.forEach((pt, idx) => {
    if (idx === 0) {
      linePath = `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    } else {
      const prev = coords[idx - 1];
      const cx = ((prev.x + pt.x) / 2).toFixed(1);
      linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    }
  });

  const last = coords[coords.length - 1] ?? { x: width, y: height - padBottom };
  const first = coords[0] ?? { x: 0, y: height - padBottom };
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${first.x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`;

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Svg
            width="100%"
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                <Stop offset="100%" stopColor={strokeColor} stopOpacity={0.02} />
              </LinearGradient>
            </Defs>

            {[0, 1].map((frac) => {
              const y = padTop + usableHeight * frac;
              return (
                <Line
                  key={frac}
                  x1={0}
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth={1}
                  strokeDasharray={frac === 0 ? '4 4' : undefined}
                />
              );
            })}

            <Path d={areaPath} fill="url(#incomeGrad)" />
            <Path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <Circle
              cx={last.x}
              cy={last.y}
              r={4}
              fill={strokeColor}
              stroke="#111318"
              strokeWidth={2}
            />
          </Svg>
        </View>

        <View
          style={{
            justifyContent: 'space-between',
            paddingVertical: 4,
            minWidth: 50,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              color: labelColor,
              fontVariant: ['tabular-nums'],
              textAlign: 'right',
            }}
            numberOfLines={1}
          >
            {formatCompactMoney(maxMinor, currencyCode)}
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: labelColor,
              fontVariant: ['tabular-nums'],
              textAlign: 'right',
            }}
            numberOfLines={1}
          >
            {formatCompactMoney(0, currencyCode)}
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingRight: 58,
        }}
      >
        {data.map((point, idx) => (
          <Text
            key={point.key}
            style={{
              fontSize: 10,
              color: idx === data.length - 1 ? '#F8F7F4' : labelColor,
              fontWeight: idx === data.length - 1 ? '700' : '500',
            }}
          >
            {point.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

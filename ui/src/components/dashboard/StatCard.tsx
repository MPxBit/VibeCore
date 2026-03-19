import clsx from 'clsx';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { useMemo } from 'react';

interface StatCardProps {
  label: string;
  value: number;
  color: 'red' | 'orange';
  sparklineData?: number[];
}

const colorConfig = {
  red: {
    bg: 'bg-accent-red/10',
    border: 'border-accent-red/20',
    text: 'text-accent-red',
    chart: '#ef4444',
    gradient: 'redGradient'
  },
  orange: {
    bg: 'bg-accent-orange/10',
    border: 'border-accent-orange/20',
    text: 'text-accent-orange',
    chart: '#f97316',
    gradient: 'orangeGradient'
  }
};

export default function StatCard({ label, value, color, sparklineData = [] }: StatCardProps) {
  const config = colorConfig[color];

  // Calculate trend from sparkline data
  const trend = useMemo(() => {
    if (sparklineData.length < 2) return null;

    const recent = sparklineData.slice(-5);
    const older = sparklineData.slice(-10, -5);

    if (older.length === 0) return null;

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

    if (olderAvg === 0) return recentAvg > 0 ? 100 : 0;

    return Math.round(((recentAvg - olderAvg) / olderAvg) * 100);
  }, [sparklineData]);

  // Format chart data
  const chartData = useMemo(() =>
    sparklineData.map((value, index) => ({ value, index })),
    [sparklineData]
  );

  return (
    <div
      className={clsx(
        'p-4 rounded-lg border relative overflow-hidden',
        config.bg,
        config.border
      )}
    >
      {/* Trend badge - top right */}
      {trend !== null && trend !== 0 && (
        <div className={clsx(
          'absolute top-3 right-3 flex items-center text-xs font-semibold',
          trend > 0 ? 'text-accent-orange' : 'text-accent-red'
        )}>
          <span className="mr-0.5">{trend > 0 ? '▲' : '▼'}</span>
          <span>{Math.abs(trend)}%</span>
        </div>
      )}

      {/* Large Value */}
      <div className={clsx('text-4xl font-bold tracking-tight', config.text)}>
        {value}
      </div>

      {/* Sparkline Chart */}
      {chartData.length > 1 && (
        <div className="h-10 -mx-1 my-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={config.gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={config.chart} stopOpacity={0.5} />
                  <stop offset="95%" stopColor={config.chart} stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={config.chart}
                strokeWidth={2}
                fill={`url(#${config.gradient})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Label */}
      <div className={clsx('text-sm font-medium', config.text)}>
        {label}
      </div>
    </div>
  );
}

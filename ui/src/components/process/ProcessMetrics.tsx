import { formatUptime } from '../../utils/time';
import clsx from 'clsx';

interface ProcessMetricsProps {
  cpuUsage: number;
  memoryUsageMB: number;
  startTime: string | null;
  peakCpu?: number;
  peakMemoryMB?: number;
}

export default function ProcessMetrics({
  cpuUsage,
  memoryUsageMB,
  startTime,
  peakCpu,
  peakMemoryMB
}: ProcessMetricsProps) {
  const uptime = startTime ? formatUptime(new Date(startTime)) : null;

  // Determine CPU color based on usage (red/orange palette)
  const cpuColor = cpuUsage > 50
    ? 'bg-accent-red'
    : 'bg-accent-orange';

  return (
    <div className="flex items-center gap-4 text-xs">
      {/* CPU with mini progress bar */}
      <div className="flex items-center gap-2">
        <div className="w-12 h-1.5 bg-light-bg-secondary dark:bg-dark-bg-secondary rounded-full overflow-hidden">
          <div
            className={clsx('h-full rounded-full transition-all', cpuColor)}
            style={{ width: `${Math.min(100, cpuUsage)}%` }}
          />
        </div>
        <div className="flex flex-col items-end min-w-[48px]">
          <span className="text-light-text-secondary dark:text-dark-text-secondary leading-tight">
            {cpuUsage.toFixed(1)}%
          </span>
          {peakCpu !== undefined && peakCpu > 0 && (
            <span className="text-light-text-muted dark:text-dark-text-muted leading-tight text-[10px]">
              peak {peakCpu.toFixed(1)}%
            </span>
          )}
        </div>
        <span className="text-light-text-muted dark:text-dark-text-muted">CPU</span>
      </div>

      {/* Memory */}
      <div className="text-light-text-muted dark:text-dark-text-muted">
        <div className="flex flex-col items-end min-w-[48px]">
          <span className="text-light-text-secondary dark:text-dark-text-secondary leading-tight">
            {memoryUsageMB} MB
          </span>
          {peakMemoryMB !== undefined && peakMemoryMB > 0 && (
            <span className="text-light-text-muted dark:text-dark-text-muted leading-tight text-[10px]">
              peak {peakMemoryMB} MB
            </span>
          )}
        </div>
      </div>

      {/* Uptime */}
      {uptime && (
        <div className="text-light-text-muted dark:text-dark-text-muted">
          <span className="text-light-text-secondary dark:text-dark-text-secondary">{uptime}</span>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import CPUChart from './CPUChart';
import MemoryChart from './MemoryChart';
import PortsChart from './PortsChart';
import { useApp } from '../../context/AppContext';

interface MetricPoint {
  time: string;
  value: number;
}

interface MetricsData {
  cpu: MetricPoint[];
  memory: MetricPoint[];
  ports: MetricPoint[];
}

export default function MetricsDashboard() {
  const { state } = useApp();
  const [metricsHistory, setMetricsHistory] = useState<MetricsData>({
    cpu: [],
    memory: [],
    ports: []
  });

  // Update metrics history when data changes
  useEffect(() => {
    const now = new Date().toLocaleTimeString();

    // Calculate totals
    const totalCpu = state.watchedProcesses.reduce((sum, p) => sum + p.cpuUsage, 0);
    const totalMemory = state.watchedProcesses.reduce((sum, p) => sum + p.memoryUsageMB, 0);
    const totalPorts = state.watchedPortCount;

    setMetricsHistory((prev) => {
      // Keep last 20 data points
      const maxPoints = 20;

      return {
        cpu: [...prev.cpu, { time: now, value: totalCpu }].slice(-maxPoints),
        memory: [...prev.memory, { time: now, value: totalMemory }].slice(-maxPoints),
        ports: [...prev.ports, { time: now, value: totalPorts }].slice(-maxPoints)
      };
    });
  }, [state.watchedProcesses, state.watchedPortCount]);

  return (
    <div className="card p-3">
      <h2 className="text-base font-semibold text-light-text-primary dark:text-dark-text-primary mb-3">
        <span className="text-accent-red">System Metrics</span>
      </h2>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg p-3">
          <h3 className="text-xs font-medium text-light-text-muted dark:text-dark-text-muted mb-2 uppercase tracking-wide">
            CPU Usage (Watched)
          </h3>
          <CPUChart data={metricsHistory.cpu} />
        </div>

        <div className="bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg p-3">
          <h3 className="text-xs font-medium text-light-text-muted dark:text-dark-text-muted mb-2 uppercase tracking-wide">
            Memory Usage (MB)
          </h3>
          <MemoryChart data={metricsHistory.memory} />
        </div>

        <div className="bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg p-3">
          <h3 className="text-xs font-medium text-light-text-muted dark:text-dark-text-muted mb-2 uppercase tracking-wide">
            Active Ports
          </h3>
          <PortsChart data={metricsHistory.ports} />
        </div>
      </div>
    </div>
  );
}

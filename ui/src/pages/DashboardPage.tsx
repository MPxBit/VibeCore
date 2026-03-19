import { useApp } from '../context/AppContext';
import StatCard from '../components/dashboard/StatCard';
import SearchBar from '../components/dashboard/SearchBar';
import ProcessList from '../components/process/ProcessList';
import RegisteredProjects from '../components/registry/RegisteredProjects';
import MetricsDashboard from '../components/charts/MetricsDashboard';

export default function DashboardPage() {
  const { state, dispatch, refreshData } = useApp();

  const handleSearchChange = (text: string) => {
    dispatch({ type: 'SET_SEARCH_TEXT', payload: text });
  };

  const handleAutoRefreshToggle = () => {
    dispatch({ type: 'SET_AUTO_REFRESH', payload: !state.isAutoRefreshEnabled });
  };

  // Filter processes based on search
  const filterProcesses = (processes: typeof state.watchedProcesses) => {
    if (!state.searchText) return processes;

    const search = state.searchText.toLowerCase();
    return processes.filter(
      (p) =>
        p.processName.toLowerCase().includes(search) ||
        p.displayName.toLowerCase().includes(search) ||
        p.pid.toString().includes(search) ||
        p.ports.some(
          (port) =>
            port.localPort.toString().includes(search) ||
            port.localAddress.includes(search)
        )
    );
  };

  const filteredWatched = filterProcesses(state.watchedProcesses);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Watched Ports"
          value={state.watchedPortCount}
          color="red"
          sparklineData={state.metricsHistory.watchedPorts}
        />
        <StatCard
          label="Total Ports"
          value={state.totalPortCount}
          color="orange"
          sparklineData={state.metricsHistory.totalPorts}
        />
        <StatCard
          label="Conflicts"
          value={state.conflictCount}
          color="red"
          sparklineData={state.metricsHistory.conflicts}
        />
        <StatCard
          label="Reserved"
          value={state.reservedCount}
          color="orange"
          sparklineData={state.metricsHistory.reserved}
        />
      </div>

      {/* Controls */}
      <SearchBar
        searchText={state.searchText}
        onSearchChange={handleSearchChange}
        isAutoRefreshEnabled={state.isAutoRefreshEnabled}
        onAutoRefreshToggle={handleAutoRefreshToggle}
        onRefresh={refreshData}
        lastUpdateTime={state.lastUpdateTime}
        isLoading={state.isLoading}
      />

      {/* Process List */}
      <div className="card p-3">
        <h2 className="text-base font-semibold mb-3 text-light-text-primary dark:text-dark-text-primary">
          <span className="text-accent-red">Active Processes</span>
          <span className="ml-2 text-sm font-normal text-light-text-muted dark:text-dark-text-muted">
            ({filteredWatched.length})
          </span>
        </h2>

        {filteredWatched.length > 0 ? (
          <ProcessList processes={filteredWatched} />
        ) : (
          <div className="text-center py-6 text-light-text-muted dark:text-dark-text-muted text-sm">
            {state.isLoading ? (
              'Loading...'
            ) : state.searchText ? (
              'No processes match your search'
            ) : (
              'No watched processes running'
            )}
          </div>
        )}
      </div>

      {/* Metrics Dashboard */}
      <MetricsDashboard />

      {/* Registered Projects */}
      <RegisteredProjects />
    </div>
  );
}

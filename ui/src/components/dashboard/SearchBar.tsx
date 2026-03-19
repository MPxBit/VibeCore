import { formatDistanceToNow } from '../../utils/time';
import Toggle from '../common/Toggle';

interface SearchBarProps {
  searchText: string;
  onSearchChange: (text: string) => void;
  isAutoRefreshEnabled: boolean;
  onAutoRefreshToggle: () => void;
  onRefresh: () => void;
  lastUpdateTime: Date | null;
  isLoading: boolean;
}

export default function SearchBar({
  searchText,
  onSearchChange,
  isAutoRefreshEnabled,
  onAutoRefreshToggle,
  onRefresh,
  lastUpdateTime,
  isLoading
}: SearchBarProps) {
  return (
    <div className="card p-3">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-light-text-muted dark:text-dark-text-muted"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search ports, processes, PIDs..."
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            className="input pl-10"
          />
        </div>

        {/* Auto-refresh toggle */}
        <div className="flex items-center gap-2">
          <Toggle
            enabled={isAutoRefreshEnabled}
            onChange={onAutoRefreshToggle}
            label="Auto-refresh"
          />
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="btn btn-ghost"
        >
          <svg
            className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </button>

        {/* Last update */}
        {lastUpdateTime && (
          <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
            Updated {formatDistanceToNow(lastUpdateTime)}
          </span>
        )}
      </div>
    </div>
  );
}

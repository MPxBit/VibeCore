import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import ProcessList from '../components/process/ProcessList';

export default function OtherProcessesPage() {
  const { state } = useApp();
  const [searchText, setSearchText] = useState('');

  // Filter processes
  const filtered = state.otherProcesses.filter((p) => {
    if (!searchText) return true;
    const search = searchText.toLowerCase();
    return (
      p.processName.toLowerCase().includes(search) ||
      p.displayName.toLowerCase().includes(search) ||
      p.pid.toString().includes(search)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/"
          className="p-2 rounded-md hover:bg-light-surface-hover dark:hover:bg-dark-surface-hover transition-colors text-light-text-primary dark:text-dark-text-primary"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Other Processes
          </h1>
          <p className="text-sm text-light-text-muted dark:text-dark-text-muted">
            Processes not on your watchlist
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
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
              placeholder="Search processes..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="input pl-10"
            />
          </div>
          <span className="badge badge-orange">
            {filtered.length} processes
          </span>
        </div>
      </div>

      {/* Process List */}
      <div className="card p-4">
        {filtered.length > 0 ? (
          <ProcessList processes={filtered} />
        ) : (
          <div className="text-center py-8 text-light-text-muted dark:text-dark-text-muted">
            {searchText ? 'No processes match your search' : 'No other processes with open ports'}
          </div>
        )}
      </div>
    </div>
  );
}

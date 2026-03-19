import { useState } from 'react';
import clsx from 'clsx';
import type { ProcessGroup } from '../../types';
import { useApp } from '../../context/AppContext';
import PortGroupItem from './PortGroupItem';
import ConfirmDialog from '../common/ConfirmDialog';

interface ProcessItemProps {
  process: ProcessGroup;
}

export default function ProcessItem({ process }: ProcessItemProps) {
  const { state, dispatch, killProcess } = useApp();
  const [showKillConfirm, setShowKillConfirm] = useState(false);
  const [isKilling, setIsKilling] = useState(false);

  // Find registration for this process's port to use as fallback path
  const primaryPort = process.ports[0]?.localPort;
  const registration = primaryPort
    ? Object.values(state.registrations).find(r => r.port === primaryPort)
    : null;

  // Get project path: prefer registration path, then working directory
  const projectPath = registration?.path || process.workingDirectory || '';

  const handleToggleExpand = () => {
    dispatch({ type: 'TOGGLE_PROCESS_EXPANDED', payload: process.pid });
  };

  const handleKill = async () => {
    setIsKilling(true);
    const success = await killProcess(process.pid);
    setIsKilling(false);
    setShowKillConfirm(false);

    if (!success) {
      console.error('Failed to kill process');
    }
  };

  const handleOpenFileLocation = async () => {
    if (!projectPath) return;

    try {
      // Open the project directory (registration path or working directory)
      await window.vibecore.invoke('open_file_location', { path: projectPath });
    } catch (e) {
      console.error('Failed to open file location:', e);
    }
  };

  const handleOpenTerminal = async () => {
    if (!projectPath) return;

    try {
      await window.vibecore.invoke('open_terminal', { workingDir: projectPath });
    } catch (e) {
      console.error('Failed to open terminal:', e);
    }
  };

  const hasProjectPath = !!projectPath;

  return (
    <>
      <div className="bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center gap-3 p-3 cursor-pointer hover:bg-light-surface-hover dark:hover:bg-dark-surface-hover transition-colors"
          onClick={handleToggleExpand}
        >
          {/* Expand icon */}
          <svg
            className={clsx(
              'w-4 h-4 text-light-text-muted dark:text-dark-text-muted transition-transform',
              process.isExpanded && 'rotate-90'
            )}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>

          {/* Process info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-light-text-primary dark:text-dark-text-primary truncate">
                {process.displayName}
              </span>
              <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
                PID {process.pid}
              </span>
            </div>
            <div className="text-xs text-light-text-muted dark:text-dark-text-muted truncate">
              {process.processName}
            </div>
          </div>

          {/* Primary port badge */}
          {primaryPort && (
            <span className="badge badge-red font-mono">
              :{primaryPort}
            </span>
          )}

          {/* Actions */}
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={handleOpenFileLocation}
              disabled={!hasProjectPath}
              className={clsx(
                "p-1.5 rounded transition-colors",
                hasProjectPath
                  ? "hover:bg-light-border dark:hover:bg-dark-border"
                  : "opacity-30 cursor-not-allowed"
              )}
              title={hasProjectPath ? "Open project folder" : "No path available"}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            </button>
            <button
              onClick={handleOpenTerminal}
              disabled={!hasProjectPath}
              className={clsx(
                "p-1.5 rounded transition-colors",
                hasProjectPath
                  ? "hover:bg-light-border dark:hover:bg-dark-border"
                  : "opacity-30 cursor-not-allowed"
              )}
              title={hasProjectPath ? "Open terminal" : "No path available"}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={() => setShowKillConfirm(true)}
              className="p-1.5 rounded hover:bg-accent-red/20 text-accent-red transition-colors"
              title="Kill process"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Expanded content */}
        {process.isExpanded && (
          <div className="border-t border-light-border dark:border-dark-border px-3 py-2 space-y-1">
            {process.groupedPorts.map((group) => (
              <PortGroupItem
                key={`${group.localPort}-${group.protocol}`}
                portGroup={group}
              />
            ))}
          </div>
        )}
      </div>

      {/* Kill confirmation */}
      <ConfirmDialog
        isOpen={showKillConfirm}
        onClose={() => setShowKillConfirm(false)}
        onConfirm={handleKill}
        title="Kill Process"
        message={`Are you sure you want to kill "${process.displayName}" (PID ${process.pid})?`}
        confirmLabel={isKilling ? 'Killing...' : 'Kill Process'}
        variant="danger"
      />
    </>
  );
}

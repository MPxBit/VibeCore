import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import RegisterDialog from './RegisterDialog';
import type { PortRegistration } from '../../types';
import clsx from 'clsx';

export default function RegisteredProjects() {
  const { state, unregisterPort } = useApp();
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);

  const registrations = Object.values(state.registrations);

  // Find matching process for activity level
  const getActivityLevel = (reg: PortRegistration): number => {
    if (!reg.pid) return 0;
    const process = state.watchedProcesses.find(p => p.pid === reg.pid);
    if (!process) return 0;
    // Normalize CPU usage to 0-100 scale for progress bar
    return Math.min(100, Math.max(0, process.cpuUsage * 10));
  };

  return (
    <>
      <div className="card p-3">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-light-text-primary dark:text-dark-text-primary">
            <span className="text-accent-red">Projects</span>
            <span className="ml-2 text-sm font-normal text-light-text-muted dark:text-dark-text-muted">
              ({registrations.length})
            </span>
          </h2>
          <button
            onClick={() => setShowRegisterDialog(true)}
            className="btn btn-primary"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Register Port
          </button>
        </div>

        {registrations.length > 0 ? (
          <div className="space-y-2">
            {registrations.map((reg) => (
              <RegistrationRow
                key={reg.projectName}
                registration={reg}
                activityLevel={getActivityLevel(reg)}
                onUnregister={() => unregisterPort(reg.projectName)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-light-text-muted dark:text-dark-text-muted text-sm">
            No registered projects. Register a port to get started.
          </div>
        )}
      </div>

      <RegisterDialog
        isOpen={showRegisterDialog}
        onClose={() => setShowRegisterDialog(false)}
      />
    </>
  );
}

interface RegistrationRowProps {
  registration: PortRegistration;
  activityLevel: number;
  onUnregister: () => void;
}

function RegistrationRow({ registration, activityLevel, onUnregister }: RegistrationRowProps) {
  const isActive = !!registration.pid;
  const isIdle = isActive && activityLevel < 5;

  const statusColor = isActive
    ? isIdle
      ? 'bg-accent-orange'
      : 'bg-accent-red'
    : 'bg-dark-text-muted';

  const statusLabel = isActive ? (isIdle ? 'Idle' : 'Active') : 'Offline';

  return (
    <div className="flex items-center gap-4 px-3 py-2.5 bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg hover:bg-light-surface-hover dark:hover:bg-dark-surface-hover transition-colors group">
      {/* Status dot */}
      <div className={clsx('w-2.5 h-2.5 rounded-full flex-shrink-0', statusColor)} />

      {/* Project Name */}
      <div className="min-w-[120px]">
        <div className="font-medium text-light-text-primary dark:text-dark-text-primary">
          {registration.projectName}
        </div>
      </div>

      {/* Port */}
      <span className="badge badge-red font-mono">:{registration.port}</span>

      {/* Tool */}
      <span className="badge badge-orange">{registration.tool}</span>

      {/* Activity Bar */}
      <div className="flex-1 flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-dark-bg-primary rounded-full overflow-hidden max-w-[120px]">
          <div
            className={clsx(
              'h-full rounded-full transition-all duration-500',
              isActive
                ? activityLevel > 50
                  ? 'bg-accent-red'
                  : 'bg-accent-orange'
                : 'bg-transparent'
            )}
            style={{ width: `${isActive ? Math.max(8, activityLevel) : 0}%` }}
          />
        </div>
        <span className="text-xs text-light-text-muted dark:text-dark-text-muted w-12">
          {statusLabel}
        </span>
      </div>

      {/* Delete button */}
      <button
        onClick={onUnregister}
        className="p-1.5 rounded hover:bg-accent-red/20 text-light-text-muted dark:text-dark-text-muted hover:text-accent-red transition-colors opacity-0 group-hover:opacity-100"
        title="Unregister"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}

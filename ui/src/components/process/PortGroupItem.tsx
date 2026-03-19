import { useState } from 'react';
import clsx from 'clsx';
import type { PortGroup, PortStatus } from '../../types';

interface PortGroupItemProps {
  portGroup: PortGroup;
}

export default function PortGroupItem({ portGroup }: PortGroupItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasMultipleBindings = portGroup.bindings.length > 1;

  const getStatusColor = (status: PortStatus) => {
    switch (status) {
      case 'active':
        return 'badge-orange';
      case 'conflict':
        return 'badge-red';
      case 'reserved':
        return 'badge-red';
      default:
        return 'bg-light-text-muted/20 dark:bg-dark-text-muted/20 text-light-text-muted dark:text-dark-text-muted';
    }
  };

  const primaryBinding = portGroup.bindings[0];

  return (
    <div className="bg-light-bg-secondary dark:bg-dark-bg-secondary rounded px-3 py-2">
      <div
        className={clsx(
          'flex items-center gap-3',
          hasMultipleBindings && 'cursor-pointer'
        )}
        onClick={() => hasMultipleBindings && setIsExpanded(!isExpanded)}
      >
        {/* Expand icon for multiple bindings */}
        {hasMultipleBindings && (
          <svg
            className={clsx(
              'w-3 h-3 text-light-text-muted dark:text-dark-text-muted transition-transform',
              isExpanded && 'rotate-90'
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
        )}

        {/* Port number */}
        <span className="font-mono text-sm text-light-text-primary dark:text-dark-text-primary">
          :{portGroup.localPort}
        </span>

        {/* Protocol */}
        <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
          {portGroup.protocol}
        </span>

        {/* State */}
        <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
          {portGroup.primaryState}
        </span>

        {/* Primary address */}
        <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary flex-1">
          {primaryBinding.localAddress}
        </span>

        {/* Status badge */}
        <span className={clsx('badge', getStatusColor(primaryBinding.status))}>
          {primaryBinding.status}
        </span>

        {/* Binding count */}
        {hasMultipleBindings && (
          <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
            +{portGroup.bindings.length - 1} more
          </span>
        )}
      </div>

      {/* Expanded bindings */}
      {isExpanded && hasMultipleBindings && (
        <div className="mt-2 pl-6 space-y-1">
          {portGroup.bindings.slice(1).map((binding, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 text-xs text-light-text-muted dark:text-dark-text-muted"
            >
              <span className="text-light-text-secondary dark:text-dark-text-secondary">
                {binding.localAddress}
              </span>
              <span>{binding.state}</span>
              <span className={clsx('badge', getStatusColor(binding.status))}>
                {binding.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import clsx from 'clsx';

interface ToggleProps {
  enabled: boolean;
  onChange: () => void;
  label?: string;
}

export default function Toggle({ enabled, onChange, label }: ToggleProps) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onChange}
        className={clsx(
          'relative w-10 h-5 rounded-full transition-colors',
          enabled ? 'bg-accent-red' : 'bg-light-border dark:bg-dark-border'
        )}
      >
        <span
          className={clsx(
            'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform',
            enabled && 'translate-x-5'
          )}
        />
      </button>
      {label && (
        <span className="text-sm text-light-text-secondary dark:text-dark-text-secondary">{label}</span>
      )}
    </label>
  );
}

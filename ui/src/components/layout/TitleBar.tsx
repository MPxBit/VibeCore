import { useState, useEffect } from 'react';

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    // Check initial maximized state
    window.vibecore?.window.isMaximized().then(setIsMaximized);
  }, []);

  const handleMinimize = () => {
    window.vibecore?.window.minimize();
  };

  const handleMaximize = async () => {
    await window.vibecore?.window.maximize();
    const maximized = await window.vibecore?.window.isMaximized();
    setIsMaximized(maximized ?? false);
  };

  const handleClose = () => {
    window.vibecore?.window.close();
  };

  return (
    <div className="h-8 flex items-center justify-between bg-light-bg-secondary dark:bg-dark-bg-secondary border-b border-light-border dark:border-dark-border drag-region select-none text-light-text-primary dark:text-dark-text-primary">
      {/* App title */}
      <div className="flex items-center gap-2 px-4">
        <span className="text-accent-red font-semibold text-sm">VibeCore</span>
      </div>

      {/* Window controls */}
      <div className="flex no-drag">
        <button
          onClick={handleMinimize}
          className="w-12 h-8 flex items-center justify-center hover:bg-light-surface-hover dark:hover:bg-dark-surface-hover transition-colors"
          aria-label="Minimize"
        >
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
            <rect y="5" width="12" height="2" />
          </svg>
        </button>
        <button
          onClick={handleMaximize}
          className="w-12 h-8 flex items-center justify-center hover:bg-light-surface-hover dark:hover:bg-dark-surface-hover transition-colors"
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? (
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
              <path d="M2 4h6v6H2zM4 2h6v6h-2V4H4z" />
            </svg>
          ) : (
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
              <rect x="1" y="1" width="10" height="10" strokeWidth="2" stroke="currentColor" fill="none" />
            </svg>
          )}
        </button>
        <button
          onClick={handleClose}
          className="w-12 h-8 flex items-center justify-center hover:bg-accent-red transition-colors"
          aria-label="Close"
        >
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
            <path d="M1.5 0L6 4.5 10.5 0 12 1.5 7.5 6 12 10.5 10.5 12 6 7.5 1.5 12 0 10.5 4.5 6 0 1.5z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

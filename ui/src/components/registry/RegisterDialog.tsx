import { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import Dialog from '../common/Dialog';
import clsx from 'clsx';

interface RegisterDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DetectedToolsResponse {
  detectedTools: string[];
  projectName: string;
}

const AVAILABLE_TOOLS = [
  { id: 'claude-code', name: 'Claude Code' },
  { id: 'cursor', name: 'Cursor' },
  { id: 'windsurf', name: 'Windsurf' },
  { id: 'aider', name: 'Aider' },
  { id: 'github-copilot-cli', name: 'GitHub Copilot CLI' },
  { id: 'amazon-q', name: 'Amazon Q' },
  { id: 'goose', name: 'Goose' },
  { id: 'gemini-cli', name: 'Gemini CLI' },
  { id: 'opencode', name: 'OpenCode' },
  { id: 'manual', name: 'Manual' },
];

export default function RegisterDialog({ isOpen, onClose }: RegisterDialogProps) {
  const { state, registerPort } = useApp();

  // Form state
  const [path, setPath] = useState('');
  const [projectName, setProjectName] = useState('');
  const [port, setPort] = useState('');
  const [tool, setTool] = useState('manual');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState('');
  const [detectedTools, setDetectedTools] = useState<string[]>([]);

  // Get list of ports already in use
  const portsInUse = useMemo(() => {
    const registered = Object.values(state.registrations).map(r => r.port);
    const active = state.watchedProcesses.flatMap(p => p.ports.map(port => port.localPort));
    return [...new Set([...registered, ...active])];
  }, [state.registrations, state.watchedProcesses]);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setPath('');
      setProjectName('');
      setPort('');
      setTool('manual');
      setError('');
      setDetectedTools([]);

      // Get next available port
      window.vibecore.invoke<{ port: number }>('get_next_port').then(({ port }) => {
        setPort(port.toString());
      });
    }
  }, [isOpen]);

  // Handle folder selection
  const handleSelectFolder = async () => {
    setError('');

    try {
      // Check if dialog API is available
      if (!window.vibecore?.dialog?.selectFolder) {
        setError('Dialog API not available. Please restart the application.');
        return;
      }

      const selectedPath = await window.vibecore.dialog.selectFolder();
      if (!selectedPath) return; // User cancelled

      setPath(selectedPath);
      setIsDetecting(true);

      // Detect tools and project name from directory
      try {
        const result = await window.vibecore.invoke<DetectedToolsResponse>('detect_tools', { path: selectedPath });

        setProjectName(result.projectName);
        setDetectedTools(result.detectedTools);

        // Set first detected tool, or keep manual
        if (result.detectedTools.length > 0) {
          setTool(result.detectedTools[0]);
        }
      } catch (detectError) {
        console.error('Failed to detect tools:', detectError);
        // Still allow registration even if detection fails - just use directory name
        const dirName = selectedPath.split(/[\\/]/).pop() || 'Unnamed';
        setProjectName(dirName);
        setDetectedTools([]);
      }
    } catch (e) {
      console.error('Failed to open folder dialog:', e);
      setError(`Failed to open folder dialog: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setIsDetecting(false);
    }
  };

  // Validate port
  const validatePort = (portStr: string): string | null => {
    const portNum = parseInt(portStr, 10);
    if (isNaN(portNum)) return 'Port must be a number';
    if (portNum < 1024) return 'Port must be 1024 or higher';
    if (portNum > 65535) return 'Port must be 65535 or lower';
    if (portsInUse.includes(portNum)) return 'This port is already in use';
    return null;
  };

  const portError = port ? validatePort(port) : null;
  const isPortValid = !portError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!path.trim()) {
      setError('Please select a project directory');
      return;
    }

    if (!projectName.trim()) {
      setError('Project name is required');
      return;
    }

    if (portError) {
      setError(portError);
      return;
    }

    setIsSubmitting(true);

    const result = await registerPort({
      projectName: projectName.trim(),
      port: parseInt(port, 10),
      reserved: new Date().toISOString(),
      tool,
      path: path.trim()
    });

    setIsSubmitting(false);

    if (result === true) {
      onClose();
    } else {
      setError(typeof result === 'string' ? result : 'Failed to register port. It may already be in use.');
    }
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Register Port">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Project Path - Primary Action */}
        <div>
          <label className="block text-sm font-medium text-light-text-secondary dark:text-dark-text-secondary mb-2">
            Project Directory
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={path}
              readOnly
              placeholder="Select a project directory..."
              className="input flex-1 bg-light-bg-tertiary dark:bg-dark-bg-tertiary cursor-pointer"
              onClick={handleSelectFolder}
            />
            <button
              type="button"
              onClick={handleSelectFolder}
              disabled={isDetecting}
              className="btn btn-primary flex-shrink-0"
            >
              {isDetecting ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              )}
              <span className="ml-2">Browse</span>
            </button>
          </div>
        </div>

        {/* Detected Tools Badge */}
        {detectedTools.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-light-text-muted dark:text-dark-text-muted">Detected:</span>
            {detectedTools.map(toolId => {
              const toolInfo = AVAILABLE_TOOLS.find(t => t.id === toolId);
              return (
                <span key={toolId} className="badge badge-orange">
                  {toolInfo?.name || toolId}
                </span>
              );
            })}
          </div>
        )}

        {/* Project Name */}
        <div>
          <label className="block text-sm font-medium text-light-text-secondary dark:text-dark-text-secondary mb-1">
            Project Name
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="my-awesome-project"
            className="input"
          />
        </div>

        {/* Port */}
        <div>
          <label className="block text-sm font-medium text-light-text-secondary dark:text-dark-text-secondary mb-1">
            Port
          </label>
          <input
            type="number"
            value={port}
            onChange={(e) => setPort(e.target.value)}
            min={1024}
            max={65535}
            className={clsx(
              'input',
              portError && 'border-accent-red focus:ring-accent-red'
            )}
          />
          {portError && (
            <p className="mt-1 text-xs text-accent-red">{portError}</p>
          )}
        </div>

        {/* Tool Selection */}
        <div>
          <label className="block text-sm font-medium text-light-text-secondary dark:text-dark-text-secondary mb-1">
            Tool
          </label>
          <select
            value={tool}
            onChange={(e) => setTool(e.target.value)}
            className="input"
          >
            {AVAILABLE_TOOLS.map(t => (
              <option key={t.id} value={t.id}>
                {t.name}
                {detectedTools.includes(t.id) ? ' (detected)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="text-sm text-accent-red">{error}</div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !isPortValid || !path}
            className={clsx(
              'btn btn-primary',
              (!isPortValid || !path) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isSubmitting ? 'Registering...' : 'Register'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

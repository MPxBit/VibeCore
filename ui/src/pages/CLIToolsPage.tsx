import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CLITool, Prerequisite } from '../types';

export default function CLIToolsPage() {
  const [tools, setTools] = useState<CLITool[]>([]);
  const [prerequisites, setPrerequisites] = useState<Prerequisite[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [toolsData, prereqsData] = await Promise.all([
        window.vibecore.invoke<CLITool[]>('get_cli_tools'),
        window.vibecore.invoke<Prerequisite[]>('get_prerequisites')
      ]);
      setTools(toolsData);
      setPrerequisites(prereqsData);
    } catch (error) {
      console.error('Failed to load CLI tools:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInstallPrerequisite = async (name: string) => {
    try {
      await window.vibecore.invoke('install_prerequisite', { name });
      await loadData();
    } catch (error) {
      console.error('Failed to install prerequisite:', error);
    }
  };

  const handleInstallAllPrerequisites = async () => {
    try {
      await window.vibecore.invoke('install_all_prerequisites');
      await loadData();
    } catch (error) {
      console.error('Failed to install prerequisites:', error);
    }
  };

  const handleInstallToolConfig = async (toolId: string) => {
    try {
      await window.vibecore.invoke('install_tool_config', { toolId });
      await loadData();
    } catch (error) {
      console.error('Failed to install tool config:', error);
    }
  };

  const allPrereqsInstalled = prerequisites.every((p) => p.isInstalled);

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
            CLI Tools Integration
          </h1>
          <p className="text-sm text-light-text-muted dark:text-dark-text-muted">
            Configure AI coding tools for automatic port management
          </p>
        </div>
      </div>

      {/* Prerequisites */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-light-text-primary dark:text-dark-text-primary">
            <span className="text-accent-red">Prerequisites</span>
          </h2>
          {!allPrereqsInstalled && (
            <button
              onClick={handleInstallAllPrerequisites}
              className="btn btn-primary"
            >
              Install All
            </button>
          )}
        </div>

        <div className="space-y-3">
          {prerequisites.map((prereq) => (
            <div
              key={prereq.name}
              className="flex items-center justify-between p-3 bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-md"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-light-text-primary dark:text-dark-text-primary">
                    {prereq.name}
                  </span>
                  <span
                    className={`badge ${
                      prereq.isInstalled ? 'badge-orange' : 'badge-red'
                    }`}
                  >
                    {prereq.isInstalled ? 'Installed' : 'Missing'}
                  </span>
                </div>
                <p className="text-sm text-light-text-muted dark:text-dark-text-muted mt-1">
                  {prereq.description}
                </p>
              </div>
              {!prereq.isInstalled && (
                <button
                  onClick={() => handleInstallPrerequisite(prereq.name)}
                  className="btn btn-ghost"
                >
                  Install
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tools */}
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-light-text-primary dark:text-dark-text-primary mb-4">
          <span className="text-accent-red">AI Coding Tools</span>
        </h2>

        {isLoading ? (
          <div className="text-center py-8 text-light-text-muted dark:text-dark-text-muted">Loading...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <div
                key={tool.id}
                className="p-4 bg-light-bg-tertiary dark:bg-dark-bg-tertiary rounded-lg border border-light-border dark:border-dark-border"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium text-light-text-primary dark:text-dark-text-primary">
                    {tool.name}
                  </h3>
                  <span
                    className={`badge ${
                      tool.isInstalled ? 'badge-orange' : 'badge-red'
                    }`}
                  >
                    {tool.isInstalled ? 'Configured' : 'Not Configured'}
                  </span>
                </div>
                <p className="text-sm text-light-text-muted dark:text-dark-text-muted mb-3">
                  {tool.description}
                </p>
                <button
                  onClick={() => handleInstallToolConfig(tool.id)}
                  className="btn btn-ghost text-sm w-full"
                  disabled={!allPrereqsInstalled}
                >
                  {tool.isInstalled ? 'Reconfigure' : 'Configure'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { ReactNode } from 'react';
import TitleBar from './TitleBar';
import Sidebar from './Sidebar';

interface ShellProps {
  children: ReactNode;
}

export default function Shell({ children }: ShellProps) {
  return (
    <div className="h-screen flex flex-col bg-light-bg-primary dark:bg-dark-bg-primary">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto p-6 bg-light-bg-primary dark:bg-dark-bg-primary">
          {children}
        </main>
      </div>
    </div>
  );
}

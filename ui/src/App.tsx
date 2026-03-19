import { Routes, Route } from 'react-router-dom';
import Shell from './components/layout/Shell';
import DashboardPage from './pages/DashboardPage';
import OtherProcessesPage from './pages/OtherProcessesPage';
import CLIToolsPage from './pages/CLIToolsPage';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/other-processes" element={<OtherProcessesPage />} />
        <Route path="/cli-tools" element={<CLIToolsPage />} />
      </Routes>
    </Shell>
  );
}

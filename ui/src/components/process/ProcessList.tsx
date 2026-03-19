import type { ProcessGroup } from '../../types';
import ProcessItem from './ProcessItem';

interface ProcessListProps {
  processes: ProcessGroup[];
}

export default function ProcessList({ processes }: ProcessListProps) {
  return (
    <div className="space-y-2">
      {processes.map((process) => (
        <ProcessItem key={`${process.processName}-${process.pid}`} process={process} />
      ))}
    </div>
  );
}

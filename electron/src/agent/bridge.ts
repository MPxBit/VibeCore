import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as path from 'path';
import * as readline from 'readline';
import { v4 as uuidv4 } from 'uuid';

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
}

interface IpcResponse {
  id: string;
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
}

interface IpcEvent {
  event: string;
  data: unknown;
}

export class AgentBridge extends EventEmitter {
  private process: ChildProcess | null = null;
  private pendingRequests: Map<string, PendingRequest> = new Map();
  private readline: readline.Interface | null = null;
  private isReady = false;
  private requestTimeout = 30000; // 30 seconds

  constructor() {
    super();
  }

  async start(): Promise<void> {
    const agentPath = this.getAgentPath();

    return new Promise((resolve, reject) => {
      try {
        this.process = spawn(agentPath, [], {
          stdio: ['pipe', 'pipe', 'pipe']
        });

        // Handle stdout (JSON responses)
        if (this.process.stdout) {
          this.readline = readline.createInterface({
            input: this.process.stdout,
            crlfDelay: Infinity
          });

          this.readline.on('line', (line) => {
            this.handleMessage(line);
          });
        }

        // Handle stderr (logs)
        if (this.process.stderr) {
          this.process.stderr.on('data', (data) => {
            console.log('[Agent]', data.toString());
          });
        }

        // Handle process errors
        this.process.on('error', (error) => {
          console.error('Agent process error:', error);
          this.emit('error', error);
          reject(error);
        });

        this.process.on('exit', (code) => {
          console.log(`Agent process exited with code ${code}`);
          this.cleanup();

          if (code !== 0) {
            this.emit('error', new Error(`Agent exited with code ${code}`));
          }
        });

        // Wait for ready event
        const readyTimeout = setTimeout(() => {
          reject(new Error('Agent startup timeout'));
        }, 10000);

        this.once('ready', () => {
          clearTimeout(readyTimeout);
          this.isReady = true;
          resolve();
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  stop(): void {
    if (this.process) {
      this.process.kill();
      this.cleanup();
    }
  }

  async invoke<T = unknown>(method: string, params: unknown = {}): Promise<T> {
    if (!this.isReady || !this.process || !this.process.stdin) {
      throw new Error('Agent not ready');
    }

    const id = uuidv4();

    return new Promise<T>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Request timeout: ${method}`));
      }, this.requestTimeout);

      this.pendingRequests.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timeout
      });

      const request = JSON.stringify({ id, method, params });
      this.process!.stdin!.write(request + '\n');
    });
  }

  private handleMessage(line: string): void {
    try {
      const message = JSON.parse(line);

      // Check if it's an event
      if ('event' in message) {
        const event = message as IpcEvent;

        if (event.event === 'agent:ready') {
          this.emit('ready');
        } else {
          this.emit('event', event);
        }
        return;
      }

      // It's a response
      const response = message as IpcResponse;
      const pending = this.pendingRequests.get(response.id);

      if (pending) {
        clearTimeout(pending.timeout);
        this.pendingRequests.delete(response.id);

        if (response.error) {
          pending.reject(new Error(response.error.message));
        } else {
          pending.resolve(response.result);
        }
      }
    } catch (error) {
      console.error('Failed to parse agent message:', error, line);
    }
  }

  private cleanup(): void {
    // Reject all pending requests
    for (const [id, pending] of this.pendingRequests) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('Agent disconnected'));
    }
    this.pendingRequests.clear();

    if (this.readline) {
      this.readline.close();
      this.readline = null;
    }

    this.process = null;
    this.isReady = false;
  }

  private getAgentPath(): string {
    const agentName = process.platform === 'win32'
      ? 'vibecore-agent.exe'
      : 'vibecore-agent';

    // In development, use the cargo target directory
    if (process.env.NODE_ENV === 'development') {
      return path.join(__dirname, '../../../rust-agent/target/release', agentName);
    }

    // In production, use the bundled agent
    return path.join(process.resourcesPath!, agentName);
  }
}

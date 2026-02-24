export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'UNKNOWN';

export interface LogLine {
  serverId: string;
  containerId: string;
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  raw: string;
}

export interface LogFilter {
  level?: LogLevel;
  search?: string;
}

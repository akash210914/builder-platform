import { create } from 'zustand';
import { LogLine, LogLevel } from '../types/log.types';
import { MAX_LOG_LINES } from '../lib/constants';

interface LogsState {
  lines: Record<string, LogLine[]>; // keyed by `${serverId}:${containerId}`
  isPaused: Record<string, boolean>;
  addLine: (line: LogLine) => void;
  clearLogs: (key: string) => void;
  setPaused: (key: string, paused: boolean) => void;
  getFilteredLines: (key: string, level?: LogLevel, search?: string) => LogLine[];
}

export const useLogsStore = create<LogsState>((set, get) => ({
  lines: {},
  isPaused: {},

  addLine: (line) =>
    set((state) => {
      const key = `${line.serverId}:${line.containerId}`;
      if (state.isPaused[key]) return state;
      const prev = state.lines[key] ?? [];
      const next = prev.length >= MAX_LOG_LINES
        ? [...prev.slice(prev.length - MAX_LOG_LINES + 1), line]
        : [...prev, line];
      return { lines: { ...state.lines, [key]: next } };
    }),

  clearLogs: (key) =>
    set((state) => ({ lines: { ...state.lines, [key]: [] } })),

  setPaused: (key, paused) =>
    set((state) => ({ isPaused: { ...state.isPaused, [key]: paused } })),

  getFilteredLines: (key, level, search) => {
    const lines = get().lines[key] ?? [];
    return lines.filter(l => {
      if (level && l.level !== level) return false;
      if (search && !l.message.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  },
}));

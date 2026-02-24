export const METRICS_ROLLING_POINTS = 60; // 3 minutes at 3s interval
export const MAX_LOG_LINES = 2000;
export const METRICS_INTERVAL_MS = 3000;
export const CONTAINERS_INTERVAL_MS = 5000;

export const CHART_COLORS = {
  cpu: '#3b82f6',
  memory: '#8b5cf6',
  disk: '#f59e0b',
  netRx: '#10b981',
  netTx: '#ef4444',
  cores: ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#06b6d4', '#22d3ee', '#67e8f9', '#a5f3fc'],
} as const;

export const LOG_LEVEL_COLORS = {
  ERROR: 'text-red-400 bg-red-950/30',
  WARN: 'text-yellow-400 bg-yellow-950/20',
  INFO: 'text-blue-300',
  DEBUG: 'text-gray-400',
  UNKNOWN: 'text-gray-500',
} as const;

export const LOG_LEVEL_BADGE = {
  ERROR: 'bg-red-900 text-red-300',
  WARN: 'bg-yellow-900 text-yellow-300',
  INFO: 'bg-blue-900 text-blue-300',
  DEBUG: 'bg-gray-800 text-gray-400',
  UNKNOWN: 'bg-gray-800 text-gray-500',
} as const;

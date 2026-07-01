import type { TaskPriority } from '@/types';

export const COLUMN_DEFINITIONS = [
  { status: 'todo' as const, title: 'Por Hacer', colorToken: 'info.main' },
  { status: 'in_progress' as const, title: 'En Progreso', colorToken: 'warning.main' },
  { status: 'in_review' as const, title: 'En Revisión', colorToken: 'text.secondary' },
  { status: 'done' as const, title: 'Completado', colorToken: 'success.main' },
];

export const PRIORITY_COLOR_MAP: Record<TaskPriority, string> = {
  critical: 'error.main',
  high: 'warning.main',
  medium: 'info.main',
  low: 'success.main',
};

export const getPaletteColor = (palette: Record<string, any>, token: string): string => {
  const parts = token.split('.');
  const value = palette[parts[0]]?.[parts[1]];
  return typeof value === 'string' ? value : token;
};

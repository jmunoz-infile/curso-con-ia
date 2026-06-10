import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  Grid,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import type { Task, TaskStatus } from '@/types';

const COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: 'todo', title: 'Por Hacer' },
  { status: 'in_progress', title: 'En Progreso' },
  { status: 'in_review', title: 'En Revisión' },
  { status: 'done', title: 'Completado' },
];

// Mock data
const mockTasks: Task[] = [
  {
    id: '1',
    title: 'Implementar autenticación JWT',
    description: 'Agregar JWT a la API',
    project_id: '1',
    sprint_id: '1',
    status: 'in_progress',
    priority: 'high',
    assigned_to: '1',
    created_by: '1',
    parent_task_id: null,
    due_date: '2026-06-20',
    tags: ['backend', 'seguridad'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order: 1,
  },
  {
    id: '2',
    title: 'Diseñar UI de Dashboard',
    description: 'Mockups del dashboard principal',
    project_id: '1',
    sprint_id: '1',
    status: 'todo',
    priority: 'medium',
    assigned_to: null,
    created_by: '1',
    parent_task_id: null,
    due_date: '2026-06-25',
    tags: ['frontend', 'design'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order: 2,
  },
  {
    id: '3',
    title: 'Pruebas unitarias',
    description: 'Escribir tests para la API',
    project_id: '1',
    sprint_id: '1',
    status: 'done',
    priority: 'medium',
    assigned_to: '1',
    created_by: '1',
    parent_task_id: null,
    due_date: '2026-06-15',
    tags: ['testing'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order: 3,
  },
  {
    id: '4',
    title: 'Code review de PR #42',
    description: 'Revisar cambios en autenticación',
    project_id: '1',
    sprint_id: '1',
    status: 'in_review',
    priority: 'high',
    assigned_to: null,
    created_by: '1',
    parent_task_id: null,
    due_date: '2026-06-18',
    tags: ['review'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order: 4,
  },
];

interface TaskCardProps {
  task: Task;
  onTaskClick?: (taskId: string) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onTaskClick }) => {
  const getPriorityColor = (priority: Task['priority']) => {
    const colors = {
      critical: '#d32f2f',
      high: '#f57c00',
      medium: '#fbc02d',
      low: '#388e3c',
    };
    return colors[priority];
  };

  return (
    <Card
      onClick={() => onTaskClick?.(task.id)}
      sx={{
        mb: 1.5,
        cursor: 'pointer',
        '&:hover': { boxShadow: 3 },
        transition: 'all 0.2s',
      }}
    >
      <CardContent sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              flex: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {task.title}
          </Typography>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: getPriorityColor(task.priority),
              flexShrink: 0,
            }}
          />
        </Box>

        {task.description && (
          <Typography
            variant="caption"
            color="textSecondary"
            sx={{
              display: 'block',
              mt: 0.5,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {task.description}
          </Typography>
        )}

        {task.tags.length > 0 && (
          <Box sx={{ display: 'flex', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
            {task.tags.slice(0, 2).map((tag) => (
              <Box
                key={tag}
                sx={{
                  px: 1,
                  py: 0.25,
                  backgroundColor: 'primary.light',
                  borderRadius: 0.5,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: 'primary.dark',
                }}
              >
                {tag}
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

interface Column {
  status: TaskStatus;
  title: string;
  count: number;
}

interface KanbanBoardProps {
  onTaskClick?: (taskId: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ onTaskClick }) => {
  const [tasks] = useState<Task[]>(mockTasks);

  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter((task) => task.status === status);
  };

  const columns: Column[] = COLUMNS.map((col) => ({
    ...col,
    count: getTasksByStatus(col.status).length,
  }));

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {columns.map((column) => (
        <Grid item xs={12} sm={6} md={3} key={column.status}>
          <Card
            sx={{
              backgroundColor: 'background.default',
              minHeight: 600,
              display: 'flex',
              flexDirection: 'column',
            }}
            variant="outlined"
          >
            <CardHeader
              title={
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  {column.title} ({column.count})
                </Typography>
              }
              action={
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  variant="text"
                  sx={{ textTransform: 'none' }}
                >
                  Agregar
                </Button>
              }
              sx={{ pb: 1 }}
            />

            <CardContent sx={{ flex: 1, overflowY: 'auto', pt: 0 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {getTasksByStatus(column.status).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onTaskClick={onTaskClick}
                  />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

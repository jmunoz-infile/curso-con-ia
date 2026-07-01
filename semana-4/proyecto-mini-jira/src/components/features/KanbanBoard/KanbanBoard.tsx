import React, { useState } from 'react';
import { Box, Grid, Alert, useTheme } from '@mui/material';
import { DragDropContext } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import type { Task, TaskStatus } from '@/types';
import { KanbanColumn } from './KanbanColumn';
import { COLUMN_DEFINITIONS, getPaletteColor } from './kanban.constants';

// Mock data — eliminado de aquí tras refactor, pero se mantiene como fallback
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
  {
    id: '5',
    title: 'Optimizar queries BD',
    description: 'Mejorar performance de consultas',
    project_id: '1',
    sprint_id: '1',
    status: 'todo',
    priority: 'medium',
    assigned_to: null,
    created_by: '1',
    parent_task_id: null,
    due_date: null,
    tags: ['backend', 'performance'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order: 5,
  },
];

export interface KanbanBoardProps {
  tasks?: Task[];
  onTaskClick?: (taskId: string) => void;
  onTaskStatusChange?: (taskId: string, newStatus: TaskStatus) => void;
  onAddTask?: (status: TaskStatus) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks: externalTasks,
  onTaskClick,
  onTaskStatusChange,
  onAddTask,
}) => {
  const theme = useTheme();
  const [tasks, setTasks] = useState<Task[]>(externalTasks || mockTasks);

  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter((task) => task.status === status);
  };

  const getColumnColor = (colorToken: string): string => {
    return getPaletteColor(theme.palette, colorToken);
  };

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) {
      return;
    }

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const newTasks = tasks.map((task) => {
      if (task.id === draggableId) {
        const newStatus = destination.droppableId as TaskStatus;
        onTaskStatusChange?.(draggableId, newStatus);
        return {
          ...task,
          status: newStatus,
        };
      }
      return task;
    });

    setTasks(newTasks);
  };

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 3 }}>
        💡 Arrastra las tarjetas entre columnas para cambiar su estado. Los cambios se guardan automáticamente.
      </Alert>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {COLUMN_DEFINITIONS.map((column) => {
            const columnTasks = getTasksByStatus(column.status);
            const columnColor = getColumnColor(column.colorToken);

            return (
              <Grid item xs={12} sm={6} md={3} key={column.status}>
                <KanbanColumn
                  status={column.status}
                  title={column.title}
                  color={columnColor}
                  tasks={columnTasks}
                  onTaskClick={onTaskClick}
                  onAddTask={onAddTask}
                />
              </Grid>
            );
          })}
        </Grid>
      </DragDropContext>
    </Box>
  );
};

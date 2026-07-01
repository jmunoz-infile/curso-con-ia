import React from 'react';
import { Box, Card, CardContent, CardHeader, Typography, Button, useTheme } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { Droppable } from '@hello-pangea/dnd';
import type { Task, TaskStatus } from '@/types';
import { TaskCard } from './TaskCard';

export interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  color: string;
  tasks: Task[];
  onTaskClick?: (taskId: string) => void;
  onAddTask?: (status: TaskStatus) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  status,
  title,
  color,
  tasks,
  onTaskClick,
  onAddTask,
}) => {
  const theme = useTheme();

  return (
    <Card
      sx={{
        backgroundColor: theme.palette.background.paper,
        minHeight: 600,
        display: 'flex',
        flexDirection: 'column',
        border: `1px solid ${theme.palette.divider}`,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
      }}
      variant="outlined"
    >
      <CardHeader
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: color,
              }}
            />
            <Typography
              sx={{
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'text.primary',
              }}
            >
              {title} ({tasks.length})
            </Typography>
          </Box>
        }
        action={
          <Button
            size="small"
            startIcon={<AddIcon />}
            variant="text"
            onClick={() => onAddTask?.(status)}
            sx={{
              textTransform: 'none',
              fontSize: '0.875rem',
              color: theme.palette.primary.main,
            }}
          >
            Agregar
          </Button>
        }
        sx={{ pb: 1 }}
      />

      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <CardContent
            ref={provided.innerRef}
            {...provided.droppableProps}
            sx={{
              flex: 1,
              overflowY: 'auto',
              pt: 0,
              backgroundColor: snapshot.isDraggingOver ? `${color}08` : theme.palette.background.paper,
              transition: 'background-color 0.2s',
              borderRadius: 1,
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {tasks.map((task, index) => (
                <TaskCard key={task.id} task={task} index={index} onTaskClick={onTaskClick} />
              ))}
              {provided.placeholder}
            </Box>
          </CardContent>
        )}
      </Droppable>
    </Card>
  );
};

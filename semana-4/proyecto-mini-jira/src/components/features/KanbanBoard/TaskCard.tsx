import React from 'react';
import { Box, Card, CardContent, Typography, useTheme } from '@mui/material';
import { Draggable } from '@hello-pangea/dnd';
import type { Task } from '@/types';
import { PRIORITY_COLOR_MAP, getPaletteColor } from './kanban.constants';

export interface TaskCardProps {
  task: Task;
  index: number;
  onTaskClick?: (taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, index, onTaskClick }) => {
  const theme = useTheme();
  const priorityColorToken = PRIORITY_COLOR_MAP[task.priority];
  const priorityColor = getPaletteColor(theme.palette, priorityColorToken);

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onTaskClick?.(task.id)}
          sx={{
            mb: 1.5,
            cursor: 'grab',
            backgroundColor: snapshot.isDragging ? theme.palette.primary.light : theme.palette.background.paper,
            boxShadow: snapshot.isDragging ? '0 12px 20px rgba(0, 0, 0, 0.15)' : '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
            transition: 'all 0.2s',
            borderLeft: `4px solid ${priorityColor}`,
            border: `1px solid ${theme.palette.divider}`,
            borderLeftColor: priorityColor,
            '&:hover': { boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.08)' },
            '&:active': { cursor: 'grabbing' },
          }}
        >
          <CardContent sx={{ pb: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'flex-start' }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: 'text.primary',
                }}
              >
                {task.title}
              </Typography>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: priorityColor,
                  flexShrink: 0,
                  mt: 0.75,
                }}
              />
            </Box>

            {task.description && (
              <Typography
                variant="caption"
                color="text.secondary"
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
                      px: 0.75,
                      py: 0.25,
                      backgroundColor: `${theme.palette.primary.main}18`,
                      borderRadius: '9999px',
                      fontSize: '0.7rem',
                      fontWeight: 500,
                      color: theme.palette.primary.main,
                    }}
                  >
                    {tag}
                  </Box>
                ))}
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Draggable>
  );
};

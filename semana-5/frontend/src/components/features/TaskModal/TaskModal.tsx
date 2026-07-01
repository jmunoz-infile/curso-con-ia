import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Chip,
  Divider,
  TextField as MuiTextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import { Button } from '@/components/common';
import {
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import type { Task } from '@/types';

interface TaskModalProps {
  task: Task | null;
  open: boolean;
  onClose: () => void;
  onSave?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  task,
  open,
  onClose,
  onSave,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTask, setEditedTask] = useState<Task | null>(task);

  React.useEffect(() => {
    setEditedTask(task);
    setIsEditing(false);
  }, [task]);

  if (!editedTask) return null;

  const handleSave = () => {
    if (editedTask && onSave) {
      onSave(editedTask);
      setIsEditing(false);
    }
  };

  const handleDelete = () => {
    if (task && onDelete && window.confirm('¿Eliminar esta tarea?')) {
      onDelete(task.id);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          {isEditing ? 'Editar Tarea' : 'Detalles de la Tarea'}
        </Typography>
        <Button
          variant="text"
          size="small"
          onClick={onClose}
          sx={{ minWidth: 'auto' }}
        >
          <CloseIcon />
        </Button>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ py: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Title */}
          <Box>
            {isEditing ? (
              <MuiTextField
                fullWidth
                label="Título"
                value={editedTask.title}
                onChange={(e) =>
                  setEditedTask({ ...editedTask, title: e.target.value })
                }
              />
            ) : (
              <>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  {editedTask.title}
                </Typography>
              </>
            )}
          </Box>

          {/* Status & Priority */}
          <Box sx={{ display: 'flex', gap: 2 }}>
            <FormControl sx={{ flex: 1 }}>
              <InputLabel>Estado</InputLabel>
              <Select
                value={editedTask.status}
                onChange={(e) =>
                  setEditedTask({
                    ...editedTask,
                    status: e.target.value as Task['status'],
                  })
                }
                label="Estado"
                disabled={!isEditing}
              >
                <MenuItem value="todo">Por Hacer</MenuItem>
                <MenuItem value="in_progress">En Progreso</MenuItem>
                <MenuItem value="in_review">En Revisión</MenuItem>
                <MenuItem value="done">Completado</MenuItem>
              </Select>
            </FormControl>

            <FormControl sx={{ flex: 1 }}>
              <InputLabel>Prioridad</InputLabel>
              <Select
                value={editedTask.priority}
                onChange={(e) =>
                  setEditedTask({
                    ...editedTask,
                    priority: e.target.value as Task['priority'],
                  })
                }
                label="Prioridad"
                disabled={!isEditing}
              >
                <MenuItem value="low">Baja</MenuItem>
                <MenuItem value="medium">Media</MenuItem>
                <MenuItem value="high">Alta</MenuItem>
                <MenuItem value="critical">Crítica</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Description */}
          <Box>
            {isEditing ? (
              <MuiTextField
                fullWidth
                label="Descripción"
                multiline
                rows={4}
                value={editedTask.description}
                onChange={(e) =>
                  setEditedTask({ ...editedTask, description: e.target.value })
                }
              />
            ) : (
              <>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                  Descripción
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {editedTask.description || 'Sin descripción'}
                </Typography>
              </>
            )}
          </Box>

          {/* Tags */}
          {editedTask.tags.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                Etiquetas
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {editedTask.tags.map((tag) => (
                  <Chip key={tag} label={tag} size="small" />
                ))}
              </Box>
            </Box>
          )}

          {/* Meta Info */}
          <Box sx={{ pt: 2, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Información
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {editedTask.due_date && (
                <Typography variant="body2">
                  <strong>Fecha de vencimiento:</strong> {editedTask.due_date}
                </Typography>
              )}
              <Typography variant="body2">
                <strong>ID:</strong> {editedTask.id}
              </Typography>
              <Typography variant="body2">
                <strong>Creado:</strong>{' '}
                {new Date(editedTask.created_at).toLocaleDateString()}
              </Typography>
            </Box>
          </Box>
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2, display: 'flex', justifyContent: 'space-between' }}>
        <Button
          variant="text"
          color="error"
          startIcon={<DeleteIcon />}
          onClick={handleDelete}
          disabled={isEditing}
        >
          Eliminar
        </Button>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="text" onClick={onClose}>
            Cancelar
          </Button>
          {isEditing ? (
            <>
              <Button
                variant="text"
                onClick={() => {
                  setIsEditing(false);
                  setEditedTask(task);
                }}
              >
                Descartar
              </Button>
              <Button variant="contained" onClick={handleSave}>
                Guardar
              </Button>
            </>
          ) : (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => setIsEditing(true)}
            >
              Editar
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
};

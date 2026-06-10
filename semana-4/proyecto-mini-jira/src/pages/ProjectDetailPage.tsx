import React, { useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
} from '@mui/material';
import { MainLayout } from '@/components/layouts/MainLayout';
import { KanbanBoard } from '@/components/features/KanbanBoard';
import { TaskModal } from '@/components/features/TaskModal';
import { Add as AddIcon } from '@mui/icons-material';
import type { Task } from '@/types';

// Mock project data
const mockProject = {
  id: '1',
  name: 'Backend API',
  description: 'Desarrollo de la API REST principal',
  status: 'active' as const,
  team_id: '1',
  created_by: '1',
  created_at: '2026-05-01',
  updated_at: '2026-06-10',
};

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const ProjectDetailPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const handleTaskClick = () => {
    // Mock: encontrar tarea (en producción vendría de la API)
    setTaskModalOpen(true);
  };

  const handleTaskModalClose = () => {
    setTaskModalOpen(false);
    setSelectedTask(null);
  };

  return (
    <MainLayout>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
              {mockProject.name}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {mockProject.description}
            </Typography>
          </Box>
          <Chip
            label={mockProject.status === 'active' ? 'Activo' : 'Archivado'}
            color="success"
            variant="outlined"
          />
        </Box>

        <Typography variant="caption" color="textSecondary">
          Actualizado: {new Date(mockProject.updated_at).toLocaleDateString()}
        </Typography>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          aria-label="project tabs"
        >
          <Tab label="Tablero Kanban" id="tab-0" aria-controls="tabpanel-0" />
          <Tab label="Lista de Tareas" id="tab-1" aria-controls="tabpanel-1" />
          <Tab label="Configuración" id="tab-2" aria-controls="tabpanel-2" />
        </Tabs>
      </Box>

      {/* Tab Panels */}
      <TabPanel value={tabValue} index={0}>
        <Box sx={{ mb: 2 }}>
          <Button variant="contained" startIcon={<AddIcon />}>
            Nueva Tarea
          </Button>
        </Box>
        <KanbanBoard onTaskClick={handleTaskClick} />
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="body2" color="textSecondary">
            Vista de lista de tareas - En construcción
          </Typography>
        </Box>
      </TabPanel>

      <TabPanel value={tabValue} index={2}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="body2" color="textSecondary">
            Configuración del proyecto - En construcción
          </Typography>
        </Box>
      </TabPanel>

      {/* Task Modal */}
      <TaskModal
        task={selectedTask}
        open={taskModalOpen}
        onClose={handleTaskModalClose}
      />
    </MainLayout>
  );
};

export default ProjectDetailPage;

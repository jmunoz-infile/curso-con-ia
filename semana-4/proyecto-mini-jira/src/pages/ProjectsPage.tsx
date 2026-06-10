import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  CardHeader,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Add as AddIcon, Edit as EditIcon } from '@mui/icons-material';
import type { Project } from '@/types';

// Mock projects data
const mockProjects: Project[] = [
  {
    id: '1',
    name: 'Backend API',
    description: 'Desarrollo de la API REST principal con Node.js y Express',
    status: 'active',
    team_id: '1',
    created_by: '1',
    created_at: '2026-05-01',
    updated_at: '2026-06-10',
  },
  {
    id: '2',
    name: 'Mobile App',
    description: 'Aplicación móvil iOS y Android con React Native',
    status: 'active',
    team_id: '1',
    created_by: '1',
    created_at: '2026-05-15',
    updated_at: '2026-06-09',
  },
  {
    id: '3',
    name: 'DevOps Pipeline',
    description: 'Configuración de CI/CD y infraestructura cloud',
    status: 'active',
    team_id: '1',
    created_by: '1',
    created_at: '2026-06-01',
    updated_at: '2026-06-08',
  },
  {
    id: '4',
    name: 'Documentación',
    description: 'Documentación técnica y guías de usuario',
    status: 'archived',
    team_id: '1',
    created_by: '1',
    created_at: '2026-04-01',
    updated_at: '2026-05-20',
  },
];

const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();

  const activeProjects = mockProjects.filter((p) => p.status === 'active');
  const archivedProjects = mockProjects.filter((p) => p.status === 'archived');

  const ProjectCard: React.FC<{ project: Project }> = ({ project }) => (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardHeader
        title={project.name}
        action={
          <Chip
            label={project.status === 'active' ? 'Activo' : 'Archivado'}
            size="small"
            color={project.status === 'active' ? 'success' : 'default'}
            variant="outlined"
          />
        }
      />
      <CardContent sx={{ flex: 1 }}>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          {project.description}
        </Typography>
        <Typography variant="caption" color="textSecondary" display="block">
          Creado: {new Date(project.created_at).toLocaleDateString()}
        </Typography>
      </CardContent>
      <CardActions>
        <Button
          size="small"
          onClick={() => navigate(`/projects/${project.id}`)}
        >
          Abrir
        </Button>
        {project.status === 'active' && (
          <Button size="small" startIcon={<EditIcon />}>
            Editar
          </Button>
        )}
      </CardActions>
    </Card>
  );

  return (
    <MainLayout>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
          Proyectos
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />}>
          Nuevo Proyecto
        </Button>
      </Box>

      {/* Active Projects */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
          Proyectos Activos ({activeProjects.length})
        </Typography>
        <Grid container spacing={2}>
          {activeProjects.map((project) => (
            <Grid item xs={12} sm={6} md={4} key={project.id}>
              <ProjectCard project={project} />
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Archived Projects */}
      {archivedProjects.length > 0 && (
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
            Proyectos Archivados ({archivedProjects.length})
          </Typography>
          <Grid container spacing={2}>
            {archivedProjects.map((project) => (
              <Grid item xs={12} sm={6} md={4} key={project.id}>
                <ProjectCard project={project} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </MainLayout>
  );
};

export default ProjectsPage;

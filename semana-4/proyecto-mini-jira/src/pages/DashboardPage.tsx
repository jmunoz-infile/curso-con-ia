import React from 'react';
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  CardActions,
  Button,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { MainLayout } from '@/components/layouts/MainLayout';
import {
  FolderOpen as ProjectsIcon,
  Assignment as TasksIcon,
  People as TeamIcon,
  TrendingUp as SprintIcon,
} from '@mui/icons-material';

// Mock data - en producción vendría de la API
const mockProjects = [
  {
    id: '1',
    name: 'Backend API',
    description: 'Desarrollo de la API REST',
    status: 'active' as const,
  },
  {
    id: '2',
    name: 'Mobile App',
    description: 'Aplicación móvil iOS y Android',
    status: 'active' as const,
  },
  {
    id: '3',
    name: 'DevOps Pipeline',
    description: 'CI/CD y infraestructura',
    status: 'active' as const,
  },
];

const mockStats = [
  {
    label: 'Proyectos',
    value: '3',
    icon: ProjectsIcon,
    color: 'primary',
  },
  {
    label: 'Tareas Asignadas',
    value: '12',
    icon: TasksIcon,
    color: 'info',
  },
  {
    label: 'Mi Equipo',
    value: '8',
    icon: TeamIcon,
    color: 'success',
  },
  {
    label: 'Sprint Activo',
    value: 'Sprint 5',
    icon: SprintIcon,
    color: 'warning',
  },
];

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <MainLayout>
      {/* Welcome Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          ¡Bienvenido, {user?.full_name?.split(' ')[0]}!
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Resumen de tu actividad reciente
        </Typography>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {mockStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Grid item xs={12} sm={6} md={3} key={stat.label}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Icon
                      sx={{
                        fontSize: 40,
                        color: `${stat.color}.main`,
                      }}
                    />
                    <Box>
                      <Typography color="textSecondary" variant="body2">
                        {stat.label}
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                        {stat.value}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Projects Section */}
      <Box sx={{ mb: 3 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 2,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
            Tus Proyectos
          </Typography>
          <Button variant="contained" onClick={() => navigate('/projects')}>
            Ver Todos
          </Button>
        </Box>

        <Grid container spacing={2}>
          {mockProjects.map((project) => (
            <Grid item xs={12} sm={6} md={4} key={project.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                    {project.name}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {project.description}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    Abrir Proyecto
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Recent Activity Section */}
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
          Actividad Reciente
        </Typography>
        <Card>
          <CardContent>
            <Typography color="textSecondary">
              Aún no hay actividad reciente
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </MainLayout>
  );
};

export default DashboardPage;

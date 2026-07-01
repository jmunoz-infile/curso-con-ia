import React from 'react';
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  CardActions,
  Button,
  useTheme,
  Skeleton,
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
  const theme = useTheme();
  const { user } = useAuth();

  return (
    <MainLayout>
      {/* Welcome Section */}
      <Box sx={{ mb: 4 }}>
        <Typography
          sx={{
            fontSize: '2.25rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            mb: 1,
            color: 'text.primary',
          }}
        >
          ¡Bienvenido, {user?.full_name?.split(' ')[0]}!
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Resumen de tu actividad reciente
        </Typography>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {mockStats.map((stat) => {
          const Icon = stat.icon;
          const colorMap: Record<string, string> = {
            primary: theme.palette.primary.main,
            info: theme.palette.info.main,
            success: theme.palette.success.main,
            warning: theme.palette.warning.main,
          };
          const colorValue = colorMap[stat.color] || theme.palette.primary.main;
          return (
            <Grid item xs={12} sm={6} md={3} key={stat.label}>
              <Card
                sx={{
                  height: '100%',
                  backgroundColor: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                  '&:hover': {
                    boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.08)',
                  },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        backgroundColor: `${colorValue}15`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon sx={{ fontSize: 32, color: colorValue }} />
                    </Box>
                    <Box>
                      <Typography
                        sx={{
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          letterSpacing: '0.05em',
                          color: 'text.secondary',
                          mb: 0.5,
                        }}
                      >
                        {stat.label}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: '1.75rem',
                          fontWeight: 600,
                          color: 'text.primary',
                        }}
                      >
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
      <Box sx={{ mb: 4 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
          }}
        >
          <Typography
            sx={{
              fontSize: '1.25rem',
              fontWeight: 600,
              color: 'text.primary',
            }}
          >
            Tus Proyectos
          </Typography>
          <Button variant="contained" onClick={() => navigate('/projects')}>
            Ver Todos
          </Button>
        </Box>

        <Grid container spacing={3}>
          {mockProjects.map((project, idx) => {
            const priorityColors = [theme.palette.error.main, theme.palette.warning.main, theme.palette.info.main];
            const priorityColor = priorityColors[idx % priorityColors.length];
            return (
              <Grid item xs={12} sm={6} md={4} key={project.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderLeft: `4px solid ${priorityColor}`,
                    backgroundColor: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderLeftColor: priorityColor,
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                      transform: 'translateY(-2px)',
                    },
                  }}
                >
                  <CardContent sx={{ flex: 1, p: 3 }}>
                    <Typography
                      sx={{
                        fontWeight: 600,
                        fontSize: '1rem',
                        mb: 1,
                        color: 'text.primary',
                      }}
                    >
                      {project.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {project.description}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ p: 2, pt: 0 }}>
                    <Button
                      size="small"
                      onClick={() => navigate(`/projects/${project.id}`)}
                      sx={{ textTransform: 'none', fontWeight: 500 }}
                    >
                      Abrir Proyecto
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Recent Activity Section */}
      <Box>
        <Typography
          sx={{
            fontSize: '1.25rem',
            fontWeight: 600,
            color: 'text.primary',
            mb: 3,
          }}
        >
          Actividad Reciente
        </Typography>
        <Card
          sx={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          }}
        >
          <CardContent sx={{ p: 3 }}>
            {/* Skeleton loaders for activity items */}
            {[1, 2, 3].map((item) => (
              <Box key={item} sx={{ mb: item < 3 ? 2 : 0 }}>
                <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                  <Skeleton variant="circular" width={40} height={40} />
                  <Box sx={{ flex: 1 }}>
                    <Skeleton variant="text" width="70%" />
                    <Skeleton variant="text" width="40%" />
                  </Box>
                </Box>
              </Box>
            ))}
          </CardContent>
        </Card>
      </Box>
    </MainLayout>
  );
};

export default DashboardPage;

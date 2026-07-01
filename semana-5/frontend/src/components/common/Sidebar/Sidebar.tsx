import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Divider,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  FolderOpen as ProjectsIcon,
  Settings as SettingsIcon,
  People as TeamsIcon,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';

export const DRAWER_WIDTH = 260;

const menuItems = [
  { label: 'Dashboard', icon: DashboardIcon, path: '/' },
  { label: 'Proyectos', icon: ProjectsIcon, path: '/projects' },
  { label: 'Equipos', icon: TeamsIcon, path: '/teams' },
  { label: 'Configuración', icon: SettingsIcon, path: '/settings' },
];

interface SidebarProps {
  open: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleNavigation = (path: string) => {
    navigate(path);
    if (isMobile && onClose) {
      onClose();
    }
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ p: 2 }}>
        <Typography variant="h2" sx={{ fontWeight: 600, fontSize: '1.25rem' }}>
          Mini-Jira
        </Typography>
      </Box>

      <Divider />

      <List sx={{ flex: 1 }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                selected={isActive}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderLeft: isActive ? '3px solid' : '3px solid transparent',
                  borderColor: 'primary.main',
                  backgroundColor: isActive ? 'rgba(0, 88, 188, 0.08)' : 'transparent',
                  paddingLeft: isActive ? 'calc(1rem - 3px)' : '1rem',
                  color: isActive ? 'primary.main' : 'text.primary',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 88, 188, 0.04)',
                  },
                  '& .MuiListItemIcon-root': {
                    color: isActive ? 'primary.main' : 'inherit',
                  },
                }}
              >
                <ListItemIcon>
                  <Icon />
                </ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider />

      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="textSecondary">
          v1.0.0
        </Typography>
      </Box>
    </Box>
  );

  return (
    <>
      {/* Desktop Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        anchor="left"
        open={open}
        onClose={onClose}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
          },
        }}
      >
        {drawerContent}
      </Drawer>
    </>
  );
};

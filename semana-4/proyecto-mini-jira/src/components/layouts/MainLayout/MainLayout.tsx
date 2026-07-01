import React from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { Header, Sidebar } from '@/components/common';
import { DRAWER_WIDTH } from '@/components/common/Sidebar';
import { toggleSidebar } from '@/store/slices/uiSlice';
import type { RootState } from '@/store';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const dispatch = useDispatch();
  const { sidebarOpen } = useSelector((state: RootState) => state.ui);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleSidebarToggle = () => {
    dispatch(toggleSidebar());
  };

  const handleSidebarClose = () => {
    if (isMobile) {
      dispatch(toggleSidebar());
    }
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <Sidebar open={sidebarOpen && isMobile} onClose={handleSidebarClose} />

      {/* Desktop Sidebar Space */}
      {!isMobile && <Box sx={{ width: DRAWER_WIDTH }} />}

      {/* Main Content */}
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Header onMenuClick={handleSidebarToggle} />

        <Box
          component="main"
          sx={{
            flex: 1,
            p: { xs: '16px', md: '24px', lg: '40px' },
            backgroundColor: 'background.default',
            overflowY: 'auto',
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
};

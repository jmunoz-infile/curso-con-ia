import React from 'react';
import { Container, Box, Typography } from '@mui/material';

const DashboardPage: React.FC = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4 }}>
        <Typography variant="h2">Dashboard</Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          DashboardPage - En construcción
        </Typography>
      </Box>
    </Container>
  );
};

export default DashboardPage;

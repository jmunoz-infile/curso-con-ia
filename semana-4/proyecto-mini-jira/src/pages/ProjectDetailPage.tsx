import React from 'react';
import { Container, Box, Typography } from '@mui/material';

const ProjectDetailPage: React.FC = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4 }}>
        <Typography variant="h2">Detalle del Proyecto</Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          ProjectDetailPage - En construcción
        </Typography>
      </Box>
    </Container>
  );
};

export default ProjectDetailPage;

import React from 'react';
import { Container, Box, Typography } from '@mui/material';

const ProjectsPage: React.FC = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4 }}>
        <Typography variant="h2">Proyectos</Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          ProjectsPage - En construcción
        </Typography>
      </Box>
    </Container>
  );
};

export default ProjectsPage;

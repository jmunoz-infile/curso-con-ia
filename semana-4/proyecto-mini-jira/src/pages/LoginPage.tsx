import React from 'react';
import { Container, Box, Typography } from '@mui/material';

const LoginPage: React.FC = () => {
  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Typography variant="h1">Mini-Jira</Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          LoginPage - En construcción
        </Typography>
      </Box>
    </Container>
  );
};

export default LoginPage;

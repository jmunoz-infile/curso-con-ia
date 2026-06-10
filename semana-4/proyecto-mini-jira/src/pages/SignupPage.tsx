import React from 'react';
import { Container, Box, Typography } from '@mui/material';

const SignupPage: React.FC = () => {
  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Typography variant="h1">Registro</Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          SignupPage - En construcción
        </Typography>
      </Box>
    </Container>
  );
};

export default SignupPage;

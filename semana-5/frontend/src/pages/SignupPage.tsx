import React, { useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Link,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Button, TextField } from '@/components/common';
import { signupSchema } from '@/utils/validators';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { SignupInput } from '@/types';

const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setAccessToken, setLoading } = useAuth();
  const { error: showError } = useNotification();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupInput) => {
    setLoading(true);
    setServerError(null);

    try {
      // TODO: Reemplazar con llamada real al backend
      // const response = await apiClient.post('/auth/signup', data);
      // const { user, access_token, refresh_token } = response.data;

      // Mock data para demostración
      const mockUser = {
        id: '1',
        email: data.email,
        full_name: data.full_name,
        avatar_url: null,
        role: 'developer' as const,
        team_id: '1',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
      };

      const mockToken = 'mock-jwt-token-' + Date.now();
      localStorage.setItem('authToken', mockToken);

      setUser(mockUser);
      setAccessToken(mockToken);
      navigate('/');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al registrarse';
      setServerError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: 'background.default',
      }}
    >
      <Container maxWidth="sm">
        <Box
          sx={{
            p: 4,
            backgroundColor: 'background.paper',
            borderRadius: 2,
            boxShadow: 1,
          }}
        >
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
              Mini-Jira
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Crear nueva cuenta
            </Typography>
          </Box>

          {serverError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {serverError}
            </Alert>
          )}

          {/* Form */}
          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            <TextField
              label="Nombre Completo"
              fullWidth
              margin="normal"
              placeholder="Juan Pérez"
              error={errors.full_name}
              {...register('full_name')}
            />

            <TextField
              label="Email"
              type="email"
              fullWidth
              margin="normal"
              placeholder="tu@email.com"
              error={errors.email}
              {...register('email')}
            />

            <TextField
              label="Contraseña"
              type="password"
              fullWidth
              margin="normal"
              placeholder="••••••••"
              error={errors.password}
              {...register('password')}
              helperText="Min. 8 caracteres, mayúscula, número, carácter especial"
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              sx={{ mt: 3 }}
              disabled={isSubmitting}
              endIcon={isSubmitting && <CircularProgress size={20} />}
            >
              {isSubmitting ? 'Registrando...' : 'Registrarse'}
            </Button>
          </Box>

          {/* Footer */}
          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2">
              ¿Ya tienes cuenta?{' '}
              <Link
                component="button"
                type="button"
                onClick={() => navigate('/login')}
                sx={{ cursor: 'pointer' }}
              >
                Inicia sesión
              </Link>
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default SignupPage;

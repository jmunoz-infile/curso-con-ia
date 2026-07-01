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
import { loginSchema } from '@/utils/validators';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { LoginInput } from '@/types';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setAccessToken, setLoading } = useAuth();
  const { error: showError } = useNotification();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    setServerError(null);

    try {
      // TODO: Reemplazar con llamada real al backend
      // const response = await apiClient.post('/auth/login', data);
      // const { user, access_token, refresh_token } = response.data;

      // Mock data para demostración
      const mockUser = {
        id: '1',
        email: data.email,
        full_name: 'Demo User',
        avatar_url: null,
        role: 'developer' as const,
        team_id: '1',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
      };

      // Guardar token (en producción vendrá del backend)
      const mockToken = 'mock-jwt-token-' + Date.now();
      localStorage.setItem('authToken', mockToken);

      setUser(mockUser);
      setAccessToken(mockToken);
      navigate('/');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al iniciar sesión';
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
              Sistema de gestión de proyectos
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
              {isSubmitting ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </Button>
          </Box>

          {/* Footer */}
          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2">
              ¿No tienes cuenta?{' '}
              <Link
                component="button"
                type="button"
                onClick={() => navigate('/signup')}
                sx={{ cursor: 'pointer' }}
              >
                Regístrate
              </Link>
            </Typography>
          </Box>

          {/* Demo Info */}
          <Box
            sx={{
              mt: 4,
              p: 2,
              backgroundColor: 'info.lighter',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'info.light',
            }}
          >
            <Typography variant="caption" color="info.dark">
              <strong>Demo:</strong> Usa cualquier email y contraseña válida
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default LoginPage;

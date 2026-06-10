import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { setUser, setAccessToken, setLoading, setError, logout } from '@/store/slices/authSlice';
import type { User } from '@/types';

export const useAuth = () => {
  const dispatch = useDispatch();
  const auth = useSelector((state: RootState) => state.auth);

  const handleSetUser = (user: User) => {
    dispatch(setUser(user));
  };

  const handleSetAccessToken = (token: string) => {
    dispatch(setAccessToken(token));
  };

  const handleSetLoading = (loading: boolean) => {
    dispatch(setLoading(loading));
  };

  const handleSetError = (error: string | null) => {
    dispatch(setError(error));
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const isAuthenticated = !!auth.accessToken && !!auth.user;

  const canCreateProject = auth.user?.role === 'admin' || auth.user?.role === 'project_manager';
  const canManageUsers = auth.user?.role === 'admin';
  const isAdmin = auth.user?.role === 'admin';

  return {
    user: auth.user,
    accessToken: auth.accessToken,
    isLoading: auth.isLoading,
    error: auth.error,
    isAuthenticated,
    canCreateProject,
    canManageUsers,
    isAdmin,
    setUser: handleSetUser,
    setAccessToken: handleSetAccessToken,
    setLoading: handleSetLoading,
    setError: handleSetError,
    logout: handleLogout,
  };
};

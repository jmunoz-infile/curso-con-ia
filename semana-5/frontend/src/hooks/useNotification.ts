import { useSnackbar } from 'notistack';
import { useCallback } from 'react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

export const useNotification = () => {
  const { enqueueSnackbar } = useSnackbar();

  const notify = useCallback(
    (message: string, type: NotificationType = 'info', duration = 4000) => {
      enqueueSnackbar(message, {
        variant: type,
        autoHideDuration: duration,
      });
    },
    [enqueueSnackbar]
  );

  const success = useCallback((message: string) => notify(message, 'success'), [notify]);
  const error = useCallback((message: string) => notify(message, 'error'), [notify]);
  const info = useCallback((message: string) => notify(message, 'info'), [notify]);
  const warning = useCallback((message: string) => notify(message, 'warning'), [notify]);

  return {
    notify,
    success,
    error,
    info,
    warning,
  };
};

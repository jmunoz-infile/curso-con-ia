import { useEffect, useRef, useCallback, useState } from 'react';
import io from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { WebSocketEvent } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

type SocketHandler = (data: unknown) => void;

export const useSocket = (enabled = true) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const handlersRef = useRef<Map<string, Set<SocketHandler>>>(new Map());

  useEffect(() => {
    if (!enabled) return;

    const token = localStorage.getItem('authToken');
    if (!token) return;

    const socket = io(WS_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: parseInt(import.meta.env.VITE_WS_RECONNECT_INTERVAL || '5000'),
      reconnectionDelayMax: 10000,
      reconnectionAttempts: parseInt(
        import.meta.env.VITE_WS_MAX_RECONNECT_ATTEMPTS || '10'
      ),
    });

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [enabled]);

  const on = useCallback(
    (eventType: string, handler: SocketHandler) => {
      if (!handlersRef.current.has(eventType)) {
        handlersRef.current.set(eventType, new Set());

        socketRef.current?.on(eventType, (data: WebSocketEvent) => {
          const handlers = handlersRef.current.get(eventType);
          handlers?.forEach((h) => h(data.data));
        });
      }

      handlersRef.current.get(eventType)?.add(handler);

      return () => {
        handlersRef.current.get(eventType)?.delete(handler);
      };
    },
    []
  );

  const emit = useCallback((eventType: string, data: unknown) => {
    socketRef.current?.emit(eventType, data);
  }, []);

  return {
    isConnected,
    on,
    emit,
    socket: socketRef.current,
  };
};

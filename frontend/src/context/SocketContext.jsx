import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { backend } from '../api';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (import.meta.env.DEV && user && backend) {
      const s = io(backend, {
        auth: cb => user.getIdToken().then(token => cb({ token })).catch(() => cb({})),
      });
      s.on('disconnect', reason => {
        if (reason === 'io server disconnect' && socketRef.current === s) s.connect();
      });
      socketRef.current = s;
      setSocket(s);

      return () => {
        s.disconnect();
        socketRef.current = null;
        setSocket(null);
      };
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

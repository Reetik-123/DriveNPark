import React from 'react';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;

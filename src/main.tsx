import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite WebSocket/HMR connection errors from showing in the dev iframe overlay
if (typeof window !== 'undefined') {
  const isViteWSWarning = (msg: any) => {
    const str = String(msg || '');
    return (
      str.includes('WebSocket') ||
      str.includes('websocket') ||
      str.includes('HMR') ||
      str.includes('vite')
    );
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    if (reason && (isViteWSWarning(reason.message) || isViteWSWarning(reason))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener('error', (event) => {
    if (isViteWSWarning(event.message) || isViteWSWarning(event.error)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Register service worker for PWA offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(
      (registration) => {
        console.log('SnackFit SW registered:', registration.scope);
      },
      (err) => {
        console.log('SnackFit SW registration failed:', err);
      }
    );
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

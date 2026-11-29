import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import LoginPage from './LoginPage.jsx';
import { registerServiceWorker } from '../lib/serviceWorker.js';
import './login.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LoginPage />
  </StrictMode>
);

registerServiceWorker();

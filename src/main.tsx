import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { defaultGameConfig } from './infrastructure/defaultConfig';
import './ui/App.css';
import App from './ui/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App config={defaultGameConfig} />
  </StrictMode>
);

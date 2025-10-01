import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { AppShell } from './app/AppShell';
import './styles/index.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Root element #root が見つかりません');
}

createRoot(container).render(
  <StrictMode>
    <AppShell />
  </StrictMode>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { trackHistory } from './nav/historyStack';
import { profile } from './profile';
import { applyTheme } from './theme/applyTheme';
import './index.css';
import './theme/premium/index.css';

applyTheme(document.documentElement, profile);
trackHistory();

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

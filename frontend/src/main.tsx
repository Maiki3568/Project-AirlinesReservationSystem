/**
 * Application bootstrap installing DOM mutation safeguards before mounting the React root.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installDomMutationSafetyPatch } from './utils/domPatch';
import App from './App';
import './index.css';

installDomMutationSafetyPatch();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

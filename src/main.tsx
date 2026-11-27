import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { computeCpcbAqi, computePollutantSubIndex } from './lib/aqi';
import './index.css';

// Expose pure AQI functions for console boundary verification.
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).MASXMath = {
    computePollutantSubIndex,
    computeCpcbAqi,
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

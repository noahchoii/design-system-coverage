import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';

// biome-ignore lint/style/noNonNullAssertion: <The element with root id is guaranteed to exist>
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RegistryProvider } from '@effect/atom-react';
import { I18nProvider } from 'react-aria-components';
import { App, Boundary } from './app/App.tsx';
import { liveSession, snapshotSession } from './reading/session.ts';
import './style.css';

const launch = import.meta.env.MODE === 'snapshot' ? snapshotSession(document) : liveSession(window);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RegistryProvider>
      <I18nProvider locale="en-US">
        <Boundary><App session={launch} /></Boundary>
      </I18nProvider>
    </RegistryProvider>
  </StrictMode>,
);

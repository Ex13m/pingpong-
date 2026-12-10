import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { soundEngine } from './game/soundEngine';
import { LanguageProvider } from './services/i18n';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider onLanguageChange={(lang) => soundEngine.setLanguage(lang)}>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

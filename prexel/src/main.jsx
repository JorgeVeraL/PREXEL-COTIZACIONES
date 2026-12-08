import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400-italic.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/document.css';
import './styles/print.css';
import App from './App.jsx';
import { AppStoreProvider } from './state/AppStore.jsx';
import { FeedbackProvider } from './components/Feedback.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FeedbackProvider>
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    </FeedbackProvider>
  </StrictMode>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { BriefProvider } from './context/BriefContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/landing.css';
import './styles/create.css';
import './styles/results.css';
import './styles/workspace.css';
import './styles/auth.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <BriefProvider>
          <App />
        </BriefProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);

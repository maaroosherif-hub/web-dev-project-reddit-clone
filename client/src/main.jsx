import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/theme.css';
import './styles/global.css';
import { AuthProvider } from './context/AuthProvider.jsx';
import App from './App.jsx';

// Find <div id="root"> in index.html and let React draw the app inside it.
// BrowserRouter wraps everything so every component can use routing.
// AuthProvider wraps the app so every component can ask "who is logged in?" (useAuth).

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
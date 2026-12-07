import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/theme.css';
import './styles/global.css';
import App from './App.jsx';

// Find <div id="root"> in index.html and let React draw the app inside it.
// BrowserRouter wraps everything so every component can use routing.

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
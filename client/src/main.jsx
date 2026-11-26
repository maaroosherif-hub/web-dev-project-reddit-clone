import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App.jsx';

// Find <div id="root"> in index.html and let React draw the app inside it.
// <BrowserRouter> wraps the whole app so every page can use routing
// (Routes, Link, useParams, useNavigate...).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

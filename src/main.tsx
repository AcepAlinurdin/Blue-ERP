import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Strict Environment Check
const requiredEnv = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_MIDTRANS_CLIENT_KEY'];
const missingEnv = requiredEnv.filter(key => !import.meta.env[key]);

if (missingEnv.length > 0) {
  const msg = `CRITICAL ERROR: Missing Environment Variables: ${missingEnv.join(', ')}`;
  document.body.innerHTML = `<div style="color:red; padding:20px; font-family:sans-serif;"><h1>Config Error</h1><p>${msg}</p></div>`;
  throw new Error(msg);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

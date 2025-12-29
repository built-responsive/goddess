import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { mcpRelay } from './services/mcpRelayService';
import { jules } from './services/julesService';

// Expose mcpRelay and jules globally for console debugging
(window as any).mcpRelay = mcpRelay;
(window as any).jules = jules;

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import './styles/index.css';

const updateSW = registerSW({
  onNeedRefresh() {
    window.__seungUpdateSW = updateSW;
    window.dispatchEvent(new CustomEvent('seung-sw-update'));
  },
  onOfflineReady() {
    console.log('SEUNG Taekwondo Academy PWA ready for offline launch.');
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

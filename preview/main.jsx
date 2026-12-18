// PREVIEW ONLY harness. Lists every dashboard page and renders it with
// preview-data/ dummy props ({...shared, ...module[component]}).
// Page code is untouched; @inertiajs/react is aliased to ./mock-inertia.jsx
// by vite.preview.config.js.
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../resources/css/app.css';
import index from '../preview-data/index.json';

const pages = import.meta.glob('../resources/js/Pages/**/*.jsx');
const dataFiles = import.meta.glob('../preview-data/*.json', { eager: true });
const data = {};
for (const [p, m] of Object.entries(dataFiles)) data[p.split('/').pop()] = m.default || m;

// Ziggy route() stub: real URLs live in docs/frontend-contract.md
window.route = (name) => (name ? '#' + name : { current: () => false, has: () => false });
window.axios = window.axios || { get: () => Promise.resolve({ data: {} }), post: () => Promise.resolve({ data: {} }) };

function App() {
    const names = Object.keys(index).sort();
    const [name, setName] = useState(() => decodeURIComponent(location.hash.slice(1)) || 'Platform/Dashboard');
    const [Page, setPage] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const meta = index[name]; if (!meta) return;
        const props = { ...(data[meta.shared] || {}), ...((data[meta.file] || {})[name] || {}) };
        window.__PREVIEW_PROPS__ = props; window.__PREVIEW_PAGE__ = name;
        location.hash = encodeURIComponent(name);
        const load = pages[`../resources/js/Pages/${name}.jsx`];
        if (!load) { setError('No file for ' + name); setPage(null); return; }
        setError('');
        load().then((m) => setPage(() => (p) => React.createElement(m.default, props))).catch((e) => setError(String(e)));
    }, [name]);
    return (
        <div>
            <div style={{ position: 'fixed', zIndex: 99999, right: 8, bottom: 8, background: '#411550', color: '#fff', padding: 8, borderRadius: 10, font: '13px sans-serif' }}>
                Preview page:{' '}
                <select value={name} onChange={(e) => setName(e.target.value)} style={{ maxWidth: 260 }}>
                    {names.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
            </div>
            {error ? <pre style={{ padding: 24 }}>{error}</pre> : Page ? <Page /> : <p style={{ padding: 24 }}>Loading…</p>}
        </div>
    );
}
createRoot(document.getElementById('app')).render(<App />);

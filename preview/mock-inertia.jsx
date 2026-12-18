// PREVIEW ONLY. This file does NOT exist in the real Scalenow Bd project.
// It stands in for @inertiajs/react so the exact dashboard pages can run
// without the Laravel backend (Google AI Studio / plain Vite).
// When the redesign goes back into the main project, this whole preview/
// folder is deleted and the real @inertiajs/react is used again.
// Do not change page code to fit this mock; page code is the contract.
import React, { useState } from 'react';

export const Head = () => null;

export function Link({ href, children, method, as, data, preserveScroll, preserveState, only, replace, onSuccess, ...rest }) {
    return <a href={typeof href === 'string' ? href : '#'} onClick={(e) => { if (!href || href === '#') e.preventDefault(); rest.onClick && rest.onClick(e); }} {...rest}>{children}</a>;
}

export function usePage() {
    return { props: window.__PREVIEW_PROPS__ || {}, url: window.location.pathname + window.location.search, component: window.__PREVIEW_PAGE__ || '' };
}

const noop = (name) => (...args) => { console.log('[preview] router.' + name, ...args); const o = args.find((a) => a && typeof a === 'object' && (a.onSuccess || a.onFinish)); if (o) { o.onSuccess && o.onSuccess(); o.onFinish && o.onFinish(); } };
export const router = { visit: noop('visit'), get: noop('get'), post: noop('post'), put: noop('put'), patch: noop('patch'), delete: noop('delete'), reload: noop('reload'), replace: noop('replace'), on: () => () => {}, cancel: () => {} };

export function useForm(initial = {}) {
    const [data, setDataState] = useState(typeof initial === 'function' ? initial() : initial);
    const [errors, setErrors] = useState({});
    const setData = (k, v) => setDataState((d) => (typeof k === 'object' ? { ...d, ...k } : typeof k === 'function' ? k(d) : { ...d, [k]: v }));
    const submit = (method) => (url, options = {}) => { console.log('[preview] form.' + method, url, data); options.onSuccess && options.onSuccess(); options.onFinish && options.onFinish(); };
    return { data, setData, errors, setError: (k, v) => setErrors((e) => ({ ...e, [k]: v })), clearErrors: () => setErrors({}), processing: false, progress: null, wasSuccessful: false, recentlySuccessful: false, isDirty: false, hasErrors: Object.keys(errors).length > 0,
        post: submit('post'), put: submit('put'), patch: submit('patch'), delete: submit('delete'), get: submit('get'), submit: (m, u, o) => submit(m)(u, o),
        reset: () => setDataState(typeof initial === 'function' ? initial() : initial), transform: () => {}, setDefaults: () => {}, cancel: () => {} };
}

export const createInertiaApp = () => {};
export default {};

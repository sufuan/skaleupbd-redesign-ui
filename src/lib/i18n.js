// Tiny i18n store (same pattern as TPDA e-Sheba). Translations arrive as
// Inertia shared props (decoded server-side from lang/{locale}.json) and
// are cached in localStorage keyed by translations_version, so the full
// file is not re-downloaded on every Inertia response.

let current = { locale: 'en', translations: {} };

export function initI18n({ locale, translations }) {
    if (translations) {
        current = { locale: locale || 'en', translations };
        return;
    }

    try {
        const cachedLocale = localStorage.getItem('skaleup_translations_locale');
        const cached = JSON.parse(localStorage.getItem('skaleup_translations') || '{}');
        current = { locale: cachedLocale || locale || 'en', translations: cached };
    } catch {
        current = { locale: locale || 'en', translations: {} };
    }
}

export function getLocale() {
    return current.locale;
}

export function t(key, replacements = {}) {
    let value = current.translations[key] ?? key;
    for (const [name, replacement] of Object.entries(replacements)) {
        value = value.replaceAll(`:${name}`, String(replacement));
    }
    return value;
}

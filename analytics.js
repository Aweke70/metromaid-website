/* MetroMaid GA4: optional analytics, no form values or raw URLs. */
(() => {
    'use strict';
    if (window.metroMaidAnalytics) return;
    const ID = 'G-WXD81D86SC';
    const ROOT = 'https://metromaidvalettrash.com';
    const KEY = 'metromaid-analytics-consent-v1';
    const MAX_AGE = 180 * 86400000;
    const PAGES = Object.freeze({
        '/': 'MetroMaid Valet',
        '/index.html': 'MetroMaid Valet',
        '/services.html': 'MetroMaid Services',
        '/for-property-managers.html': 'MetroMaid for Property Managers',
        '/valet-trash-service-dfw.html': 'MetroMaid DFW Valet Trash Service',
        '/valet-trash-plano.html': 'MetroMaid Plano Valet Trash Service',
        '/valet-trash-collin-county.html': 'MetroMaid Collin County Valet Trash Service'
    });
    if (!Object.hasOwn(PAGES, location.pathname)) return;
    const path = location.pathname === '/index.html' ? '/' : location.pathname;
    const browserOptOut = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
    let consent = 'unset', started = false, panel, preferenceButton;
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && ['granted', 'denied'].includes(saved.choice) &&
            Number.isFinite(saved.at) && Date.now() - saved.at >= 0 && Date.now() - saved.at < MAX_AGE)
            consent = saved.choice;
    } catch { /* No stored choice means no analytics. */ }
    if (browserOptOut()) consent = 'denied';
    window['ga-disable-' + ID] = consent !== 'granted';

    // Only named, constant sources are retained. Referrer paths/queries are never sent.
    const origins = new Map([
        ['chatgpt.com', ['chatgpt.com', 'referral']],
        ['chat.openai.com', ['chatgpt.com', 'referral']],
        ['www.google.com', ['google', 'organic']],
        ['google.com', ['google', 'organic']],
        ['www.bing.com', ['bing', 'organic']],
        ['bing.com', ['bing', 'organic']],
        ['www.facebook.com', ['facebook', 'referral']],
        ['facebook.com', ['facebook', 'referral']]
    ]);
    const utmSource = new URL(location.href).searchParams.get('utm_source');
    let referralHost = '';
    try { referralHost = new URL(document.referrer).hostname; } catch { /* Direct. */ }
    const selected = origins.get(utmSource) || origins.get(referralHost);
    const source = selected?.[0] || '(direct)';
    const medium = selected?.[1] || '(none)';
    const safeReferrer = origins.has(referralHost) ? 'https://' + referralHost + '/' : '';
    const base = Object.freeze({
        page_location: ROOT + path,
        page_title: PAGES[location.pathname],
        page_referrer: safeReferrer,
        traffic_source: source
    });
    function event(name, consultation = false) {
        if (!started || consent !== 'granted' || browserOptOut()) return false;
        // Callers cannot inject event parameters or user-entered data.
        if (!['page_view', 'generate_lead', 'proposal_request', 'phone_click'].includes(name)) return false;
        window.gtag('event', name, { ...base,
            send_to: ID,
            ...(name === 'generate_lead' ? { form_id: consultation ? 'chatbot_consultation' : 'quote_request', lead_type: consultation ? 'consultation' : 'proposal' } : {}),
            ...(name === 'proposal_request' ? { request_stage: 'started' } : {}),
            ...(name === 'phone_click' ? { contact_method: 'phone' } : {})
        });
        return true;
    }
    function start() {
        if (started || consent !== 'granted' || browserOptOut()) return;
        started = true;
        window['ga-disable-' + ID] = false;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('consent', 'default', {
            analytics_storage: 'denied', ad_storage: 'denied',
            ad_user_data: 'denied', ad_personalization: 'denied'
        });
        window.gtag('set', 'ads_data_redaction', true);
        window.gtag('set', 'url_passthrough', false);
        window.gtag('set', { ...base, send_page_view: false, allow_google_signals: false,
            allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
            campaign_source: source, campaign_medium: medium,
            campaign_name: '(not set)', campaign_id: '(not set)',
            campaign_term: '(not set)', campaign_content: '(not set)' });
        window.gtag('consent', 'update', { analytics_storage: 'granted',
            ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
        window.gtag('js', new Date());
        window.gtag('config', ID, { ...base, send_page_view: false,
            allow_google_signals: false, allow_ad_personalization_signals: false,
            cookie_flags: 'SameSite=Lax;Secure', cookie_expires: MAX_AGE / 1000,
            campaign_source: source, campaign_medium: medium,
            campaign_name: '(not set)', campaign_id: '(not set)',
            campaign_term: '(not set)', campaign_content: '(not set)',
            ignore_referrer: !safeReferrer
        });
        const script = document.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
        document.head.append(script);
        event('page_view');
    }
    function clearCookies() {
        document.cookie.split(';').forEach(part => {
            const key = part.trim().split('=')[0];
            if (!/^_ga(?:_|$)/.test(key)) return;
            ['', '; Domain=' + location.hostname, '; Domain=.' + location.hostname].forEach(domain => {
                document.cookie = key + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + domain;
            });
        });
    }
    // Withdrawal applies to other open MetroMaid tabs as well as this page.
    window.addEventListener('storage', e => {
        if (e.key !== KEY && e.key !== null) return;
        let next = null;
        try { next = JSON.parse(e.newValue); } catch { /* Cleared/invalid preference means no consent. */ }
        if (next?.choice === 'granted' && !browserOptOut()) return;
        consent = 'denied';
        window['ga-disable-' + ID] = true;
        clearCookies();
        if (started) location.reload();
    });
    function choose(choice) {
        consent = browserOptOut() ? 'denied' : choice;
        try { localStorage.setItem(KEY, JSON.stringify({ choice: consent, at: Date.now() })); } catch { /* Session-only choice. */ }
        if (consent === 'granted') start();
        else {
            window['ga-disable-' + ID] = true;
            clearCookies();
            // No denied-consent pings. Reload unloads the already accepted tag.
            if (started) { location.reload(); return; }
        }
        if (panel) panel.hidden = true;
        preferenceButton?.focus({ preventScroll: true });
    }
    function ready() {
        preferenceButton = document.createElement('button');
        preferenceButton.type = 'button';
        preferenceButton.className = 'mm-privacy-button';
        preferenceButton.textContent = 'Privacy & analytics';
        preferenceButton.setAttribute('aria-controls', 'mm-privacy');
        panel = document.createElement('section');
        panel.id = 'mm-privacy';
        panel.className = 'mm-privacy-panel';
        panel.setAttribute('aria-label', 'Privacy and optional analytics');
        panel.innerHTML = '<h2>Optional website analytics</h2>' +
            '<p>With your permission, MetroMaid uses Google Analytics to measure page visits, quote-request success and phone-link clicks. You can use the whole site without analytics.</p>' +
            '<details><summary>Privacy notice</summary><p>Updated December 16, 2026. Analytics stays off until you choose Allow analytics. After acceptance, Google receives a cookie-based identifier, browser/device information, clean page paths and fixed event labels. Google also receives your IP address as part of the network connection; GA4 does not log or store individual IP addresses. This setup disables advertising personalization and Google Signals.</p>' +
            '<p>We do not send form names, email addresses, phone numbers, community details, messages, URL query strings or URL fragments to Analytics. Only named referral sources such as ChatGPT, Google and Bing are retained; referrer paths and queries are excluded. Choosing Reject analytics, Global Privacy Control or Do Not Track keeps analytics off. You can change your choice here; we remember it for up to 180 days and remove Analytics cookies when you reject.</p>' +
            '<p>Information you submit in the quote form goes to Formspree and MetroMaid so we can respond to your request, independently of Analytics. For privacy questions, contact MetroMaid using the existing contact details on this site. Browser and hosting logs are handled by their respective providers.</p>' +
            '<p><a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses site data</a> · <a href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">Formspree privacy policy</a> · <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google Analytics opt-out</a></p></details>' +
            '<p class="mm-privacy-status" role="status"></p><div class="mm-privacy-actions"><button type="button" data-mm-choice="denied">Reject analytics</button><button type="button" data-mm-choice="granted">Allow analytics</button><button type="button" data-mm-close>Close</button></div>';
        const status = panel.querySelector('.mm-privacy-status');
        const open = () => {
            status.textContent = browserOptOut() ? 'Your browser privacy preference keeps analytics off.' :
                consent === 'granted' ? 'Analytics is currently allowed.' : 'Analytics is currently off.';
            panel.querySelector('[data-mm-choice="granted"]').disabled = browserOptOut();
            panel.hidden = false;
        };
        panel.querySelectorAll('[data-mm-choice]').forEach(button => button.addEventListener('click', () => choose(button.dataset.mmChoice)));
        panel.querySelector('[data-mm-close]').addEventListener('click', () => { panel.hidden = true; preferenceButton.focus(); });
        preferenceButton.addEventListener('click', open);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; preferenceButton.focus(); } });
        document.body.append(preferenceButton, panel);
        if (consent === 'unset') open(); else panel.hidden = true;
        document.addEventListener('click', e => {
            const link = e.target.closest?.('a[href]');
            if (!link) return;
            const href = link.getAttribute('href');
            // Never send phone number, link text or destination to Google.
            if (/^tel:/i.test(href)) { event('phone_click'); return; }
            const target = new URL(href, location.href);
            if (target.origin === location.origin && target.hash === '#contact') event('proposal_request');
        });
    }
    window.metroMaidAnalytics = Object.freeze({
        quoteSucceeded: () => event('generate_lead'),
        consultationSucceeded: () => event('generate_lead', true)
    });
    start();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
})();

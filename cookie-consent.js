(() => {
  'use strict';

  const GA_MEASUREMENT_ID = 'G-K2J9EYK73Q';
  const STORAGE_KEY = 'infodata_cookie_consent_v3';
  const CONSENT_VERSION = 3;

  let analyticsLoaded = false;
  let lastFocusedElement = null;
  let stylesInjected = false;

  function ensureGtagStub() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
    }
  }

  function readConsent() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.version === CONSENT_VERSION &&
        typeof parsed.analytics === 'boolean'
      ) {
        return {
          version: CONSENT_VERSION,
          necessary: true,
          analytics: parsed.analytics,
          updatedAt: parsed.updatedAt || null,
        };
      }
      return null;
    } catch (_err) {
      return null;
    }
  }

  function writeConsent(analyticsEnabled) {
    const record = {
      version: CONSENT_VERSION,
      necessary: true,
      analytics: Boolean(analyticsEnabled),
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (_err) {
      // Ignore storage failures in restricted browsing modes.
    }
    return record;
  }

  function expireCookie(name, domain) {
    const domainPart = domain ? '; domain=' + domain : '';
    document.cookie =
      name +
      '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' +
      domainPart +
      '; SameSite=Lax';
  }

  function clearAnalyticsCookies() {
    if (!document.cookie) return;
    const host = window.location.hostname;
    const domainCandidates = [undefined, host, '.' + host];
    const parts = host.split('.');
    if (parts.length > 2) {
      const rootDomain = parts.slice(-2).join('.');
      domainCandidates.push(rootDomain, '.' + rootDomain);
    }

    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i += 1) {
      const eqIndex = cookies[i].indexOf('=');
      const name = (eqIndex > -1 ? cookies[i].slice(0, eqIndex) : cookies[i]).trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat') {
        for (let j = 0; j < domainCandidates.length; j += 1) {
          expireCookie(name, domainCandidates[j]);
        }
      }
    }
  }

  function enableAnalytics() {
    ensureGtagStub();
    window['ga-disable-' + GA_MEASUREMENT_ID] = false;
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    if (!analyticsLoaded) {
      analyticsLoaded = true;
      window.gtag('js', new Date());
      window.gtag('config', GA_MEASUREMENT_ID);

      const existingScript = document.querySelector(
        'script[src*="googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID + '"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.src =
          'https://www.googletagmanager.com/gtag/js?id=' +
          encodeURIComponent(GA_MEASUREMENT_ID);
        document.head.appendChild(script);
      }
    }
  }

  function disableAnalytics() {
    ensureGtagStub();
    window['ga-disable-' + GA_MEASUREMENT_ID] = true;
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    clearAnalyticsCookies();
  }

  function applyConsent(record) {
    if (record && record.analytics) {
      enableAnalytics();
    } else {
      disableAnalytics();
    }
    updateStatusElements(record);
  }

  function updateStatusElements(record) {
    const nodes = document.querySelectorAll('[data-cookie-status]');
    if (!nodes.length) return;
    let label = 'Analytics cookies blocked until you choose';
    if (record) {
      label = record.analytics
        ? 'Current preference: Strictly Necessary + Google Analytics enabled'
        : 'Current preference: Strictly Necessary cookies only (Analytics rejected)';
    }
    for (let i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = label;
    }
  }

  function injectStyles() {
    if (stylesInjected || document.getElementById('id-cookie-consent-styles')) {
      stylesInjected = true;
      return;
    }
    stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'id-cookie-consent-styles';
    style.textContent = `
      .id-cc-root,
      .id-cc-root * {
        box-sizing: border-box;
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }

      html.id-cc-locked,
      body.id-cc-locked {
        overflow: hidden !important;
      }

      .id-cc-banner {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        z-index: 2147483640;
        min-height: 30vh;
        min-height: 30dvh;
        display: flex;
        align-items: center;
        background: #ffffff;
        border-top: 1px solid #cbd5e1;
        box-shadow: 0 -12px 36px -8px rgba(10, 31, 68, 0.16);
        color: #0f172a;
        padding: 24px 20px;
        transition: transform 0.2s ease, opacity 0.2s ease;
      }

      .id-cc-banner[hidden] {
        display: none !important;
      }

      .id-cc-banner-inner {
        width: 100%;
        max-width: 1280px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .id-cc-banner-text {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .id-cc-banner-title {
        margin: 0;
        font-size: 20px;
        font-weight: 700;
        color: #0a1f44;
        line-height: 1.3;
        letter-spacing: -0.01em;
      }

      .id-cc-banner-copy {
        font-size: 14.5px;
        line-height: 1.6;
        color: #475569;
        margin: 0;
      }

      .id-cc-banner-copy strong {
        color: #0a1f44;
        font-weight: 700;
      }

      .id-cc-banner-subcopy {
        font-size: 13.5px;
        line-height: 1.55;
        color: #64748b;
        margin: 0;
      }

      .id-cc-link {
        color: #1d4ed8;
        font-weight: 600;
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      .id-cc-link:hover {
        color: #0055ff;
      }

      .id-cc-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-start;
        gap: 12px;
        flex-shrink: 0;
      }

      .id-cc-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 10px 20px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 600;
        line-height: 1.2;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }

      .id-cc-btn-primary {
        background: #0055ff;
        color: #ffffff;
        border: 1px solid #0055ff;
      }

      .id-cc-btn-primary:hover {
        background: #0044cc;
        border-color: #0044cc;
      }

      .id-cc-btn-secondary {
        background: #ffffff;
        color: #0a1f44;
        border: 1px solid #cbd5e1;
      }

      .id-cc-btn-secondary:hover {
        background: #f8fafc;
        border-color: #94a3b8;
      }

      .id-cc-root button:focus-visible,
      .id-cc-root a:focus-visible {
        outline: 2px solid #0055ff;
        outline-offset: 2px;
      }

      .id-cc-backdrop {
        position: fixed;
        inset: 0;
        z-index: 2147483645;
        background: rgba(10, 31, 68, 0.72);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }

      .id-cc-backdrop[hidden] {
        display: none !important;
      }

      .id-cc-modal {
        width: 100%;
        max-width: 580px;
        max-height: calc(100vh - 32px);
        overflow-y: auto;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        box-shadow: 0 24px 48px -12px rgba(10, 31, 68, 0.28);
        color: #0f172a;
      }

      .id-cc-modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        padding: 22px 24px 16px;
        border-bottom: 1px solid #f1f5f9;
      }

      .id-cc-modal-title {
        margin: 0;
        font-size: 19px;
        font-weight: 700;
        color: #0a1f44;
        line-height: 1.3;
      }

      .id-cc-modal-subtitle {
        margin: 4px 0 0;
        font-size: 13.5px;
        line-height: 1.5;
        color: #64748b;
      }

      .id-cc-close {
        appearance: none;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        width: 36px;
        height: 36px;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #475569;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }

      .id-cc-close:hover {
        background: #f1f5f9;
        color: #0a1f44;
      }

      .id-cc-modal-body {
        padding: 20px 24px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .id-cc-card {
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 16px;
        background: #f8fafc;
      }

      .id-cc-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 6px;
      }

      .id-cc-card-title {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: #0a1f44;
      }

      .id-cc-always-active {
        font-size: 12px;
        font-weight: 600;
        color: #047857;
        white-space: nowrap;
      }

      .id-cc-card-desc {
        margin: 0;
        font-size: 13px;
        line-height: 1.55;
        color: #475569;
      }

      .id-cc-card-desc code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        background: #e2e8f0;
        color: #0f172a;
        padding: 1px 5px;
        border-radius: 4px;
      }

      .id-cc-switch {
        position: relative;
        width: 44px;
        height: 24px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #cbd5e1;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }

      .id-cc-switch[aria-checked="true"] {
        background: #0055ff;
        border-color: #0055ff;
      }

      .id-cc-switch-thumb {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.2);
        transition: transform 0.15s ease;
      }

      .id-cc-switch[aria-checked="true"] .id-cc-switch-thumb {
        transform: translateX(20px);
      }

      .id-cc-modal-note {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.5;
        color: #64748b;
      }

      .id-cc-modal-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 10px;
        padding: 16px 24px 22px;
        border-top: 1px solid #f1f5f9;
        background: #ffffff;
      }

      @media (min-width: 768px) {
        .id-cc-banner {
          padding: 32px 48px;
        }
        .id-cc-banner-inner {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 40px;
        }
        .id-cc-banner-text {
          max-width: 780px;
        }
        .id-cc-banner-title {
          font-size: 22px;
        }
        .id-cc-banner-copy {
          font-size: 15px;
        }
        .id-cc-actions {
          justify-content: flex-end;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .id-cc-banner,
        .id-cc-btn,
        .id-cc-switch,
        .id-cc-switch-thumb {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function syncScrollLock() {
    const modalBackdrop = document.getElementById('id-cc-backdrop');
    const isLocked = Boolean(modalBackdrop && !modalBackdrop.hidden);
    document.documentElement.classList.toggle('id-cc-locked', isLocked);
    if (document.body) {
      document.body.classList.toggle('id-cc-locked', isLocked);
    }
  }

  function trapTabWithin(container, event) {
    if (event.key !== 'Tab') return;
    const focusable = container.querySelectorAll(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function createUI() {
    if (document.getElementById('id-cc-root')) return;
    injectStyles();

    const root = document.createElement('div');
    root.id = 'id-cc-root';
    root.className = 'id-cc-root';

    const banner = document.createElement('section');
    banner.id = 'id-cc-banner';
    banner.className = 'id-cc-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.hidden = true;
    banner.innerHTML = `
      <div class="id-cc-banner-inner">
        <div class="id-cc-banner-text">
          <h2 id="id-cc-banner-title" class="id-cc-banner-title">We Value Your Privacy</h2>
          <p id="id-cc-banner-desc" class="id-cc-banner-copy">
            Info Data uses strictly necessary browser storage for core site security and saving your cookie preferences, alongside optional analytics cookies (<strong>Google Analytics</strong>) to measure site traffic and improve user experience.
          </p>
          <p class="id-cc-banner-subcopy">
            Analytics cookies remain blocked until you choose. Select <strong>Accept All</strong> to enable analytics, or open <strong>Cookie Settings</strong> to manage categories or reject non-essential cookies. Read our <a href="privacy.html#s5" class="id-cc-link">Privacy Policy</a>.
          </p>
        </div>
        <div class="id-cc-actions">
          <button type="button" class="id-cc-btn id-cc-btn-secondary" data-cc-action="open-settings">Cookie Settings</button>
          <button type="button" class="id-cc-btn id-cc-btn-primary" data-cc-action="accept">Accept All</button>
        </div>
      </div>
    `;

    const backdrop = document.createElement('div');
    backdrop.id = 'id-cc-backdrop';
    backdrop.className = 'id-cc-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <div
        id="id-cc-modal"
        class="id-cc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="id-cc-modal-title"
        aria-describedby="id-cc-modal-desc"
      >
        <div class="id-cc-modal-header">
          <div>
            <h2 id="id-cc-modal-title" class="id-cc-modal-title">Cookie Preferences</h2>
            <p id="id-cc-modal-desc" class="id-cc-modal-subtitle">
              Choose which cookies Info Data may use on this website. Google Analytics remains disabled unless you enable Analytics Cookies below.
            </p>
          </div>
          <button type="button" class="id-cc-close" data-cc-action="close-modal" aria-label="Close cookie preferences">&times;</button>
        </div>
        <div class="id-cc-modal-body">
          <div class="id-cc-card">
            <div class="id-cc-card-head">
              <h3 class="id-cc-card-title">Strictly Necessary &amp; Security Cookies</h3>
              <span class="id-cc-always-active">Always Active</span>
            </div>
            <p class="id-cc-card-desc">
              Required for essential website navigation, form security, and saving your cookie consent preference in local storage. These cannot be switched off.
            </p>
          </div>

          <div class="id-cc-card">
            <div class="id-cc-card-head">
              <h3 id="id-cc-analytics-title" class="id-cc-card-title">Analytics Cookies (Google Analytics)</h3>
              <button
                type="button"
                id="id-cc-analytics-toggle"
                class="id-cc-switch"
                role="switch"
                aria-checked="false"
                aria-labelledby="id-cc-analytics-title"
              >
                <span class="id-cc-switch-thumb" aria-hidden="true"></span>
              </button>
            </div>
            <p class="id-cc-card-desc">
              Optional first-party cookies (<code>_ga</code>, <code>_ga_*</code>) used to measure pages visited, session duration, approximate region, device/browser details, and referring URLs so we can improve our site. We never use cookies for behavioural advertising or sell analytics data.
            </p>
          </div>

          <p class="id-cc-modal-note">
            You can update or withdraw consent at any time in Section 5 of our <a href="privacy.html#s5" class="id-cc-link">Privacy Policy</a>.
          </p>
        </div>
        <div class="id-cc-modal-footer">
          <button type="button" class="id-cc-btn id-cc-btn-secondary" data-cc-action="reject">Reject Non-Essential</button>
          <button type="button" class="id-cc-btn id-cc-btn-secondary" data-cc-action="save">Save Preferences</button>
          <button type="button" class="id-cc-btn id-cc-btn-primary" data-cc-action="accept">Accept All</button>
        </div>
      </div>
    `;

    root.appendChild(banner);
    root.appendChild(backdrop);
    document.body.appendChild(root);

    const toggleBtn = document.getElementById('id-cc-analytics-toggle');
    toggleBtn.addEventListener('click', () => {
      const nextState = toggleBtn.getAttribute('aria-checked') !== 'true';
      toggleBtn.setAttribute('aria-checked', nextState ? 'true' : 'false');
    });

    root.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeModal();
        return;
      }
      const actionEl = event.target.closest('[data-cc-action]');
      if (!actionEl) return;
      const action = actionEl.getAttribute('data-cc-action');
      if (action === 'accept') {
        acceptAll();
      } else if (action === 'reject') {
        rejectAll();
      } else if (action === 'save') {
        const enabled = toggleBtn.getAttribute('aria-checked') === 'true';
        savePreferences(enabled);
      } else if (action === 'open-settings') {
        openSettings(actionEl);
      } else if (action === 'close-modal') {
        closeModal();
      }
    });

    backdrop.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      const modalEl = document.getElementById('id-cc-modal');
      if (modalEl) {
        trapTabWithin(modalEl, event);
      }
    });
  }

  function showBanner() {
    createUI();
    const bannerEl = document.getElementById('id-cc-banner');
    if (bannerEl) {
      bannerEl.hidden = false;
    }
    syncScrollLock();
  }

  function hideBanner() {
    const bannerEl = document.getElementById('id-cc-banner');
    if (bannerEl) {
      bannerEl.hidden = true;
    }
    syncScrollLock();
  }

  function openSettings(triggerEl) {
    createUI();
    lastFocusedElement =
      triggerEl instanceof HTMLElement
        ? triggerEl
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

    const current = readConsent();
    const toggleBtn = document.getElementById('id-cc-analytics-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute(
        'aria-checked',
        current && current.analytics ? 'true' : 'false'
      );
    }

    const bannerEl = document.getElementById('id-cc-banner');
    if (bannerEl) {
      bannerEl.hidden = true;
    }

    const backdrop = document.getElementById('id-cc-backdrop');
    if (backdrop) {
      backdrop.hidden = false;
      syncScrollLock();
      const closeBtn = backdrop.querySelector('.id-cc-close');
      if (closeBtn) {
        closeBtn.focus();
      }
    }
  }

  function closeModal() {
    const backdrop = document.getElementById('id-cc-backdrop');
    if (backdrop) {
      backdrop.hidden = true;
    }
    syncScrollLock();
    if (!readConsent()) {
      showBanner();
    } else if (lastFocusedElement && document.contains(lastFocusedElement)) {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  function savePreferences(analyticsEnabled) {
    const record = writeConsent(analyticsEnabled);
    applyConsent(record);
    hideBanner();
    const backdrop = document.getElementById('id-cc-backdrop');
    if (backdrop) {
      backdrop.hidden = true;
    }
    syncScrollLock();
    const bannerEl = document.getElementById('id-cc-banner');
    if (
      lastFocusedElement &&
      document.contains(lastFocusedElement) &&
      (!bannerEl || !bannerEl.contains(lastFocusedElement))
    ) {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
    return record;
  }

  function acceptAll() {
    return savePreferences(true);
  }

  function rejectAll() {
    return savePreferences(false);
  }

  function init() {
    const saved = readConsent();
    applyConsent(saved);
    if (!saved) {
      showBanner();
    }

    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-cookie-settings]');
      if (!trigger) return;
      event.preventDefault();
      openSettings(trigger);
    });
  }

  window.InfoDataCookieConsent = {
    getConsent: readConsent,
    openSettings: () => openSettings(),
    acceptAll,
    rejectAll,
    savePreferences,
  };

  // Run immediately to lock GA down before any analytics hits can occur.
  const initialConsent = readConsent();
  if (initialConsent && initialConsent.analytics) {
    enableAnalytics();
  } else {
    window['ga-disable-' + GA_MEASUREMENT_ID] = true;
    ensureGtagStub();
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

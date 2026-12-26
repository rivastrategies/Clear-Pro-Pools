/* Clear Pro Pools: reuse the original GTM container and its existing phone_click tag. */
(function () {
  'use strict';
  if (window.cppTracking) return;
  var query = new URLSearchParams(window.location.search);
  var internal = false;
  var test = query.get('cpp_test') === '1';
  try {
    if (query.get('cpp_internal') === '1') localStorage.setItem('cpp_internal', '1');
    if (query.get('cpp_internal') === '0') localStorage.removeItem('cpp_internal');
    internal = localStorage.getItem('cpp_internal') === '1';
    if (query.get('cpp_test') === '1') sessionStorage.setItem('cpp_test', '1');
    if (query.get('cpp_test') === '0') sessionStorage.removeItem('cpp_test');
    test = sessionStorage.getItem('cpp_test') === '1';
  } catch (_) {
    internal = query.get('cpp_internal') === '1';
  }
  var production = /^(www\.)?clearpropools\.com$/.test(location.hostname);
  var enabled = (production || (test && /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) && (!internal || test);
  var consentKey = 'cpp_measurement_consent_v1';
  var consentAge = 180 * 24 * 60 * 60 * 1000;
  var choice = null;
  var privacySignal = navigator.globalPrivacyControl === true;
  try {
    var saved = JSON.parse(localStorage.getItem(consentKey));
    if (saved && (saved.choice === 'granted' || saved.choice === 'denied') &&
        saved.at <= Date.now() && Date.now() - saved.at < consentAge) choice = saved.choice;
  } catch (_) {}
  if (privacySignal) choice = 'denied';
  var started = false;
  var sent = Object.create(null);
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.cppTracking = {
    test: test,
    internal: internal,
    event: function (name) {
      // Fixed event names and parameters: never send form values or mailto URLs.
      if (!started || choice !== 'granted' || sent[name] || !/^(generate_lead|email_request_prepared|email_request_open)$/.test(name)) return;
      sent[name] = true;
      // Explicit QA submissions must never become production lead conversions.
      var eventName = test ? 'cpp_form_test' : name;
      var campaignId = '';
      try {
        campaignId = window.cppCampaign && typeof window.cppCampaign.current === 'function' ? window.cppCampaign.current() : '';
      } catch (_) {}
      var payload = {
        send_to: 'G-MZHY57J14G',
        form_id: 'service-request',
        lead_method: name === 'generate_lead' ? 'formspree' : 'direct_email',
        submission_confirmed: name === 'generate_lead' ? 'true' : 'false'
      };
      if (campaignId) payload.campaign_id = campaignId;
      if (test) payload.debug_mode = true;
      gtag('event', eventName, payload);
      if (!test && name === 'generate_lead' && typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', campaignId ? { campaign_id: campaignId } : {});
      }
    }
  };
  window.gtag = window.gtag || gtag;
  // Basic consent: no Google, CallRail, Metricool, or Meta Pixel request is made before an affirmative choice.
  // Queue defaults before GTM. Personalized advertising always remains denied.
  gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  function start() {
  if (!enabled || started || choice !== 'granted' || privacySignal) return;
  started = true;
  gtag('consent', 'update', {
    analytics_storage: 'granted', ad_storage: 'granted',
    ad_user_data: 'granted', ad_personalization: 'denied'
  });
  gtag('set', 'allow_ad_personalization_signals', false);
  // GTM reads this only for explicit QA; absent for ordinary visitors.
  if (test) window.dataLayer.push({ cpp_debug_mode: true });
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-W7DQD9PF';
  document.head.appendChild(tag);
  // One company-specific CallRail installation; form capture stays disabled.
  if (production) {
    var loadCallRail = function () {
      if (document.getElementById('cpp-callrail')) return;
      var calls = document.createElement('script');
      calls.id = 'cpp-callrail';
      calls.async = true;
      calls.src = 'https://cdn.callrail.com/companies/560093907/aa5fb0947b4a84f12243/12/swap.js';
      document.body.appendChild(calls);
    };
    ready(loadCallRail);
  }
  loadMetricool();
  loadMetaPixel();
  }
  function loadMetaPixel() {
    // Meta Pixel loads only from start(), after explicit Accept. No noscript image fallback.
    if (!enabled || started !== true || choice !== 'granted' || privacySignal) return;
    if (window.__cppMetaPixelLoaded || document.getElementById('cpp-meta-pixel')) return;
    window.__cppMetaPixelLoaded = true;
    if (!window.fbq) {
      var fbq = function () {
        fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
      };
      window.fbq = fbq;
      if (!window._fbq) window._fbq = fbq;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];
    }
    var script = document.createElement('script');
    script.id = 'cpp-meta-pixel';
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    window.fbq('init', '1157010690445604');
    window.fbq('track', 'PageView');
  }
  function loadMetricool() {
    // Same production host check as the former unconditional snippet. Consent is already required by start().
    if (!production || document.getElementById('cpp-metricool') || choice !== 'granted' || privacySignal) return;
    var hash = '5b80ceb80ae8fb7e2038255cd29941dc';
    window.__rivaMetricoolLoaded = true;
    var script = document.createElement('script');
    script.id = 'cpp-metricool';
    script.async = true;
    script.src = 'https://tracker.metricool.com/resources/be.js';
    script.onload = function () {
      if (choice !== 'granted' || privacySignal || !window.beTracker) return;
      window.beTracker.t({ hash: hash });
    };
    document.head.appendChild(script);
  }
  function clearMeasurementStorage() {
    // Remove only measurement identifiers belonging to this website.
    document.cookie.split(';').forEach(function (cookie) {
      var name = cookie.split('=')[0].trim();
      if (!/^(_ga(?:_|$)|_gid$|_gat|_gcl_|calltrk[_-]|_fbp$|_fbc$)/.test(name)) return;
      ['', location.hostname, '.' + location.hostname, 'clearpropools.com', '.clearpropools.com'].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax' + (domain ? '; domain=' + domain : '');
      });
    });
    try {
      [localStorage, sessionStorage].forEach(function (storage) {
        for (var i = storage.length - 1; i >= 0; i--) {
          var key = storage.key(i);
          if (/^calltrk[_-]/.test(key)) storage.removeItem(key);
        }
      });
    } catch (_) {}
  }
  var panel;
  var opener = null;
  function syncBannerSpace() {
    if (!document.body) return;
    if (!panel || panel.hidden) {
      document.body.style.paddingBottom = '';
      document.body.classList.remove('cpp-consent-open');
      return;
    }
    document.body.classList.add('cpp-consent-open');
    document.body.style.paddingBottom = (panel.offsetHeight + 28) + 'px';
  }
  window.cppPrivacy = {
    open: function () {
      if (!panel) return;
      panel.hidden = false;
      syncBannerSpace();
      var title = panel.querySelector('h2');
      if (title) title.focus();
    },
    choose: function (value) {
      if (value !== 'granted' && value !== 'denied') return;
      choice = privacySignal ? 'denied' : value;
      try { localStorage.setItem(consentKey, JSON.stringify({ choice: choice, at: Date.now() })); } catch (_) {}
      if (panel) panel.hidden = true;
      syncBannerSpace();
      if (choice === 'granted') { start(); return; }
      clearMeasurementStorage();
      var metricool = document.getElementById('cpp-metricool');
      if (metricool) metricool.remove();
      var metaPixel = document.getElementById('cpp-meta-pixel');
      if (metaPixel) metaPixel.remove();
      if (started) {
        window['ga-disable-G-MZHY57J14G'] = true;
        gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
        location.reload(); // Unload CallRail's existing timers and restore the direct phone number.
      }
    }
  };
  window.addEventListener('storage', function (event) {
    if (event.key !== consentKey || !started) return;
    // A withdrawal in another tab must also stop this tab's measurement.
    var next;
    try { next = JSON.parse(event.newValue); } catch (_) {}
    if (!next || next.choice !== 'granted') {
      window['ga-disable-G-MZHY57J14G'] = true;
      clearMeasurementStorage();
      location.reload();
    }
  });
  if (choice !== 'granted') clearMeasurementStorage();
  start();
  ready(function () {
    var style = document.createElement('style');
    style.textContent = '#cpp-privacy{position:fixed;z-index:10000;left:12px;right:12px;bottom:12px;max-width:1080px;margin:0 auto;padding:12px 14px;background:#F4FAFA;color:#1F2E3D;border:1px solid rgba(31,46,61,.14);border-radius:14px;box-shadow:0 10px 28px rgba(19,32,43,.16);font:14px/1.45 Inter,"Segoe UI",sans-serif}#cpp-privacy[hidden]{display:none!important}#cpp-privacy .cpp-privacy-bar{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}#cpp-privacy h2{font:500 15px/1.2 "Plus Jakarta Sans",sans-serif;margin:0 0 4px;color:#1F2E3D;letter-spacing:-.03em}#cpp-privacy h2:focus{outline:3px solid #FFB020;outline-offset:3px}#cpp-privacy p{margin:0;max-width:68ch}#cpp-privacy a{color:#1F2E3D;text-decoration:underline}#cpp-privacy .choices{display:flex;gap:8px;flex-wrap:wrap}#cpp-privacy .choices button{min-width:108px;min-height:44px;border:1px solid rgba(31,46,61,.14);border-radius:999px;background:#fff;color:#1F2E3D;font:600 14px/1.2 Inter,sans-serif;padding:10px 16px;cursor:pointer}#cpp-privacy .choices button[data-choice="granted"]{background:#FFB020;border-color:#FFB020;color:#13202B}#cpp-privacy button:focus-visible,#cpp-privacy a:focus-visible{outline:3px solid #FFB020;outline-offset:3px}#cpp-privacy button:disabled{opacity:.55;cursor:default}.cpp-privacy-settings{border:0;background:none;color:inherit;text-decoration:underline;font:inherit;cursor:pointer;padding:4px}.cpp-privacy-settings:focus-visible{outline:3px solid #FFB020;outline-offset:3px}';
    document.head.appendChild(style);
    panel = document.createElement('section');
    panel.id = 'cpp-privacy';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'cpp-privacy-title');
    panel.setAttribute('aria-describedby', 'cpp-privacy-copy');
    panel.hidden = choice !== null;
    panel.innerHTML = '<div class="cpp-privacy-bar"><div><h2 id="cpp-privacy-title" tabindex="-1">Cookie Choices</h2><p id="cpp-privacy-copy">Optional measurement stays off until you choose Accept. Calling and requesting service work either way. <a href="/privacy.html">Privacy Policy</a>.</p>' +
      (privacySignal ? '<p>Your browser\'s Global Privacy Control signal is on. Optional measurement is disabled.</p>' : '') +
      '</div><div class="choices"><button type="button" class="cpp-choice" data-choice="denied">Decline</button><button type="button" class="cpp-choice" data-choice="granted"' + (privacySignal ? ' disabled aria-disabled="true"' : '') + '>Accept</button></div></div>';
    document.body.appendChild(panel);
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || panel.hidden) return;
      event.preventDefault();
      panel.hidden = true;
      syncBannerSpace();
      if (opener && typeof opener.focus === 'function') opener.focus();
    });
    panel.querySelectorAll('[data-choice]').forEach(function (button) {
      button.addEventListener('click', function () { window.cppPrivacy.choose(button.getAttribute('data-choice')); });
    });
    document.querySelectorAll('[data-privacy-settings]').forEach(function (button) {
      button.addEventListener('click', function () {
        opener = button;
        window.cppPrivacy.open();
      });
    });
    syncBannerSpace();
    window.addEventListener('resize', syncBannerSpace);
  });
})();

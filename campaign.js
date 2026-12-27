/* Capture uppercase campaign IDs for request forms and recurring-service flows. */
(function () {
  'use strict';
  var DEFAULT_ID = 'CLEARPRO-RECURRING-01';
  var STORAGE_KEY = 'cpp_campaign_id';
  var ID_PATTERN = /^[A-Z0-9][A-Z0-9._-]{0,79}$/;

  function sanitize(value) {
    if (!value) return '';
    var cleaned = String(value).trim().toUpperCase();
    return ID_PATTERN.test(cleaned) ? cleaned : '';
  }

  function readStored() {
    try { return sanitize(sessionStorage.getItem(STORAGE_KEY) || ''); } catch (_) { return ''; }
  }

  function writeStored(id) {
    try {
      if (id) sessionStorage.setItem(STORAGE_KEY, id);
    } catch (_) {}
  }

  function pathName() {
    return (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  }

  function isRecurringPath(path) {
    return path === '/weekly-pool-service' || path === '/green-to-clean' || path === '/pool-service-calculator';
  }

  function selectedService() {
    var checked = document.querySelector('input[name="service"]:checked');
    return checked ? String(checked.value || '') : '';
  }

  function isRecurringService(value) {
    return /weekly pool service|green-to-clean/i.test(value);
  }

  var params = new URLSearchParams(window.location.search);
  var incoming = sanitize(params.get('cid') || params.get('utm_campaign') || '');
  if (incoming) writeStored(incoming);

  var path = pathName();
  var campaign = incoming || readStored();
  if (!campaign && isRecurringPath(path)) campaign = DEFAULT_ID;
  if (!campaign && path === '/request-service.html') {
    var serviceParam = String(params.get('service') || '').toLowerCase();
    if (serviceParam === 'weekly' || serviceParam === 'green') campaign = DEFAULT_ID;
  }
  if (campaign) writeStored(campaign);

  window.cppCampaign = {
    defaultId: DEFAULT_ID,
    id: campaign,
    current: function () {
      var field = document.getElementById('campaign-id');
      var fromField = field ? sanitize(field.value) : '';
      return fromField || campaign || readStored() || '';
    }
  };

  function requestHref(href) {
    try {
      var url = new URL(href, window.location.origin);
      if (url.pathname !== '/request-service.html') return href;
      var id = window.cppCampaign.current();
      if (!id && isRecurringPath(path)) id = DEFAULT_ID;
      if (id && !sanitize(url.searchParams.get('cid') || '')) url.searchParams.set('cid', id);
      return url.pathname + url.search + url.hash;
    } catch (_) {
      return href;
    }
  }

  function fillHiddenField() {
    var field = document.getElementById('campaign-id');
    if (!field) return;
    var id = incoming || readStored() || campaign;
    if (!id && isRecurringService(selectedService())) id = DEFAULT_ID;
    field.value = id || '';
    window.cppCampaign.id = field.value;
    // Never write campaign data into the customer notes field.
  }

  function decorateLinks() {
    document.querySelectorAll('a[href*="request-service.html"]').forEach(function (anchor) {
      var href = anchor.getAttribute('href');
      if (!href) return;
      anchor.setAttribute('href', requestHref(href));
    });
    fillHiddenField();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorateLinks);
  } else {
    decorateLinks();
  }

  document.addEventListener('change', function (event) {
    if (event.target && event.target.name === 'service') fillHiddenField();
  });
})();

(function () {
  'use strict';

  var form = document.getElementById('estimate-form');
  var result = document.getElementById('estimate-result');
  var rangeEl = document.getElementById('estimate-range');
  var labelEl = document.getElementById('estimate-label');
  var summaryEl = document.getElementById('estimate-summary');
  var copyBtn = document.getElementById('copy-estimate');
  var copyStatus = document.getElementById('copy-status');
  var requestLink = document.getElementById('estimate-request');
  var live = document.getElementById('estimate-live');
  var weeklyOptions = document.getElementById('weekly-options');
  var weeklySite = document.getElementById('weekly-site');
  var greenOptions = document.getElementById('green-options');

  var SIZE = {
    under12: { label: 'Under 12,000 Gallons', basic: 230, plusIncluded: true },
    s12_20: { label: '12,000 To 20,000 Gallons', basic: 230, plusIncluded: false },
    s20_26: { label: '20,000 To 26,000 Gallons', basic: 245, plusIncluded: false },
    s26_32: { label: '26,000 To 32,000 Gallons', basic: 265, plusIncluded: false },
    s32plus: { label: '32,000 Gallons And Up', basic: 285, plusIncluded: false, custom: true }
  };

  function money(value) {
    return '$' + Math.round(value).toLocaleString('en-US');
  }

  function selected(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : '';
  }

  function syncFields() {
    var weekly = selected('service_type') === 'weekly';
    var green = selected('service_type') === 'green';
    weeklyOptions.hidden = !weekly;
    weeklySite.hidden = !weekly;
    greenOptions.hidden = !green;
    form.querySelectorAll('#weekly-options input, #weekly-site input').forEach(function (input) {
      input.required = weekly;
      if (!weekly) input.checked = false;
    });
    form.querySelectorAll('#green-options input[name="recovery"]').forEach(function (input) {
      input.required = green;
      if (!green) input.checked = false;
    });
    var drain = green && selected('recovery') === 'drain';
    form.querySelectorAll('#green-options input[name="drain_size"]').forEach(function (input) {
      input.required = drain;
      input.closest('label').hidden = !drain;
      if (!drain) input.checked = false;
    });
  }

  function compute() {
    var sizeKey = selected('pool_size');
    var serviceKey = selected('service_type');
    if (!sizeKey || !serviceKey) return null;
    var size = SIZE[sizeKey];
    var weekly = serviceKey === 'weekly';

    if (weekly) {
      var pack = selected('package');
      var debris = selected('debris');
      var distance = selected('distance');
      if (!pack || !debris || !distance) return null;
      var amount = size.basic;
      if (pack === 'plus' && !size.plusIncluded) amount += 15;
      if (pack === 'premium') amount += 55;
      var notes = [];
      if (debris === 'heavy') notes.push('Heavy trees or plant debris can add a modest adjustment after inspection.');
      if (distance === 'extended') notes.push('Extended coastal distance is a location adjustment. Jonathan\'s Basic reference for 99th Street and farther on Galveston Island and Sunset Cove is about $325.');
      if (size.custom) notes.push('Pools 32,000 gallons and up need a custom quote upon visual inspection. $285 is the Basic floor.');
      var rangeText = size.custom && pack === 'basic'
        ? money(amount) + ' Floor, Custom Quote Upon Visual Inspection'
        : money(amount) + ' Every 4 Weeks';
      return {
        sizeKey: sizeKey,
        serviceKey: serviceKey,
        sizeLabel: size.label,
        serviceLabel: 'Weekly Pool Service',
        detailLabel: pack.charAt(0).toUpperCase() + pack.slice(1) + ' Package',
        rangeLabel: 'Planning Rate Every 4 Weeks',
        rangeText: rangeText,
        notes: notes,
        weekly: true
      };
    }

    var recovery = selected('recovery');
    if (!recovery) return null;
    if (recovery === 'chemical') {
      return {
        sizeKey: sizeKey,
        serviceKey: serviceKey,
        sizeLabel: size.label,
        serviceLabel: 'Green To Clean Recovery',
        detailLabel: 'Cloudy Or Light Algae Recovery',
        rangeLabel: 'Recovery Planning Range',
        rangeText: 'Starts At $450, Most Recoveries $750 Minimum',
        notes: ['Planning estimate pending on-site inspection.'],
        weekly: false
      };
    }
    var drainSize = selected('drain_size');
    if (!drainSize) return null;
    var drainMin = drainSize === 'under22' ? 1800 : 2250;
    return {
      sizeKey: sizeKey,
      serviceKey: serviceKey,
      sizeLabel: drainSize === 'under22' ? 'Under 22,000 Gallons' : '22,000 Gallons And Up',
      serviceLabel: 'Full Drain And Restart',
      detailLabel: 'Drain, Pressure Wash, Chemical Wash, Fill, And Start-Up',
      rangeLabel: 'Drain And Restart Planning Minimum',
      rangeText: money(drainMin) + ' Minimum',
      notes: ['Excludes part replacement. Requires properly operating equipment and the homeowner\'s water to fill.'],
      weekly: false
    };
  }

  function summaryText(data) {
    var campaignId = 'CLEARPRO-RECURRING-01';
    try {
      if (window.cppCampaign && typeof window.cppCampaign.current === 'function' && window.cppCampaign.current()) {
        campaignId = window.cppCampaign.current();
      }
    } catch (_) {}
    return [
      'Clear Pro Pools Planning Estimate',
      'Campaign: ' + campaignId,
      'Pool Size: ' + data.sizeLabel,
      'Service Type: ' + data.serviceLabel,
      'Scope: ' + data.detailLabel,
      data.rangeLabel + ': ' + data.rangeText,
      data.notes.filter(Boolean).join(' '),
      'This is a planning estimate pending on-site water and equipment inspection. It is not a binding quote.'
    ].join('\n');
  }

  function requestUrl(data) {
    var params = new URLSearchParams();
    var campaignId = 'CLEARPRO-RECURRING-01';
    try {
      if (window.cppCampaign && typeof window.cppCampaign.current === 'function' && window.cppCampaign.current()) {
        campaignId = window.cppCampaign.current();
      }
    } catch (_) {}
    params.set('cid', campaignId);
    params.set('service', data.weekly ? 'weekly' : 'green');
    params.set('size', data.sizeKey);
    params.set('estimate', data.rangeText);
    return '/request-service.html?' + params.toString();
  }

  function render() {
    syncFields();
    var data = compute();
    if (!data) {
      result.hidden = true;
      return;
    }
    result.hidden = false;
    labelEl.textContent = data.rangeLabel;
    rangeEl.textContent = data.rangeText;
    summaryEl.textContent = summaryText(data);
    requestLink.setAttribute('href', requestUrl(data));
    live.textContent = data.rangeLabel + ': ' + data.rangeText + '. Planning estimate pending on-site inspection.';
  }

  form.addEventListener('change', render);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    render();
    if (!result.hidden) result.focus();
  });
  window.addEventListener('pageshow', render);
  render();

  copyBtn.addEventListener('click', function () {
    var data = compute();
    if (!data) return;
    var text = summaryText(data);
    function done(ok) {
      copyStatus.hidden = false;
      copyStatus.textContent = ok ? 'Estimate copied.' : 'Copy failed. Select the summary and copy it manually.';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(false); });
    } else {
      done(false);
    }
  });
})();

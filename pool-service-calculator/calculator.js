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
  var drainBand = document.getElementById('drain-band');
  var drainNote = document.getElementById('drain-band-note');
  var drainUnderChoice = document.getElementById('drain-under-choice');
  var drainOverChoice = document.getElementById('drain-over-choice');

  var SIZE = {
    under12: { label: 'Under 12,000 Gallons', basic: 230, plusIncluded: true, drain: 'under22' },
    s12_20: { label: '12,000 To 20,000 Gallons', basic: 230, plusIncluded: false, drain: 'under22' },
    s20_26: { label: '20,000 To 26,000 Gallons', basic: 245, plusIncluded: false, drain: '' },
    s26_32: { label: '26,000 To 32,000 Gallons', basic: 265, plusIncluded: false, drain: 'over22' },
    s32plus: { label: '32,000 Gallons And Up', basic: 285, plusIncluded: false, custom: true, drain: 'over22' }
  };

  var PACKAGE = { basic: 'Basic', plus: 'Plus', premium: 'Premium' };
  var DEBRIS = { standard: 'Standard Debris', heavy: 'Heavy Trees Or Plant Debris' };
  var DISTANCE = { local: 'Within The Local Route', extended: 'Outside 20 Miles Or Extended Coastal Distance' };
  var DRAIN = { under22: 'Under 22,000 Gallons', over22: '22,000 Gallons And Up' };

  function money(value) {
    return '$' + Math.round(value).toLocaleString('en-US');
  }

  function selected(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : '';
  }

  function setDrainChoice(value) {
    form.querySelectorAll('input[name="drain_size"]').forEach(function (input) {
      input.checked = input.value === value;
    });
  }

  function lockedDrainBand(sizeKey) {
    var size = SIZE[sizeKey];
    return size && size.drain ? size.drain : '';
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
    var sizeKey = selected('pool_size');
    var locked = lockedDrainBand(sizeKey);
    var needsChoice = drain && sizeKey === 's20_26';
    drainBand.hidden = !drain;
    drainUnderChoice.hidden = !needsChoice;
    drainOverChoice.hidden = !needsChoice;
    form.querySelectorAll('#green-options input[name="drain_size"]').forEach(function (input) {
      input.required = needsChoice;
      input.disabled = drain && !needsChoice;
      if (!drain) input.checked = false;
    });
    if (drain && locked) setDrainChoice(locked);
    if (drain && locked === 'under22') {
      drainNote.textContent = 'This pool size is under 22,000 gallons, so the Drain And Restart minimum is the under 22,000 gallon rate.';
    } else if (drain && locked === 'over22') {
      drainNote.textContent = 'This pool size is 22,000 gallons and up, so the Drain And Restart minimum is the 22,000 gallon and up rate.';
    } else if (needsChoice) {
      drainNote.textContent = 'This pool size crosses 22,000 gallons. Choose whether the pool is under 22,000 gallons or 22,000 gallons and up. The drain band stays tied to that choice.';
    } else if (drain) {
      drainNote.textContent = 'Choose a pool size above. Drain And Restart uses that same size, and the 22,000 gallon line sets the minimum.';
    }
  }

  function packageAmount(size, pack) {
    var amount = size.basic;
    if (pack === 'plus' && !size.plusIncluded) amount += 15;
    if (pack === 'premium') amount += 55;
    return amount;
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
      var manual = Boolean(size.custom || debris === 'heavy' || distance === 'extended');
      var notes = [];
      var rangeLabel = 'Planning Rate Every Four Weeks';
      var rangeText;
      if (size.custom) {
        rangeLabel = 'Manual Review / On-Site Inspection';
        rangeText = pack === 'basic'
          ? 'Custom Quote On Inspection. Basic Floor ' + money(size.basic) + ' Every Four Weeks'
          : 'Custom Quote On Inspection';
        notes.push('Pools 32,000 gallons and up need a custom quote after visual inspection.');
        if (pack === 'basic') notes.push('The confirmed Basic floor is ' + money(size.basic) + ' every four weeks.');
      } else if (manual) {
        rangeLabel = 'Manual Review / On-Site Inspection';
        rangeText = 'Manual Review / On-Site Inspection';
        notes.push('The confirmed ' + PACKAGE[pack] + ' rate for this pool size is ' + money(packageAmount(size, pack)) + ' every four weeks before any site adjustment.');
        if (debris === 'heavy') notes.push('Heavy trees or plant debris need an on-site inspection. No automatic debris add-on is quoted here.');
        if (distance === 'extended') notes.push('Extended route distance needs an on-site inspection. No automatic distance add-on is quoted here.');
      } else {
        rangeText = money(packageAmount(size, pack)) + ' every four weeks';
      }
      return {
        sizeKey: sizeKey,
        serviceKey: serviceKey,
        sizeLabel: size.label,
        serviceLabel: 'Weekly Pool Service',
        detailLabel: PACKAGE[pack] + ' Package',
        packageKey: pack,
        debrisKey: debris,
        debrisLabel: DEBRIS[debris],
        distanceKey: distance,
        distanceLabel: DISTANCE[distance],
        recoveryKey: '',
        drainKey: '',
        drainLabel: '',
        manualReview: manual,
        rangeLabel: rangeLabel,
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
        packageKey: '',
        debrisKey: '',
        debrisLabel: '',
        distanceKey: '',
        distanceLabel: '',
        recoveryKey: 'chemical',
        drainKey: '',
        drainLabel: '',
        manualReview: false,
        rangeLabel: 'Chemical Recovery Planning Range',
        rangeText: 'Starts At $450, Most Recoveries $750 Minimum',
        notes: ['This is the one-time chemical Green To Clean path, not a full drain and restart.', 'Planning estimate pending on-site inspection.'],
        weekly: false
      };
    }

    var drainSize = lockedDrainBand(sizeKey) || selected('drain_size');
    if (!drainSize) return null;
    var drainMin = drainSize === 'under22' ? 1800 : 2250;
    return {
      sizeKey: sizeKey,
      serviceKey: serviceKey,
      sizeLabel: size.label,
      serviceLabel: 'Full Drain And Restart',
      detailLabel: 'Drain, Pressure Wash, Chemical Wash, Fill, And Start-Up',
      packageKey: '',
      debrisKey: '',
      debrisLabel: '',
      distanceKey: '',
      distanceLabel: '',
      recoveryKey: 'full-drain',
      drainKey: drainSize,
      drainLabel: DRAIN[drainSize],
      manualReview: false,
      rangeLabel: 'Drain And Restart Planning Minimum',
      rangeText: money(drainMin) + ' Minimum',
      notes: ['This is the one-time full drain and restart path, not chemical Green To Clean recovery.', 'Excludes part replacement. Requires properly operating equipment and the homeowner\'s water to fill.'],
      weekly: false
    };
  }

  function campaignId() {
    var id = 'CLEARPRO-RECURRING-01';
    try {
      if (window.cppCampaign && typeof window.cppCampaign.current === 'function' && window.cppCampaign.current()) {
        id = window.cppCampaign.current();
      }
    } catch (_) {}
    return id;
  }

  function summaryText(data) {
    var lines = [
      'Clear Pro Pools Planning Estimate',
      'Campaign: ' + campaignId(),
      'Pool Size: ' + data.sizeLabel,
      'Service Type: ' + data.serviceLabel,
      'Scope: ' + data.detailLabel
    ];
    if (data.packageKey) lines.push('Weekly Package: ' + PACKAGE[data.packageKey]);
    if (data.recoveryKey === 'chemical') lines.push('Recovery Type: Chemical Green To Clean');
    if (data.recoveryKey === 'full-drain') lines.push('Recovery Type: Full Drain And Restart');
    if (data.drainLabel) lines.push('Drain Size Band: ' + data.drainLabel);
    if (data.debrisLabel) lines.push('Debris Or Tree Load: ' + data.debrisLabel);
    if (data.distanceLabel) lines.push('Route Distance: ' + data.distanceLabel);
    if (data.manualReview) lines.push('Manual Review: On-site inspection required before a confirmed price.');
    lines.push(data.rangeLabel + ': ' + data.rangeText);
    lines.push(data.notes.filter(Boolean).join(' '));
    lines.push('This is a planning estimate pending on-site water and equipment inspection. It is not a binding quote.');
    lines.push('Approximate planning estimate only. Final price confirmed after on-site inspection.');
    return lines.join('\n');
  }

  function requestUrl(data) {
    var params = new URLSearchParams();
    params.set('cid', campaignId());
    params.set('service', data.weekly ? 'weekly' : 'green');
    params.set('size', data.sizeKey);
    params.set('estimate', data.rangeText);
    if (data.packageKey) params.set('package', data.packageKey);
    if (data.recoveryKey) params.set('recovery', data.recoveryKey);
    if (data.drainKey) params.set('drain', data.drainKey);
    if (data.debrisKey) params.set('debris', data.debrisKey);
    if (data.distanceKey) params.set('distance', data.distanceKey);
    if (data.manualReview) params.set('review', 'inspection');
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

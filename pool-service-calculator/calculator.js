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

  var SIZE = {
    small: { label: 'Up To 12,000 Gallons', weekly: [145, 195], recovery: [295, 445] },
    medium: { label: '12,001 To 20,000 Gallons', weekly: [175, 235], recovery: [375, 575] },
    large: { label: '20,001 To 30,000 Gallons', weekly: [210, 285], recovery: [475, 725] },
    xlarge: { label: 'More Than 30,000 Gallons', weekly: [250, 345], recovery: [595, 895] }
  };

  var CONDITION = {
    clear: { label: 'Clear And Usable', weekly: 1, recovery: 0.9 },
    cloudy: { label: 'Cloudy Or Dull', weekly: 1.12, recovery: 1 },
    green: { label: 'Green Or Unusable', weekly: 1.22, recovery: 1.18 }
  };

  function money(value) {
    return '$' + Math.round(value).toLocaleString('en-US');
  }

  function selected(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : '';
  }

  function compute() {
    var sizeKey = selected('pool_size');
    var serviceKey = selected('service_type');
    var conditionKey = selected('pool_condition');
    if (!sizeKey || !serviceKey || !conditionKey) return null;

    var size = SIZE[sizeKey];
    var condition = CONDITION[conditionKey];
    var weekly = serviceKey === 'weekly';
    var base = weekly ? size.weekly : size.recovery;
    var factor = weekly ? condition.weekly : condition.recovery;
    var low = base[0] * factor;
    var high = base[1] * factor;
    var serviceLabel = weekly ? 'Weekly Pool Service' : 'Green To Clean Recovery';
    var rangeLabel = weekly ? 'Estimated Monthly Planning Range' : 'Estimated Recovery Planning Range';
    var rangeText = money(low) + ' To ' + money(high) + (weekly ? ' Per Month' : ' For Recovery');

    return {
      sizeKey: sizeKey,
      serviceKey: serviceKey,
      conditionKey: conditionKey,
      sizeLabel: size.label,
      serviceLabel: serviceLabel,
      conditionLabel: condition.label,
      rangeLabel: rangeLabel,
      rangeText: rangeText,
      weekly: weekly
    };
  }

  function summaryText(data) {
    return [
      'Clear Pro Pools Planning Estimate',
      'Campaign: CLEARPRO-RECURRING-01',
      'Pool Size: ' + data.sizeLabel,
      'Service Type: ' + data.serviceLabel,
      'Pool Condition: ' + data.conditionLabel,
      data.rangeLabel + ': ' + data.rangeText,
      'This is a planning estimate pending on-site water and equipment inspection. It is not a binding quote.'
    ].join('\n');
  }

  function requestUrl(data) {
    var params = new URLSearchParams();
    params.set('cid', 'CLEARPRO-RECURRING-01');
    params.set('service', data.weekly ? 'weekly' : 'green');
    params.set('size', data.sizeKey);
    params.set('condition', data.conditionKey);
    params.set('estimate', data.rangeText);
    return '/request-service.html?' + params.toString();
  }

  function render() {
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

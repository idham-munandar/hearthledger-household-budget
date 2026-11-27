/* HearthLedger — charts.js
   Small hand-rolled SVG charts: grouped bars for cash flow, a donut for
   category spending, progress rings for goals and a trend line for reports.
   Pure string builders — no library, no network, no canvas. */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Grouped bars: one income bar and one expense bar per month. */
  function cashFlowBars(months, moneyShort) {
    var W = 640, H = 260, base = 216, top = 18;
    var max = 1;
    months.forEach(function (m) { max = Math.max(max, m.income, m.expenses); });
    var slot = W / months.length;
    var barW = Math.min(30, slot / 4);
    var out = ['<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cash flow for the last six months">'];
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      var y = base - (base - top) * f;
      out.push('<line x1="34" y1="' + y + '" x2="' + (W - 6) + '" y2="' + y + '" class="grid"/>');
      out.push('<text x="30" y="' + (y + 4) + '" class="axis" text-anchor="end">' + esc(moneyShort(max * f)) + '</text>');
    });
    out.push('<line x1="34" y1="' + base + '" x2="' + (W - 6) + '" y2="' + base + '" class="axis-line"/>');
    months.forEach(function (m, i) {
      var cx = 34 + slot * i + slot / 2;
      var ih = (base - top) * (m.income / max);
      var eh = (base - top) * (m.expenses / max);
      out.push('<rect x="' + (cx - barW - 3) + '" y="' + (base - ih) + '" width="' + barW + '" height="' + ih + '" rx="4" class="bar-in"><title>' + esc(m.label) + ' income ' + esc(moneyShort(m.income)) + '</title></rect>');
      out.push('<rect x="' + (cx + 3) + '" y="' + (base - eh) + '" width="' + barW + '" height="' + eh + '" rx="4" class="bar-out"><title>' + esc(m.label) + ' spending ' + esc(moneyShort(m.expenses)) + '</title></rect>');
      out.push('<text x="' + cx + '" y="' + (base + 20) + '" class="axis" text-anchor="middle">' + esc(m.label) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  /* Donut of spending by category, drawn with dashed circle strokes. */
  function categoryDonut(entries, total, moneyFn) {
    var size = 190, r = 74, c = 2 * Math.PI * r, cx = size / 2;
    var out = ['<svg class="donut" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Spending by category">'];
    out.push('<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="donut-track"/>');
    var offset = 0;
    entries.forEach(function (e) {
      var frac = total > 0 ? e.value / total : 0;
      if (frac <= 0) return;
      var dash = Math.max(0, frac * c - 3);
      out.push('<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="donut-seg" stroke="' + e.color +
        '" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) +
        '" stroke-dashoffset="' + (-offset).toFixed(1) + '"><title>' + esc(e.label) + ' ' + esc(moneyFn(e.value)) + '</title></circle>');
      offset += frac * c;
    });
    out.push('<text x="' + cx + '" y="' + (cx - 6) + '" class="donut-total" text-anchor="middle">' + esc(moneyFn(total)) + '</text>');
    out.push('<text x="' + cx + '" y="' + (cx + 16) + '" class="donut-sub" text-anchor="middle">spent this month</text>');
    out.push('</svg>');
    return out.join('');
  }

  /* Progress ring used on goal cards. */
  function progressRing(pct, color, size) {
    var s = size || 84;
    var r = (s - 10) / 2, c = 2 * Math.PI * r, cx = s / 2;
    var clamped = Math.max(0, Math.min(100, pct));
    var dash = (clamped / 100) * c;
    return '<svg class="ring" viewBox="0 0 ' + s + ' ' + s + '" role="img" aria-label="' + clamped + ' percent saved">' +
      '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="ring-track"/>' +
      '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="ring-fill" stroke="' + color +
      '" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) + '"/>' +
      '<text x="' + cx + '" y="' + (cx + 5) + '" class="ring-pct" text-anchor="middle">' + clamped + '%</text></svg>';
  }

  /* Two-series trend line with a soft area fill under spending. */
  function trendLines(months, moneyShort) {
    var W = 640, H = 250, base = 208, top = 16, left = 38, right = W - 10;
    var max = 1;
    months.forEach(function (m) { max = Math.max(max, m.income, m.expenses); });
    function X(i) { return left + (right - left) * (months.length === 1 ? 0.5 : i / (months.length - 1)); }
    function Y(v) { return base - (base - top) * (v / max); }
    var out = ['<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Monthly income and spending trend">'];
    [0.5, 1].forEach(function (f) {
      var y = base - (base - top) * f;
      out.push('<line x1="' + left + '" y1="' + y + '" x2="' + right + '" y2="' + y + '" class="grid"/>');
      out.push('<text x="' + (left - 4) + '" y="' + (y + 4) + '" class="axis" text-anchor="end">' + esc(moneyShort(max * f)) + '</text>');
    });
    out.push('<line x1="' + left + '" y1="' + base + '" x2="' + right + '" y2="' + base + '" class="axis-line"/>');
    var area = months.map(function (m, i) { return (i === 0 ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(m.expenses).toFixed(1); }).join(' ');
    out.push('<path d="' + area + ' L' + X(months.length - 1) + ' ' + base + ' L' + X(0) + ' ' + base + ' Z" class="trend-area"/>');
    function series(field, cls) {
      var d = months.map(function (m, i) { return (i === 0 ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(m[field]).toFixed(1); }).join(' ');
      var s = '<path d="' + d + '" class="' + cls + '"/>';
      months.forEach(function (m, i) {
        s += '<circle cx="' + X(i) + '" cy="' + Y(m[field]) + '" r="3.5" class="' + cls + '-dot"><title>' + esc(m.label) + ' ' + esc(moneyShort(m[field])) + '</title></circle>';
      });
      return s;
    }
    out.push(series('expenses', 'trend-out'));
    out.push(series('income', 'trend-in'));
    months.forEach(function (m, i) {
      out.push('<text x="' + X(i) + '" y="' + (base + 20) + '" class="axis" text-anchor="middle">' + esc(m.label) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  window.HLCharts = {
    cashFlowBars: cashFlowBars,
    categoryDonut: categoryDonut,
    progressRing: progressRing,
    trendLines: trendLines,
    esc: esc
  };
})();

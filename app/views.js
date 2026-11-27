/* HearthLedger — views.js
   Renders each page of the site as HTML: Dashboard, Transactions, Budgets,
   Goals, Bills and Reports. Pure rendering — every action is wired in app.js
   through data-action attributes, and every figure comes from store.js. */
(function () {
  'use strict';

  var S = window.HLStore;
  var C = window.HLCharts;
  var D = window.HLData;
  var esc = C.esc;

  function catName(id) { return D.categoryById(id).name; }
  function catColor(id) { return D.categoryById(id).color; }

  function txRow(tx, withActions) {
    var income = S.isIncome(tx);
    var html = '<div class="tx-row">' +
      '<span class="tx-dot" style="background:' + catColor(tx.category) + '"></span>' +
      '<div class="tx-main"><span class="tx-desc">' + esc(tx.description) + '</span>' +
      '<span class="tx-meta">' + esc(catName(tx.category)) + ' · ' + S.prettyDate(tx.date) + '</span></div>' +
      '<span class="tx-amt ' + (income ? 'in' : 'out') + '">' + (income ? '+' : '−') + S.money(tx.amount) + '</span>';
    if (withActions) {
      html += '<div class="tx-actions">' +
        '<button type="button" class="mini-btn" data-action="tx-edit" data-id="' + tx.id + '">Edit</button>' +
        '<button type="button" class="mini-btn danger" data-action="tx-delete" data-id="' + tx.id + '">Delete</button></div>';
    }
    return html + '</div>';
  }

  function pageHead(title, sub, actionHtml) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1><p class="page-sub">' + esc(sub) + '</p></div>' +
      (actionHtml || '') + '</div>';
  }

  /* ---------------- Dashboard ---------------- */

  function dashboard() {
    var key = S.currentMonthKey();
    var t = S.totalsForMonth(key);
    var months = S.lastMonths(6);
    var savingsRate = t.income > 0 ? Math.round(((t.income - t.expenses) / t.income) * 100) : 0;
    var entries = Object.keys(t.byCategory).map(function (id) {
      return { id: id, label: catName(id), value: t.byCategory[id], color: catColor(id) };
    }).sort(function (a, b) { return b.value - a.value; });
    var legend = entries.slice(0, 6).map(function (e) {
      var pct = t.expenses > 0 ? Math.round((e.value / t.expenses) * 100) : 0;
      return '<li><span class="tx-dot" style="background:' + e.color + '"></span><span class="legend-name">' + esc(e.label) +
        '</span><span class="legend-val">' + S.money(e.value) + ' · ' + pct + '%</span></li>';
    }).join('');
    var recent = S.recentTransactions(7).map(function (tx) { return txRow(tx, false); }).join('');
    var upcoming = S.get().bills.filter(function (b) { return b.paidFor !== key; })
      .sort(function (a, b) { return a.dueDay - b.dueDay; }).slice(0, 3).map(function (b) {
        var st = S.billStatus(b, key);
        return '<div class="mini-row"><div class="tx-main"><span class="tx-desc">' + esc(b.name) + '</span>' +
          '<span class="tx-meta">Due ' + S.prettyDate(S.billDueDate(b, key)) + '</span></div>' +
          '<span class="pill ' + st + '">' + (st === 'overdue' ? 'Overdue' : st === 'due-soon' ? 'Due soon' : 'Upcoming') + '</span>' +
          '<span class="tx-amt out">' + S.money(b.amount) + '</span></div>';
      }).join('');
    var watch = S.budgetRows(key).slice(0, 3).map(function (r) {
      return '<div class="watch-row"><div class="watch-top"><span>' + esc(catName(r.category)) + '</span><span>' + r.pct + '%</span></div>' +
        '<div class="bar"><span class="' + (r.pct > 100 ? 'over' : r.pct >= 75 ? 'warn' : '') + '" style="width:' + Math.min(100, r.pct) + '%"></span></div>' +
        '<span class="tx-meta">' + S.money(r.spent) + ' of ' + S.money(r.limit) + '</span></div>';
    }).join('');

    return pageHead(S.monthLabel(key) + ' at a glance', 'The Hartley household — every account, one calm page.', '') +
      '<section class="stats">' +
      statCard('Total balance', S.money(S.totalBalance()), 'Across all accounts') +
      statCard('Income this month', S.money(t.income), 'Salary & side work') +
      statCard('Spent this month', S.money(t.expenses), Object.keys(t.byCategory).length + ' categories') +
      statCard('Savings rate', savingsRate + '%', S.money(t.income - t.expenses) + ' kept this month') +
      '</section>' +
      '<section class="grid-2">' +
      '<div class="card"><div class="card-head"><h2>Cash flow</h2><span class="legend-inline"><i class="sw in"></i>Income <i class="sw out"></i>Spending</span></div>' +
      C.cashFlowBars(months, S.moneyShort) + '<p class="card-note">The last six months, side by side. Spending has stayed under income every month.</p></div>' +
      '<div class="card"><div class="card-head"><h2>Where it went</h2><a class="text-link" href="#/reports">Full report</a></div>' +
      '<div class="donut-wrap">' + C.categoryDonut(entries, t.expenses, S.money) + '<ul class="legend">' + legend + '</ul></div></div>' +
      '</section>' +
      '<section class="grid-2">' +
      '<div class="card"><div class="card-head"><h2>Recent activity</h2><a class="text-link" href="#/transactions">View all</a></div>' + recent + '</div>' +
      '<div><div class="card stack"><div class="card-head"><h2>Coming up</h2><a class="text-link" href="#/bills">All bills</a></div>' +
      (upcoming || '<p class="empty-note">Every bill this month is paid. Nicely done.</p>') + '</div>' +
      '<div class="card stack"><div class="card-head"><h2>Budget watch</h2><a class="text-link" href="#/budgets">All budgets</a></div>' + watch + '</div></div>' +
      '</section>';
  }

  function statCard(label, value, note) {
    return '<div class="stat"><span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + esc(value) +
      '</span><span class="stat-note">' + esc(note) + '</span></div>';
  }

  /* ---------------- Transactions ---------------- */

  function transactions(ui) {
    var key = S.currentMonthKey();
    var list = S.get().transactions.slice().sort(function (a, b) {
      return a.date === b.date ? (a.id < b.id ? 1 : -1) : (a.date < b.date ? 1 : -1);
    });
    var q = (ui.txQuery || '').toLowerCase();
    list = list.filter(function (tx) {
      if (ui.txCategory !== 'all' && tx.category !== ui.txCategory) return false;
      if (ui.txType === 'income' && !S.isIncome(tx)) return false;
      if (ui.txType === 'expense' && S.isIncome(tx)) return false;
      if (q && tx.description.toLowerCase().indexOf(q) === -1 && catName(tx.category).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var net = 0;
    list.forEach(function (tx) { net += S.isIncome(tx) ? tx.amount : -tx.amount; });
    var catOptions = '<option value="all">All categories</option>' + D.CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (ui.txCategory === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    var rows = list.map(function (tx) { return txRow(tx, true); }).join('');
    return pageHead('Transactions', 'Every payment in and out — search, filter, fix a typo, add what the bank missed.',
      '<button type="button" class="btn primary" data-action="tx-add">+ Add transaction</button>') +
      '<div class="card">' +
      '<div class="toolbar">' +
      '<input type="search" id="tx-search" class="input grow" placeholder="Search descriptions or categories…" value="' + esc(ui.txQuery || '') + '" aria-label="Search transactions">' +
      '<select id="tx-filter-cat" class="input" aria-label="Filter by category">' + catOptions + '</select>' +
      '<select id="tx-filter-type" class="input" aria-label="Filter by type">' +
      '<option value="all"' + (ui.txType === 'all' ? ' selected' : '') + '>Income & expenses</option>' +
      '<option value="income"' + (ui.txType === 'income' ? ' selected' : '') + '>Income only</option>' +
      '<option value="expense"' + (ui.txType === 'expense' ? ' selected' : '') + '>Expenses only</option></select>' +
      '</div>' +
      '<p class="result-line">' + list.length + ' transactions · net <strong>' + (net < 0 ? '−' : '+') + S.money(Math.abs(net)) + '</strong> · this month so far: ' + S.money(S.totalsForMonth(key).expenses) + ' spent</p>' +
      (rows || '<p class="empty-note">Nothing matches those filters yet. Try a different search, or add the transaction yourself.</p>') +
      '</div>';
  }

  /* ---------------- Budgets ---------------- */

  function budgets(ui) {
    var key = S.currentMonthKey();
    var rows = S.budgetRows(key);
    var totalLimit = 0, totalSpent = 0;
    rows.forEach(function (r) { totalLimit += r.limit; totalSpent += r.spent; });
    var cards = rows.map(function (r) {
      var cls = r.pct > 100 ? 'over' : r.pct >= 75 ? 'warn' : '';
      var foot = r.remaining >= 0
        ? '<strong>' + S.money(r.remaining) + '</strong> left to spend'
        : '<strong class="over-text">' + S.money(-r.remaining) + ' over budget</strong>';
      var body;
      if (ui.budgetEditing === r.category) {
        body = '<form class="inline-form" data-form="budget-edit" data-category="' + r.category + '">' +
          '<label>Monthly limit <input type="number" class="input" name="limit" min="0" step="1" value="' + r.limit + '" required></label>' +
          '<button type="submit" class="btn primary small">Save</button>' +
          '<button type="button" class="btn ghost small" data-action="budget-cancel">Cancel</button></form>';
      } else {
        body = '<div class="budget-foot"><span>' + foot + '</span>' +
          '<button type="button" class="mini-btn" data-action="budget-edit" data-category="' + r.category + '">Edit limit</button></div>';
      }
      return '<div class="card budget-card' + (r.pct > 100 ? ' is-over' : '') + '">' +
        '<div class="budget-top"><span class="tx-dot big" style="background:' + catColor(r.category) + '"></span>' +
        '<h2>' + esc(catName(r.category)) + '</h2><span class="budget-pct ' + cls + '">' + r.pct + '%</span></div>' +
        '<div class="bar tall"><span class="' + cls + '" style="width:' + Math.min(100, r.pct) + '%"></span></div>' +
        '<p class="budget-nums">' + S.money(r.spent) + ' <span class="muted">of</span> ' + S.money(r.limit) + '</p>' + body + '</div>';
    }).join('');
    var without = D.CATEGORIES.filter(function (c) {
      return c.kind === 'expense' && !S.budgetFor(c.id);
    });
    var addCard = '';
    if (without.length) {
      var opts = without.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
      addCard = '<div class="card budget-card add-card"><h2>Add a budget</h2>' +
        '<form data-form="budget-add" class="stack-form">' +
        '<label>Category <select class="input" name="category">' + opts + '</select></label>' +
        '<label>Monthly limit <input type="number" class="input" name="limit" min="1" step="1" placeholder="e.g. 150" required></label>' +
        '<button type="submit" class="btn primary">Add budget</button></form></div>';
    }
    return pageHead('Budgets — ' + S.monthLabel(key), 'A gentle ceiling for each kind of spending. Bars turn amber at 75% and red when a budget is passed.', '') +
      '<p class="summary-line">Together: <strong>' + S.money(totalSpent) + '</strong> spent of <strong>' + S.money(totalLimit) + '</strong> budgeted this month.</p>' +
      '<section class="grid-3">' + cards + addCard + '</section>';
  }

  /* ---------------- Goals ---------------- */

  function goals() {
    var cards = S.get().goals.map(function (g) {
      var pct = g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0;
      var done = g.saved >= g.target;
      return '<div class="card goal-card">' + C.progressRing(pct, g.color) +
        '<div class="goal-main"><h2>' + esc(g.name) + '</h2>' +
        '<p class="goal-nums"><strong>' + S.money(g.saved) + '</strong> of ' + S.money(g.target) + '</p>' +
        '<p class="tx-meta">' + (done ? 'Fully funded — congratulations!' : S.money(g.target - g.saved) + ' to go · target ' + S.prettyDate(g.deadline)) + '</p>' +
        '<form class="inline-form" data-form="goal-funds" data-id="' + g.id + '">' +
        '<label class="sr-only" for="funds-' + g.id + '">Amount to add</label>' +
        '<input id="funds-' + g.id + '" type="number" class="input" name="amount" min="1" step="1" placeholder="Add $" required>' +
        '<button type="submit" class="btn primary small">Add funds</button></form></div></div>';
    }).join('');
    return pageHead('Savings goals', 'Named pots for the things the household is working toward. Add funds whenever there is a little spare.', '') +
      '<section class="grid-2">' + cards + '</section>' +
      '<div class="card add-card"><h2>Start a new goal</h2>' +
      '<form data-form="goal-add" class="row-form">' +
      '<label>Goal name <input type="text" class="input" name="name" placeholder="e.g. Greenhouse" required></label>' +
      '<label>Target <input type="number" class="input" name="target" min="1" step="1" placeholder="1200" required></label>' +
      '<label>Already saved <input type="number" class="input" name="saved" min="0" step="1" placeholder="0"></label>' +
      '<label>Target date <input type="date" class="input" name="deadline" required></label>' +
      '<button type="submit" class="btn primary">Create goal</button></form></div>';
  }

  /* ---------------- Bills ---------------- */

  function bills() {
    var key = S.currentMonthKey();
    var list = S.get().bills.slice().sort(function (a, b) { return a.dueDay - b.dueDay; });
    var dueTotal = 0, unpaid = 0;
    list.forEach(function (b) { if (b.paidFor !== key) { dueTotal += b.amount; unpaid += 1; } });
    var rows = list.map(function (b) {
      var st = S.billStatus(b, key);
      var label = st === 'paid' ? 'Paid' : st === 'overdue' ? 'Overdue' : st === 'due-soon' ? 'Due soon' : 'Upcoming';
      return '<div class="tx-row"><span class="tx-dot" style="background:' + catColor(b.category) + '"></span>' +
        '<div class="tx-main"><span class="tx-desc">' + esc(b.name) + '</span>' +
        '<span class="tx-meta">' + esc(catName(b.category)) + ' · due ' + S.prettyDate(S.billDueDate(b, key)) + ' (day ' + b.dueDay + ' each month)</span></div>' +
        '<span class="pill ' + st + '">' + label + '</span>' +
        '<span class="tx-amt out">' + S.money(b.amount) + '</span>' +
        '<div class="tx-actions"><button type="button" class="mini-btn" data-action="bill-toggle" data-id="' + b.id + '">' +
        (st === 'paid' ? 'Mark unpaid' : 'Mark paid') + '</button></div></div>';
    }).join('');
    var catOpts = D.CATEGORIES.filter(function (c) { return c.kind === 'expense'; }).map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join('');
    return pageHead('Bills — ' + S.monthLabel(key), 'The regulars, in due-date order. Mark them paid as they leave the account so nothing surprises you.', '') +
      '<p class="summary-line"><strong>' + unpaid + '</strong> bills still to pay this month, totalling <strong>' + S.money(dueTotal) + '</strong>.</p>' +
      '<div class="card">' + rows + '</div>' +
      '<div class="card add-card"><h2>Add a recurring bill</h2>' +
      '<form data-form="bill-add" class="row-form">' +
      '<label>Bill name <input type="text" class="input" name="name" placeholder="e.g. Water bill" required></label>' +
      '<label>Amount <input type="number" class="input" name="amount" min="0" step="0.01" placeholder="64.50" required></label>' +
      '<label>Due day <input type="number" class="input" name="dueDay" min="1" max="31" placeholder="15" required></label>' +
      '<label>Category <select class="input" name="category">' + catOpts + '</select></label>' +
      '<button type="submit" class="btn primary">Add bill</button></form></div>';
  }

  /* ---------------- Reports ---------------- */

  function reports(ui) {
    var key = S.shiftMonthKey(S.currentMonthKey(), ui.reportOffset || 0);
    var t = S.totalsForMonth(key);
    var months = S.lastMonths(6);
    var avgSpend = months.reduce(function (s, m) { return s + m.expenses; }, 0) / months.length;
    var totalIncome = months.reduce(function (s, m) { return s + m.income; }, 0);
    var totalSpent = months.reduce(function (s, m) { return s + m.expenses; }, 0);
    var entries = Object.keys(t.byCategory).map(function (id) {
      return { id: id, value: t.byCategory[id] };
    }).sort(function (a, b) { return b.value - a.value; });
    var top = entries.length ? catName(entries[0].id) : '—';
    var tableRows = entries.map(function (e) {
      var pct = t.expenses > 0 ? Math.round((e.value / t.expenses) * 100) : 0;
      return '<tr><td><span class="tx-dot" style="background:' + catColor(e.id) + '"></span> ' + esc(catName(e.id)) + '</td>' +
        '<td class="num">' + S.money(e.value) + '</td><td class="num">' + pct + '%</td>' +
        '<td class="bar-cell"><div class="bar"><span style="width:' + pct + '%;background:' + catColor(e.id) + '"></span></div></td></tr>';
    }).join('');
    return pageHead('Reports', 'The shape of the household\u2019s money over time — where it comes from, where it goes, what is left.', '') +
      '<section class="stats">' +
      statCard('Average monthly spending', S.money(avgSpend), 'Across the last 6 months') +
      statCard('Income, last 6 months', S.money(totalIncome), 'All sources') +
      statCard('Kept, last 6 months', S.money(totalIncome - totalSpent), 'Income minus spending') +
      statCard('Top category in ' + S.monthShortLabel(key), top, entries.length ? S.money(entries[0].value) + ' spent' : 'No spending recorded') +
      '</section>' +
      '<div class="card"><div class="card-head"><h2>Monthly trend</h2><span class="legend-inline"><i class="sw in"></i>Income <i class="sw out"></i>Spending</span></div>' +
      C.trendLines(months, S.moneyShort) + '</div>' +
      '<div class="card"><div class="card-head"><h2>Spending breakdown</h2>' +
      '<div class="month-switch"><button type="button" class="mini-btn" data-action="report-prev" ' + (ui.reportOffset <= -5 ? 'disabled' : '') + '>‹ Earlier</button>' +
      '<span class="month-name">' + S.monthLabel(key) + '</span>' +
      '<button type="button" class="mini-btn" data-action="report-next" ' + (ui.reportOffset >= 0 ? 'disabled' : '') + '>Later ›</button></div></div>' +
      '<p class="result-line">Income <strong>' + S.money(t.income) + '</strong> · Spent <strong>' + S.money(t.expenses) + '</strong> · Kept <strong>' + S.money(t.income - t.expenses) + '</strong></p>' +
      '<table class="breakdown"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Share</th><th></th></tr></thead><tbody>' + tableRows + '</tbody></table></div>';
  }

  function render(route, ui) {
    switch (route) {
      case 'transactions': return transactions(ui);
      case 'budgets': return budgets(ui);
      case 'goals': return goals();
      case 'bills': return bills();
      case 'reports': return reports(ui);
      default: return dashboard();
    }
  }

  window.HLViews = { render: render, txRow: txRow };
})();

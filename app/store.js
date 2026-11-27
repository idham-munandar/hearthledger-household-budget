/* HearthLedger — store.js
   Owns the household's books: loads and saves state in localStorage, seeds
   demo data on first run, and answers every money question the views ask. */
(function () {
  'use strict';

  var KEY = 'hearthledger.v1';
  var state = null;
  var idCounter = 0;

  function nextId(prefix) {
    idCounter += 1;
    return prefix + '-' + Date.now().toString(36) + '-' + idCounter;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.transactions)) {
          state = parsed;
          return state;
        }
      }
    } catch (err) { /* fall through to a fresh seed */ }
    state = window.HLData.seedState();
    save();
    return state;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { /* storage full/blocked: keep running in memory */ }
  }

  function reset() {
    state = window.HLData.seedState();
    save();
    return state;
  }

  function get() { return state; }

  /* ---------- formatting & dates ---------- */

  function money(n) {
    var sign = n < 0 ? '-' : '';
    var abs = Math.abs(Math.round(n * 100) / 100);
    var parts = abs.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + '$' + parts.join('.');
  }

  function moneyShort(n) {
    if (Math.abs(n) >= 1000) return '$' + (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k';
    return '$' + Math.round(n);
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function monthKeyOf(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1);
  }

  function currentMonthKey() { return monthKeyOf(new Date()); }

  function monthLabel(key) {
    var parts = key.split('-');
    return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
  }

  function monthShortLabel(key) {
    var parts = key.split('-');
    return MONTHS_SHORT[Number(parts[1]) - 1];
  }

  function shiftMonthKey(key, delta) {
    var parts = key.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1 + delta, 1);
    return monthKeyOf(d);
  }

  function prettyDate(iso) {
    var parts = iso.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return MONTHS_SHORT[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /* ---------- transactions ---------- */

  function kindOf(tx) { return window.HLData.categoryById(tx.category).kind; }
  function isIncome(tx) { return kindOf(tx) === 'income'; }

  function transactionsInMonth(key) {
    return state.transactions.filter(function (tx) { return tx.date.slice(0, 7) === key; });
  }

  function totalsForMonth(key) {
    var income = 0, expenses = 0, byCategory = {};
    transactionsInMonth(key).forEach(function (tx) {
      if (isIncome(tx)) income += tx.amount;
      else {
        expenses += tx.amount;
        byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
      }
    });
    return { income: income, expenses: expenses, byCategory: byCategory };
  }

  function lastMonths(count) {
    var out = [];
    var key = currentMonthKey();
    for (var i = count - 1; i >= 0; i--) {
      var k = shiftMonthKey(key, -i);
      var t = totalsForMonth(k);
      out.push({ key: k, label: monthShortLabel(k), income: t.income, expenses: t.expenses });
    }
    return out;
  }

  function totalBalance() {
    var bal = state.openingBalance;
    state.transactions.forEach(function (tx) { bal += isIncome(tx) ? tx.amount : -tx.amount; });
    return bal;
  }

  function recentTransactions(count) {
    return state.transactions.slice().sort(function (a, b) {
      return a.date === b.date ? (a.id < b.id ? 1 : -1) : (a.date < b.date ? 1 : -1);
    }).slice(0, count);
  }

  function addTransaction(fields) {
    var tx = {
      id: nextId('tx'),
      date: fields.date,
      description: fields.description,
      category: fields.category,
      amount: fields.amount
    };
    state.transactions.push(tx);
    save();
    return tx;
  }

  function updateTransaction(id, fields) {
    for (var i = 0; i < state.transactions.length; i++) {
      if (state.transactions[i].id === id) {
        state.transactions[i].date = fields.date;
        state.transactions[i].description = fields.description;
        state.transactions[i].category = fields.category;
        state.transactions[i].amount = fields.amount;
        save();
        return state.transactions[i];
      }
    }
    return null;
  }

  function deleteTransaction(id) {
    state.transactions = state.transactions.filter(function (tx) { return tx.id !== id; });
    save();
  }

  function findTransaction(id) {
    for (var i = 0; i < state.transactions.length; i++) if (state.transactions[i].id === id) return state.transactions[i];
    return null;
  }

  /* ---------- budgets ---------- */

  function budgetFor(category) {
    for (var i = 0; i < state.budgets.length; i++) if (state.budgets[i].category === category) return state.budgets[i];
    return null;
  }

  function setBudget(category, limit) {
    var b = budgetFor(category);
    if (b) b.limit = limit;
    else state.budgets.push({ category: category, limit: limit });
    save();
  }

  function budgetRows(key) {
    var totals = totalsForMonth(key);
    return state.budgets.map(function (b) {
      var spent = totals.byCategory[b.category] || 0;
      return {
        category: b.category,
        limit: b.limit,
        spent: spent,
        remaining: b.limit - spent,
        pct: b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0
      };
    }).sort(function (a, b) { return b.pct - a.pct; });
  }

  /* ---------- goals ---------- */

  function addGoal(fields) {
    var goal = {
      id: nextId('goal'),
      name: fields.name,
      target: fields.target,
      saved: fields.saved || 0,
      deadline: fields.deadline,
      color: fields.color || '#17604f'
    };
    state.goals.push(goal);
    save();
    return goal;
  }

  function addGoalFunds(id, amount) {
    for (var i = 0; i < state.goals.length; i++) {
      if (state.goals[i].id === id) {
        state.goals[i].saved = Math.max(0, Math.round((state.goals[i].saved + amount) * 100) / 100);
        save();
        return state.goals[i];
      }
    }
    return null;
  }

  /* ---------- bills ---------- */

  function billDueDate(bill, key) {
    var parts = key.split('-');
    var y = Number(parts[0]), m = Number(parts[1]) - 1;
    var lastDay = new Date(y, m + 1, 0).getDate();
    var d = Math.min(bill.dueDay, lastDay);
    return y + '-' + pad2(m + 1) + '-' + pad2(d);
  }

  function billStatus(bill, key) {
    if (bill.paidFor === key) return 'paid';
    var due = billDueDate(bill, key);
    var today = todayIso();
    if (due < today) return 'overdue';
    var soon = new Date();
    soon.setDate(soon.getDate() + 5);
    var soonIso = soon.getFullYear() + '-' + pad2(soon.getMonth() + 1) + '-' + pad2(soon.getDate());
    if (due <= soonIso) return 'due-soon';
    return 'upcoming';
  }

  function addBill(fields) {
    var bill = {
      id: nextId('bill'),
      name: fields.name,
      category: fields.category,
      amount: fields.amount,
      dueDay: fields.dueDay,
      paidFor: ''
    };
    state.bills.push(bill);
    save();
    return bill;
  }

  function toggleBillPaid(id, key) {
    for (var i = 0; i < state.bills.length; i++) {
      if (state.bills[i].id === id) {
        state.bills[i].paidFor = state.bills[i].paidFor === key ? '' : key;
        save();
        return state.bills[i];
      }
    }
    return null;
  }

  window.HLStore = {
    load: load, save: save, reset: reset, get: get,
    money: money, moneyShort: moneyShort,
    monthKeyOf: monthKeyOf, currentMonthKey: currentMonthKey,
    monthLabel: monthLabel, monthShortLabel: monthShortLabel, shiftMonthKey: shiftMonthKey,
    prettyDate: prettyDate, todayIso: todayIso,
    isIncome: isIncome, transactionsInMonth: transactionsInMonth, totalsForMonth: totalsForMonth,
    lastMonths: lastMonths, totalBalance: totalBalance, recentTransactions: recentTransactions,
    addTransaction: addTransaction, updateTransaction: updateTransaction,
    deleteTransaction: deleteTransaction, findTransaction: findTransaction,
    budgetFor: budgetFor, setBudget: setBudget, budgetRows: budgetRows,
    addGoal: addGoal, addGoalFunds: addGoalFunds,
    billDueDate: billDueDate, billStatus: billStatus, addBill: addBill, toggleBillPaid: toggleBillPaid
  };
})();

/* HearthLedger — data.js
   The catalogue of categories and the realistic demo dataset the app seeds
   on first run. Dates are generated relative to today, so the current month
   always has genuine-looking figures in it. */
(function () {
  'use strict';

  var CATEGORIES = [
    { id: 'salary',        name: 'Salary',        kind: 'income',  color: '#2e7d4f' },
    { id: 'side-income',   name: 'Side income',   kind: 'income',  color: '#5aa469' },
    { id: 'other-income',  name: 'Other income',  kind: 'income',  color: '#8fbc7a' },
    { id: 'groceries',     name: 'Groceries',     kind: 'expense', color: '#e9a13b' },
    { id: 'housing',       name: 'Housing',       kind: 'expense', color: '#17604f' },
    { id: 'utilities',     name: 'Utilities',     kind: 'expense', color: '#4f86c6' },
    { id: 'transport',     name: 'Transport',     kind: 'expense', color: '#7a6fc0' },
    { id: 'dining',        name: 'Dining out',    kind: 'expense', color: '#d1603d' },
    { id: 'health',        name: 'Health',        kind: 'expense', color: '#c94f6d' },
    { id: 'education',     name: 'Education',     kind: 'expense', color: '#3d9db3' },
    { id: 'entertainment', name: 'Entertainment', kind: 'expense', color: '#b3812e' },
    { id: 'shopping',      name: 'Shopping',      kind: 'expense', color: '#96604a' },
    { id: 'personal',      name: 'Personal care', kind: 'expense', color: '#6d9e6a' },
    { id: 'other',         name: 'Other',         kind: 'expense', color: '#8a8f7a' }
  ];

  function categoryById(id) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i];
    return CATEGORIES[CATEGORIES.length - 1];
  }

  /* Deterministic PRNG so every first run seeds the same believable books. */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }

  function seedState() {
    var rand = mulberry32(20261127);
    var now = new Date();
    var tx = [];
    var seq = 0;
    function add(monthOffset, day, description, category, amount) {
      var base = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
      var y = base.getFullYear(), m = base.getMonth();
      var lastDay = new Date(y, m + 1, 0).getDate();
      var d = Math.min(day, lastDay);
      if (monthOffset === 0 && d > now.getDate()) return; /* nothing from the future */
      seq += 1;
      tx.push({
        id: 'seed-' + seq,
        date: isoOf(y, m, d),
        description: description,
        category: category,
        amount: Math.round(amount * 100) / 100
      });
    }
    function between(min, max) { return min + rand() * (max - min); }
    function pick(list) { return list[Math.floor(rand() * list.length)]; }

    var groceryShops = ['Weekly groceries — GreenMart', 'Groceries — farmers market', 'Pantry restock — GreenMart', 'Groceries — Corner Store Co-op'];
    var diningSpots = ['Dinner at Saffron House', 'Brunch — Daily Grind café', 'Pizza night with the kids', 'Sushi takeaway — Umi Bar'];
    var fuelStops = ['Fuel — Shell on 5th', 'Fuel — Arco station', 'Transit pass top-up', 'Parking — city centre'];

    for (var off = 5; off >= 0; off--) {
      add(off, 1, 'Monthly salary — Northwind Studio', 'salary', 4850);
      if (off % 2 === 0) add(off, 14, 'Freelance illustration work', 'side-income', between(240, 520));
      if (off === 3) add(off, 19, 'Sold the old bookshelf', 'other-income', 65);
      add(off, 3, 'Rent — Maple Court apartment', 'housing', 1450);
      add(off, 11, 'Electric & water bill', 'utilities', between(118, 186));
      add(off, 8, 'Fiber internet', 'utilities', 59);
      add(off, 6, 'Mobile phone plan', 'utilities', 45);
      var gDays = [2, 9, 16, 23];
      for (var g = 0; g < gDays.length; g++) add(off, gDays[g] + Math.floor(rand() * 2), pick(groceryShops), 'groceries', between(96, 168));
      add(off, 5, pick(fuelStops), 'transport', between(38, 64));
      add(off, 17, pick(fuelStops), 'transport', between(36, 58));
      if (off % 2 === 1) add(off, 21, 'Car service & inspection', 'transport', between(90, 140));
      add(off, 12, pick(diningSpots), 'dining', between(28, 68));
      add(off, 25, pick(diningSpots), 'dining', between(24, 54));
      add(off, 15, 'Pharmacy — refills & vitamins', 'health', between(28, 64));
      if (off === 4) add(off, 18, 'Dental checkup — Dr. Alvarez', 'health', 120);
      if (off === 1) add(off, 9, 'Eye test & new glasses', 'health', 145);
      add(off, 7, "Kids' school supplies", 'education', between(38, 92));
      if (off % 2 === 0) add(off, 20, 'Online course — pottery basics', 'education', 49);
      add(off, 19, 'Streaming — films & music', 'entertainment', 15.99);
      if (off % 3 !== 2) add(off, 26, 'Cinema tickets — family matinee', 'entertainment', between(24, 36));
      if (off % 2 === 0) add(off, 13, 'Household supplies — Target run', 'shopping', between(42, 128));
      if (off === 2) add(off, 16, 'New running shoes', 'shopping', 110);
      if (off === 0) add(off, 22, 'Winter coats for the kids', 'shopping', 186);
      add(off, 24, 'Haircut & toiletries', 'personal', between(30, 55));
      if (off === 5) add(off, 27, 'Plumber — leaking tap repair', 'other', 95);
    }

    tx.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });

    var budgets = [
      { category: 'groceries', limit: 650 },
      { category: 'housing', limit: 1500 },
      { category: 'utilities', limit: 280 },
      { category: 'transport', limit: 240 },
      { category: 'dining', limit: 220 },
      { category: 'health', limit: 160 },
      { category: 'education', limit: 150 },
      { category: 'entertainment', limit: 120 },
      { category: 'shopping', limit: 300 },
      { category: 'personal', limit: 90 }
    ];

    var monthKey = now.getFullYear() + '-' + pad2(now.getMonth() + 1);
    function goalDate(monthsAhead) {
      var d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 15);
      return isoOf(d.getFullYear(), d.getMonth(), d.getDate());
    }
    var goals = [
      { id: 'goal-emergency', name: 'Emergency fund', target: 10000, saved: 6420, deadline: goalDate(9), color: '#17604f' },
      { id: 'goal-trip', name: 'Family trip to the coast', target: 2800, saved: 1735, deadline: goalDate(4), color: '#e9a13b' },
      { id: 'goal-washer', name: 'New washing machine', target: 750, saved: 690, deadline: goalDate(1), color: '#4f86c6' },
      { id: 'goal-education', name: "Kids' education fund", target: 5000, saved: 1280, deadline: goalDate(14), color: '#c94f6d' }
    ];

    var bills = [
      { id: 'bill-rent', name: 'Rent — Maple Court', category: 'housing', amount: 1450, dueDay: 3, paidFor: monthKey },
      { id: 'bill-internet', name: 'Fiber internet', category: 'utilities', amount: 59, dueDay: 8, paidFor: monthKey },
      { id: 'bill-electric', name: 'Electric & water', category: 'utilities', amount: 164, dueDay: 11, paidFor: monthKey },
      { id: 'bill-streaming', name: 'Streaming — films & music', category: 'entertainment', amount: 15.99, dueDay: 19, paidFor: monthKey },
      { id: 'bill-gym', name: 'Gym membership', category: 'health', amount: 39, dueDay: 22, paidFor: '' },
      { id: 'bill-insurance', name: 'Car insurance', category: 'transport', amount: 112, dueDay: 26, paidFor: '' },
      { id: 'bill-phone', name: 'Mobile phone plan', category: 'utilities', amount: 45, dueDay: 28, paidFor: '' }
    ];

    return {
      version: 1,
      openingBalance: 2340.55,
      transactions: tx,
      budgets: budgets,
      goals: goals,
      bills: bills
    };
  }

  window.HLData = {
    CATEGORIES: CATEGORIES,
    categoryById: categoryById,
    seedState: seedState
  };
})();

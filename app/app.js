/* HearthLedger — app.js
   The conductor: hash routing between the six pages, the add/edit
   transaction modal, and every click, input and form the views raise. */
(function () {
  'use strict';

  var S = window.HLStore;
  var V = window.HLViews;
  var D = window.HLData;
  var esc = window.HLCharts.esc;

  var ui = {
    txQuery: '',
    txCategory: 'all',
    txType: 'all',
    budgetEditing: null,
    reportOffset: 0
  };

  var viewEl = document.getElementById('view');
  var modalRoot = document.getElementById('modal-root');

  function currentRoute() {
    var h = window.location.hash.replace(/^#\/?/, '');
    var known = ['dashboard', 'transactions', 'budgets', 'goals', 'bills', 'reports'];
    return known.indexOf(h) >= 0 ? h : 'dashboard';
  }

  function render() {
    var route = currentRoute();
    var keepSearchFocus = document.activeElement && document.activeElement.id === 'tx-search';
    viewEl.innerHTML = V.render(route, ui);
    document.querySelectorAll('[data-route]').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === route);
    });
    document.getElementById('topbar-month').textContent = S.monthLabel(S.currentMonthKey());
    var key = S.currentMonthKey();
    var t = S.totalsForMonth(key);
    document.getElementById('side-summary').innerHTML =
      '<span class="side-card-label">This month</span>' +
      '<strong>' + S.money(t.income - t.expenses) + ' kept</strong>' +
      '<span>' + S.money(t.expenses) + ' spent of ' + S.money(t.income) + ' earned</span>';
    if (keepSearchFocus) {
      var input = document.getElementById('tx-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
    window.scrollTo(0, 0);
  }

  /* ---------------- transaction modal ---------------- */

  function categoryOptions(kind, selected) {
    return D.CATEGORIES.filter(function (c) { return c.kind === kind; }).map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  }

  function openTxModal(tx) {
    var isEdit = !!tx;
    var kind = isEdit ? D.categoryById(tx.category).kind : 'expense';
    modalRoot.innerHTML =
      '<div class="modal-overlay" data-action="modal-close">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + (isEdit ? 'Edit transaction' : 'Add transaction') + '">' +
      '<h2>' + (isEdit ? 'Edit transaction' : 'Add a transaction') + '</h2>' +
      '<form data-form="tx-save">' +
      '<input type="hidden" name="id" value="' + (isEdit ? tx.id : '') + '">' +
      '<label>Type <select class="input" id="tx-kind" name="kind">' +
      '<option value="expense"' + (kind === 'expense' ? ' selected' : '') + '>Expense</option>' +
      '<option value="income"' + (kind === 'income' ? ' selected' : '') + '>Income</option></select></label>' +
      '<label>Category <select class="input" id="tx-category" name="category">' +
      categoryOptions(kind, isEdit ? tx.category : undefined) + '</select></label>' +
      '<label>Description <input type="text" class="input" name="description" placeholder="e.g. Weekly groceries" value="' +
      (isEdit ? esc(tx.description) : '') + '" required></label>' +
      '<div class="form-2col">' +
      '<label>Amount <input type="number" class="input" name="amount" min="0.01" step="0.01" placeholder="0.00" value="' +
      (isEdit ? tx.amount : '') + '" required></label>' +
      '<label>Date <input type="date" class="input" name="date" value="' + (isEdit ? tx.date : S.todayIso()) + '" required></label>' +
      '</div>' +
      '<div class="modal-actions">' +
      '<button type="button" class="btn ghost" data-action="modal-close">Cancel</button>' +
      '<button type="submit" class="btn primary">' + (isEdit ? 'Save changes' : 'Add transaction') + '</button>' +
      '</div></form></div></div>';
    var first = modalRoot.querySelector('input[name="description"]');
    if (first) first.focus();
  }

  function closeModal() { modalRoot.innerHTML = ''; }

  /* ---------------- events ---------------- */

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (el) {
      var action = el.getAttribute('data-action');
      if (action === 'tx-add') { openTxModal(null); return; }
      if (action === 'tx-edit') { var tx = S.findTransaction(el.getAttribute('data-id')); if (tx) openTxModal(tx); return; }
      if (action === 'tx-delete') { S.deleteTransaction(el.getAttribute('data-id')); render(); return; }
      if (action === 'modal-close') { if (ev.target === el || el.tagName === 'BUTTON') closeModal(); return; }
      if (action === 'budget-edit') { ui.budgetEditing = el.getAttribute('data-category'); render(); return; }
      if (action === 'budget-cancel') { ui.budgetEditing = null; render(); return; }
      if (action === 'bill-toggle') { S.toggleBillPaid(el.getAttribute('data-id'), S.currentMonthKey()); render(); return; }
      if (action === 'report-prev') { ui.reportOffset = Math.max(-5, ui.reportOffset - 1); render(); return; }
      if (action === 'report-next') { ui.reportOffset = Math.min(0, ui.reportOffset + 1); render(); return; }
    }
    if (ev.target.id === 'reset-data') {
      if (window.confirm('Reset the books back to the original demo data? Anything you added will be cleared.')) {
        S.reset();
        ui.budgetEditing = null;
        render();
      }
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeModal();
  });

  viewEl.addEventListener('input', function (ev) {
    if (ev.target.id === 'tx-search') { ui.txQuery = ev.target.value; render(); }
  });

  viewEl.addEventListener('change', function (ev) {
    if (ev.target.id === 'tx-filter-cat') { ui.txCategory = ev.target.value; render(); }
    if (ev.target.id === 'tx-filter-type') { ui.txType = ev.target.value; render(); }
  });

  modalRoot.addEventListener('change', function (ev) {
    if (ev.target.id === 'tx-kind') {
      var sel = document.getElementById('tx-category');
      if (sel) sel.innerHTML = categoryOptions(ev.target.value, undefined);
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    var kind = form.getAttribute('data-form');
    if (!kind) return;
    ev.preventDefault();
    var fd = new FormData(form);
    if (kind === 'tx-save') {
      var fields = {
        date: String(fd.get('date')),
        description: String(fd.get('description')).trim(),
        category: String(fd.get('category')),
        amount: Math.abs(Number(fd.get('amount')) || 0)
      };
      if (!fields.description || fields.amount <= 0) return;
      var id = String(fd.get('id') || '');
      if (id) S.updateTransaction(id, fields); else S.addTransaction(fields);
      closeModal();
      render();
    } else if (kind === 'budget-edit') {
      var limit = Number(fd.get('limit'));
      if (limit >= 0) S.setBudget(form.getAttribute('data-category'), limit);
      ui.budgetEditing = null;
      render();
    } else if (kind === 'budget-add') {
      var addLimit = Number(fd.get('limit'));
      if (addLimit > 0) S.setBudget(String(fd.get('category')), addLimit);
      render();
    } else if (kind === 'goal-funds') {
      var amt = Number(fd.get('amount'));
      if (amt > 0) S.addGoalFunds(form.getAttribute('data-id'), amt);
      render();
    } else if (kind === 'goal-add') {
      var target = Number(fd.get('target'));
      var name = String(fd.get('name')).trim();
      var deadline = String(fd.get('deadline'));
      if (name && target > 0 && deadline) {
        var colors = ['#17604f', '#e9a13b', '#4f86c6', '#c94f6d', '#7a6fc0', '#3d9db3'];
        S.addGoal({
          name: name, target: target, saved: Math.max(0, Number(fd.get('saved')) || 0),
          deadline: deadline, color: colors[S.get().goals.length % colors.length]
        });
      }
      render();
    } else if (kind === 'bill-add') {
      var bName = String(fd.get('name')).trim();
      var bAmount = Number(fd.get('amount'));
      var bDay = Math.min(31, Math.max(1, Math.round(Number(fd.get('dueDay')) || 1)));
      if (bName && bAmount > 0) {
        S.addBill({ name: bName, amount: bAmount, dueDay: bDay, category: String(fd.get('category')) });
      }
      render();
    }
  });

  window.addEventListener('hashchange', render);

  S.load();
  render();
})();

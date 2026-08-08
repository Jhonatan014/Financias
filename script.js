/* =============================================================
   Finanças+ — Lógica do aplicativo
   Organização e controle financeiro pessoal
   Dados salvos no LocalStorage. Sem backend.
   ============================================================= */

'use strict';

const STORAGE_KEY = 'financas-plus-data-v1';
const AI_KEY_STORAGE = 'financas-plus-ai-key';

/* ---------- Categorias padrão ---------- */
const DEFAULT_CATEGORIES = [
  'Alimentação', 'Transporte', 'Lazer', 'Tecnologia', 'Roupas',
  'Mercado', 'Assinaturas', 'Contas', 'Saúde', 'Educação', 'Entrada', 'Outros'
];

const CATEGORY_ICONS = {
  'Alimentação': '🍔', 'Transporte': '🚗', 'Lazer': '🎮', 'Tecnologia': '💻',
  'Roupas': '👕', 'Mercado': '🛒', 'Assinaturas': '📺', 'Contas': '📄',
  'Saúde': '💊', 'Educação': '📚', 'Entrada': '💰', 'Outros': '📦'
};

/* ---------- Estado global ---------- */
let state = {
  settings: {
    name: '',
    salary: 0,
    nubankLimit: 6500,
    magaluLimit: 4800,
    nubankDue: 10,
    nubankClose: 5,
    magaluDue: 15,
    magaluClose: 10,
    savingsGoal: 0,
    categories: [...DEFAULT_CATEGORIES],
    theme: 'light',
    privacy: false
  },
  // Mês selecionado atual: formato "YYYY-MM"
  currentMonth: null,
  // Dados por mês -> cada mês é um objeto independente
  months: {}
};

/* ---------- Elementos DOM ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

let els = {};

function cacheElements() {
  els = {
    navItems: $$('.nav-item'),
    bottomItems: $$('.bottom-item'),
    panels: $$('.panel'),
    topMonthLabel: $('#topMonthLabel'),
    topGreeting: $('#topGreeting'),
    prevMonth: $('#prevMonth'),
    nextMonth: $('#nextMonth'),
    monthPicker: $('#monthPicker'),
    monthQuick: $('#monthQuick'),
    searchInput: $('#searchInput'),
    togglePrivacy: $('#togglePrivacy'),
    toggleTheme: $('#toggleTheme'),
    toggleTheme2: $('#toggleTheme2'),
    addExpenseBtn: $('#addExpenseBtn'),
    // Dashboard
    dashBalance: $('#dashBalance'),
    dashBalanceHint: $('#dashBalanceHint'),
    dashTotalMonth: $('#dashTotalMonth'),
    dashCardMonth: $('#dashCardMonth'),
    dashPaidMonth: $('#dashPaidMonth'),
    dashPendingMonth: $('#dashPendingMonth'),
    dashCanSpend: $('#dashCanSpend'),
    dashCards: $('#dashCards'),
    alertList: $('#alertList'),
    categoryChart: $('#categoryChart'),
    evolutionChart: $('#evolutionChart'),
    cardChart: $('#cardChart'),
    flowChart: $('#flowChart'),
    monthSummary: $('#monthSummary'),
    updateBalanceBtn: $('#updateBalanceBtn'),
    // Gastos
    expenseList: $('#expenseList'),
    filterSearch: $('#filterSearch'),
    filterType: $('#filterType'),
    filterCategory: $('#filterCategory'),
    filterMethod: $('#filterMethod'),
    filterStatus: $('#filterStatus'),
    filterMin: $('#filterMin'),
    filterMax: $('#filterMax'),
    clearFilters: $('#clearFilters'),
    // Cartões
    nubankDetail: $('#nubankDetail'),
    magaluDetail: $('#magaluDetail'),
    nubankList: $('#nubankList'),
    magaluList: $('#magaluList'),
    // Parcelamentos
    parcelActive: $('#parcelActive'),
    parcelFuture: $('#parcelFuture'),
    parcelLastMonth: $('#parcelLastMonth'),
    installmentGrid: $('#installmentGrid'),
    // Faturas
    faturaNubank: $('#faturaNubank'),
    faturaMagalu: $('#faturaMagalu'),
    futureInvoices: $('#futureInvoices'),
    // Planejamento
    planForm: $('#planForm'),
    planIncome: $('#planIncome'),
    planSave: $('#planSave'),
    planTotalSpend: $('#planTotalSpend'),
    planLazer: $('#planLazer'),
    planFood: $('#planFood'),
    planOthers: $('#planOthers'),
    planComparison: $('#planComparison'),
    // Relatórios
    reportStatsTop: $('#reportStatsTop'),
    reportCategoryChart: $('#reportCategoryChart'),
    reportDetails: $('#reportDetails'),
    exportJson: $('#exportJson'),
    exportCsv: $('#exportCsv'),
    // IA
    aiAnalysis: $('#aiAnalysis'),
    refreshAi: $('#refreshAi'),
    // Config
    settingsForm: $('#settingsForm'),
    setName: $('#setName'), setSalary: $('#setSalary'),
    setNubankLimit: $('#setNubankLimit'), setMagaluLimit: $('#setMagaluLimit'),
    setNubankDue: $('#setNubankDue'), setNubankClose: $('#setNubankClose'),
    setMagaluDue: $('#setMagaluDue'), setMagaluClose: $('#setMagaluClose'),
    setSavingsGoal: $('#setSavingsGoal'), setApiKey: $('#setApiKey'),
    exportData: $('#exportData'), importData: $('#importData'), clearData: $('#clearData'),
    // Modal
    modalOverlay: $('#modalOverlay'),
    modalTitle: $('#modalTitle'),
    modalClose: $('#modalClose'),
    gastoForm: $('#gastoForm'),
    gastoId: $('#gastoId'), gastoType: $('#gastoType'), gastoMode: $('#gastoMode'), gastoCard: $('#gastoCard'),
    gastoDesc: $('#gastoDesc'), gastoValue: $('#gastoValue'), gastoDate: $('#gastoDate'),
    gastoCategory: $('#gastoCategory'), gastoMethod: $('#gastoMethod'),
    gastoParcelado: $('#gastoParcelado'), parcelFields: $('#parcelFields'),
    gastoParcelCount: $('#gastoParcelCount'), gastoCurrentParcel: $('#gastoCurrentParcel'),
    parcelPreview: $('#parcelPreview'), gastoDueDate: $('#gastoDueDate'),
    gastoNotes: $('#gastoNotes'), autoHint: $('#autoHint'), gastoSubmit: $('#gastoSubmit'),
    gastoCancel: $('#gastoCancel')
  };
}

/* =============================================================
   UTILITÁRIOS
   ============================================================= */
function fmt(v) {
  return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function monthKeyOf(dateStr) {
  return dateStr.slice(0, 7);
}

function currentMonthKey() {
  return state.currentMonth || monthKeyOf(todayISO());
}

function monthLabel(key) {
  if (!key) return '';
  const [y, m] = key.split('-').map(Number);
  const names = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  return `${names[m - 1]} ${y}`;
}

function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* Garante que existe um objeto de mês */
function getMonth(key) {
  if (!state.months[key]) {
    state.months[key] = {
      saldoInicial: 0,
      gastos: [],      // gastos manuais / entradas
      compras: [],     // compras no cartão (podem ser parceladas)
      planejamento: { income: state.settings.salary || 0, save: 0, totalSpend: 0, lazer: 0, food: 0, others: 0 },
      faturasPagas: {} // cartão -> set de meses pagos
    };
  }
  return state.months[key];
}

function getMonthSafe(key) {
  return state.months[key] || null;
}

/* =============================================================
   PERSISTÊNCIA
   ============================================================= */
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
      state.settings = { ...state.settings, ...(parsed.settings || {}) };
    }
  } catch (e) {
    console.warn('Erro ao carregar dados:', e);
  }
  if (!state.currentMonth) state.currentMonth = monthKeyOf(todayISO());
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* =============================================================
   "PARCELAS" — criação automática de parcelas futuras
   ============================================================= */
/* Sempre que uma compra parcelada é criada, geramos as parcelas nos
   meses correspondentes. Cada parcela é um "gasto" com tipo 'parcela'
   ligado à compra-mãe pelo parentId. */
function createParcelas(compra) {
  const parcelas = compra.parcelas || [];
  if (!parcelas.length) return;
  parcelas.forEach((parcela) => {
    const month = getMonth(parcela.month);
    // Remove parcelas antigas desta compra no mês (para recriação)
    month.gastos = month.gastos.filter((g) => !(g.parentId === compra.id && g.tipo === 'parcela'));
    month.gastos.push({
      id: parcela.id,
      parentId: compra.id,
      descricao: parcela.label,            // ex: "Notebook 2/6"
      valor: parcela.valor,
      data: `${parcela.month}-${String(parcela.day || 10).padStart(2, '0')}`,
      categoria: compra.categoria,
      metodo: compra.card,                 // 'Nubank' ou 'Magalu'
      tipo: 'parcela',
      parcelaNum: parcela.num,
      parcelaTotal: compra.parcelas.length,
      pago: parcela.pago || false,
      observacao: compra.observacao
    });
  });
}

/* Gera a lista de parcelas de uma compra */
function generateParcelas(compra) {
  const total = Number(compra.valor) || 0;
  const count = compra.parcelasQuant || 1;
  const current = compra.parcelaAtual || 1;
  const valorParcela = count > 0 ? total / count : total;
  const startDate = compra.data || todayISO();
  const vencDia = compra.vencimentoDia || (compra.card === 'Nubank' ? state.settings.nubankDue : state.settings.magaluDue);

  const parcelas = [];
  for (let i = 0; i < count; i++) {
    const num = i + 1;
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const dia = Math.min(vencDia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
    parcelas.push({
      id: uid(),
      num,
      label: `${compra.descricao} ${num}/${count}`,
      valor: num === count && count > 1 ? total - valorParcela * (count - 1) : valorParcela,
      month,
      day: dia,
      pago: num < current
    });
  }
  return parcelas;
}

/* =============================================================
   CÁLCULOS POR MÊS
   ============================================================= */
function getExpensesOfMonth(key) {
  const m = getMonthSafe(key);
  if (!m) return { gastos: [], total: 0, card: 0, paid: 0, pending: 0, cartaoItems: [] };

  const gastos = m.gastos || [];
  const entradas = gastos.filter((g) => g.tipo === 'entrada');
  const saidas = gastos.filter((g) => g.tipo !== 'entrada');

  const total = saidas.reduce((s, g) => s + (Number(g.valor) || 0), 0);
  const card = saidas.filter((g) => g.metodo === 'Nubank' || g.metodo === 'Magalu')
    .reduce((s, g) => s + (Number(g.valor) || 0), 0);
  const paid = saidas.filter((g) => g.pago).reduce((s, g) => s + (Number(g.valor) || 0), 0);
  const pending = total - paid;

  return { gastos, entradas, saidas, total, card, paid, pending };
}

function getIncomeOfMonth(key) {
  const m = getMonthSafe(key);
  if (!m) return 0;
  return (m.gastos || []).filter((g) => g.tipo === 'entrada').reduce((s, g) => s + (Number(g.valor) || 0), 0);
}

function getSaldo(key) {
  const m = getMonthSafe(key);
  const saldoInicial = m ? (Number(m.saldoInicial) || 0) : 0;
  const income = getIncomeOfMonth(key);
  const exp = getExpensesOfMonth(key);
  // Faturas pagas do cartão reduzem o saldo
  const faturasPagas = getFaturasPagasValor(key);
  return saldoInicial + income - exp.paid - faturasPagas;
}

/* Faturas pagas: valor das compras de cartão pagas no mês */
function getFaturasPagasValor(key) {
  const m = getMonthSafe(key);
  if (!m) return 0;
  let total = 0;
  (m.gastos || []).forEach((g) => {
    if ((g.metodo === 'Nubank' || g.metodo === 'Magalu') && g.tipo !== 'entrada' && g.pago) {
      total += Number(g.valor) || 0;
    }
  });
  return total;
}

/* =============================================================
   CARTÕES — limite, fatura, disponível
   ============================================================= */
function getCardConfig(card) {
  return card === 'Nubank' ? {
    limit: state.settings.nubankLimit,
    due: state.settings.nubankDue,
    close: state.settings.nubankClose
  } : {
    limit: state.settings.magaluLimit,
    due: state.settings.magaluDue,
    close: state.settings.magaluClose
  };
}

function getCardComprasAtuais(card, key) {
  const m = getMonthSafe(key);
  if (!m) return [];
  return (m.gastos || []).filter((g) => g.metodo === card && g.tipo !== 'entrada');
}

function getCardFatura(card, key) {
  const compras = getCardComprasAtuais(card, key);
  const valor = compras.reduce((s, g) => s + (Number(g.valor) || 0), 0);
  const count = compras.length;
  return { valor, count, compras };
}

/* Limite comprometido: soma de todas as parcelas futuras (todos os meses) */
function getCardComprometido(card) {
  let total = 0;
  Object.keys(state.months || {}).forEach((key) => {
    const m = state.months[key];
    (m.gastos || []).forEach((g) => {
      if (g.metodo === card && g.tipo === 'parcela' && !g.pago) {
        total += Number(g.valor) || 0;
      }
    });
  });
  return total;
}

function getCardDisponivel(card) {
  const cfg = getCardConfig(card);
  const comprometido = getCardComprometido(card);
  return Math.max(0, cfg.limit - comprometido);
}

/* Comprometimento futuro total (parcelas não pagas de meses futuros) */
function getComprometimentoFuturo(currentKey) {
  let total = 0;
  let lastMonth = currentKey;
  Object.keys(state.months || {}).forEach((key) => {
    if (key <= currentKey) return;
    const m = state.months[key];
    (m.gastos || []).forEach((g) => {
      if (g.tipo === 'parcela' && !g.pago) total += Number(g.valor) || 0;
    });
    if ((m.gastos || []).some((g) => g.tipo === 'parcela' && !g.pago)) lastMonth = key > lastMonth ? key : lastMonth;
  });
  return { total, lastMonth: lastMonth !== currentKey ? lastMonth : null };
}

/* =============================================================
   NAVEGAÇÃO
   ============================================================= */
function openPanel(target) {
  els.navItems.forEach((b) => b.classList.toggle('active', b.dataset.target === target));
  els.bottomItems.forEach((b) => b.classList.toggle('active', b.dataset.target === target));
  els.panels.forEach((p) => p.classList.toggle('active', p.id === target));
}

function updateMonthUI() {
  const key = currentMonthKey();
  els.topMonthLabel.textContent = monthLabel(key);
  els.monthPicker.textContent = monthLabel(key);
  const name = state.settings.name ? `, ${state.settings.name}` : '';
  els.topGreeting.textContent = `Olá${name}! 👋 Controle suas finanças`;
}

/* =============================================================
   MODAL
   ============================================================= */
function openModal(mode, opts = {}) {
  // mode: 'gasto' | 'entrada' | 'card'
  els.gastoForm.reset();
  els.gastoId.value = opts.id || '';
  els.gastoMode.value = opts.mode || 'manual';
  els.gastoCard.value = opts.card || '';
  els.gastoType.value = mode === 'entrada' ? 'entrada' : 'gasto';
  els.gastoDate.value = opts.date || todayISO();
  els.gastoMethod.value = opts.method || (mode === 'card' ? (opts.card || 'Nubank') : 'Conta');
  els.parcelFields.classList.add('hidden');
  els.gastoParcelado.checked = false;
  els.autoHint.classList.add('hidden');

  if (mode === 'entrada') {
    els.modalTitle.textContent = 'Adicionar entrada';
    els.gastoCategory.value = 'Entrada';
    els.gastoMethod.disabled = true;
    els.gastoMethod.value = 'Conta';
    els.gastoParcelado.closest('.checkbox').classList.add('hidden');
    els.gastoDueDate.closest('.field-label').classList.add('hidden');
    els.gastoParcelado.checked = false;
  } else if (mode === 'card') {
    els.modalTitle.textContent = `Comprar no cartão ${opts.card}`;
    els.gastoMethod.value = opts.card;
    els.gastoMethod.disabled = true;
    els.gastoCategory.value = '';
    els.gastoParcelado.closest('.checkbox').classList.remove('hidden');
  } else {
    els.modalTitle.textContent = opts.id ? 'Editar gasto' : 'Adicionar gasto';
    els.gastoMethod.disabled = false;
    els.gastoParcelado.closest('.checkbox').classList.remove('hidden');
    els.gastoDueDate.closest('.field-label').classList.remove('hidden');
  }

  fillCategorySelect();
  els.modalOverlay.classList.remove('hidden');
}

function closeModal() {
  els.modalOverlay.classList.add('hidden');
}

/* =============================================================
   CATEGORIAS
   ============================================================= */
function fillCategorySelect() {
  const cats = state.settings.categories || DEFAULT_CATEGORIES;
  els.gastoCategory.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  const filterCat = els.filterCategory;
  if (filterCat) {
    filterCat.innerHTML = '<option value="">Todas categorias</option>' + cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  }
}

/* =============================================================
   HANDLER DO FORMULÁRIO (gasto/entrada/compra cartão)
   ============================================================= */
function handleGastoSubmit(e) {
  e.preventDefault();
  const mode = els.gastoMode.value;
  const month = getMonth(currentMonthKey());

  const desc = els.gastoDesc.value.trim();
  const valor = Number(els.gastoValue.value) || 0;
  const data = els.gastoDate.value || todayISO();
  const categoria = els.gastoCategory.value || 'Outros';
  const observacao = els.gastoNotes.value.trim();
  const vencimento = els.gastoDueDate.value;
  const parcelado = els.gastoParcelado.checked;
  const id = els.gastoId.value || uid();

  if (mode === 'entrada') {
    const item = {
      id, tipo: 'entrada', descricao: desc, valor, data, categoria: 'Entrada',
      metodo: 'Conta', pago: true, observacao
    };
    if (els.gastoId.value) {
      const idx = month.gastos.findIndex((g) => g.id === id);
      if (idx > -1) month.gastos[idx] = item;
    } else {
      month.gastos.unshift(item);
    }
    saveState(); closeModal(); render(); return;
  }

  // GASTO ou COMPRA NO CARTÃO
  const metodo = els.gastoMethod.value;

  if (mode === 'card' || metodo === 'Nubank' || metodo === 'Magalu') {
    // Compra no cartão
    const card = els.gastoCard.value || metodo;
    const parcelasQuant = parcelado ? Math.max(1, Number(els.gastoParcelCount.value) || 1) : 1;
    const parcelaAtual = parcelado ? Math.max(1, Number(els.gastoCurrentParcel.value) || 1) : 1;
    const vencDia = (parseInt(vencimento, 10) && vencimento.length <= 2)
      ? parseInt(vencimento, 10)
      : (card === 'Nubank' ? state.settings.nubankDue : state.settings.magaluDue);

    const compra = {
      id, tipo: 'cartao', descricao: desc, valor, data, categoria, metodo: card,
      card, pago: false, observacao, parcelado,
      parcelasQuant, parcelaAtual, vencimentoDigito: vencDia
    };

    // Gera parcelas (mesmo 1x vira "parcela única")
    const parcelas = generateParcelas({ ...compra, vencimentoDia: vencDia });
    compra.parcelas = parcelas;

    // Se editando, remove parcelas antigas da compra
    if (els.gastoId.value) {
      Object.keys(state.months).forEach((k) => {
        state.months[k].gastos = state.months[k].gastos.filter((g) => !(g.parentId === id));
      });
    }

    // Guarda compra no mês da compra e cria parcelas futuras
    if (els.gastoId.value) {
      const mOrig = getMonth(monthKeyOf(data));
      const idx = mOrig.gastos.findIndex((g) => g.id === id);
      if (idx > -1) mOrig.gastos[idx] = compra;
    } else {
      month.gastos.unshift(compra);
    }
    createParcelas(compra);

    saveState(); closeModal(); render(); return;
  }

  // GASTO NORMAL (dinheiro/conta)
  const item = {
    id, tipo: 'gasto', descricao: desc, valor, data, categoria, metodo,
    pago: metodo === 'Conta' || metodo === 'Dinheiro' ? true : false,
    observacao, vencimento, parcelado: false
  };
  if (els.gastoId.value) {
    const idx = month.gastos.findIndex((g) => g.id === id);
    if (idx > -1) month.gastos[idx] = item;
  } else {
    month.gastos.unshift(item);
  }
  saveState(); closeModal(); render();
}

/* =============================================================
   PREVIEW DAS PARCELAS
   ============================================================= */
function updateParcelPreview() {
  const total = Number(els.gastoValue.value) || 0;
  const count = Math.max(1, Number(els.gastoParcelCount.value) || 1);
  const current = Math.max(1, Number(els.gastoCurrentParcel.value) || 1);
  const valorParcela = total / count;
  const rows = [];
  for (let i = 0; i < count; i++) {
    const num = i + 1;
    const v = num === count ? total - valorParcela * (count - 1) : valorParcela;
    rows.push(`${num}/${count} — ${fmt(v)}${num === current ? ' (atual)' : ''}`);
  }
  els.parcelPreview.innerHTML = rows.join('<br>');
}

/* =============================================================
   RENDERIZAÇÃO
   ============================================================= */
function render() {
  updateMonthUI();
  renderDashboard();
  renderGastos();
  renderCard('Nubank');
  renderCard('Magalu');
  renderParcelamentos();
  renderFaturas();
  renderPlanejamento();
  renderReports('month');
  renderAI();
}

/* ----- Dashboard ----- */
function renderDashboard() {
  const key = currentMonthKey();
  const exp = getExpensesOfMonth(key);
  const income = getIncomeOfMonth(key);
  const saldo = getSaldo(key);
  const plan = getMonth(key).planejamento;

  els.dashBalance.textContent = fmt(saldo);
  els.dashTotalMonth.textContent = fmt(exp.total);
  els.dashCardMonth.textContent = fmt(exp.card);
  els.dashPaidMonth.textContent = fmt(exp.paid);
  els.dashPendingMonth.textContent = fmt(exp.pending);

  const canSpend = (Number(plan.totalSpend) || 0) - exp.total;
  els.dashCanSpend.textContent = fmt(canSpend);

  // Cards
  els.dashCards.innerHTML = ['Nubank', 'Magalu'].map((c) => {
    const cfg = getCardConfig(c);
    const disp = getCardDisponivel(c);
    const fatura = getCardFatura(c, key);
    const pct = cfg.limit > 0 ? Math.round((disp / cfg.limit) * 100) : 0;
    return `
      <div class="card-detail">
        <div class="cd-head"><h3>${c === 'Nubank' ? '💳' : '🛒'} ${c}</h3>
          <button class="btn ghost" data-open-card="${c}">Ver</button></div>
        <div class="cd-stats">
          <div><span>Limite</span><strong>${fmt(cfg.limit)}</strong></div>
          <div><span>Disponível</span><strong>${fmt(disp)}</strong></div>
          <div><span>Fatura</span><strong>${fmt(fatura.valor)}</strong></div>
          <div><span>Vencimento</span><strong>dia ${cfg.due}</strong></div>
          <div><span>Fechamento</span><strong>dia ${cfg.close}</strong></div>
        </div>
        <div class="ic-progress" style="margin-top:10px"><span style="width:${pct}%"></span></div>
      </div>`;
  }).join('');

  renderAlerts(key);
  renderCharts(key);
  renderMonthSummary(key);
}

function renderAlerts(key) {
  const alerts = buildAlerts(key);
  els.alertList.innerHTML = alerts.map((a) => `
    <li>
      <span>${a.icon} ${a.msg}</span>
      <span class="tag ${a.type}">${a.level}</span>
    </li>
  `).join('') || '<li><span>🎉 Nenhum alerta. Situação tranquila.</span></li>';
}

function buildAlerts(key) {
  const alerts = [];
  const exp = getExpensesOfMonth(key);
  const plan = getMonth(key).planejamento;
  const cfgIncome = plan.income || state.settings.salary || 0;

  // Gasto acima do planejado
  if (plan.totalSpend > 0 && exp.total > plan.totalSpend) {
    alerts.push({ icon: '🔴', msg: `Gastos acima do planejado em ${fmt(exp.total - plan.totalSpend)}.`, type: 'danger', level: 'Crítico' });
  } else if (plan.totalSpend > 0 && exp.total > plan.totalSpend * 0.8) {
    alerts.push({ icon: '🟡', msg: 'Atenção: você já usou 80% do orçamento.', type: 'warn', level: 'Atenção' });
  } else {
    alerts.push({ icon: '🟢', msg: 'Gastos dentro do planejado.', type: 'success', level: 'Tranquilo' });
  }

  // Saldo baixo
  const saldo = getSaldo(key);
  if (saldo < 0) alerts.push({ icon: '🔴', msg: `Saldo negativo: ${fmt(saldo)}.`, type: 'danger', level: 'Crítico' });
  else if (saldo < 100) alerts.push({ icon: '🟡', msg: 'Saldo baixo na conta.', type: 'warn', level: 'Atenção' });

  // Limite próximo
  ['Nubank', 'Magalu'].forEach((c) => {
    const cfg = getCardConfig(c);
    const disp = getCardDisponivel(c);
    if (cfg.limit > 0 && disp < cfg.limit * 0.15) {
      alerts.push({ icon: '🟡', msg: `${c}: limite quase esgotado (${fmt(disp)} disponível).`, type: 'warn', level: 'Atenção' });
    }
  });

  // Fatura alta
  ['Nubank', 'Magalu'].forEach((c) => {
    const fatura = getCardFatura(c, key);
    const cfg = getCardConfig(c);
    if (cfg.limit > 0 && fatura.valor > cfg.limit * 0.5) {
      alerts.push({ icon: '🟠', msg: `${c}: fatura alta (${fmt(fatura.valor)}).`, type: 'warn', level: 'Atenção' });
    }
  });

  // Muitas parcelas
  const comp = getComprometimentoFuturo(key);
  if (comp.total > 0) {
    alerts.push({ icon: '📦', msg: `Você tem ${fmt(comp.total)} comprometidos em parcelas futuras.`, type: 'info', level: 'Info' });
  }

  // Gastando mais que ganha
  if (cfgIncome > 0 && exp.total > cfgIncome) {
    alerts.push({ icon: '🔴', msg: 'Você está gastando mais do que ganha.', type: 'danger', level: 'Crítico' });
  }

  return alerts;
}

function renderCharts(key) {
  const exp = getExpensesOfMonth(key);
  // Por categoria
  const catMap = {};
  exp.saidas.forEach((g) => {
    const cat = g.categoria || 'Outros';
    catMap[cat] = (catMap[cat] || 0) + (Number(g.valor) || 0);
  });
  renderBarChart(els.categoryChart, catMap);

  // Evolução mensal
  const evol = {};
  Object.keys(state.months || {}).sort().forEach((k) => {
    const e = getExpensesOfMonth(k);
    const label = monthLabel(k).split(' ')[0];
    evol[label] = e.total;
  });
  renderBarChart(els.evolutionChart, evol);

  // Faturas cartões
  renderBarChart(els.cardChart, {
    Nubank: getCardFatura('Nubank', key).valor,
    Magalu: getCardFatura('Magalu', key).valor
  });

  // Entradas x Saídas
  renderBarChart(els.flowChart, {
    Entradas: getIncomeOfMonth(key),
    Saídas: exp.total
  });
}

function renderBarChart(container, data) {
  const entries = Object.entries(data).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
  container.innerHTML = entries.map(([label, value]) => {
    const pct = Math.round((value / total) * 100);
    const icon = CATEGORY_ICONS[label] || '📦';
    return `
      <div class="bar">
        <label>${icon} ${label}</label>
        <div class="meter"><span style="width:${pct}%"></span></div>
        <div class="value">${fmt(value)}</div>
      </div>`;
  }).join('') || '<p class="muted">Sem dados.</p>';
}

function renderMonthSummary(key) {
  const exp = getExpensesOfMonth(key);
  const income = getIncomeOfMonth(key);
  const comp = getComprometimentoFuturo(key);
  const saldo = getSaldo(key);

  // Maior gasto e categoria
  const saidas = exp.saidas;
  const maior = saidas.length ? [...saidas].sort((a, b) => b.valor - a.valor)[0] : null;
  const catMap = {};
  saidas.forEach((g) => { catMap[g.categoria] = (catMap[g.categoria] || 0) + (Number(g.valor) || 0); });
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];

  const plan = getMonth(key).planejamento;
  const economizado = Math.max(0, income - exp.total);

  els.monthSummary.innerHTML = `
    <div class="sum-item"><span>💰 Quanto ganhei</span><strong>${fmt(income)}</strong></div>
    <div class="sum-item"><span>💸 Quanto gastei</span><strong>${fmt(exp.total)}</strong></div>
    <div class="sum-item"><span>🏦 Quanto economizei</span><strong>${fmt(economizado)}</strong></div>
    <div class="sum-item"><span>💳 Gastos no cartão</span><strong>${fmt(exp.card)}</strong></div>
    <div class="sum-item"><span>🏧 Gastos na conta</span><strong>${fmt(exp.total - exp.card)}</strong></div>
    <div class="sum-item"><span>📦 Em parcelas</span><strong>${fmt(exp.paid)}</strong></div>
    <div class="sum-item"><span>🏆 Maior gasto</span><strong>${maior ? (maior.descricao || '—') : '—'}</strong></div>
    <div class="sum-item"><span>🗂 Categoria principal</span><strong>${topCat ? topCat[0] : '—'}</strong></div>
    <div class="sum-item"><span>🧾 Quantidade de compras</span><strong>${saidas.length}</strong></div>
    <div class="sum-item"><span>📆 Comprometido futuro</span><strong>${fmt(comp.total)}</strong></div>
    <div class="sum-item"><span>💵 Saldo disponível</span><strong>${fmt(saldo)}</strong></div>
  `;
}

/* ----- Gastos ----- */
function renderGastos() {
  const key = currentMonthKey();
  const m = getMonth(key);
  const search = (els.searchInput.value || '').toLowerCase();
  const fType = els.filterType.value;
  const fCat = els.filterCategory.value;
  const fMethod = els.filterMethod.value;
  const fStatus = els.filterStatus.value;
  const fMin = els.filterMin.value ? Number(els.filterMin.value) : null;
  const fMax = els.filterMax.value ? Number(els.filterMax.value) : null;

  let items = (m.gastos || []).slice();

  items = items.filter((g) => {
    if (search && !(g.descricao || '').toLowerCase().includes(search)) return false;
    if (fType === 'gasto' && g.tipo === 'entrada') return false;
    if (fType === 'entrada' && g.tipo !== 'entrada') return false;
    if (fCat && g.categoria !== fCat) return false;
    if (fMethod && g.metodo !== fMethod) return false;
    if (fStatus === 'paid' && !g.pago && g.tipo !== 'entrada') return false;
    if (fStatus === 'pending' && g.pago) return false;
    if (fStatus === 'parceled' && !(g.tipo === 'parcela' || g.parcelado)) return false;
    if (fMin !== null && (Number(g.valor) || 0) < fMin) return false;
    if (fMax !== null && (Number(g.valor) || 0) > fMax) return false;
    return true;
  });

  // Ordena por data desc
  items.sort((a, b) => (b.data || '').localeCompare(a.data || ''));

  els.expenseList.innerHTML = items.map((g) => {
    const icon = CATEGORY_ICONS[g.categoria] || '📦';
    const cls = g.tipo === 'entrada' ? 'in' : 'out';
    const sign = g.tipo === 'entrada' ? '+' : '-';
    const badge = g.tipo === 'entrada' ? '<span class="badge paid">Entrada</span>'
      : g.tipo === 'parcela' ? '<span class="badge parceled">Parcela</span>'
      : g.pago ? '<span class="badge paid">Paga</span>' : '<span class="badge pending">Pendente</span>';
    const meta = `${g.data ? g.data.split('-').reverse().join('/') : ''} • ${g.metodo || ''} ${g.categoria ? '• ' + g.categoria : ''}`;
    return `
      <div class="expense-item">
        <div class="ex-icon">${icon}</div>
        <div class="ex-body">
          <strong>${g.descricao || 'Sem descrição'}</strong>
          <div class="ex-meta">${meta} ${badge}</div>
        </div>
        <div class="ex-value ${cls}">${sign}${fmt(g.valor)}</div>
        <div class="ex-actions">
          <button data-edit="${g.id}">✏️</button>
          <button data-del="${g.id}">🗑</button>
        </div>
      </div>`;
  }).join('') || '<p class="muted">Nenhum registro neste mês.</p>';
}

/* ----- Cartões ----- */
function renderCard(card) {
  const key = currentMonthKey();
  const cfg = getCardConfig(card);
  const disp = getCardDisponivel(card);
  const fatura = getCardFatura(card, key);
  const detail = card === 'Nubank' ? els.nubankDetail : els.magaluDetail;
  const list = card === 'Nubank' ? els.nubankList : els.magaluList;

  detail.innerHTML = `
    <div class="cd-head"><h3>${card === 'Nubank' ? '💳' : '🛒'} ${card}</h3>
      <span class="badge ${disp < cfg.limit * 0.15 ? 'pending' : 'paid'}">${Math.round((disp / (cfg.limit || 1)) * 100)}% livre</span></div>
    <div class="cd-stats">
      <div><span>Limite</span><strong>${fmt(cfg.limit)}</strong></div>
      <div><span>Disponível</span><strong>${fmt(disp)}</strong></div>
      <div><span>Fatura atual</span><strong>${fmt(fatura.valor)}</strong></div>
      <div><span>Vencimento</span><strong>dia ${cfg.due}</strong></div>
      <div><span>Fechamento</span><strong>dia ${cfg.close}</strong></div>
    </div>`;

  // Compras da fatura atual (compras registradas neste mês no cartão)
  const compras = fatura.compras;
  list.innerHTML = compras.map((g) => {
    const badge = g.pago ? '<span class="badge paid">Paga</span>' : '<span class="badge pending">Pendente</span>';
    const meta = `${g.descricao} • ${g.categoria || ''} ${g.parcelado ? `• ${g.parcelaAtual}/${g.parcelasQuant}x` : '• à vista'}`;
    return `
      <div class="expense-item">
        <div class="ex-icon">${CATEGORY_ICONS[g.categoria] || '💳'}</div>
        <div class="ex-body"><strong>${g.descricao}</strong><div class="ex-meta">${meta} ${badge}</div></div>
        <div class="ex-value out">-${fmt(g.valor)}</div>
        <div class="ex-actions">
          <button data-edit="${g.id}">✏️</button>
          <button data-togglepay="${g.id}">${g.pago ? '↩' : '✓'}</button>
          <button data-del="${g.id}">🗑</button>
        </div>
      </div>`;
  }).join('') || '<p class="muted">Nenhuma compra na fatura atual deste cartão.</p>';
}

/* ----- Parcelamentos ----- */
function renderParcelamentos() {
  const key = currentMonthKey();
  let ativos = 0;
  let parcelasFuturasValor = 0;
  let lastMonth = null;

  Object.keys(state.months || {}).forEach((k) => {
    (state.months[k].gastos || []).forEach((g) => {
      if (g.tipo === 'parcela' && !g.pago) {
        ativos++;
        if (k > key) {
          parcelasFuturasValor += Number(g.valor) || 0;
          if (!lastMonth || k > lastMonth) lastMonth = k;
        }
      }
    });
  });

  els.parcelActive.textContent = ativos;
  els.parcelFuture.textContent = fmt(parcelasFuturasValor);
  els.parcelLastMonth.textContent = lastMonth ? monthLabel(lastMonth) : '—';

  // Agrupa parcelas por compra-mãe
  const groups = {};
  Object.keys(state.months || {}).forEach((k) => {
    (state.months[k].gastos || []).forEach((g) => {
      if (g.tipo === 'parcela') {
        const pid = g.parentId || g.id;
        if (!groups[pid]) groups[pid] = { descricao: g.descricao, categoria: g.categoria, card: g.metodo, parcelas: [], pago: [] };
        groups[pid].parcelas.push(g);
        if (g.pago) groups[pid].pago.push(g);
      }
    });
  });

  els.installmentGrid.innerHTML = Object.entries(groups).map(([pid, grp]) => {
    const total = grp.parcelas.reduce((s, g) => s + (Number(g.valor) || 0), 0);
    const totalParcelas = grp.parcelas.length;
    const pagas = grp.pago.length;
    const restantes = grp.parcelas.filter((p) => !p.pago).length;
    const proxima = grp.parcelas.filter((p) => !p.pago)[0];
    const pct = totalParcelas ? Math.round((pagas / totalParcelas) * 100) : 0;
    return `
      <div class="installment-card">
        <h4>${CATEGORY_ICONS[grp.categoria] || '📦'} ${grp.parcelas[0].descricao.replace(/ \d+\/\d+$/, '')}</h4>
        <div class="ic-value">${fmt(total)}</div>
        <p>${grp.card} • ${totalParcelas}x • parcela atual ${Math.min(pagas + 1, totalParcelas)}/${totalParcelas}</p>
        <div class="ic-progress"><span style="width:${pct}%"></span></div>
        <p>Restam ${restantes} parcelas • Próxima: ${proxima ? fmt(proxima.valor) + ' (' + monthLabel(proxima.data.slice(0,7)).split(' ')[0] + ')' : '—'}</p>
      </div>`;
  }).join('') || '<p class="muted">Nenhuma compra parcelada.</p>';
}

/* ----- Faturas ----- */
function renderFaturas() {
  const key = currentMonthKey();
  const future = getComprometimentoFuturo(key);

  ['Nubank', 'Magalu'].forEach((c) => {
    const cfg = getCardConfig(c);
    const fatura = getCardFatura(c, key);
    const m = getMonth(key);
    const paga = m.faturasPagas && m.faturasPagas[c];

    const status = paga ? 'Paga' : key < monthKeyOf(todayISO()) ? 'Atrasada' : key === monthKeyOf(todayISO()) ? 'Aberta' : 'Futura';
    const statusCls = paga ? 'success' : key < monthKeyOf(todayISO()) ? 'danger' : 'warn';
    const container = c === 'Nubank' ? els.faturaNubank : els.faturaMagalu;

    container.innerHTML = `
      <div class="invoice-row">
        <div class="ir-main">
          <strong>Fatura de ${monthLabel(key)}</strong>
          <span class="ir-status tag ${statusCls}">${status}</span>
          <span class="muted">Vencto: dia ${cfg.due} • ${fatura.count} compra(s)</span>
        </div>
        <div class="ir-value">${fmt(fatura.valor)}</div>
        <div class="ex-actions">
          <button class="btn ${paga ? 'ghost' : 'primary'}" data-payfatura="${c}">${paga ? 'Desmarcar paga' : '✓ Marcar como PAGA'}</button>
        </div>
      </div>`;
  });

  // Faturas futuras
  const fut = {};
  Object.keys(state.months || {}).forEach((k) => {
    if (k <= key) return;
    (state.months[k].gastos || []).forEach((g) => {
      if (g.tipo === 'parcela' && !g.pago) {
        if (!fut[k]) fut[k] = 0;
        fut[k] += Number(g.valor) || 0;
      }
    });
  });

  els.futureInvoices.innerHTML = Object.entries(fut).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `
    <div class="invoice-row">
      <div class="ir-main"><strong>${monthLabel(k)}</strong><span class="muted">parcelas futuras</span></div>
      <div class="ir-value">${fmt(v)}</div>
    </div>`).join('') || '<p class="muted">Nenhuma fatura futura.</p>';

  els.futureInvoices.innerHTML += `<div class="invoice-row"><div class="ir-main"><strong>Total comprometido</strong></div><div class="ir-value">${fmt(future.total)}</div></div>`;
}

/* ----- Planejamento ----- */
function renderPlanejamento() {
  const key = currentMonthKey();
  const m = getMonth(key);
  const plan = m.planejamento;
  const exp = getExpensesOfMonth(key);

  els.planIncome.value = plan.income;
  els.planSave.value = plan.save;
  els.planTotalSpend.value = plan.totalSpend;
  els.planLazer.value = plan.lazer;
  els.planFood.value = plan.food;
  els.planOthers.value = plan.others;

  // Comparação por categoria
  const catMap = {};
  exp.saidas.forEach((g) => { catMap[g.categoria] = (catMap[g.categoria] || 0) + (Number(g.valor) || 0); });

  const rows = [];
  const addRow = (label, planejado, realizado) => {
    const diff = realizado - planejado;
    const ok = diff <= 0;
    const pct = planejado > 0 ? Math.min(100, Math.round((realizado / planejado) * 100)) : (realizado > 0 ? 100 : 0);
    rows.push(`
      <div class="plan-row">
        <div class="pr-top">
          <strong>${label}</strong>
          <span class="pr-status" style="color:${ok ? 'var(--accent)' : 'var(--danger)'}">
            Planejado ${fmt(planejado)} • Realizado ${fmt(realizado)} • ${ok ? '🟢 ' + fmt(Math.abs(diff)) + ' abaixo' : '🔴 ' + fmt(diff) + ' acima'}
          </span>
        </div>
        <div class="pr-bar"><span class="${ok ? 'ok' : 'over'}" style="width:${pct}%"></span></div>
      </div>`);
  };

  addRow('💰 Total', plan.totalSpend, exp.total);
  addRow('🍔 Lazer', plan.lazer, catMap['Lazer'] || 0);
  addRow('🍎 Alimentação', plan.food, (catMap['Alimentação'] || 0));
  addRow('📦 Outros', plan.others, exp.total - (catMap['Lazer'] || 0) - (catMap['Alimentação'] || 0));

  // Economia
  const economizado = Math.max(0, plan.income - exp.total);
  addRow('🏦 Economia', plan.save, economizado);

  els.planComparison.innerHTML = rows.join('');
}

/* ----- Relatórios ----- */
function renderReports(period) {
  const key = currentMonthKey();
  let keys = [];
  if (period === 'month') keys = [key];
  else if (period === 'prev') keys = [shiftMonth(key, -1)];
  else {
    const year = Number(key.split('-')[0]);
    for (let m = 1; m <= 12; m++) keys.push(`${year}-${String(m).padStart(2, '0')}`);
  }

  let totalSpent = 0, totalIncome = 0, catMap = {};
  let count = 0, cardTotal = 0, parcelTotal = 0;
  let maiorGasto = null;

  keys.forEach((k) => {
    const m = getMonthSafe(k);
    if (!m) return;
    (m.gastos || []).forEach((g) => {
      if (g.tipo === 'entrada') { totalIncome += Number(g.valor) || 0; return; }
      totalSpent += Number(g.valor) || 0;
      count++;
      catMap[g.categoria] = (catMap[g.categoria] || 0) + (Number(g.valor) || 0);
      if (g.metodo === 'Nubank' || g.metodo === 'Magalu') cardTotal += Number(g.valor) || 0;
      if (g.tipo === 'parcela') parcelTotal += Number(g.valor) || 0;
      if (!maiorGasto || g.valor > maiorGasto.valor) maiorGasto = g;
    });
  });

  const saved = Math.max(0, totalIncome - totalSpent);
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];

  els.reportStatsTop.innerHTML = `
    <article class="stat-card"><span>💰 Recebido</span><strong>${fmt(totalIncome)}</strong></article>
    <article class="stat-card"><span>💸 Gasto</span><strong>${fmt(totalSpent)}</strong></article>
    <article class="stat-card accent"><span>🏦 Economia</span><strong>${fmt(saved)}</strong></article>
    <article class="stat-card"><span>🧾 Compras</span><strong>${count}</strong></article>
    <article class="stat-card"><span>💳 Cartões</span><strong>${fmt(cardTotal)}</strong></article>
    <article class="stat-card"><span>📦 Parcelas</span><strong>${fmt(parcelTotal)}</strong></article>
    <article class="stat-card"><span>🏆 Maior gasto</span><strong>${maiorGasto ? maiorGasto.descricao : '—'}</strong></article>
    <article class="stat-card"><span>🗂 Top categoria</span><strong>${topCat ? topCat[0] : '—'}</strong></article>
  `;

  renderBarChart(els.reportCategoryChart, catMap);

  const comp = getComprometimentoFuturo(key);
  els.reportDetails.innerHTML = `
    <div class="sum-item"><span>💰 Total recebido</span><strong>${fmt(totalIncome)}</strong></div>
    <div class="sum-item"><span>💸 Total gasto</span><strong>${fmt(totalSpent)}</strong></div>
    <div class="sum-item"><span>🏦 Economizado</span><strong>${fmt(saved)}</strong></div>
    <div class="sum-item"><span>💳 No cartão</span><strong>${fmt(cardTotal)}</strong></div>
    <div class="sum-item"><span>🏧 Na conta</span><strong>${fmt(totalSpent - cardTotal)}</strong></div>
    <div class="sum-item"><span>📦 Em parcelas</span><strong>${fmt(parcelTotal)}</strong></div>
    <div class="sum-item"><span>🧾 Quantidade de compras</span><strong>${count}</strong></div>
    <div class="sum-item"><span>📆 Comprometido futuro</span><strong>${fmt(comp.total)}</strong></div>
    <div class="sum-item"><span>🏆 Maior gasto</span><strong>${maiorGasto ? fmt(maiorGasto.valor) : '—'}</strong></div>
    <div class="sum-item"><span>🗂 Categoria mais cara</span><strong>${topCat ? topCat[0] + ' ' + fmt(topCat[1]) : '—'}</strong></div>
  `;
}

/* ----- IA / Análise ----- */
function renderAI() {
  const key = currentMonthKey();
  const exp = getExpensesOfMonth(key);
  const income = getIncomeOfMonth(key);
  const plan = getMonth(key).planejamento;
  const compFuturo = getComprometimentoFuturo(key);
  const saldo = getSaldo(key);
  const prevKey = shiftMonth(key, -1);
  const prevExp = getExpensesOfMonth(prevKey);

  const items = [];
  const cfgIncome = plan.income || state.settings.salary || 0;

  // Comparação com mês anterior
  if (prevExp.total > 0 && exp.total > prevExp.total) {
    const pct = Math.round(((exp.total - prevExp.total) / prevExp.total) * 100);
    items.push({ icon: '⚠️', cls: 'warn', text: `Você gastou ${pct}% a mais neste mês em relação ao anterior (${fmt(prevExp.total)} → ${fmt(exp.total)}).` });
  } else if (prevExp.total > 0 && exp.total < prevExp.total) {
    const pct = Math.round(((prevExp.total - exp.total) / prevExp.total) * 100);
    items.push({ icon: '✅', cls: 'ok', text: `Ótimo! Você gastou ${pct}% a menos que no mês anterior.` });
  } else if (!prevExp.total && exp.total > 0) {
    items.push({ icon: '💡', cls: 'info', text: 'Este é o primeiro mês com registros. Continue acompanhando para gerar comparações.' });
  }

  // Por categoria
  const catMap = {};
  exp.saidas.forEach((g) => { catMap[g.categoria] = (catMap[g.categoria] || 0) + (Number(g.valor) || 0); });
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
  if (topCat) {
    const pctTotal = exp.total ? Math.round((topCat[1] / exp.total) * 100) : 0;
    items.push({ icon: '📊', cls: 'info', text: `Sua categoria ${topCat[0]} consumiu ${fmt(topCat[1])} (${pctTotal}% do total).` });

    // Comparação com planejado
    if (topCat[0] === 'Alimentação' && plan.food > 0 && topCat[1] > plan.food) {
      items.push({ icon: '⚠️', cls: 'warn', text: `Você gastou ${fmt(topCat[1] - plan.food)} a mais do que o planejado com Alimentação.` });
    }
    if (topCat[0] === 'Lazer' && plan.lazer > 0 && topCat[1] > plan.lazer) {
      items.push({ icon: '⚠️', cls: 'warn', text: `Seus gastos com Lazer excederam o planejado em ${fmt(topCat[1] - plan.lazer)}.` });
    }
  }

  // Parcelas futuras
  if (compFuturo.total > 0) {
    const pctRenda = cfgIncome > 0 ? Math.round((compFuturo.total / cfgIncome) * 100) : 0;
    items.push({ icon: '💡', cls: 'info', text: `Você possui ${fmt(compFuturo.total)} em parcelas futuras (${pctRenda}% da sua renda mensal).` });
    if (pctRenda > 30) {
      items.push({ icon: '🚨', cls: 'alert', text: 'Cuidado: suas parcelas comprometem grande parte da sua renda dos próximos meses. Avalie reduzir novas compras parceladas.' });
    }
  }

  // Economia
  if (income > 0) {
    const saved = income - exp.total;
    if (saved > 0) items.push({ icon: '✅', cls: 'ok', text: `Você conseguiu economizar ${fmt(saved)} este mês.` });
    else items.push({ icon: '🔴', cls: 'alert', text: `Você gastou ${fmt(Math.abs(saved))} a mais do que recebeu.` });
  }

  // Saldo baixo
  if (saldo < 0) items.push({ icon: '🚨', cls: 'alert', text: 'Seu saldo está negativo. Considere revisar seus gastos.' });

  // Sugestões de onde economizar
  if (exp.total > 0 && cfgIncome > 0) {
    const pctUsado = Math.round((exp.total / cfgIncome) * 100);
    if (pctUsado > 100) items.push({ icon: '🚨', cls: 'alert', text: `Você usou ${pctUsado}% da sua renda. Está gastando mais do que ganha.` });
    else items.push({ icon: '💡', cls: 'info', text: `Você usou ${pctUsado}% da sua renda mensal.` });
  }

  // Quanto gastar por semana
  if (cfgIncome > 0) {
    const weekly = Math.max(0, (cfgIncome - exp.total)) / 4.3;
    items.push({ icon: '📅', cls: 'info', text: `Com base no que resta, você pode gastar cerca de ${fmt(weekly)} por semana até o fim do mês.` });
  }

  // Quanto guardar
  if (income > 0) {
    const pctGuardar = state.settings.savingsGoal > 0 ? Math.round((income * 0.1)) : Math.round(income * 0.1);
    items.push({ icon: '🏦', cls: 'info', text: `Tente guardar pelo menos ${fmt(pctGuardar)} (10% da sua renda) para sua reserva de emergência.` });
  }

  items.push({
    icon: '📝', cls: 'info',
    text: `Dica: para organizar o próximo mês, defina o planejamento (quanto receber, guardar e gastar) na aba Planejamento.`
  });

  els.aiAnalysis.innerHTML = items.map((it) => `
    <div class="ai-item ${it.cls}"><strong>${it.icon}</strong> ${it.text}</div>`).join('');
}

/* =============================================================
   AÇÕES DA LISTA (editar/excluir/pagar)
   ============================================================= */
function handleListItemClick(e) {
  const btn = e.target.closest('button');
  if (!btn) return;

  const key = currentMonthKey();
  const m = getMonth(key);

  if (btn.dataset.edit) {
    const g = m.gastos.find((x) => x.id === btn.dataset.edit);
    if (!g) return;
    openModal(g.tipo === 'entrada' ? 'entrada' : (g.tipo === 'cartao' ? 'card' : 'gasto'), {
      id: g.id, mode: 'manual', card: g.card || '',
      date: g.data
    });
    els.gastoDesc.value = g.descricao;
    els.gastoValue.value = g.valor;
    els.gastoCategory.value = g.categoria;
    els.gastoMethod.value = g.metodo;
    els.gastoNotes.value = g.observacao || '';
    if (g.parcelado) {
      els.gastoParcelado.checked = true;
      els.parcelFields.classList.remove('hidden');
      els.gastoParcelCount.value = g.parcelasQuant || 1;
      els.gastoCurrentParcel.value = g.parcelaAtual || 1;
      updateParcelPreview();
    }
    return;
  }

  if (btn.dataset.togglepay) {
    const g = m.gastos.find((x) => x.id === btn.dataset.togglepay);
    if (g) { g.pago = !g.pago; saveState(); render(); }
    return;
  }

  if (btn.dataset.del) {
    const g = m.gastos.find((x) => x.id === btn.dataset.del);
    if (!g) return;
    let proceed = true;
    if (g.parentId) {
      // É uma parcela gerada por uma compra
      proceed = confirm('Excluir esta parcela? Clique OK para excluir apenas ela, ou CANCELAR para excluir a compra inteira.');
      if (proceed) {
        m.gastos = m.gastos.filter((x) => x.id !== g.id);
        // atualiza a compra-mãe se existir
        const compra = getCompraGlobal(g.parentId);
        if (compra) compra.parcelas = compra.parcelas.filter((p) => p.id !== g.id);
      } else {
        deleteCompraComParcelas(g.parentId);
      }
    } else if (g.tipo === 'cartao' || g.parcelado) {
      proceed = confirm('Excluir esta compra do cartão? As parcelas futuras também serão removidas.');
      if (proceed) deleteCompraComParcelas(g.id);
    } else {
      proceed = confirm('Excluir este registro?');
      if (proceed) m.gastos = m.gastos.filter((x) => x.id !== g.id);
    }
    if (proceed) { saveState(); render(); }
    return;
  }

  if (btn.dataset.payfatura) {
    const card = btn.dataset.payfatura;
    const mf = getMonth(key);
    if (!mf.faturasPagas) mf.faturasPagas = {};
    mf.faturasPagas[card] = !mf.faturasPagas[card];
    saveState(); render();
    return;
  }
}

function getCompraGlobal(id) {
  for (const k of Object.keys(state.months)) {
    const compra = state.months[k].gastos.find((g) => g.id === id && (g.tipo === 'cartao' || g.parcelado));
    if (compra) return compra;
  }
  return null;
}

function deleteCompraComParcelas(id) {
  Object.keys(state.months).forEach((k) => {
    state.months[k].gastos = state.months[k].gastos.filter((g) => !(g.id === id || g.parentId === id));
  });
}

/* =============================================================
   EXPORT / IMPORT
   ============================================================= */
function download(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportJSON() {
  download(JSON.stringify(state, null, 2), `financas-backup-${Date.now()}.json`, 'application/json');
}

function exportCSV() {
  const key = currentMonthKey();
  const m = getMonth(key);
  const rows = [['Descrição', 'Valor', 'Data', 'Categoria', 'Método', 'Tipo', 'Pago']];
  (m.gastos || []).forEach((g) => {
    rows.push([g.descricao, g.valor, g.data, g.categoria, g.metodo, g.tipo, g.pago ? 'Sim' : 'Não']);
  });
  const csv = rows.map((r) => r.map((v) => `"${v == null ? '' : v}"`).join(',')).join('\n');
  download('\uFEFF' + csv, `gastos-${key}.csv`, 'text/csv;charset=utf-8');
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      state = { ...state, ...parsed };
      state.settings = { ...state.settings, ...(parsed.settings || {}) };
      if (!state.months) state.months = {};
      if (state.currentMonth) state.currentMonth = state.currentMonth;
      saveState(); render(); alert('Dados importados com sucesso!');
    } catch (e) {
      alert('Erro ao importar: arquivo inválido.');
    }
  };
  reader.readAsText(file);
}

/* =============================================================
   EVENTOS
   ============================================================= */
function bindEvents() {
  // Navegação
  els.navItems.forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.target)));
  els.bottomItems.forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.target)));

  // Mês
  els.prevMonth.addEventListener('click', () => { state.currentMonth = shiftMonth(currentMonthKey(), -1); saveState(); render(); });
  els.nextMonth.addEventListener('click', () => { state.currentMonth = shiftMonth(currentMonthKey(), 1); saveState(); render(); });
  els.monthPicker.addEventListener('click', () => {
    els.monthQuick.classList.toggle('hidden');
    const cur = currentMonthKey();
    const [cy, cm] = cur.split('-').map(Number);
    const options = [];
    for (let i = -12; i <= 12; i++) {
      const d = new Date(cy, cm - 1 + i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      options.push(`<button data-month="${k}" class="${k === cur ? 'active' : ''}">${monthLabel(k).split(' ')[0]} ${d.getFullYear()}</button>`);
    }
    els.monthQuick.innerHTML = options.join('');
    els.monthQuick.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => { state.currentMonth = b.dataset.month; saveState(); render(); els.monthQuick.classList.add('hidden'); });
    });
  });

  // Tema e privacidade
  els.toggleTheme.addEventListener('click', toggleTheme);
  els.toggleTheme2.addEventListener('click', toggleTheme);
  els.togglePrivacy.addEventListener('click', () => {
    state.settings.privacy = !state.settings.privacy;
    document.body.classList.toggle('privacy', state.settings.privacy);
    saveState();
  });

  // Busca
  els.searchInput.addEventListener('input', renderGastos);

  // Filtros
  [els.filterSearch, els.filterType, els.filterCategory, els.filterMethod, els.filterStatus, els.filterMin, els.filterMax].forEach((f) => {
    if (f) f.addEventListener('input', () => { els.searchInput.value = els.filterSearch.value; renderGastos(); });
  });
  els.clearFilters.addEventListener('click', () => {
    els.filterSearch.value = ''; els.filterType.value = ''; els.filterCategory.value = '';
    els.filterMethod.value = ''; els.filterStatus.value = ''; els.filterMin.value = ''; els.filterMax.value = '';
    els.searchInput.value = '';
    renderGastos();
  });

  // Abrir modal
  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.mode)));
  document.querySelectorAll('[data-card]').forEach((b) => b.addEventListener('click', () => openModal('card', { card: b.dataset.card })));
  els.addExpenseBtn.addEventListener('click', () => openModal('gasto'));
  els.updateBalanceBtn.addEventListener('click', () => {
    const v = prompt('Qual o saldo inicial da sua conta para este mês?', getMonth(currentMonthKey()).saldoInicial || 0);
    if (v !== null) {
      getMonth(currentMonthKey()).saldoInicial = Number(v) || 0;
      saveState(); render();
    }
  });

  // Abrir painel do cartão
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-game]')) {
      const t = e.target.closest('[data-open-game]').dataset.openGame;
      if (t === 'relatorios') openPanel('relatorios');
    }
    if (e.target.closest('[data-open-card]')) {
      const c = e.target.closest('[data-open-card]').dataset.openCard;
      openPanel(c === 'Nubank' ? 'nubank' : 'magalu');
    }
  });

  // Modal
  els.modalClose.addEventListener('click', closeModal);
  els.gastoCancel.addEventListener('click', closeModal);
  els.modalOverlay.addEventListener('click', (e) => { if (e.target === els.modalOverlay) closeModal(); });
  els.gastoForm.addEventListener('submit', handleGastoSubmit);

  // Preview parcelas
  els.gastoParcelado.addEventListener('change', () => {
    els.parcelFields.classList.toggle('hidden', !els.gastoParcelado.checked);
    updateParcelPreview();
  });
  [els.gastoValue, els.gastoParcelCount, els.gastoCurrentParcel].forEach((f) => f.addEventListener('input', updateParcelPreview));

  // Lista de gastos
  document.addEventListener('click', handleListItemClick);

  // Planejamento
  els.planForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const plan = getMonth(currentMonthKey()).planejamento;
    plan.income = Number(els.planIncome.value) || 0;
    plan.save = Number(els.planSave.value) || 0;
    plan.totalSpend = Number(els.planTotalSpend.value) || 0;
    plan.lazer = Number(els.planLazer.value) || 0;
    plan.food = Number(els.planFood.value) || 0;
    plan.others = Number(els.planOthers.value) || 0;
    saveState(); render();
  });

  // Relatórios
  document.querySelectorAll('[data-period]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-period]').forEach((x) => x.classList.toggle('active-per', x === b));
      renderReports(b.dataset.period);
    });
  });
  els.exportJson.addEventListener('click', exportJSON);
  els.exportCsv.addEventListener('click', exportCSV);
  els.exportData.addEventListener('click', exportJSON);

  // Import / clear
  els.importData.addEventListener('change', (e) => { if (e.target.files[0]) importJSON(e.target.files[0]); e.target.value = ''; });
  els.clearData.addEventListener('click', () => {
    if (confirm('Apagar TODOS os dados? Esta ação não pode ser desfeita.')) {
      localStorage.removeItem(STORAGE_KEY);
      state.currentMonth = monthKeyOf(todayISO());
      state.months = {};
      saveState(); render();
    }
  });

  // Configurações
  els.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings.name = els.setName.value.trim();
    state.settings.salary = Number(els.setSalary.value) || 0;
    state.settings.nubankLimit = Number(els.setNubankLimit.value) || 0;
    state.settings.magaluLimit = Number(els.setMagaluLimit.value) || 0;
    state.settings.nubankDue = Number(els.setNubankDue.value) || 10;
    state.settings.nubankClose = Number(els.setNubankClose.value) || 5;
    state.settings.magaluDue = Number(els.setMagaluDue.value) || 15;
    state.settings.magaluClose = Number(els.setMagaluClose.value) || 10;
    state.settings.savingsGoal = Number(els.setSavingsGoal.value) || 0;
    saveState(); fillConfig(); render();
    alert('Configurações salvas!');
  });

  // Chave da IA
  els.setApiKey.value = localStorage.getItem(AI_KEY_STORAGE) || '';
  els.setApiKey.addEventListener('input', () => {
    localStorage.setItem(AI_KEY_STORAGE, els.setApiKey.value.trim());
  });

  els.refreshAi.addEventListener('click', renderAI);
}

function toggleTheme() {
  state.settings.theme = state.settings.theme === 'light' ? 'dark' : 'light';
  applyTheme(); saveState();
}

function applyTheme() {
  document.body.classList.toggle('dark', state.settings.theme === 'dark');
}

function fillConfig() {
  els.setName.value = state.settings.name;
  els.setSalary.value = state.settings.salary;
  els.setNubankLimit.value = state.settings.nubankLimit;
  els.setMagaluLimit.value = state.settings.magaluLimit;
  els.setNubankDue.value = state.settings.nubankDue;
  els.setNubankClose.value = state.settings.nubankClose;
  els.setMagaluDue.value = state.settings.magaluDue;
  els.setMagaluClose.value = state.settings.magaluClose;
  els.setSavingsGoal.value = state.settings.savingsGoal;
}

/* =============================================================
   INIT
   ============================================================= */
function init() {
  cacheElements();
  loadState();
  applyTheme();
  document.body.classList.toggle('privacy', state.settings.privacy);
  fillConfig();
  fillCategorySelect();
  bindEvents();
  render();
}

document.addEventListener('DOMContentLoaded', init);

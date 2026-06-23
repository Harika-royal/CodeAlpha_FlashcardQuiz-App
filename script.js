/* ============================================================
   FlashcardQuiz — script.js
   Complete logic: CRUD, navigation, search, filter, dark mode
   ============================================================ */

/* ── Storage Key ── */
const STORAGE_KEY = 'flashcardquiz_cards_v1';

/* ── State ── */
let cards = [];           // All flashcards
let filtered = [];        // Filtered/searched subset
let currentIndex = 0;     // Current card in study mode
let editingId = null;     // ID of card being edited (null = new)
let deleteTargetId = null;// ID of card pending deletion
let isFlipped = false;    // Current flip state
let currentView = 'study';// 'study' | 'grid'

/* ============================================================
   INITIALIZATION
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  loadCards();
  bindEvents();
  applyTheme(getSavedTheme());
  render();
});

/* ============================================================
   PERSISTENCE
   ============================================================ */
function loadCards() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cards = raw ? JSON.parse(raw) : getDefaultCards();
  } catch {
    cards = getDefaultCards();
  }
}

function saveCards() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch (e) {
    showToast('Storage error — could not save.', 'error');
  }
}

function getDefaultCards() {
  return [
    {
      id: uid(),
      question: 'What does HTML stand for?',
      answer: 'HyperText Markup Language — the standard language for creating web pages.',
      category: 'Programming',
      createdAt: Date.now(),
    },
    {
      id: uid(),
      question: 'What is the speed of light?',
      answer: 'Approximately 299,792,458 metres per second (≈ 3 × 10⁸ m/s) in a vacuum.',
      category: 'Science',
      createdAt: Date.now() - 1000,
    },
    {
      id: uid(),
      question: 'What is the Pythagorean theorem?',
      answer: 'In a right-angled triangle: a² + b² = c², where c is the hypotenuse.',
      category: 'Mathematics',
      createdAt: Date.now() - 2000,
    },
  ];
}

/* ============================================================
   UNIQUE ID
   ============================================================ */
function uid() {
  return Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

/* ============================================================
   THEME
   ============================================================ */
function getSavedTheme() {
  return localStorage.getItem('flashcardquiz_theme') || 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('flashcardquiz_theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

/* ============================================================
   EVENT BINDINGS
   ============================================================ */
function bindEvents() {
  /* Navbar */
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('openAddModal').addEventListener('click', () => openModal());
  document.getElementById('emptyAddBtn').addEventListener('click', () => openModal());

  /* Search */
  const searchInput = document.getElementById('searchInput');
  searchInput.addEventListener('input', () => {
    const val = searchInput.value.trim();
    document.getElementById('clearSearch').classList.toggle('visible', val.length > 0);
    applyFilters();
  });
  document.getElementById('clearSearch').addEventListener('click', () => {
    searchInput.value = '';
    document.getElementById('clearSearch').classList.remove('visible');
    applyFilters();
  });

  /* Category filter */
  document.getElementById('categoryFilter').addEventListener('change', applyFilters);

  /* View toggle */
  document.getElementById('viewStudy').addEventListener('click', () => switchView('study'));
  document.getElementById('viewGrid').addEventListener('click', () => switchView('grid'));

  /* Card navigation & controls */
  document.getElementById('prevBtn').addEventListener('click', prevCard);
  document.getElementById('nextBtn').addEventListener('click', nextCard);
  document.getElementById('revealBtn').addEventListener('click', flipCard);
  document.getElementById('editCardBtn').addEventListener('click', () => {
    if (filtered[currentIndex]) openModal(filtered[currentIndex].id);
  });
  document.getElementById('deleteCardBtn').addEventListener('click', () => {
    if (filtered[currentIndex]) openConfirm(filtered[currentIndex].id);
  });

  /* 3D card click / keyboard */
  const card3d = document.getElementById('card3d');
  card3d.addEventListener('click', flipCard);
  card3d.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipCard(); }
    if (e.key === 'ArrowRight') nextCard();
    if (e.key === 'ArrowLeft') prevCard();
  });

  /* Modal */
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelModal').addEventListener('click', closeModal);
  document.getElementById('saveCard').addEventListener('click', saveCard);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  /* Delete confirm */
  document.getElementById('cancelDelete').addEventListener('click', closeConfirm);
  document.getElementById('confirmDelete').addEventListener('click', confirmDeleteCard);
  document.getElementById('confirmOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('confirmOverlay')) closeConfirm();
  });

  /* Char counters */
  setupCharCount('inputQuestion', 'qCharCount', 500);
  setupCharCount('inputAnswer', 'aCharCount', 500);

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (isModalOpen()) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowRight' || e.key === 'l') nextCard();
    if (e.key === 'ArrowLeft' || e.key === 'h') prevCard();
    if (e.key === ' ') { e.preventDefault(); flipCard(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    }
  });
}

function setupCharCount(inputId, countId, max) {
  const el = document.getElementById(inputId);
  const counter = document.getElementById(countId);
  el.addEventListener('input', () => {
    const len = el.value.length;
    counter.textContent = `${len} / ${max}`;
    counter.style.color = len > max * 0.9 ? '#ef4444' : '';
  });
}

function isModalOpen() {
  return !document.getElementById('modalOverlay').hidden ||
         !document.getElementById('confirmOverlay').hidden;
}

/* ============================================================
   RENDER
   ============================================================ */
function render() {
  applyFilters();
  updateHeroStats();
  populateCategoryFilter();
}

function applyFilters() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const category = document.getElementById('categoryFilter').value;

  filtered = cards.filter(c => {
    const matchesSearch = !query ||
      c.question.toLowerCase().includes(query) ||
      c.answer.toLowerCase().includes(query);
    const matchesCategory = category === 'all' || c.category === category;
    return matchesSearch && matchesCategory;
  });

  // Clamp index
  if (filtered.length === 0) {
    currentIndex = 0;
  } else if (currentIndex >= filtered.length) {
    currentIndex = filtered.length - 1;
  }

  resetFlip();
  renderStudyView();
  renderGridView();
}

function renderStudyView() {
  const emptyState = document.getElementById('emptyState');
  const noResults = document.getElementById('noResults');
  const cardViewer = document.getElementById('cardViewer');

  if (cards.length === 0) {
    emptyState.style.display = '';
    noResults.hidden = true;
    cardViewer.hidden = true;
    return;
  }

  emptyState.style.display = 'none';

  if (filtered.length === 0) {
    noResults.hidden = false;
    cardViewer.hidden = true;
    return;
  }

  noResults.hidden = true;
  cardViewer.hidden = false;

  const card = filtered[currentIndex];

  // Progress
  const pct = ((currentIndex + 1) / filtered.length) * 100;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressText').textContent =
    `Card ${currentIndex + 1} of ${filtered.length}`;

  // Card content
  document.getElementById('cardQuestion').textContent = card.question;
  document.getElementById('cardAnswer').textContent = card.answer;
  document.getElementById('cardCategory').textContent = card.category || 'General';

  // Nav buttons
  document.getElementById('prevBtn').disabled = currentIndex === 0;
  document.getElementById('nextBtn').disabled = currentIndex === filtered.length - 1;
}

function renderGridView() {
  const container = document.getElementById('gridCards');
  container.innerHTML = '';

  if (filtered.length === 0) {
    container.innerHTML = '';
    return;
  }

  filtered.forEach((card) => {
    const div = document.createElement('div');
    div.className = 'grid-card';
    div.innerHTML = `
      <span class="gc-category">${escHtml(card.category || 'General')}</span>
      <div class="gc-label">Question</div>
      <div class="gc-q">${escHtml(card.question)}</div>
      <div class="gc-label">Answer</div>
      <div class="gc-a" id="gca-${card.id}">${escHtml(card.answer)}</div>
      <div class="gc-actions">
        <button class="gc-toggle" data-id="${card.id}">
          <span class="toggle-label">Show Answer</span>
        </button>
        <div class="gc-btn-group">
          <button class="btn-action btn-edit" data-edit="${card.id}" title="Edit" aria-label="Edit card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="14" height="14">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="btn-action btn-delete" data-delete="${card.id}" title="Delete" aria-label="Delete card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="14" height="14">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      </div>
    `;
    container.appendChild(div);
  });

  /* Delegate events on grid container */
  container.onclick = (e) => {
    const toggle = e.target.closest('.gc-toggle');
    const editBtn = e.target.closest('[data-edit]');
    const deleteBtn = e.target.closest('[data-delete]');

    if (toggle) {
      const id = toggle.dataset.id;
      const answerEl = document.getElementById('gca-' + id);
      const label = toggle.querySelector('.toggle-label');
      const visible = answerEl.classList.toggle('visible');
      label.textContent = visible ? 'Hide Answer' : 'Show Answer';
      return;
    }
    if (editBtn) { openModal(editBtn.dataset.edit); return; }
    if (deleteBtn) { openConfirm(deleteBtn.dataset.delete); return; }
  };
}

function updateHeroStats() {
  document.getElementById('statTotal').textContent = cards.length;
  const cats = new Set(cards.map(c => c.category || 'General'));
  document.getElementById('statCategories').textContent = cats.size;
}

function populateCategoryFilter() {
  const select = document.getElementById('categoryFilter');
  const current = select.value;
  const cats = [...new Set(cards.map(c => c.category || 'General'))].sort();

  // Remove dynamic options
  while (select.options.length > 1) select.remove(1);

  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });

  // Restore selection if still valid
  if ([...select.options].some(o => o.value === current)) {
    select.value = current;
  } else {
    select.value = 'all';
  }
}

/* ============================================================
   VIEW SWITCHING
   ============================================================ */
function switchView(view) {
  currentView = view;
  const studySection = document.getElementById('studySection');
  const gridSection = document.getElementById('gridSection');
  const viewStudy = document.getElementById('viewStudy');
  const viewGrid = document.getElementById('viewGrid');

  if (view === 'study') {
    studySection.hidden = false;
    gridSection.hidden = true;
    viewStudy.classList.add('active');
    viewGrid.classList.remove('active');
  } else {
    studySection.hidden = true;
    gridSection.hidden = false;
    viewStudy.classList.remove('active');
    viewGrid.classList.add('active');
    renderGridView();
  }
}

/* ============================================================
   NAVIGATION
   ============================================================ */
function prevCard() {
  if (currentIndex > 0) {
    currentIndex--;
    resetFlip();
    renderStudyView();
  }
}

function nextCard() {
  if (currentIndex < filtered.length - 1) {
    currentIndex++;
    resetFlip();
    renderStudyView();
  }
}

function resetFlip() {
  isFlipped = false;
  const card3d = document.getElementById('card3d');
  if (card3d) card3d.classList.remove('flipped');
  const revealBtn = document.getElementById('revealBtn');
  if (revealBtn) {
    revealBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="16" height="16">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
      Show Answer`;
  }
}

function flipCard() {
  isFlipped = !isFlipped;
  const card3d = document.getElementById('card3d');
  card3d.classList.toggle('flipped', isFlipped);
  const revealBtn = document.getElementById('revealBtn');
  if (isFlipped) {
    revealBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="16" height="16">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </svg>
      Hide Answer`;
  } else {
    revealBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="16" height="16">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
      Show Answer`;
  }
}

/* ============================================================
   MODAL — ADD / EDIT
   ============================================================ */
function openModal(cardId = null) {
  editingId = cardId;
  const modal = document.getElementById('modalOverlay');
  const title = document.getElementById('modalTitle');
  const qInput = document.getElementById('inputQuestion');
  const aInput = document.getElementById('inputAnswer');
  const catSelect = document.getElementById('inputCategory');
  const catCustom = document.getElementById('inputCategoryCustom');
  const formError = document.getElementById('formError');

  formError.hidden = true;
  qInput.value = '';
  aInput.value = '';
  catSelect.value = '';
  catCustom.value = '';
  document.getElementById('qCharCount').textContent = '0 / 500';
  document.getElementById('aCharCount').textContent = '0 / 500';

  if (cardId) {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    title.textContent = 'Edit Flashcard';
    qInput.value = card.question;
    aInput.value = card.answer;
    document.getElementById('qCharCount').textContent = `${card.question.length} / 500`;
    document.getElementById('aCharCount').textContent = `${card.answer.length} / 500`;

    const builtIn = [...catSelect.options].some(o => o.value === card.category);
    if (builtIn && card.category) {
      catSelect.value = card.category;
    } else {
      catCustom.value = card.category || '';
    }
  } else {
    title.textContent = 'Add Flashcard';
  }

  modal.hidden = false;
  setTimeout(() => qInput.focus(), 80);
}

function closeModal() {
  document.getElementById('modalOverlay').hidden = true;
  editingId = null;
}

function saveCard() {
  const question = document.getElementById('inputQuestion').value.trim();
  const answer = document.getElementById('inputAnswer').value.trim();
  const catSelect = document.getElementById('inputCategory').value;
  const catCustom = document.getElementById('inputCategoryCustom').value.trim();
  const category = catCustom || catSelect || 'General Knowledge';
  const formError = document.getElementById('formError');

  formError.hidden = true;

  if (!question) {
    showFormError('Please enter a question.');
    document.getElementById('inputQuestion').focus();
    return;
  }
  if (!answer) {
    showFormError('Please enter an answer.');
    document.getElementById('inputAnswer').focus();
    return;
  }

  if (editingId) {
    const idx = cards.findIndex(c => c.id === editingId);
    if (idx !== -1) {
      cards[idx] = { ...cards[idx], question, answer, category, updatedAt: Date.now() };
    }
    saveCards();
    closeModal();
    populateCategoryFilter();
    applyFilters();
    updateHeroStats();
    showToast('Flashcard updated!', 'success');
  } else {
    const newCard = { id: uid(), question, answer, category, createdAt: Date.now() };
    cards.unshift(newCard);
    currentIndex = 0;
    saveCards();
    closeModal();
    populateCategoryFilter();
    applyFilters();
    updateHeroStats();
    showToast('Flashcard added!', 'success');

    // Brief highlight on card
    setTimeout(() => {
      const card3d = document.getElementById('card3d');
      if (card3d) {
        card3d.classList.add('just-added');
        setTimeout(() => card3d.classList.remove('just-added'), 600);
      }
    }, 100);
  }
}

function showFormError(msg) {
  const formError = document.getElementById('formError');
  formError.textContent = msg;
  formError.hidden = false;
}

/* ============================================================
   DELETE
   ============================================================ */
function openConfirm(cardId) {
  deleteTargetId = cardId;
  document.getElementById('confirmOverlay').hidden = false;
}

function closeConfirm() {
  document.getElementById('confirmOverlay').hidden = true;
  deleteTargetId = null;
}

function confirmDeleteCard() {
  if (!deleteTargetId) return;
  cards = cards.filter(c => c.id !== deleteTargetId);
  saveCards();
  closeConfirm();

  if (currentIndex >= filtered.length - 1 && currentIndex > 0) {
    currentIndex--;
  }

  populateCategoryFilter();
  applyFilters();
  updateHeroStats();
  showToast('Flashcard deleted.', 'info');
}

/* ============================================================
   TOAST
   ============================================================ */
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
  };

  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || icons.info}</div>
    <span>${escHtml(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2800);
}

/* ============================================================
   HELPERS
   ============================================================ */
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

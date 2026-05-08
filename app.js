

(function () {
  'use strict';


  const STORAGE_KEY = 'internhub_applications';

  function loadApplications() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }

  function saveApplications(apps) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
  }

  let applications = loadApplications();


  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const pages = { landing: $('#page-landing'), apply: $('#page-apply'), admin: $('#page-admin') };
  const navBtns = $$('.nav-btn[data-page]');


  const form = $('#application-form');
  const nameInput = $('#applicant-name');
  const emailInput = $('#applicant-email');
  const phoneInput = $('#applicant-phone');
  const collegeInput = $('#applicant-college');
  const skillsInput = $('#applicant-skills');
  const coverInput = $('#applicant-cover');
  const resumeInput = $('#applicant-resume');
  const uploadZone = $('#upload-zone');
  const uploadPreview = $('#upload-preview');
  const fileNameEl = $('#file-name');
  const fileSizeEl = $('#file-size');
  const fileRemoveBtn = $('#file-remove');
  const skillsPreview = $('#skills-preview');
  const submitBtn = $('#submit-btn');


  const searchInput = $('#search-input');
  const filterChips = $$('.chip[data-filter]');
  const sortSelect = $('#sort-select');
  const appsList = $('#applications-list');
  const emptyState = $('#empty-state');


  const modalOverlay = $('#modal-overlay');
  const modalClose = $('#modal-close');


  const successOverlay = $('#success-overlay');
  const successCloseBtn = $('#success-close-btn');

  let currentFilter = 'all';
  let currentSearch = '';
  let currentSort = 'newest';
  let currentModalId = null;
  let uploadedFile = null;


  function navigateTo(page) {
    Object.values(pages).forEach(p => p.classList.remove('active'));
    navBtns.forEach(b => b.classList.remove('active'));

    pages[page].classList.add('active');
    const activeBtn = $(`[data-page="${page}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (page === 'admin') refreshAdminView();
    if (page === 'landing') updateHeroStats();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  $('#nav-brand').addEventListener('click', () => navigateTo('landing'));
  $('#hero-apply-btn').addEventListener('click', () => navigateTo('apply'));
  $('#hero-admin-btn').addEventListener('click', () => navigateTo('admin'));


  function animateCounter(el, target) {
    const duration = 1200;
    const start = parseInt(el.textContent) || 0;
    if (start === target) return;
    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + (target - start) * ease);
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function updateHeroStats() {
    const total = applications.length;
    const selected = applications.filter(a => a.status === 'Selected').length;
    const pending = applications.filter(a => a.status === 'Pending').length;
    animateCounter($('#stat-total'), total);
    animateCounter($('#stat-selected'), selected);
    animateCounter($('#stat-pending'), pending);
  }


  const scrollObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.15 });

  $$('.animate-on-scroll').forEach(el => scrollObserver.observe(el));


  skillsInput.addEventListener('input', () => {
    const skills = skillsInput.value.split(',').map(s => s.trim()).filter(Boolean);
    skillsPreview.innerHTML = skills.map(s => `<span class="skill-tag">${escapeHTML(s)}</span>`).join('');
  });


  uploadZone.addEventListener('click', (e) => {
    if (e.target === fileRemoveBtn || fileRemoveBtn.contains(e.target)) return;
    resumeInput.click();
  });

  uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('dragover'); });
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });

  resumeInput.addEventListener('change', () => {
    if (resumeInput.files.length) handleFile(resumeInput.files[0]);
  });

  function handleFile(file) {
    const maxSize = 5 * 1024 * 1024;
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) { showToast('Only PDF, DOC, DOCX files allowed', 'error'); return; }
    if (file.size > maxSize) { showToast('File size must be under 5MB', 'error'); return; }
    uploadedFile = file;
    fileNameEl.textContent = file.name;
    fileSizeEl.textContent = formatFileSize(file.size);
    uploadPreview.hidden = false;
    uploadZone.querySelector('.upload-content').hidden = true;
  }

  fileRemoveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    removeFile();
  });

  function removeFile() {
    uploadedFile = null;
    resumeInput.value = '';
    uploadPreview.hidden = true;
    uploadZone.querySelector('.upload-content').hidden = false;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }


  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) return;


    submitBtn.querySelector('.btn-text').hidden = true;
    submitBtn.querySelector('.btn-loader').hidden = false;
    submitBtn.disabled = true;


    setTimeout(() => {
      const app = {
        id: generateId(),
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        college: collegeInput.value.trim(),
        skills: skillsInput.value.split(',').map(s => s.trim()).filter(Boolean),
        cover: coverInput.value.trim(),
        resumeName: uploadedFile ? uploadedFile.name : '',
        status: 'Pending',
        appliedAt: new Date().toISOString()
      };

      applications.push(app);
      saveApplications(applications);


      form.reset();
      skillsPreview.innerHTML = '';
      removeFile();
      submitBtn.querySelector('.btn-text').hidden = false;
      submitBtn.querySelector('.btn-loader').hidden = true;
      submitBtn.disabled = false;


      successOverlay.hidden = false;
      document.body.style.overflow = 'hidden';
    }, 1200);
  });

  successCloseBtn.addEventListener('click', () => {
    successOverlay.hidden = true;
    document.body.style.overflow = '';
    navigateTo('landing');
  });

  function validateForm() {
    let valid = true;
    clearErrors();

    if (!nameInput.value.trim()) { setError('name', 'Name is required'); valid = false; }
    if (!emailInput.value.trim()) { setError('email', 'Email is required'); valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) { setError('email', 'Enter a valid email'); valid = false; }
    if (!skillsInput.value.trim()) { setError('skills', 'Add at least one skill'); valid = false; }

    return valid;
  }

  function setError(field, msg) {
    $(`#group-${field}`).classList.add('error');
    $(`#error-${field}`).textContent = msg;
  }

  function clearErrors() {
    $$('.form-group.error').forEach(g => g.classList.remove('error'));
    $$('.field-error').forEach(e => e.textContent = '');
  }


  function refreshAdminView() {
    updateAdminStats();
    renderApplications();
  }

  function updateAdminStats() {
    const total = applications.length;
    const pending = applications.filter(a => a.status === 'Pending').length;
    const selected = applications.filter(a => a.status === 'Selected').length;
    const rejected = applications.filter(a => a.status === 'Rejected').length;
    animateCounter($('#admin-stat-total'), total);
    animateCounter($('#admin-stat-pending'), pending);
    animateCounter($('#admin-stat-selected'), selected);
    animateCounter($('#admin-stat-rejected'), rejected);
  }

  function getFilteredApplications() {
    let list = [...applications];


    if (currentFilter !== 'all') {
      list = list.filter(a => a.status === currentFilter);
    }


    if (currentSearch) {
      const q = currentSearch.toLowerCase();
      list = list.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.skills.some(s => s.toLowerCase().includes(q)) ||
        (a.college && a.college.toLowerCase().includes(q))
      );
    }


    switch (currentSort) {
      case 'newest': list.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt)); break;
      case 'oldest': list.sort((a, b) => new Date(a.appliedAt) - new Date(b.appliedAt)); break;
      case 'name-asc': list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'name-desc': list.sort((a, b) => b.name.localeCompare(a.name)); break;
    }

    return list;
  }

  function renderApplications() {
    const filtered = getFilteredApplications();


    appsList.querySelectorAll('.app-card').forEach(c => c.remove());

    if (filtered.length === 0) {
      emptyState.style.display = '';
      emptyState.querySelector('h3').textContent = currentSearch || currentFilter !== 'all' ? 'No Matching Applications' : 'No Applications Yet';
      emptyState.querySelector('p').textContent = currentSearch || currentFilter !== 'all'
        ? 'Try adjusting your search or filter criteria.'
        : 'Applications will appear here once candidates start applying.';
      return;
    }

    emptyState.style.display = 'none';

    filtered.forEach((app, i) => {
      const card = document.createElement('div');
      card.className = 'app-card';
      card.style.animationDelay = `${i * 0.05}s`;
      card.dataset.id = app.id;

      const initials = getInitials(app.name);
      const skillsHTML = app.skills.slice(0, 3).map(s => `<span class="app-skill">${escapeHTML(s)}</span>`).join('') +
        (app.skills.length > 3 ? `<span class="app-skill">+${app.skills.length - 3}</span>` : '');

      card.innerHTML = `
        <div class="app-avatar">${initials}</div>
        <div class="app-info">
          <div class="app-name">${escapeHTML(app.name)}</div>
          <div class="app-meta">
            <span>${escapeHTML(app.email)}</span>
            <span>${formatDate(app.appliedAt)}</span>
          </div>
        </div>
        <div class="app-skills">${skillsHTML}</div>
        <span class="status-badge ${app.status.toLowerCase()}">${app.status}</span>
      `;

      card.addEventListener('click', () => openModal(app.id));
      appsList.appendChild(card);
    });
  }


  searchInput.addEventListener('input', () => {
    currentSearch = searchInput.value.trim();
    renderApplications();
  });

  filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
      filterChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentFilter = chip.dataset.filter;
      renderApplications();
    });
  });

  sortSelect.addEventListener('change', () => {
    currentSort = sortSelect.value;
    renderApplications();
  });


  function openModal(id) {
    const app = applications.find(a => a.id === id);
    if (!app) return;
    currentModalId = id;

    $('#modal-avatar').textContent = getInitials(app.name);
    $('#modal-name').textContent = app.name;

    const badge = $('#modal-status');
    badge.textContent = app.status;
    badge.className = 'status-badge ' + app.status.toLowerCase();

    $('#modal-email').textContent = app.email;
    $('#modal-phone').textContent = app.phone || '—';
    $('#modal-college').textContent = app.college || '—';
    $('#modal-date').textContent = new Date(app.appliedAt).toLocaleString();

    const skillsContainer = $('#modal-skills');
    skillsContainer.innerHTML = app.skills.map(s => `<span class="skill-tag">${escapeHTML(s)}</span>`).join(' ');

    const coverRow = $('#modal-cover-row');
    if (app.cover) { coverRow.style.display = ''; $('#modal-cover').textContent = app.cover; }
    else coverRow.style.display = 'none';

    const resumeRow = $('#modal-resume-row');
    if (app.resumeName) { resumeRow.style.display = ''; $('#modal-resume').textContent = '📄 ' + app.resumeName; }
    else resumeRow.style.display = 'none';

    modalOverlay.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalOverlay.hidden = true;
    document.body.style.overflow = '';
    currentModalId = null;
  }

  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalOverlay.hidden) closeModal(); });


  $('#modal-btn-select').addEventListener('click', () => updateStatus('Selected'));
  $('#modal-btn-reject').addEventListener('click', () => updateStatus('Rejected'));
  $('#modal-btn-pending').addEventListener('click', () => updateStatus('Pending'));
  $('#modal-btn-delete').addEventListener('click', deleteApplication);

  function updateStatus(status) {
    const app = applications.find(a => a.id === currentModalId);
    if (!app) return;
    app.status = status;
    saveApplications(applications);
    showToast(`${app.name} marked as ${status}`, status === 'Selected' ? 'success' : status === 'Rejected' ? 'error' : 'info');
    closeModal();
    refreshAdminView();
  }

  function deleteApplication() {
    if (!confirm('Delete this application permanently?')) return;
    applications = applications.filter(a => a.id !== currentModalId);
    saveApplications(applications);
    showToast('Application deleted', 'info');
    closeModal();
    refreshAdminView();
  }


  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${escapeHTML(message)}</span>`;
    $('#toast-container').appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }


  function generateId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function getInitials(name) {
    return name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }


  updateHeroStats();

})();

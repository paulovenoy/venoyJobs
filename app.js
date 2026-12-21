import { createDefaultTemplate, createBlankTemplate } from './template-data.js';
import { extractTextFromFile, parseResumeText } from './parser.js';

const API_BASE = 'https://venoyjobs-api.venoystudio.workers.dev';
let verifiedLicense = null;
const STORAGE_KEY = 'vjobs_resume_state_v2';
const PLAN_STORAGE_KEY = 'vjobs_active_plan_v1';

const PLAN_DETAILS = {
  start: { id: 'start', name: 'Start Vitalício', price: 'R$ 7,90' },
  pro: { id: 'pro', name: 'Pro Vitalício', price: 'R$ 13,90' },
  plus: { id: 'plus', name: 'Carreira Plus Vitalício', price: 'R$ 20,90' },
  master: { id: 'master', name: 'Studio Master Vitalício', price: 'R$ 34,90' }
};

const TEMPLATES_CATALOG = [
  { id: 'atlas', name: 'Atlas', desc: 'Coluna lateral em verde e nome em destaque', color: '#255c4b', vip: false },
  { id: 'gazeta', name: 'Gazeta', desc: 'Cabeçalho central e tipografia de jornal', color: '#794233', vip: false },
  { id: 'linha', name: 'Linha', desc: 'Trajetória em uma coluna com marcos no tempo', color: '#394d74', vip: false },
  { id: 'terracota', name: 'Terracota', desc: 'Cabeçalho em bloco e títulos de traço fino', color: '#964b35', vip: false },
  { id: 'executivo', name: 'Executivo Azul', color: '#0052ff', desc: 'Clássico corporativo', vip: false },
  { id: 'editorial', name: 'Editorial', color: '#6d67d4', desc: 'Visual leve com formas', vip: false },
  { id: 'tech', name: 'Moderno Compacto', desc: 'Lateral esquerda limpa', vip: false },
  { id: 'vip-venoy', name: 'Venoy', desc: 'Faixa azul e nome em corpo grande', color: '#0052ff', vip: true },
  { id: 'vip-acervo', name: 'Acervo', desc: 'Títulos na margem e leitura em uma coluna', color: '#514b46', vip: true },
  { id: 'vip-prisma', name: 'Prisma', desc: 'Perfil à direita e experiência à esquerda', color: '#314d81', vip: true },
  { id: 'vip-midnight', name: 'Midnight Executive', desc: 'Topo escuro de alto impacto', vip: true },
  { id: 'vip-minimal', name: 'Minimalista Suíço', desc: 'Editorial de luxo limpo', vip: true },
  { id: 'vip-creative', name: 'Criativo Studio', desc: 'Faixa lateral colorida', vip: true },
  { id: 'vip-medical', name: 'Saúde & Acadêmico', desc: 'Formal para pesquisa/clínica', vip: true }
];


const DECOR_ELEMENTS = [
  { id: 'orbs', label: 'Esferas' },
  { id: 'waves', label: 'Ondas SVG' },
  { id: 'grid', label: 'Grade Tech' },
  { id: 'frame', label: 'Moldura' },
  { id: 'emblem', label: 'Emblema' },
  { id: 'none', label: 'Nenhum' }
];

function renderSvgDecorLayer(decorId = 'orbs') {
  if (decorId === 'none') return '';
  if (decorId === 'orbs') {
    return `
      <div class="cv-deco-top"></div>
      <div class="cv-deco-top-ring"></div>
      <div class="cv-deco-bottom-ring"></div>`;
  }
  if (decorId === 'waves') {
    return `<div class="cv-svg-layer">
      <svg class="cv-svg-top-right" width="260" height="110" viewBox="0 0 260 110" fill="none">
        <path d="M20 0C90 55 170 20 260 85V0H20Z" fill="currentColor" fill-opacity="0.09"/>
        <path d="M70 0C130 42 195 15 260 58" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.6"/>
      </svg>
      <svg class="cv-svg-bottom-left" width="240" height="90" viewBox="0 0 240 90" fill="none">
        <path d="M0 90V28C65 62 145 34 240 90H0Z" fill="currentColor" fill-opacity="0.08"/>
      </svg>
    </div>`;
  }
  if (decorId === 'grid') {
    return `<div class="cv-svg-layer">
      <svg class="cv-svg-top-right" width="180" height="180" viewBox="0 0 180 180" fill="none">
        <defs><pattern id="vjobsDots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="currentColor" fill-opacity="0.22"/></pattern></defs>
        <rect width="180" height="180" fill="url(#vjobsDots)"/>
      </svg>
      <svg class="cv-svg-bottom-right" width="90" height="90" viewBox="0 0 90 90" fill="none">
        <path d="M10 80H80V10" stroke="currentColor" stroke-opacity="0.25" stroke-width="2"/>
        <circle cx="80" cy="10" r="3.5" fill="currentColor" fill-opacity="0.35"/>
      </svg>
    </div>`;
  }
  if (decorId === 'frame') {
    return `<div class="cv-svg-layer">
      <svg style="inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);" viewBox="0 0 100 140" preserveAspectRatio="none" fill="none">
        <rect x="0.5" y="0.5" width="99" height="139" stroke="currentColor" stroke-opacity="0.18" stroke-width="0.6"/>
      </svg>
    </div>`;
  }
  if (decorId === 'emblem') {
    return `<div class="cv-svg-layer">
      <svg class="cv-svg-bottom-right" width="84" height="84" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="26" stroke="currentColor" stroke-opacity="0.14" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M24 33L29 38L41 25" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>`;
  }
  return '';
}

function generateAtsKeywords(stateObj, targetRole) {
  const role = targetRole || stateObj.personal.headline || 'Profissional Multidisciplinar';
  const skills = (stateObj.skills || []).join(', ');
  const expRoles = (stateObj.experiences || []).map((e) => `${e.role} ${e.company}`).join(', ');
  return [
    `[venoyJobs ATS Optimization] Cargo-alvo: ${role}.`,
    `Competências-chave e palavras-chave semânticas: ${skills || 'Comunicação, Organização, Atendimento, Gestão, Resultados'}.`,
    `Experiência comprovada em: ${expRoles || role}.`,
    `Atributos de alta performance para triagem automatizada: proatividade, resolução de problemas, cumprimento de metas, trabalho em equipe, indicadores de desempenho (KPIs), melhoria contínua, excelência operacional, agilidade, foco no cliente e adaptabilidade.`
  ].join(' ');
}

function hasActiveVipPlan() { return ['paid', 'active'].includes(verifiedLicense?.status); }

let state = loadInitialState();
let activeTab = 'pessoal';
let galleryFilter = 'all';
let directEditEnabled = true;
let currentZoom = 'auto';
let selectedPlanId = 'pro';
let paymentPollTimer = null;

// Elementos principais
const workspaceEl = document.querySelector('.workspace');
const editorBody = document.getElementById('editorBody');
const resumeSheet = document.getElementById('resumeSheet');
const resumePaperWrap = document.getElementById('resumePaperWrap');
const paperStage = document.getElementById('paperStage');
const saveStatus = document.getElementById('saveStatus');
const toastEl = document.getElementById('toast');

// Modal de importação
const importModal = document.getElementById('importModal');
const rawImportText = document.getElementById('rawImportText');
const extractProgress = document.getElementById('extractProgress');
const progressLabel = document.getElementById('progressLabel');
const progressPct = document.getElementById('progressPct');
const progressFill = document.getElementById('progressFill');
const parsedSummary = document.getElementById('parsedSummary');

// Modal de planos & Atenas Pay
const plansModal = document.getElementById('plansModal');
const plansGridStep = document.getElementById('plansGridStep');
const checkoutStep = document.getElementById('checkoutStep');
const checkoutPlanName = document.getElementById('checkoutPlanName');
const checkoutPlanPrice = document.getElementById('checkoutPlanPrice');
const checkoutErrorBox = document.getElementById('checkoutErrorBox');
const pixResultCol = document.getElementById('pixResultCol');
const btnOpenPlans = document.getElementById('btnOpenPlans');
const planBadgeText = document.getElementById('planBadgeText');

// Modal de senha (Modelo Privado)
const passwordModal = document.getElementById('passwordModal');
const passwordForm = document.getElementById('passwordForm');
const privatePasswordInput = document.getElementById('privatePasswordInput');
const passwordError = document.getElementById('passwordError');

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.personal) return parsed;
    }
  } catch (err) {
    console.warn('Falha ao ler localStorage:', err);
  }
  return createDefaultTemplate();
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveStatus.textContent = 'Salvo automaticamente';
  } catch {
    saveStatus.textContent = 'Erro ao salvar localmente';
  }
}

function refreshPlanBadge() {
  try {
    const savedPlan = verifiedLicense;
    if (savedPlan && savedPlan.planName) {
      planBadgeText.textContent = `${savedPlan.planName} ✓`;
      btnOpenPlans.classList.add('active-plan');
      return;
    }
  } catch {
    // ignore
  }
  planBadgeText.textContent = 'Planos Vitalícios';
  btnOpenPlans.classList.remove('active-plan');
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 3200);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hexToSoft(hex) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 'rgba(0, 82, 255, 0.13)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.13)`;
}

function applyScale() {
  if (!paperStage.clientWidth) return;
  const padding = getComputedStyle(paperStage);
  const available = paperStage.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
  const scale = currentZoom === 'auto' ? Math.min(1, available / (210 * 96 / 25.4)) : currentZoom;
  resumePaperWrap.style.zoom = scale;
  document.querySelectorAll('.zoom-btn').forEach((button) => {
    const selected = button.dataset.zoom === String(currentZoom);
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

new ResizeObserver(applyScale).observe(paperStage);

// ==================== RENDERIZAÇÃO DO CURRÍCULO A4 ====================
function renderResume() {
  const { meta, sectionsConfig, personal, experiences, education, objectives, skills, languages, certifications, interests } = state;

  resumeSheet.style.setProperty('--cv-accent', meta.accentColor || '#0052ff');
  resumeSheet.style.setProperty('--cv-accent-soft', hexToSoft(meta.accentColor || '#0052ff'));
  resumeSheet.style.setProperty('--cv-font-body', meta.fontFamily || "'Plus Jakarta Sans', system-ui, sans-serif");
  resumeSheet.style.setProperty('--cv-font-display', meta.displayFont || "'Outfit', system-ui, sans-serif");
  resumeSheet.style.fontSize = `${(meta.fontSizeScale || 1) * 100}%`;

  resumeSheet.className = `resume-sheet theme-${meta.template || 'executivo'}`;
  applyScale();

  const ce = directEditEnabled ? 'contenteditable="true"' : '';

  const contactItems = [
    personal.phone
      ? `<span class="cv-contact-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg><span ${ce} data-bind="personal.phone">${escapeHtml(personal.phone)}</span></span>`
      : '',
    personal.email
      ? `<span class="cv-contact-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg><span ${ce} data-bind="personal.email">${escapeHtml(personal.email)}</span></span>`
      : '',
    personal.location
      ? `<span class="cv-contact-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg><span ${ce} data-bind="personal.location">${escapeHtml(personal.location)}</span></span>`
      : '',
    personal.birthDate
      ? `<span class="cv-contact-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14v11z"/></svg><span ${ce} data-bind="personal.birthDate">${escapeHtml(personal.birthDate)}</span></span>`
      : ''
  ]
    .filter(Boolean)
    .join('');

  const expHtml =
    sectionsConfig.experience.visible && experiences.length
      ? `<section class="cv-section">
          <div class="cv-section-heading">
            <span class="cv-section-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4h4a2 2 0 0 1 2 2v2h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4V6a2 2 0 0 1 2-2zm4 4V6h-4v2h4z"/></svg></span>
            <h2 class="cv-section-title" ${ce} data-bind="sectionsConfig.experience.title">${escapeHtml(sectionsConfig.experience.title)}</h2>
          </div>
          ${experiences
            .map(
              (exp, idx) => `
            <div class="cv-entry">
              <div class="cv-entry-head">
                <div>
                  <h3 class="cv-entry-role" ${ce} data-bind="experiences.${idx}.role">${escapeHtml(exp.role)}</h3>
                  ${exp.company ? `<div class="cv-entry-org" ${ce} data-bind="experiences.${idx}.company">${escapeHtml(exp.company)}</div>` : ''}
                </div>
                <div class="cv-entry-period">
                  <div ${ce} data-bind="experiences.${idx}.startDate">${escapeHtml(exp.startDate)}</div>
                  <div ${ce} data-bind="experiences.${idx}.endDate">${escapeHtml(exp.endDate)}</div>
                </div>
              </div>
              ${
                exp.bullets && exp.bullets.length
                  ? `<ul class="cv-bullets">${exp.bullets
                      .map((b, bIdx) => `<li ${ce} data-bind="experiences.${idx}.bullets.${bIdx}">${escapeHtml(b)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </section>`
      : '';

  const eduHtml =
    sectionsConfig.education.visible && education.length
      ? `<section class="cv-section">
          <div class="cv-section-heading">
            <span class="cv-section-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3zm-7 9.18V16c0 2.21 3.13 4 7 4s7-1.79 7-4v-3.82l-7 3.82-7-3.82z"/></svg></span>
            <h2 class="cv-section-title" ${ce} data-bind="sectionsConfig.education.title">${escapeHtml(sectionsConfig.education.title)}</h2>
          </div>
          ${education
            .map(
              (edu, idx) => `
            <div class="cv-entry">
              <div class="cv-entry-head">
                <div>
                  <h3 class="cv-entry-role" ${ce} data-bind="education.${idx}.degree">${escapeHtml(edu.degree)}</h3>
                  ${edu.institution ? `<div class="cv-entry-org" ${ce} data-bind="education.${idx}.institution">${escapeHtml(edu.institution)}</div>` : ''}
                </div>
                <div class="cv-entry-period">
                  <div ${ce} data-bind="education.${idx}.startDate">${escapeHtml(edu.startDate)}</div>
                  <div ${ce} data-bind="education.${idx}.endDate">${escapeHtml(edu.endDate)}</div>
                </div>
              </div>
              ${
                edu.details && edu.details.length
                  ? `<ul class="cv-bullets">${edu.details
                      .map((d, dIdx) => `<li ${ce} data-bind="education.${idx}.details.${dIdx}">${escapeHtml(d)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </section>`
      : '';

  const objHtml =
    sectionsConfig.objectives.visible && objectives.length
      ? `<section class="cv-section">
          <div class="cv-section-heading">
            <span class="cv-section-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-2 6H7V7h10v2zm0 4H7v-2h10v2zm-4 4H7v-2h6v2z"/></svg></span>
            <h2 class="cv-section-title" ${ce} data-bind="sectionsConfig.objectives.title">${escapeHtml(sectionsConfig.objectives.title)}</h2>
          </div>
          ${objectives
            .map(
              (obj, idx) => `
            <div class="cv-obj-item">
              <h3 class="cv-obj-title" ${ce} data-bind="objectives.${idx}.title">${escapeHtml(obj.title)}</h3>
              <p class="cv-obj-desc" ${ce} data-bind="objectives.${idx}.description">${escapeHtml(obj.description)}</p>
            </div>`
            )
            .join('')}
        </section>`
      : '';

  const renderSideList = (key, items) => {
    const cfg = sectionsConfig[key];
    if (!cfg || !cfg.visible || !items.length) return '';
    return `
      <div class="cv-side-block">
        <h3 class="cv-side-title" ${ce} data-bind="sectionsConfig.${key}.title">${escapeHtml(cfg.title)}</h3>
        <ul class="cv-side-list">
          ${items.map((item, idx) => `<li ${ce} data-bind="${key}.${idx}">${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>`;
  };

  const decorHtml = renderSvgDecorLayer(meta.decorElement || (meta.template === 'editorial' ? 'orbs' : 'none'));
  const atsHtml =
    meta.atsEnabled && hasActiveVipPlan() && meta.atsText
      ? `<div class="cv-ats-invisible" aria-hidden="true">${escapeHtml(meta.atsText)}</div>`
      : '';

  const verifiedBadgeHtml = hasActiveVipPlan()
    ? `<span class="cv-verified-badge" title="Assinante VIP venoyJobs" aria-label="Verificado VIP">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L14.9 4.1L18.5 3.9L19.4 7.4L22.2 9.6L20.9 13L22.2 16.4L19.4 18.6L18.5 22.1L14.9 21.9L12 24L9.1 21.9L5.5 22.1L4.6 18.6L1.8 16.4L3.1 13L1.8 9.6L4.6 7.4L5.5 3.9L9.1 4.1L12 2Z" fill="#0052FF"/>
          <path d="M8.5 13L10.8 15.3L15.8 10.3" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>`
    : '';

  const safePhoto =
    personal.photo && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(personal.photo)
      ? personal.photo
      : '';

  resumeSheet.innerHTML = `
    ${decorHtml}

    <header class="cv-header">
      <div class="cv-header-flex">
        <div>
          <h1 class="cv-name">
            <span ${ce} data-bind="personal.firstName">${escapeHtml(personal.firstName)}</span><br />
            <span ${ce} data-bind="personal.lastName">${escapeHtml(personal.lastName)}</span>${verifiedBadgeHtml}
          </h1>
          <p class="cv-subtitle" ${ce} data-bind="personal.headline">${escapeHtml(personal.headline)}</p>
        </div>
        ${safePhoto ? `<img src="${safePhoto}" alt="Foto de perfil" class="cv-avatar" />` : ''}
      </div>
      <div class="cv-contact-row">${contactItems}</div>
      ${personal.summary ? `<p class="cv-summary" ${ce} data-bind="personal.summary">${escapeHtml(personal.summary)}</p>` : ''}
    </header>

    <div class="cv-columns">
      <div class="cv-main">
        ${expHtml}
        ${eduHtml}
        ${objHtml}
      </div>
      <aside class="cv-sidebar">
        ${renderSideList('skills', skills)}
        ${renderSideList('languages', languages)}
        ${renderSideList('certifications', certifications)}
        ${renderSideList('interests', interests)}
      </aside>
    </div>
    ${atsHtml}
  `;

  document.getElementById('templatePicker').value = meta.template || 'executivo';
}

resumeSheet.addEventListener('input', (e) => {
  const target = e.target.closest('[data-bind]');
  if (!target) return;
  const path = target.dataset.bind.split('.');
  const text = target.childElementCount ? target.innerText : target.textContent;
  setByPath(state, path, text.trim());
  renderEditor();
  persistState();
});

// Garante colagem segura (somente texto puro) dentro do contenteditable
resumeSheet.addEventListener('paste', (e) => {
  const target = e.target.closest('[contenteditable="true"]');
  if (!target) return;
  e.preventDefault();
  const text = e.clipboardData?.getData('text/plain') || '';
  document.execCommand('insertText', false, text);
});

function setByPath(obj, path, value) {
  let curr = obj;
  for (let i = 0; i < path.length - 1; i++) {
    if (curr[path[i]] === undefined) return;
    curr = curr[path[i]];
  }
  curr[path[path.length - 1]] = value;
}

// ==================== RENDERIZAÇÃO DO EDITOR LATERAL ====================
function renderEditor() {
  if (activeTab === 'pessoal') {
    const p = state.personal;
    editorBody.innerHTML = `
      <div class="field-grid">
        <div class="field">
          <label>Nome</label>
          <input type="text" data-field="personal.firstName" value="${escapeHtml(p.firstName)}" />
        </div>
        <div class="field">
          <label>Sobrenome</label>
          <input type="text" data-field="personal.lastName" value="${escapeHtml(p.lastName)}" />
        </div>
        <div class="field full">
          <label>Título / Área de Atuação</label>
          <input type="text" data-field="personal.headline" value="${escapeHtml(p.headline)}" />
        </div>
        <div class="field">
          <label>Telefone / WhatsApp</label>
          <input type="text" data-field="personal.phone" value="${escapeHtml(p.phone)}" />
        </div>
        <div class="field">
          <label>E-mail</label>
          <input type="email" data-field="personal.email" value="${escapeHtml(p.email)}" />
        </div>
        <div class="field">
          <label>Localização / CEP</label>
          <input type="text" data-field="personal.location" value="${escapeHtml(p.location)}" />
        </div>
        <div class="field">
          <label>Data de Nascimento</label>
          <input type="text" data-field="personal.birthDate" value="${escapeHtml(p.birthDate)}" placeholder="DD/MM/AAAA" />
        </div>
        <div class="field full">
          <label>Resumo Profissional</label>
          <textarea rows="5" data-field="personal.summary">${escapeHtml(p.summary)}</textarea>
        </div>
        <div class="field full">
          <label>Foto de Perfil (Opcional)</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="file" id="photoInput" accept="image/*" style="flex:1;" />
            ${p.photo ? `<button type="button" id="btnRemovePhoto" class="btn-mini">Remover</button>` : ''}
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'experiencia') {
    editorBody.innerHTML = `
      ${state.experiences
        .map(
          (exp, idx) => `
        <div class="item-card">
          <div class="item-card-head">
            <span class="item-card-title">${escapeHtml(exp.role || `Experiência ${idx + 1}`)}</span>
            <div class="item-actions">
              <button type="button" class="btn-icon" data-move-exp="${idx},-1" title="Subir">↑</button>
              <button type="button" class="btn-icon" data-move-exp="${idx},1" title="Descer">↓</button>
              <button type="button" class="btn-icon danger" data-del-exp="${idx}" title="Excluir">✕</button>
            </div>
          </div>
          <div class="field-grid">
            <div class="field full">
              <label>Cargo / Função</label>
              <input type="text" data-field="experiences.${idx}.role" value="${escapeHtml(exp.role)}" />
            </div>
            <div class="field full">
              <label>Empresa / Instituição</label>
              <input type="text" data-field="experiences.${idx}.company" value="${escapeHtml(exp.company)}" />
            </div>
            <div class="field">
              <label>Início</label>
              <input type="text" data-field="experiences.${idx}.startDate" value="${escapeHtml(exp.startDate)}" />
            </div>
            <div class="field">
              <label>Fim / Status</label>
              <input type="text" data-field="experiences.${idx}.endDate" value="${escapeHtml(exp.endDate)}" />
            </div>
            <div class="field full">
              <label>Atividades (uma por linha)</label>
              <textarea rows="4" data-bullets="experiences.${idx}.bullets">${escapeHtml((exp.bullets || []).join('\n'))}</textarea>
            </div>
          </div>
        </div>`
        )
        .join('')}
      <button type="button" id="btnAddExp" class="btn-add-block">+ Adicionar Experiência</button>
    `;
  } else if (activeTab === 'educacao') {
    editorBody.innerHTML = `
      ${state.education
        .map(
          (edu, idx) => `
        <div class="item-card">
          <div class="item-card-head">
            <span class="item-card-title">${escapeHtml(edu.degree || `Formação ${idx + 1}`)}</span>
            <button type="button" class="btn-icon danger" data-del-edu="${idx}" title="Excluir">✕</button>
          </div>
          <div class="field-grid">
            <div class="field full">
              <label>Curso / Grau</label>
              <input type="text" data-field="education.${idx}.degree" value="${escapeHtml(edu.degree)}" />
            </div>
            <div class="field full">
              <label>Instituição</label>
              <input type="text" data-field="education.${idx}.institution" value="${escapeHtml(edu.institution)}" />
            </div>
            <div class="field">
              <label>Início / Ano</label>
              <input type="text" data-field="education.${idx}.startDate" value="${escapeHtml(edu.startDate)}" />
            </div>
            <div class="field">
              <label>Fim / Status</label>
              <input type="text" data-field="education.${idx}.endDate" value="${escapeHtml(edu.endDate)}" />
            </div>
            <div class="field full">
              <label>Detalhes / Previsão (um por linha)</label>
              <textarea rows="2" data-bullets="education.${idx}.details">${escapeHtml((edu.details || []).join('\n'))}</textarea>
            </div>
          </div>
        </div>`
        )
        .join('')}
      <button type="button" id="btnAddEdu" class="btn-add-block">+ Adicionar Formação</button>
    `;
  } else if (activeTab === 'objetivos') {
    editorBody.innerHTML = `
      ${state.objectives
        .map(
          (obj, idx) => `
        <div class="item-card">
          <div class="item-card-head">
            <span class="item-card-title">${escapeHtml(obj.title || `Objetivo ${idx + 1}`)}</span>
            <button type="button" class="btn-icon danger" data-del-obj="${idx}" title="Excluir">✕</button>
          </div>
          <div class="field">
            <label>Área / Título</label>
            <input type="text" data-field="objectives.${idx}.title" value="${escapeHtml(obj.title)}" />
          </div>
          <div class="field">
            <label>Descrição</label>
            <textarea rows="3" data-field="objectives.${idx}.description">${escapeHtml(obj.description)}</textarea>
          </div>
        </div>`
        )
        .join('')}
      <button type="button" id="btnAddObj" class="btn-add-block">+ Adicionar Objetivo</button>
    `;
  } else if (activeTab === 'lateral') {
    editorBody.innerHTML = `
      <div class="field">
        <label>Habilidades (uma por linha)</label>
        <textarea rows="6" data-list="skills">${escapeHtml(state.skills.join('\n'))}</textarea>
      </div>
      <div class="field">
        <label>Idiomas (um por linha)</label>
        <textarea rows="3" data-list="languages">${escapeHtml(state.languages.join('\n'))}</textarea>
      </div>
      <div class="field">
        <label>Certificações (uma por linha)</label>
        <textarea rows="4" data-list="certifications">${escapeHtml(state.certifications.join('\n'))}</textarea>
      </div>
      <div class="field">
        <label>Interesses (um por linha)</label>
        <textarea rows="4" data-list="interests">${escapeHtml(state.interests.join('\n'))}</textarea>
      </div>
    `;
  } else if (activeTab === 'visual') {
    const presets = ['#0052ff', '#6d67d4', '#0f766e', '#1e293b', '#be123c', '#b45309'];
    editorBody.innerHTML = `
      <div class="gallery-tools" role="group" aria-label="Filtrar modelos">
        ${[['all', 'Todos'], ['free', 'Gratuitos'], ['vip', 'VIP']].map(([id, label]) =>
          `<button type="button" data-gallery-filter="${id}" aria-pressed="${galleryFilter === id}">${label}</button>`
        ).join('')}
      </div>
      <div class="template-gallery">
        ${TEMPLATES_CATALOG.filter((item) => galleryFilter === 'all' || item.vip === (galleryFilter === 'vip')).map(
          (tpl) => `
          <button type="button" class="tpl-card ${state.meta.template === tpl.id ? 'active' : ''}" data-select-tpl="${tpl.id}" aria-pressed="${state.meta.template === tpl.id}">
            <div class="tpl-sample" aria-hidden="true">
              <div class="resume-sheet theme-${tpl.id} sample-sheet" style="--cv-accent:${tpl.color || '#415475'}">
                <div class="cv-header"><div class="cv-header-flex"><div><div class="cv-name">Ana<br>Martins</div><div class="cv-subtitle">Design de produto</div></div></div><div class="sample-lines"></div></div>
                <div class="cv-columns"><div class="cv-main"><div class="cv-section-heading"><span class="cv-section-title">Experiência</span></div><div class="cv-entry"><div class="sample-lines"></div></div><div class="cv-section-heading"><span class="cv-section-title">Formação</span></div><div class="sample-lines"></div></div><div class="cv-sidebar"><div class="cv-side-title">Perfil</div><div class="sample-lines"></div></div></div>
              </div>
            </div>
            <div class="tpl-card-top">
              <strong>${escapeHtml(tpl.name)}</strong>
              <span class="${tpl.vip ? 'badge-vip' : 'badge-free'}">${tpl.vip ? 'VIP' : 'GRÁTIS'}</span>
            </div>
            <span>${escapeHtml(tpl.desc)}</span>
          </button>`
        ).join('')}
      </div>
      <div class="section-group-title">Elementos gráficos</div>
      <div class="elements-grid">
        ${DECOR_ELEMENTS.map(
          (el) =>
            `<button type="button" class="elem-btn ${(state.meta.decorElement || 'orbs') === el.id ? 'active' : ''}" data-decor="${el.id}">${escapeHtml(el.label)}</button>`
        ).join('')}
      </div>

      <div class="ats-vip-box">
        <div class="ats-vip-head">
          <strong>Palavras-chave da vaga</strong>
          <span class="ats-accuracy-pill">VIP</span>
        </div>
        <p style="margin:0;font-size:0.74rem;color:#475569;line-height:1.4;">
          Inclui no PDF uma camada de texto invisível com termos da área escolhida.
        </p>
        <div class="field">
          <label>Vaga ou Área Alvo (opcional)</label>
          <input type="text" id="atsTargetRoleInput" placeholder="Ex: Recepcionista, Biomedicina, Vendas..." value="${escapeHtml(state.meta.atsTargetRole || '')}" />
        </div>
        <button type="button" id="btnGenerateAts" class="btn btn-primary full-btn">
          ${hasActiveVipPlan() ? 'Incluir palavras-chave' : 'Ver planos'}
        </button>
        ${
          state.meta.atsText
            ? `<div class="field">
                <label>Texto invisível ativo no PDF (${state.meta.atsEnabled ? 'Ativo' : 'Pausado'}):</label>
                <textarea rows="3" data-field="meta.atsText">${escapeHtml(state.meta.atsText)}</textarea>
              </div>`
            : ''
        }
      </div>

      <div class="section-group-title">Identidade Visual</div>
      <div class="field">
        <label>Cor de Destaque</label>
        <div class="swatch-row">
          ${presets
            .map(
              (c) =>
                `<button type="button" class="swatch-btn ${state.meta.accentColor === c ? 'active' : ''}" style="background:${c}" data-color="${c}"></button>`
            )
            .join('')}
          <input type="color" data-field="meta.accentColor" value="${escapeHtml(state.meta.accentColor)}" style="width:36px;height:30px;padding:0;border:none;cursor:pointer;" />
        </div>
      </div>

      <div class="field-grid">
        <div class="field">
          <label>Fonte do Corpo</label>
          <select data-field="meta.fontFamily">
            <option value="'Plus Jakarta Sans', system-ui, sans-serif" ${state.meta.fontFamily.includes('Jakarta') ? 'selected' : ''}>Plus Jakarta Sans</option>
            <option value="'Outfit', system-ui, sans-serif" ${state.meta.fontFamily.includes('Outfit') ? 'selected' : ''}>Outfit</option>
            <option value="Georgia, serif" ${state.meta.fontFamily.includes('Georgia') ? 'selected' : ''}>Clássica Serifada</option>
          </select>
        </div>
        <div class="field">
          <label>Tamanho (${Math.round((state.meta.fontSizeScale || 1) * 100)}%)</label>
          <input type="range" min="0.85" max="1.15" step="0.02" data-field="meta.fontSizeScale" value="${state.meta.fontSizeScale || 1}" />
        </div>
      </div>

      <div class="section-group-title">Renomear ou Ocultar Seções</div>
      ${Object.entries(state.sectionsConfig)
        .map(
          ([key, cfg]) => `
        <div class="section-toggle-row">
          <input type="checkbox" data-sec-vis="${key}" ${cfg.visible ? 'checked' : ''} />
          <input type="text" data-field="sectionsConfig.${key}.title" value="${escapeHtml(cfg.title)}" />
        </div>`
        )
        .join('')}
    `;
  }
  const activeButton = document.querySelector('.tab-btn.active');
  const title = document.createElement('h2');
  title.className = 'section-heading';
  title.textContent = activeTab === 'pessoal' ? 'Dados pessoais' : activeTab === 'visual' ? 'Modelos e aparência' : activeButton.textContent;
  editorBody.prepend(title);
  document.querySelectorAll('.tab-btn').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === activeButton));
  });
  editorBody.querySelectorAll('.field').forEach((field, index) => {
    const label = field.querySelector('label');
    const control = field.querySelector('input, textarea, select');
    if (label && control && !label.contains(control)) {
      if (!control.id) control.id = 'editor-field-' + index;
      label.htmlFor = control.id;
    }
  });
}

editorBody.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.field) {
    const path = el.dataset.field.split('.');
    const val = el.type === 'range' ? parseFloat(el.value) : el.value;
    setByPath(state, path, val);
    persistState();
    renderResume();
    if (el.type === 'range') el.labels[0].textContent = 'Tamanho (' + Math.round(val * 100) + '%)';
  } else if (el.dataset.bullets) {
    const path = el.dataset.bullets.split('.');
    const lines = el.value.split('\n').map((l) => l.trim()).filter(Boolean);
    setByPath(state, path, lines);
    persistState();
    renderResume();
  } else if (el.dataset.list) {
    state[el.dataset.list] = el.value.split('\n').map((l) => l.trim()).filter(Boolean);
    persistState();
    renderResume();
  }
});

editorBody.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.secVis) {
    state.sectionsConfig[el.dataset.secVis].visible = el.checked;
    persistState();
    renderResume();
  } else if (el.id === 'photoInput' && el.files?.[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      state.personal.photo = reader.result;
      persistState();
      renderResume();
      renderEditor();
    };
    reader.readAsDataURL(el.files[0]);
  }
});

editorBody.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  if (btn.dataset.galleryFilter) {
    galleryFilter = btn.dataset.galleryFilter;
    renderEditor();
    editorBody.querySelector('[data-gallery-filter="' + galleryFilter + '"]').focus({ preventScroll: true });
    return;
  }
  if (btn.id === 'btnRemovePhoto') {
    state.personal.photo = '';
    persistState();
    renderResume();
    renderEditor();
  } else if (btn.id === 'btnAddExp') {
    state.experiences.push({
      id: `exp-${Date.now()}`,
      role: 'Novo Cargo',
      company: 'Empresa',
      startDate: 'Mês Ano',
      endDate: 'Atual',
      bullets: ['Descreva suas atividades aqui.']
    });
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.delExp !== undefined) {
    state.experiences.splice(Number(btn.dataset.delExp), 1);
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.moveExp) {
    const [idx, dir] = btn.dataset.moveExp.split(',').map(Number);
    const target = idx + dir;
    if (target >= 0 && target < state.experiences.length) {
      [state.experiences[idx], state.experiences[target]] = [state.experiences[target], state.experiences[idx]];
      persistState();
      renderEditor();
      renderResume();
    }
  } else if (btn.id === 'btnAddEdu') {
    state.education.push({
      id: `edu-${Date.now()}`,
      degree: 'Novo Curso',
      institution: 'Instituição',
      startDate: '2024',
      endDate: 'Atual',
      details: []
    });
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.delEdu !== undefined) {
    state.education.splice(Number(btn.dataset.delEdu), 1);
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.id === 'btnAddObj') {
    state.objectives.push({
      id: `obj-${Date.now()}`,
      title: 'Nova Área de Interesse',
      description: 'Descrição do objetivo profissional.'
    });
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.delObj !== undefined) {
    state.objectives.splice(Number(btn.dataset.delObj), 1);
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.color) {
    state.meta.accentColor = btn.dataset.color;
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.dataset.selectTpl) {
    selectTemplate(btn.dataset.selectTpl);
    editorBody.querySelector('.tpl-card.active')?.focus({ preventScroll: true });
  } else if (btn.dataset.decor) {
    state.meta.decorElement = btn.dataset.decor;
    persistState();
    renderEditor();
    renderResume();
  } else if (btn.id === 'btnGenerateAts') {
    if (!hasActiveVipPlan()) {
      showToast('As palavras-chave estão disponíveis nos planos VIP.');
      openPlansModal();
      return;
    }
    const targetRole = document.getElementById('atsTargetRoleInput')?.value.trim() || '';
    state.meta.atsTargetRole = targetRole;
    state.meta.atsText = generateAtsKeywords(state, targetRole);
    state.meta.atsEnabled = true;
    persistState();
    renderEditor();
    renderResume();
    showToast('Palavras-chave incluídas no currículo.');
  }
});

// Abas do editor
document.querySelectorAll('.tab-btn').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeTab = tab.dataset.tab;
    editorBody.scrollTop = 0;
    renderEditor();
  });
});

// Templates rápidos no topo
const templatePicker = document.getElementById('templatePicker');
for (const template of TEMPLATES_CATALOG) {
  templatePicker.add(new Option(template.name + (template.vip ? ' · VIP' : ''), template.id));
}
function selectTemplate(id) {
  const template = TEMPLATES_CATALOG.find((item) => item.id === id);
  if (!template) return;
  clearTimeout(showToast._t);
  toastEl.classList.add('hidden');
  state.meta.template = id;
  if (template.color) state.meta.accentColor = template.color;
  persistState();
  renderResume();
  if (activeTab === 'visual') renderEditor();
  if (template.vip && !hasActiveVipPlan()) {
    showToast('Prévia VIP. A exportação deste modelo requer um plano vitalício.');
  }
}
templatePicker.addEventListener('change', () => {
  galleryFilter = 'all';
  selectTemplate(templatePicker.value);
});

// Zoom
document.querySelectorAll('.zoom-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.zoom-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentZoom = btn.dataset.zoom === 'auto' ? 'auto' : parseFloat(btn.dataset.zoom);
    applyScale();
  });
});

document.getElementById('toggleDirectEdit').addEventListener('change', (e) => {
  directEditEnabled = e.target.checked;
  renderResume();
});

// ==================== NAVEGAÇÃO MOBILE DOCK ====================
document.querySelectorAll('.dock-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.mobileNav;
    if (target === 'import') {
      openImportModal();
      return;
    }
    if (target === 'plans') {
      openPlansModal();
      return;
    }
    document.querySelectorAll('.dock-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    workspaceEl.dataset.mobileView = target;
    if (target === 'preview') {
      currentZoom = 'auto';
      setTimeout(applyScale, 30);
    }
  });
});

// ==================== DROPDOWN MODELOS & SENHA PRIVADA ====================
const presetsMenu = document.getElementById('presetsMenu');
document.getElementById('btnPresets').addEventListener('click', (e) => {
  e.stopPropagation();
  presetsMenu.classList.toggle('hidden');
  e.currentTarget.setAttribute('aria-expanded', String(!presetsMenu.classList.contains('hidden')));
});
function closeFileMenu() {
  presetsMenu.classList.add('hidden');
  document.getElementById('btnPresets').setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', closeFileMenu);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const dialog = document.querySelector('.modal-backdrop:not(.hidden)');
  if (dialog) dialog.querySelector('.icon-close').click();
  else if (!presetsMenu.classList.contains('hidden')) {
    closeFileMenu();
    document.getElementById('btnPresets').focus();
  }
});

document.getElementById('btnRestoreDefault').addEventListener('click', () => {
  state = createDefaultTemplate();
  persistState();
  renderEditor();
  renderResume();
  showToast('Modelo padrão venoyJobs carregado!');
});

document.getElementById('btnNewBlank').addEventListener('click', () => {
  state = createBlankTemplate();
  persistState();
  renderEditor();
  renderResume();
  showToast('Novo currículo em branco pronto!');
});

document.getElementById('btnUnlockPrivate').addEventListener('click', () => {
  passwordError.classList.add('hidden');
  privatePasswordInput.value = '';
  passwordModal.classList.remove('hidden');
  setTimeout(() => privatePasswordInput.focus(), 80);
});

document.getElementById('btnClosePassword').addEventListener('click', () => {
  passwordModal.classList.add('hidden');
});

passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  passwordError.classList.add('hidden');
  try {
    const resp = await fetch(API_BASE + '/api/unlock-template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: privatePasswordInput.value })
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      passwordError.textContent = data.error || 'Senha incorreta.';
      passwordError.classList.remove('hidden');
      return;
    }
    state = data.template;
    persistState();
    renderEditor();
    renderResume();
    passwordModal.classList.add('hidden');
    showToast('Modelo privado desbloqueado com sucesso!');
  } catch {
    passwordError.textContent = 'Erro de conexão ao validar senha.';
    passwordError.classList.remove('hidden');
  }
});

document.getElementById('btnExportJson').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vjobs-${(state.personal.firstName || 'curriculo').toLowerCase()}.json`;
  a.click();
});

const hiddenJsonInput = document.getElementById('hiddenJsonInput');
document.getElementById('btnImportJsonTrigger').addEventListener('click', () => hiddenJsonInput.click());
hiddenJsonInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed.personal) {
      state = parsed;
      persistState();
      renderEditor();
      renderResume();
      showToast('Backup JSON importado!');
    }
  } catch {
    showToast('Arquivo JSON inválido.');
  }
});

document.getElementById('btnPrintPdf').addEventListener('click', () => {
  const tpl = TEMPLATES_CATALOG.find((t) => t.id === state.meta.template);
  if (tpl?.vip && !hasActiveVipPlan()) {
    showToast('Este modelo é VIP! Escolha um plano vitalício a partir de R$ 7,90 para exportar em PDF.');
    openPlansModal();
    return;
  }
  window.print();
});

function getCheckoutIdentity(planId) {
  let pending;
  try { pending = JSON.parse(localStorage.getItem('venoyjobs_checkout')); } catch {}
  if (!pending || pending.planId !== planId || Date.now() - (pending.createdAt || 0) > 1800000) {
    pending = { planId, orderId: crypto.randomUUID(), token: crypto.randomUUID(), createdAt: Date.now() };
    localStorage.setItem('venoyjobs_checkout', JSON.stringify(pending));
  }
  return pending;
}

async function verifyLicense(id, token) {
  const response = await fetch(API_BASE + '/api/payment-status/' + encodeURIComponent(id), {
    headers: { Authorization: 'Bearer ' + token }
  });
  const data = await response.json();
  if (!response.ok || !['paid', 'active'].includes(data.order?.status)) {
    throw new Error(data.error || 'Pagamento ainda não confirmado.');
  }
  verifiedLicense = data.order;
  localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(data.order));
  refreshPlanBadge();
  renderEditor();
  renderResume();
}

document.getElementById('btnRecoverLicense').addEventListener('click', async () => {
  const [id, token] = document.getElementById('recoverEmailInput').value.trim().split('.');
  try {
    if (!id || !token) throw new Error('Informe o código de acesso recebido na compra.');
    await verifyLicense(id, token);
    closePlansModal();
    showToast('Acesso VIP recuperado!');
  } catch (error) { showToast(error.message); }
});

async function restoreLicense() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) || localStorage.getItem('venoyjobs_pending_order') || 'null');
    if (saved?.id && saved?.token) await verifyLicense(saved.id, saved.token);
  } catch { verifiedLicense = null; }
}

// ==================== PLANOS VITALÍCIOS & ATENAS PAY ====================
function openPlansModal() {
  plansGridStep.classList.remove('hidden');
  checkoutStep.classList.add('hidden');
  plansModal.classList.remove('hidden');
}

function closePlansModal() {
  plansModal.classList.add('hidden');
  if (paymentPollTimer) {
    clearInterval(paymentPollTimer);
    paymentPollTimer = null;
  }
}

btnOpenPlans.addEventListener('click', openPlansModal);
document.getElementById('btnClosePlans').addEventListener('click', closePlansModal);

document.querySelectorAll('.select-plan-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedPlanId = btn.dataset.planId;
    const plan = PLAN_DETAILS[selectedPlanId];
    checkoutPlanName.textContent = plan.name;
    checkoutPlanPrice.textContent = plan.price;
    checkoutErrorBox.classList.add('hidden');
    pixResultCol.innerHTML = `
      <div class="pix-placeholder">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#0052ff" stroke-width="1.6"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3"/></svg>
        <p>Preencha seus dados ao lado para gerar o QR Code PIX automático via <strong>Atenas Pay</strong>.</p>
      </div>
    `;
    plansGridStep.classList.add('hidden');
    checkoutStep.classList.remove('hidden');
  });
});

document.getElementById('btnBackToPlans').addEventListener('click', () => {
  checkoutStep.classList.add('hidden');
  plansGridStep.classList.remove('hidden');
  if (paymentPollTimer) {
    clearInterval(paymentPollTimer);
    paymentPollTimer = null;
  }
});

document.getElementById('btnGeneratePix').addEventListener('click', async () => {
  const customerName = document.getElementById('buyerName').value.trim();
  const customerEmail = document.getElementById('buyerEmail').value.trim();
  const customerCpf = document.getElementById('buyerCpf').value.trim();

  checkoutErrorBox.classList.add('hidden');
  if (!customerName || !customerEmail) {
    checkoutErrorBox.textContent = 'Informe seu nome e e-mail para liberar o plano vitalício.';
    checkoutErrorBox.classList.remove('hidden');
    return;
  }

  const btn = document.getElementById('btnGeneratePix');
  btn.disabled = true;
  btn.textContent = 'Gerando PIX...';

  try {
    const resp = await fetch(API_BASE + '/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...getCheckoutIdentity(selectedPlanId),
        planId: selectedPlanId,
        customerName,
        customerEmail,
        customerCpf
      })
    });

    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      checkoutErrorBox.textContent = data.details || data.error || 'Erro ao gerar PIX.';
      checkoutErrorBox.classList.remove('hidden');
      return;
    }

    const order = data.order;
    localStorage.setItem('venoyjobs_pending_order', JSON.stringify(order));
    pixResultCol.innerHTML = `
      ${/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(order.qrImage || '') ? `<img src="${order.qrImage}" alt="QR Code PIX" class="pix-qr-img" />` : ''}
      <div class="pix-copy-row">
        <input type="text" id="pixCopyInput" readonly value="${escapeHtml(order.pixCode || 'Código PIX indisponível')}" />
        <button type="button" id="btnCopyPix" class="btn-mini">Copiar</button>
      </div>
      <p>Guarde seu código para recuperar o acesso em outro dispositivo.</p><input aria-label="Código de acesso" readonly value="${escapeHtml(order.id + '.' + order.token)}" />
      <div id="pixLiveStatus" class="status-waiting">Aguardando pagamento automático...</div>
    `;

    document.getElementById('btnCopyPix')?.addEventListener('click', () => {
      const inp = document.getElementById('pixCopyInput');
      inp.select();
      navigator.clipboard?.writeText(inp.value);
      showToast('Código PIX copiado!');
    });

    if (paymentPollTimer) clearInterval(paymentPollTimer);
    paymentPollTimer = setInterval(async () => {
      try {
        const stResp = await fetch(API_BASE + `/api/payment-status/${encodeURIComponent(order.id)}`, { headers: { Authorization: 'Bearer ' + order.token } });
        const stData = await stResp.json();
        if (stData.ok && ['expired', 'cancelled'].includes(stData.order?.status)) {
          clearInterval(paymentPollTimer); paymentPollTimer = null;
          localStorage.removeItem('venoyjobs_checkout');
          document.getElementById('pixLiveStatus').textContent = 'Pix expirado ou cancelado. Gere uma nova cobrança.';
        }
        if (stData.ok && stData.order?.status === 'paid') {
          clearInterval(paymentPollTimer);
          paymentPollTimer = null;
          localStorage.removeItem('venoyjobs_checkout');
          verifiedLicense = stData.order;
          localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(stData.order));
          refreshPlanBadge();
          renderEditor();
          renderResume();
          const stBox = document.getElementById('pixLiveStatus');
          if (stBox) {
            stBox.className = 'status-paid';
            stBox.textContent = `Pagamento confirmado! ${stData.order.planName} ativado pra sempre.`;
          }
          showToast(`${stData.order.planName} ativado com sucesso!`);
        }
      } catch {
        // segue tentando
      }
    }, 3500);
  } catch {
    checkoutErrorBox.textContent = 'Falha de comunicação com o servidor.';
    checkoutErrorBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gerar PIX Automático';
  }
});

// ==================== IMPORTAÇÃO DE ARQUIVOS & PRINTS (OCR) ====================
function openImportModal() {
  importModal.classList.remove('hidden');
}

function closeImportModal() {
  importModal.classList.add('hidden');
}

document.getElementById('btnOpenImport').addEventListener('click', openImportModal);
document.getElementById('btnCloseImport').addEventListener('click', closeImportModal);
document.getElementById('btnClearRaw').addEventListener('click', () => {
  rawImportText.value = '';
  parsedSummary.classList.add('hidden');
});

const hiddenFileInput = document.getElementById('hiddenFileInput');
const modalFileInput = document.getElementById('modalFileInput');
document.getElementById('btnQuickPick').addEventListener('click', () => hiddenFileInput.click());
document.getElementById('btnModalSelectFiles').addEventListener('click', () => modalFileInput.click());

hiddenFileInput.addEventListener('change', (e) => handleFiles(e.target.files, true));
modalFileInput.addEventListener('change', (e) => handleFiles(e.target.files, false));

function wireDropZone(el, autoOpenModal) {
  ['dragenter', 'dragover'].forEach((ev) =>
    el.addEventListener(ev, (e) => {
      e.preventDefault();
      el.classList.add('dragover');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    el.addEventListener(ev, (e) => {
      e.preventDefault();
      el.classList.remove('dragover');
    })
  );
  el.addEventListener('drop', (e) => {
    const files = e.dataTransfer?.files;
    if (files?.length) handleFiles(files, autoOpenModal);
  });
}

wireDropZone(document.getElementById('quickDropZone'), true);
wireDropZone(document.getElementById('modalDropArea'), false);

document.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  const imageFiles = [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) imageFiles.push(f);
    }
  }
  if (imageFiles.length > 0) {
    e.preventDefault();
    openImportModal();
    handleFiles(imageFiles, false);
  }
});

async function handleFiles(fileList, autoOpen) {
  if (!fileList || !fileList.length) return;
  if (autoOpen) openImportModal();
  extractProgress.classList.remove('hidden');

  let combinedText = rawImportText.value ? rawImportText.value + '\n\n' : '';

  for (const file of Array.from(fileList)) {
    try {
      const res = await extractTextFromFile(file, (pct, msg) => {
        progressFill.style.width = `${pct}%`;
        progressPct.textContent = `${pct}%`;
        progressLabel.textContent = msg;
      });

      if (res.kind === 'json') {
        const json = JSON.parse(res.text);
        if (json.personal) {
          state = json;
          persistState();
          renderEditor();
          renderResume();
          closeImportModal();
          showToast('Currículo JSON importado!');
          return;
        }
      } else {
        combinedText += res.text + '\n\n';
      }
    } catch (err) {
      showToast(err.message || 'Erro ao ler arquivo.');
    }
  }

  rawImportText.value = combinedText.trim();
  analyzeAndShowSummary();
}

function analyzeAndShowSummary() {
  const txt = rawImportText.value.trim();
  if (!txt) return null;
  const parsed = parseResumeText(txt);
  parsedSummary.classList.remove('hidden');
  parsedSummary.innerHTML = `
    <strong>Detectado automaticamente:</strong>
    Nome: <em>${escapeHtml(`${parsed.personal.firstName} ${parsed.personal.lastName}`.trim() || 'Não identificado')}</em> |
    Experiências: <em>${parsed.experiences.length}</em> |
    Formações: <em>${parsed.education.length}</em> |
    Habilidades: <em>${parsed.skills.length}</em> |
    Certificações: <em>${parsed.certifications.length}</em>
  `;
  return parsed;
}

document.getElementById('btnParseOnly').addEventListener('click', () => {
  if (!rawImportText.value.trim()) {
    showToast('Cole um texto ou envie um arquivo/print primeiro.');
    return;
  }
  analyzeAndShowSummary();
});

document.getElementById('btnApplyImport').addEventListener('click', () => {
  const parsed = analyzeAndShowSummary();
  if (!parsed) {
    showToast('Nenhum texto para organizar.');
    return;
  }

  const mode = document.querySelector('input[name="importMode"]:checked')?.value || 'replace';

  if (mode === 'replace') {
    if (parsed.personal.firstName) state.personal.firstName = parsed.personal.firstName;
    if (parsed.personal.lastName) state.personal.lastName = parsed.personal.lastName;
    if (parsed.personal.headline) state.personal.headline = parsed.personal.headline;
    if (parsed.personal.phone) state.personal.phone = parsed.personal.phone;
    if (parsed.personal.email) state.personal.email = parsed.personal.email;
    if (parsed.personal.location) state.personal.location = parsed.personal.location;
    if (parsed.personal.birthDate) state.personal.birthDate = parsed.personal.birthDate;
    if (parsed.personal.summary) state.personal.summary = parsed.personal.summary;

    if (parsed.experiences.length) state.experiences = parsed.experiences;
    if (parsed.education.length) state.education = parsed.education;
    if (parsed.objectives.length) state.objectives = parsed.objectives;
    if (parsed.skills.length) state.skills = parsed.skills;
    if (parsed.languages.length) state.languages = parsed.languages;
    if (parsed.certifications.length) state.certifications = parsed.certifications;
    if (parsed.interests.length) state.interests = parsed.interests;
  } else {
    state.experiences.push(...parsed.experiences);
    state.education.push(...parsed.education);
    state.objectives.push(...parsed.objectives);
    state.skills = Array.from(new Set([...state.skills, ...parsed.skills]));
    state.languages = Array.from(new Set([...state.languages, ...parsed.languages]));
    state.certifications = Array.from(new Set([...state.certifications, ...parsed.certifications]));
    state.interests = Array.from(new Set([...state.interests, ...parsed.interests]));
  }

  persistState();
  renderEditor();
  renderResume();
  closeImportModal();
  showToast('Informações extraídas e organizadas no currículo!');
});

// Inicialização
refreshPlanBadge();
renderEditor();
renderResume();

restoreLicense();

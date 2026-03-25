// ==================== Section Templates ====================
// Define the fields for each dynamic section type

const SECTION_TEMPLATES = {
  educations: {
    title: '教育经历',
    fields: [
      { key: 'school',      label: '学校名称',   type: 'text' },
      { key: 'start',       label: '开始时间',   type: 'text', placeholder: 'YYYY-MM' },
      { key: 'end',         label: '结束时间',   type: 'text', placeholder: 'YYYY-MM' },
      { key: 'college',     label: '学院名称',   type: 'text' },
      { key: 'major',       label: '专业名称',   type: 'text' },
      { key: 'degree',      label: '学历',       type: 'text', placeholder: '硕士研究生' },
      { key: 'research',    label: '研究方向',   type: 'text' },
      { key: 'study_type',  label: '学习形式',   type: 'text', placeholder: '统招全日制' },
      { key: 'gpa',         label: '成绩(GPA)',  type: 'text' },
      { key: 'class_rank',  label: '班级排名',   type: 'text', placeholder: '前10%' },
      { key: 'major_rank',  label: '专业排名',   type: 'text', placeholder: '前10%' },
    ]
  },
  internships: {
    title: '实习经历',
    fields: [
      { key: 'company', label: '单位名称', type: 'text' },
      { key: 'dept',    label: '所在部门', type: 'text' },
      { key: 'start',   label: '开始时间', type: 'text', placeholder: 'YYYY-MM' },
      { key: 'end',     label: '结束时间', type: 'text', placeholder: 'YYYY-MM' },
      { key: 'job',     label: '职位名称', type: 'text' },
      { key: 'desc',    label: '实习内容', type: 'textarea' },
    ]
  },
  projects: {
    title: '项目经历',
    fields: [
      { key: 'name',  label: '项目名称', type: 'text' },
      { key: 'role',  label: '项目角色', type: 'text', placeholder: '全栈开发' },
      { key: 'start', label: '开始时间', type: 'text', placeholder: 'YYYY-MM' },
      { key: 'end',   label: '结束时间', type: 'text', placeholder: 'YYYY-MM' },
      { key: 'desc',  label: '项目描述', type: 'textarea' },
    ]
  },
  awards: {
    title: '获奖情况',
    fields: [
      { key: 'name',  label: '获奖项',   type: 'text' },
      { key: 'time',  label: '获奖时间', type: 'text', placeholder: 'YYYY-MM-DD' },
      { key: 'level', label: '获奖级别', type: 'text', placeholder: '院校级' },
    ]
  }
};

// Fixed personal fields (not dynamic)
const PERSONAL_FIELDS = [
  'name', 'gender', 'birth', 'phone', 'email', 'edu_level',
  'id_number', 'ethnicity', 'home_address', 'hometown'
];

// Fixed job-intent fields
const JOB_FIELDS = [
  'job_city', 'job_city_reason', 'job_channel', 'job_salary', 'job_report_time'
];

// Chinese number labels for card headers
const CN_NUMBERS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

// ==================== Dynamic Card Rendering ====================

/**
 * Create a single entry card for a dynamic section
 * @param {string} section - Section name (e.g. 'educations')
 * @param {number} index - 0-based index
 * @param {object} data - Pre-filled data (or empty object)
 * @returns {HTMLElement}
 */
function createEntryCard(section, index, data = {}) {
  const template = SECTION_TEMPLATES[section];
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.section = section;
  card.dataset.index = index;

  // Header with title and delete button
  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = `${template.title} ${CN_NUMBERS[index] || (index + 1)}`;

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-delete';
  deleteBtn.textContent = '🗑️ 删除';
  deleteBtn.addEventListener('click', () => {
    card.remove();
    reindexCards(section);
  });

  header.appendChild(title);
  header.appendChild(deleteBtn);
  card.appendChild(header);

  // Fields
  for (const field of template.fields) {
    const label = document.createElement('label');
    label.textContent = field.label + ': ';

    let input;
    if (field.type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 4;
    } else {
      input = document.createElement('input');
      input.type = 'text';
    }

    input.dataset.field = field.key;
    if (field.placeholder) input.placeholder = field.placeholder;
    if (data[field.key]) input.value = data[field.key];

    label.appendChild(input);
    card.appendChild(label);
  }

  return card;
}

/**
 * Re-number all card titles in a section after add/delete
 */
function reindexCards(section) {
  const container = document.getElementById(`${section}-container`);
  const cards = container.querySelectorAll('.entry-card');
  const template = SECTION_TEMPLATES[section];
  cards.forEach((card, i) => {
    card.dataset.index = i;
    const title = card.querySelector('.entry-card-title');
    title.textContent = `${template.title} ${CN_NUMBERS[i] || (i + 1)}`;
  });
}

/**
 * Add a new empty entry card to a section
 */
function addEntry(section, data = {}) {
  const container = document.getElementById(`${section}-container`);
  const index = container.querySelectorAll('.entry-card').length;
  const card = createEntryCard(section, index, data);
  container.appendChild(card);
}

/**
 * Render all entries for a section from data array
 */
function renderSection(section, dataArray) {
  const container = document.getElementById(`${section}-container`);
  container.innerHTML = '';
  if (!dataArray || dataArray.length === 0) return;
  dataArray.forEach((item, i) => {
    const card = createEntryCard(section, i, item);
    container.appendChild(card);
  });
}

// ==================== Data Collection ====================

/**
 * Collect all form data into the new structure
 */
function getFormData() {
  const resumeData = {};

  // Personal fields
  PERSONAL_FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) resumeData[field] = el.value.trim();
  });

  // Job fields
  JOB_FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) resumeData[field] = el.value.trim();
  });

  // Dynamic sections → arrays
  for (const section of Object.keys(SECTION_TEMPLATES)) {
    resumeData[section] = collectSection(section);
  }

  return resumeData;
}

/**
 * Collect all entries from a dynamic section into an array
 */
function collectSection(section) {
  const container = document.getElementById(`${section}-container`);
  if (!container) return [];
  const cards = container.querySelectorAll('.entry-card');
  return Array.from(cards).map(card => {
    const data = {};
    card.querySelectorAll('[data-field]').forEach(el => {
      const val = el.value.trim();
      if (val) data[el.dataset.field] = val;
    });
    return data;
  }).filter(item => Object.keys(item).length > 0); // skip completely empty entries
}

/**
 * Load form data from stored object
 */
function loadFormData(resumeData) {
  if (!resumeData) return;

  // Migrate old flat format if needed
  resumeData = migrateOldFormat(resumeData);

  // Personal fields
  PERSONAL_FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) el.value = resumeData[field] || '';
  });

  // Job fields
  JOB_FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) el.value = resumeData[field] || '';
  });

  // Dynamic sections
  for (const section of Object.keys(SECTION_TEMPLATES)) {
    renderSection(section, resumeData[section] || []);
  }
}

// ==================== Old Format Migration ====================

/**
 * Convert old flat-key format (edu1_school, proj2_name, etc.)
 * to new array-based format for backward compatibility
 */
function migrateOldFormat(data) {
  // If already in new format, return as-is
  if (data.educations || data.internships || data.projects || data.awards) {
    return data;
  }

  // Check if old format exists
  if (!data.edu1_school && !data.proj1_name && !data.intern_company) {
    return data;
  }

  console.log('AutoResume: Migrating old flat format to new array format...');

  const migrated = {};

  // Copy personal fields
  PERSONAL_FIELDS.forEach(f => { if (data[f]) migrated[f] = data[f]; });
  JOB_FIELDS.forEach(f => { if (data[f]) migrated[f] = data[f]; });

  // Migrate educations
  migrated.educations = [];
  for (let i = 1; i <= 10; i++) {
    const prefix = `edu${i}_`;
    const edu = {};
    const fieldMap = {
      school: 'school', start: 'start', end: 'end', college: 'college',
      major: 'major', degree: 'degree', research: 'research',
      study_type: 'study_type', gpa: 'gpa', class_rank: 'class_rank',
      major_rank: 'major_rank'
    };
    for (const [oldSuffix, newKey] of Object.entries(fieldMap)) {
      if (data[prefix + oldSuffix]) edu[newKey] = data[prefix + oldSuffix];
    }
    if (Object.keys(edu).length > 0) migrated.educations.push(edu);
  }

  // Migrate internships (old format: intern_company, intern2_company, etc.)
  migrated.internships = [];
  // First try the unprefixed version (intern_*)
  const intern0 = {};
  const internFields = { company: 'company', dept: 'dept', start: 'start', end: 'end', job: 'job', desc: 'desc' };
  for (const [oldSuffix, newKey] of Object.entries(internFields)) {
    if (data[`intern_${oldSuffix}`]) intern0[newKey] = data[`intern_${oldSuffix}`];
  }
  if (Object.keys(intern0).length > 0) migrated.internships.push(intern0);
  // Then try numbered versions
  for (let i = 2; i <= 10; i++) {
    const prefix = `intern${i}_`;
    const intern = {};
    for (const [oldSuffix, newKey] of Object.entries(internFields)) {
      if (data[prefix + oldSuffix]) intern[newKey] = data[prefix + oldSuffix];
    }
    if (Object.keys(intern).length > 0) migrated.internships.push(intern);
  }

  // Migrate projects
  migrated.projects = [];
  for (let i = 1; i <= 10; i++) {
    const prefix = `proj${i}_`;
    const proj = {};
    const projFields = { name: 'name', role: 'role', start: 'start', end: 'end', desc: 'desc' };
    for (const [oldSuffix, newKey] of Object.entries(projFields)) {
      if (data[prefix + oldSuffix]) proj[newKey] = data[prefix + oldSuffix];
    }
    if (Object.keys(proj).length > 0) migrated.projects.push(proj);
  }

  // Migrate awards (old format: award_name, award2_name, etc.)
  migrated.awards = [];
  const award0 = {};
  const awardFields = { name: 'name', time: 'time', level: 'level' };
  for (const [oldSuffix, newKey] of Object.entries(awardFields)) {
    if (data[`award_${oldSuffix}`]) award0[newKey] = data[`award_${oldSuffix}`];
  }
  if (Object.keys(award0).length > 0) migrated.awards.push(award0);
  for (let i = 2; i <= 10; i++) {
    const prefix = `award${i}_`;
    const award = {};
    for (const [oldSuffix, newKey] of Object.entries(awardFields)) {
      if (data[prefix + oldSuffix]) award[newKey] = data[prefix + oldSuffix];
    }
    if (Object.keys(award).length > 0) migrated.awards.push(award);
  }

  return migrated;
}

// ==================== UI Helpers ====================

function showStatus(text) {
  const s = document.getElementById('save-status');
  s.textContent = text;
  setTimeout(() => { s.textContent = ''; }, 2500);
}

// ==================== Init ====================

document.addEventListener('DOMContentLoaded', () => {
  // Load saved data
  chrome.storage.local.get('resumeData', (result) => {
    if (result.resumeData) {
      loadFormData(result.resumeData);
    } else {
      // Fallback: try old sync storage
      chrome.storage.sync.get('resumeData', (syncResult) => {
        if (syncResult.resumeData) {
          loadFormData(syncResult.resumeData);
          // Auto-migrate to local storage
          const migrated = migrateOldFormat(syncResult.resumeData);
          chrome.storage.local.set({ resumeData: migrated });
        }
      });
    }
  });

  // ---- Add buttons ----
  document.querySelectorAll('.btn-add').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const section = btn.dataset.section;
      addEntry(section);
    });
  });

  // ---- Save button ----
  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      chrome.storage.local.set({ resumeData: getFormData() }, () => showStatus('✅ 已保存'));
    });
  }

  // ---- Form submit (popup.html uses submit) ----
  const form = document.getElementById('resume-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      chrome.storage.local.set({ resumeData: getFormData() }, () => showStatus('✅ 已保存'));
    });
  }

  // ---- Export JSON ----
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const data = getFormData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'autoresume_data.json';
      a.click();
      URL.revokeObjectURL(url);
      showStatus('📤 已导出');
    });
  }

  // ---- Import JSON ----
  const importBtn = document.getElementById('import-btn');
  if (importBtn) {
    importBtn.addEventListener('click', () => {
      document.getElementById('import-file').click();
    });
  }

  const importFile = document.getElementById('import-file');
  if (importFile) {
    importFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          const migrated = migrateOldFormat(data);
          loadFormData(migrated);
          chrome.storage.local.set({ resumeData: migrated }, () => showStatus('📥 导入成功！'));
        } catch (err) {
          alert('JSON 文件格式错误：' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  // ---- Autofill ----
  document.getElementById('autofill-btn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length === 0) return;
      chrome.tabs.sendMessage(tabs[0].id, { action: "autofill" }, (response) => {
        if (chrome.runtime.lastError) {
          console.error(chrome.runtime.lastError.message);
        }
      });
    });
  });
});

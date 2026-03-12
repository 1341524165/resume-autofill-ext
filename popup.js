const FIELDS = [
  'name', 'gender', 'birth', 'phone', 'email', 'edu_level', 'id_number', 'ethnicity', 'home_address', 'hometown',
  'job_city', 'job_city_reason', 'job_channel', 'job_salary', 'job_report_time',
  'edu1_school', 'edu1_start', 'edu1_end', 'edu1_college', 'edu1_major', 'edu1_degree', 'edu1_research', 'edu1_study_type', 'edu1_gpa', 'edu1_class_rank', 'edu1_major_rank',
  'edu2_school', 'edu2_start', 'edu2_end', 'edu2_college', 'edu2_major', 'edu2_degree', 'edu2_research', 'edu2_study_type', 'edu2_gpa', 'edu2_class_rank', 'edu2_major_rank',
  'intern_company', 'intern_dept', 'intern_start', 'intern_end', 'intern_job', 'intern_desc',
  'proj1_name', 'proj1_role', 'proj1_start', 'proj1_end', 'proj1_desc',
  'proj2_name', 'proj2_role', 'proj2_start', 'proj2_end', 'proj2_desc',
  'award_name', 'award_time', 'award_level'
];

function getFormData() {
  const resumeData = {};
  FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) resumeData[field] = el.value.trim();
  });
  return resumeData;
}

function loadFormData(resumeData) {
  FIELDS.forEach(field => {
    const el = document.getElementById(field);
    if (el) el.value = resumeData[field] || '';
  });
}

function showStatus(text) {
  const s = document.getElementById('save-status');
  s.textContent = text;
  setTimeout(() => { s.textContent = ''; }, 2500);
}

document.addEventListener('DOMContentLoaded', () => {
  // Load saved data
  chrome.storage.sync.get('resumeData', (result) => {
    if (result.resumeData) loadFormData(result.resumeData);
  });

  // Save
  document.getElementById('save-btn').addEventListener('click', () => {
    chrome.storage.sync.set({ resumeData: getFormData() }, () => showStatus('✅ 已保存'));
  });

  // Export JSON
  document.getElementById('export-btn').addEventListener('click', () => {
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

  // Import JSON
  document.getElementById('import-btn').addEventListener('click', () => {
    document.getElementById('import-file').click();
  });

  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        loadFormData(data);
        chrome.storage.sync.set({ resumeData: data }, () => showStatus('📥 导入成功！'));
      } catch (err) {
        alert('JSON 文件格式错误：' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // allow re-import
  });

  // Autofill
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

// ==================== Value Injection ====================

function setNativeValue(element, value) {
    const lastValue = element.value;
    element.value = value;
    const event = new Event("input", { bubbles: true });
    const tracker = element._valueTracker;
    if (tracker) tracker.setValue(lastValue);
    element.dispatchEvent(event);
    element.dispatchEvent(new Event("change", { bubbles: true }));
    element.dispatchEvent(new Event("blur", { bubbles: true }));
}

// ==================== Helper ====================

/** Get ONLY the direct text content of an element (not children's text) */
function getOwnText(el) {
    let text = '';
    for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
            text += node.textContent;
        }
    }
    return text.trim();
}

// ==================== Platform Detection ====================

function detectPlatform() {
    const url = window.location.href;

    if (url.includes('beisen') ||
        document.querySelector('script[src*="bstatics.com"]') ||
        document.querySelector('link[href*="bstatics.com"]') ||
        document.querySelector('.phoenix-input__input') ||
        document.querySelector('.phoenix-select__input') ||
        document.querySelector('.phoenix-textarea__realTextarea')) {
        return 'beisen';
    }

    if (url.includes('feishu') || url.includes('bytedance') || url.includes('lark') ||
        document.querySelector('script[src*="feishucdn"]') ||
        document.querySelector('script[src*="bytedance"]') ||
        document.querySelector('link[href*="feishucdn"]') ||
        document.querySelector('.atsx-input') ||
        document.querySelector('.atsx-input-lg') ||
        document.querySelector('.atsx-select-search__field') ||
        document.querySelector('.ud__native-input') ||
        document.querySelector('input[id^="education["]') ||
        document.querySelector('input[id^="project["]') ||
        document.querySelector('input[id^="internship["]')) {
        return 'feishu';
    }

    if (url.includes('mokahr') || url.includes('moka') ||
        document.querySelector('script[src*="mokahr"]') ||
        document.querySelector('link[href*="mokahr"]') ||
        document.querySelector('[class*="sd-Input"]') ||
        document.querySelector('[class*="sd-Textarea"]') ||
        document.querySelector('.sd-Input-common-input-21SDH')) {
        return 'moka';
    }

    return 'unknown';
}

// ==================== Old Format Migration (content-side) ====================

/**
 * If the stored data is in old flat format, convert to new array format.
 * This mirrors the migration in popup.js so content.js can handle either format.
 */
function migrateToArrayFormat(data) {
    if (data.educations || data.internships || data.projects || data.awards) {
        return data; // already new format
    }
    if (!data.edu1_school && !data.proj1_name && !data.intern_company) {
        return data;
    }

    const migrated = Object.assign({}, data);

    // Educations
    migrated.educations = [];
    for (let i = 1; i <= 10; i++) {
        const prefix = `edu${i}_`;
        const edu = {};
        for (const suffix of ['school','start','end','college','major','degree','research','study_type','gpa','class_rank','major_rank']) {
            if (data[prefix + suffix]) edu[suffix] = data[prefix + suffix];
        }
        if (Object.keys(edu).length > 0) migrated.educations.push(edu);
    }

    // Internships
    migrated.internships = [];
    const intern0 = {};
    for (const suffix of ['company','dept','start','end','job','desc']) {
        if (data[`intern_${suffix}`]) intern0[suffix] = data[`intern_${suffix}`];
    }
    if (Object.keys(intern0).length > 0) migrated.internships.push(intern0);

    // Projects
    migrated.projects = [];
    for (let i = 1; i <= 10; i++) {
        const prefix = `proj${i}_`;
        const proj = {};
        for (const suffix of ['name','role','start','end','desc']) {
            if (data[prefix + suffix]) proj[suffix] = data[prefix + suffix];
        }
        if (Object.keys(proj).length > 0) migrated.projects.push(proj);
    }

    // Awards
    migrated.awards = [];
    const award0 = {};
    for (const suffix of ['name','time','level']) {
        if (data[`award_${suffix}`]) award0[suffix] = data[`award_${suffix}`];
    }
    if (Object.keys(award0).length > 0) migrated.awards.push(award0);

    return migrated;
}

// ==================== Dynamic Label Map Builders ====================

/**
 * Label-text synonyms for each field type.
 * These are the Chinese labels that appear on recruitment websites.
 */
const LABEL_SYNONYMS = {
    // Personal
    name:         ["姓名", "Name"],
    gender:       ["性别"],
    birth:        ["出生日期", "出生年月"],
    phone:        ["手机号码", "手机号", "电话"],
    email:        ["邮箱", "Email"],
    edu_level:    ["最高学历"],
    id_number:    ["证件号码", "身份证号"],
    ethnicity:    ["民族"],
    home_address: ["家庭现居住地", "家庭常驻地址", "现居住地"],
    hometown:     ["籍贯", "户籍"],
    // Job intent
    job_city:        ["期望工作地点", "意向工作城市", "期望工作城市"],
    job_city_reason: ["意向城市选择原因"],
    job_channel:     ["通过何种方式获知", "招聘信息获取渠道", "信息来源", "招聘信息"],
    job_salary:      ["期望月薪", "期望薪资"],
    job_report_time: ["预计报到时间", "到岗时间", "预计毕业月份"],
    // Education fields
    edu_school:     ["学校名称", "学校", "毕业院校"],
    edu_start:      ["起止时间", "开始时间"],
    edu_end:        ["结束时间"],
    edu_college:    ["二级学院", "学院名称", "学院"],
    edu_major:      ["专业名称", "专业"],
    edu_degree:     ["学历"],
    edu_research:   ["研究方向"],
    edu_study_type: ["学习形式"],
    edu_gpa:        ["成绩(GPA)", "GPA", "成绩"],
    edu_class_rank: ["班级排名"],
    edu_major_rank: ["专业排名"],
    // Internship fields
    intern_company: ["公司名称", "单位名称", "实习单位"],
    intern_dept:    ["所在部门", "部门"],
    intern_start:   ["起止时间", "开始时间"],
    intern_end:     ["结束时间"],
    intern_job:     ["职位名称", "职位"],
    intern_desc:    ["描述", "实习内容", "工作内容"],
    // Project fields
    proj_name:  ["项目名称"],
    proj_role:  ["项目角色", "职务", "角色"],
    proj_start: ["起止时间", "开始时间"],
    proj_end:   ["结束时间"],
    proj_desc:  ["描述", "项目描述", "项目内容"],
    proj_link:  ["项目链接"],
    // Award fields
    award_name:  ["获奖项", "奖项名称", "获奖名称"],
    award_time:  ["获奖时间"],
    award_level: ["获奖级别"],
};

/**
 * Build a flat data object + allLabels map dynamically from array-based resumeData.
 *
 * For each entry in data.educations[i], we create keys like "edu_0_school", "edu_0_start", etc.
 * The allLabels map will have:
 *   "edu_0_school": ["学校名称", "学校", "毕业院校"]
 *   "edu_1_school": ["学校名称", "学校", "毕业院校"]
 * This way, "学校名称" has occurrence 0 for edu_0 and occurrence 1 for edu_1.
 *
 * Returns { flatData, allLabels }
 */
function buildDynamicMaps(data) {
    const flatData = {};
    const allLabels = {};

    // Personal & Job fields (fixed, single occurrence)
    const fixedKeys = [
        'name', 'gender', 'birth', 'phone', 'email', 'edu_level',
        'id_number', 'ethnicity', 'home_address', 'hometown',
        'job_city', 'job_city_reason', 'job_channel', 'job_salary', 'job_report_time'
    ];
    for (const key of fixedKeys) {
        if (data[key]) {
            flatData[key] = data[key];
            allLabels[key] = LABEL_SYNONYMS[key] || [key];
        }
    }

    // Education entries
    (data.educations || []).forEach((edu, i) => {
        const fieldMap = {
            school: 'edu_school', start: 'edu_start', end: 'edu_end',
            college: 'edu_college', major: 'edu_major', degree: 'edu_degree',
            research: 'edu_research', study_type: 'edu_study_type',
            gpa: 'edu_gpa', class_rank: 'edu_class_rank', major_rank: 'edu_major_rank'
        };
        for (const [dataKey, synonymKey] of Object.entries(fieldMap)) {
            if (edu[dataKey]) {
                const flatKey = `edu_${i}_${dataKey}`;
                flatData[flatKey] = edu[dataKey];
                allLabels[flatKey] = LABEL_SYNONYMS[synonymKey] || [dataKey];
            }
        }
    });

    // Internship entries
    (data.internships || []).forEach((intern, i) => {
        const fieldMap = {
            company: 'intern_company', dept: 'intern_dept',
            start: 'intern_start', end: 'intern_end',
            job: 'intern_job', desc: 'intern_desc'
        };
        for (const [dataKey, synonymKey] of Object.entries(fieldMap)) {
            if (intern[dataKey]) {
                const flatKey = `intern_${i}_${dataKey}`;
                flatData[flatKey] = intern[dataKey];
                allLabels[flatKey] = LABEL_SYNONYMS[synonymKey] || [dataKey];
            }
        }
    });

    // Project entries
    (data.projects || []).forEach((proj, i) => {
        const fieldMap = {
            name: 'proj_name', role: 'proj_role',
            start: 'proj_start', end: 'proj_end',
            desc: 'proj_desc', link: 'proj_link'
        };
        for (const [dataKey, synonymKey] of Object.entries(fieldMap)) {
            if (proj[dataKey]) {
                const flatKey = `proj_${i}_${dataKey}`;
                flatData[flatKey] = proj[dataKey];
                allLabels[flatKey] = LABEL_SYNONYMS[synonymKey] || [dataKey];
            }
        }
    });

    // Award entries
    (data.awards || []).forEach((award, i) => {
        const fieldMap = {
            name: 'award_name', time: 'award_time', level: 'award_level'
        };
        for (const [dataKey, synonymKey] of Object.entries(fieldMap)) {
            if (award[dataKey]) {
                const flatKey = `award_${i}_${dataKey}`;
                flatData[flatKey] = award[dataKey];
                allLabels[flatKey] = LABEL_SYNONYMS[synonymKey] || [dataKey];
            }
        }
    });

    return { flatData, allLabels };
}

// ==================== Entry Point ====================

function processAutofill(data) {
    // Ensure data is in new array format
    data = migrateToArrayFormat(data);

    const platform = detectPlatform();
    console.log(`AutoResume: 🔎 Detected platform: ${platform}`);

    let result;
    if (platform === 'feishu') {
        result = fillFeishu(data);
    } else if (platform === 'beisen') {
        result = fillPlatform(data, [
            '.phoenix-input__input',
            '.phoenix-select__input',
            '.phoenix-textarea__realTextarea',
            'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"])',
            'textarea'
        ]);
    } else if (platform === 'moka') {
        result = fillPlatform(data, [
            '[class*="sd-Input-common-input"]',
            '[class*="sd-Input-input"]',
            '[class*="sd-Textarea-textarea"]',
            'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"])',
            'textarea'
        ]);
    } else {
        result = fillPlatform(data, [
            'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"])',
            'textarea'
        ]);
    }

    finishFill(result.filled, result.fails, platform);
}

// ==================== Feishu (飞书) Filler ====================

function fillFeishu(data) {
    const { flatData, allLabels } = buildDynamicMaps(data);

    const inputSelectors = [
        '.atsx-input',
        '.atsx-input-lg',
        '.atsx-select-search__field',
        '.ud__native-input',
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"])',
        'textarea'
    ];

    // Build dynamic ID map for legacy Feishu (atsx-* UI with IDs)
    const idMap = {
        name: 'name', email: 'email',
    };
    // Education IDs
    (data.educations || []).forEach((edu, i) => {
        idMap[`edu_${i}_school`] = `education[${i}].school`;
        idMap[`edu_${i}_degree`] = `education[${i}].degree`;
        idMap[`edu_${i}_major`]  = `education[${i}].fieldOfStudy`;
    });
    // Internship IDs
    (data.internships || []).forEach((intern, i) => {
        idMap[`intern_${i}_company`] = `internship[${i}].company`;
        idMap[`intern_${i}_job`]     = `internship[${i}].title`;
        idMap[`intern_${i}_desc`]    = `internship[${i}].desc`;
    });
    // Project IDs
    (data.projects || []).forEach((proj, i) => {
        idMap[`proj_${i}_name`] = `project[${i}].name`;
        idMap[`proj_${i}_role`] = `project[${i}].role`;
        idMap[`proj_${i}_desc`] = `project[${i}].desc`;
        idMap[`proj_${i}_link`] = `project[${i}].link`;
    });

    let idFilledKeys = new Set();
    let filled = 0;

    // Phase 1: Try ID-based fill (works on legacy Feishu)
    for (const [key, val] of Object.entries(flatData)) {
        if (!val) continue;
        const id = idMap[key];
        if (!id) continue;
        const el = document.getElementById(id);
        if (el) {
            setNativeValue(el, val);
            console.log(`AutoResume: ✅ [${key}] → "${val}" (via id="${id}")`);
            filled++;
            idFilledKeys.add(key);
        }
    }

    if (idFilledKeys.size > 5) {
        console.log('AutoResume: Legacy Feishu UI detected (atsx-*), using ID + label hybrid');
        const fails = [];
        for (const [key, val] of Object.entries(flatData)) {
            if (!val || idFilledKeys.has(key)) continue;
            const labels = allLabels[key];
            if (!labels) continue;
            const el = findInputByLabelText(labels, inputSelectors);
            if (el) {
                setNativeValue(el, val);
                console.log(`AutoResume: ✅ [${key}] → "${val}" (via label)`);
                filled++;
            } else {
                fails.push(key);
            }
        }
        return { filled, fails };
    }

    // Phase 2: New UI (ud__*) — use label-based occurrence approach
    console.log('AutoResume: New Feishu UI detected (ud__*), using label-based approach');
    return fillByLabelOccurrence(flatData, allLabels, inputSelectors);
}

// ==================== Generic Platform Filler ====================

function fillPlatform(data, inputSelectors) {
    const { flatData, allLabels } = buildDynamicMaps(data);
    return fillByLabelOccurrence(flatData, allLabels, inputSelectors);
}

// ==================== Shared: Label-based Occurrence Filler ====================

/**
 * For platforms where labels repeat (e.g. "开始时间" appears for edu, intern, proj),
 * we pre-scan ALL label→input pairs in DOM order, then pick the Nth occurrence.
 *
 * The occurrence index is computed from the key ordering:
 *   edu_0_start → "开始时间" occ=0
 *   edu_1_start → "开始时间" occ=1
 *   intern_0_start → "开始时间" occ=2
 *   proj_0_start → "开始时间" occ=3
 *   proj_1_start → "开始时间" occ=4
 */
function fillByLabelOccurrence(flatData, allLabels, inputSelectors) {
    const occMap = computeOccurrenceMap(allLabels);

    // Pre-scan: for each unique label text, find ALL matching inputs in DOM order
    const labelCache = {};
    const allUniqueLabels = new Set();
    for (const labels of Object.values(allLabels)) {
        for (const lbl of labels) {
            allUniqueLabels.add(lbl);
        }
    }
    for (const lbl of allUniqueLabels) {
        labelCache[lbl] = findAllInputsByLabelText(lbl, inputSelectors);
        if (labelCache[lbl].length > 0) {
            console.log(`AutoResume: 🔍 "${lbl}" → found ${labelCache[lbl].length} input(s)`);
        }
    }

    let filled = 0;
    const fails = [];

    for (const [key, val] of Object.entries(flatData)) {
        if (!val) continue;
        const labels = allLabels[key];
        if (!labels) continue;

        const occ = occMap[key] || 0;
        let matchedInput = null;

        for (const lbl of labels) {
            const inputs = labelCache[lbl];
            if (inputs && inputs.length > occ) {
                matchedInput = inputs[occ];
                break;
            }
        }

        if (matchedInput) {
            setNativeValue(matchedInput, val);
            console.log(`AutoResume: ✅ [${key}] → "${val}" (occ=${occ})`);
            filled++;
        } else {
            console.warn(`AutoResume: ❌ [${key}] not found on this page (occ=${occ})`);
            fails.push(key);
        }
    }

    return { filled, fails };
}

/**
 * Compute occurrence index for each field key based on label grouping.
 * Keys sharing the same label synonyms are sorted to get consistent ordering:
 *   edu_0_ < edu_1_ < intern_0_ < proj_0_ < proj_1_ (alphabetical works)
 */
function computeOccurrenceMap(allLabels) {
    const labelToKeys = {};
    for (const [key, labels] of Object.entries(allLabels)) {
        const sig = labels.join('|');
        if (!labelToKeys[sig]) labelToKeys[sig] = [];
        labelToKeys[sig].push(key);
    }

    const occMap = {};
    for (const keys of Object.values(labelToKeys)) {
        if (keys.length === 1) {
            occMap[keys[0]] = 0;
        } else {
            keys.sort();
            keys.forEach((k, i) => { occMap[k] = i; });
        }
    }
    return occMap;
}

// ==================== Core Label → Input Search ====================

function findInputByLabelText(labelTexts, inputSelectors) {
    for (const lbl of labelTexts) {
        const results = findAllInputsByLabelText(lbl, inputSelectors);
        if (results.length > 0) return results[0];
    }
    return null;
}

function findAllInputsByLabelText(labelText, inputSelectors) {
    let results;

    results = strat_labelTag(labelText, inputSelectors);
    if (results.length > 0) return results;

    results = strat_textWalkUp(labelText, inputSelectors);
    if (results.length > 0) return results;

    results = strat_visualProximity(labelText, inputSelectors);
    if (results.length > 0) return results;

    results = strat_inputAttributes(labelText);
    if (results.length > 0) return results;

    return [];
}

// --- Strategy 1: <label> tag ---
function strat_labelTag(labelText, inputSelectors) {
    const results = [];
    const seen = new Set();
    const labels = document.querySelectorAll('label');
    for (const lbl of labels) {
        const text = lbl.textContent.replace(/[\*\s:：]/g, '');
        if (text !== labelText) continue;
        let parent = lbl.parentElement;
        for (let d = 0; d < 6; d++) {
            if (!parent) break;
            const input = queryFirstInput(parent, inputSelectors);
            if (input && !seen.has(input)) {
                seen.add(input);
                results.push(input);
                break;
            }
            parent = parent.parentElement;
        }
    }
    return results;
}

// --- Strategy 2: Text proximity (walk up DOM) ---
function strat_textWalkUp(labelText, inputSelectors) {
    const results = [];
    const seen = new Set();
    const candidates = document.querySelectorAll('span, div, label, td, th, p, dt');
    for (const el of candidates) {
        const ownText = getOwnText(el).replace(/[\*\s:：]/g, '');
        if (ownText !== labelText) continue;
        if (el.textContent.trim().length > labelText.length + 10) continue;

        let parent = el.parentElement;
        for (let d = 0; d < 6; d++) {
            if (!parent) break;
            const input = queryFirstInput(parent, inputSelectors);
            if (input && !seen.has(input)) {
                seen.add(input);
                results.push(input);
                break;
            }
            parent = parent.parentElement;
        }
    }
    return results;
}

// --- Strategy 3: Visual proximity ---
function strat_visualProximity(labelText, inputSelectors) {
    const results = [];
    const seen = new Set();

    const labels = [];
    const candidates = document.querySelectorAll('span, div, label, td, th, p, dt');
    for (const el of candidates) {
        const ownText = getOwnText(el).replace(/[\*\s:：]/g, '');
        if (ownText === labelText) {
            labels.push(el);
        }
    }
    if (labels.length === 0) return [];

    const selectorStr = inputSelectors.join(', ');
    const allInputs = Array.from(document.querySelectorAll(selectorStr)).filter(inp => {
        const rect = inp.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 &&
            window.getComputedStyle(inp).visibility !== 'hidden' &&
            inp.type !== 'hidden';
    });
    if (allInputs.length === 0) return [];

    for (const lbl of labels) {
        const lRect = lbl.getBoundingClientRect();
        if (lRect.width === 0 || lRect.height === 0) continue;

        let bestInput = null;
        let minScore = Infinity;

        for (const inp of allInputs) {
            if (seen.has(inp)) continue;
            const iRect = inp.getBoundingClientRect();

            const isRight = iRect.left >= lRect.left - 10;
            const isBelow = iRect.top >= lRect.top - 10;
            if (!isRight && !isBelow) continue;

            const dy = Math.abs((iRect.top + iRect.height / 2) - (lRect.top + lRect.height / 2));
            const dx = Math.abs(iRect.left - lRect.right);
            const isSameRow = dy < (lRect.height + 15);

            let score;
            if (isSameRow && iRect.left >= lRect.right - 10) {
                score = dx;
            } else if (iRect.top >= lRect.bottom - 10) {
                score = (iRect.top - lRect.bottom) * 2 + Math.abs(iRect.left - lRect.left);
            } else {
                continue;
            }

            if (score <= 600 && score < minScore) {
                minScore = score;
                bestInput = inp;
            }
        }

        if (bestInput) {
            seen.add(bestInput);
            results.push(bestInput);
        }
    }
    return results;
}

// --- Strategy 4: Input attributes ---
function strat_inputAttributes(labelText) {
    const results = [];
    const allInputs = document.querySelectorAll(
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]), textarea'
    );
    for (const inp of allInputs) {
        const attrs = [
            inp.getAttribute('placeholder'),
            inp.getAttribute('name'),
            inp.getAttribute('id'),
            inp.getAttribute('aria-label'),
            inp.getAttribute('data-label')
        ].filter(Boolean);
        for (const attr of attrs) {
            if (attr.includes(labelText)) {
                results.push(inp);
                break;
            }
        }
    }
    return results;
}

function queryFirstInput(container, selectors) {
    for (const sel of selectors) {
        const el = container.querySelector(sel);
        if (el && el.type !== 'hidden' && el.type !== 'file') return el;
    }
    return null;
}

// ==================== UI Feedback ====================

function finishFill(filled, fails, platform) {
    let msg = `🎯 平台: ${platform}\n成功填写了 ${filled} 个字段。`;
    if (fails.length > 0) {
        msg += `\n\n以下 ${fails.length} 个字段在此页面上未找到对应位置：\n${fails.join(', ')}`;
        msg += '\n\n(不同网站的表单结构不同，部分字段可能不存在)';
    }
    msg += '\n\n⚠️ 请检查日期选择框和下拉列表是否需要手动确认。';
    alert(msg);
}

// ==================== Message Listener ====================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "autofill") {
        // Try local storage first, fallback to sync
        chrome.storage.local.get('resumeData', (result) => {
            if (result.resumeData) {
                processAutofill(result.resumeData);
                sendResponse({ status: "done" });
            } else {
                // Fallback: try old sync storage
                chrome.storage.sync.get('resumeData', (syncResult) => {
                    if (syncResult.resumeData) {
                        processAutofill(syncResult.resumeData);
                        sendResponse({ status: "done" });
                    } else {
                        alert("请先在侧边面板中保存您的个人信息！");
                        sendResponse({ status: "no_data" });
                    }
                });
            }
        });
        return true;
    }
});

console.log('AutoResume Content Script Loaded (v4 - Dynamic Arrays).');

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

/**
 * Detect the recruitment platform by checking:
 *   1. URL / resource hints (most reliable on live pages)
 *   2. DOM class signatures (fallback for saved templates)
 */
function detectPlatform() {
    const html = document.documentElement.innerHTML;
    const url = window.location.href;

    // --- Beisen (北森) ---
    // Resource URLs contain "bstatics.com" or "beisen"
    // DOM has ".phoenix-input__input"
    if (url.includes('beisen') ||
        document.querySelector('script[src*="bstatics.com"]') ||
        document.querySelector('link[href*="bstatics.com"]') ||
        document.querySelector('.phoenix-input__input') ||
        document.querySelector('.phoenix-select__input') ||
        document.querySelector('.phoenix-textarea__realTextarea')) {
        return 'beisen';
    }

    // --- Feishu (飞书) ---
    // Resource URLs contain "feishucdn.com" or "bytedance"
    // DOM has ".atsx-input" or IDs like "education[0].school"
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

    // --- Moka ---
    // Resource URLs contain "mokahr.com"
    // DOM has ".sd-Input-input-QsLkW" or similar "sd-" prefixed classes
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

// ==================== Entry Point ====================

function processAutofill(data) {
    const platform = detectPlatform();
    console.log(`AutoResume: 🔎 Detected platform: ${platform}`);

    let result;
    if (platform === 'beisen') {
        result = fillBeisen(data);
    } else if (platform === 'feishu') {
        result = fillFeishu(data);
    } else if (platform === 'moka') {
        result = fillMoka(data);
    } else {
        result = fillGeneric(data);
    }

    finishFill(result.filled, result.fails, platform);
}

// ==================== Feishu (飞书) Filler ====================

function fillFeishu(data) {
    // Feishu has TWO UI versions:
    //   Legacy (atsx-*): inputs have IDs like "education[0].school"
    //   New (ud__*):     inputs have NO IDs, only class "ud__native-input"
    //
    // Strategy: Use the same label-based occurrence approach as Beisen/Moka.
    // Then do a bonus first-pass with getElementById for legacy templates.

    const allLabels = {
        // 个人信息
        name: ["姓名", "Name"],
        gender: ["性别"],
        birth: ["出生日期", "出生年月"],
        phone: ["手机号码", "手机号", "电话"],
        email: ["邮箱", "Email"],
        edu_level: ["最高学历"],
        id_number: ["证件号码", "身份证号"],
        ethnicity: ["民族"],
        home_address: ["家庭现居住地", "家庭常驻地址", "现居住地"],
        hometown: ["籍贯", "户籍"],
        // 求职意向
        job_city: ["期望工作地点", "意向工作城市", "期望工作城市"],
        job_city_reason: ["意向城市选择原因"],
        job_channel: ["通过何种方式获知", "招聘信息获取渠道", "信息来源"],
        job_salary: ["期望月薪", "期望薪资"],
        job_report_time: ["预计报到时间", "到岗时间", "预计毕业月份"],
        // 教育经历 ①
        edu1_school: ["学校名称", "学校", "毕业院校"],
        edu1_start: ["起止时间", "开始时间"],
        edu1_end: ["结束时间"],
        edu1_college: ["二级学院", "学院名称", "学院"],
        edu1_major: ["专业名称", "专业"],
        edu1_degree: ["学历"],
        edu1_research: ["研究方向"],
        edu1_study_type: ["学习形式"],
        edu1_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu1_class_rank: ["班级排名"],
        edu1_major_rank: ["专业排名"],
        // 教育经历 ②
        edu2_school: ["学校名称", "学校", "毕业院校"],
        edu2_start: ["起止时间", "开始时间"],
        edu2_end: ["结束时间"],
        edu2_college: ["二级学院", "学院名称", "学院"],
        edu2_major: ["专业名称", "专业"],
        edu2_degree: ["学历"],
        edu2_research: ["研究方向"],
        edu2_study_type: ["学习形式"],
        edu2_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu2_class_rank: ["班级排名"],
        edu2_major_rank: ["专业排名"],
        // 实习经历
        intern_company: ["公司名称", "单位名称", "实习单位"],
        intern_dept: ["所在部门", "部门"],
        intern_start: ["起止时间", "开始时间"],
        intern_end: ["结束时间"],
        intern_job: ["职位名称", "职位"],
        intern_desc: ["描述", "实习内容", "工作内容"],
        // 项目经历 ①
        proj1_name: ["项目名称"],
        proj1_role: ["项目角色", "职务", "角色"],
        proj1_start: ["起止时间", "开始时间"],
        proj1_end: ["结束时间"],
        proj1_desc: ["描述", "项目描述", "项目内容"],
        proj1_link: ["项目链接"],
        // 项目经历 ②
        proj2_name: ["项目名称"],
        proj2_role: ["项目角色", "职务", "角色"],
        proj2_start: ["起止时间", "开始时间"],
        proj2_end: ["结束时间"],
        proj2_desc: ["描述", "项目描述", "项目内容"],
        proj2_link: ["项目链接"],
        // 获奖情况
        award_name: ["获奖项", "奖项名称", "获奖名称"],
        award_time: ["获奖时间"],
        award_level: ["获奖级别"],
    };

    // Feishu input selectors — cover BOTH legacy (atsx-*) and new (ud__*) UI
    const inputSelectors = [
        '.atsx-input',
        '.atsx-input-lg',
        '.atsx-select-search__field',
        '.ud__native-input',
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"])',
        'textarea'
    ];

    // Bonus: try getElementById first for legacy Feishu (atsx-* UI with IDs)
    const idMap = {
        name: 'name', email: 'email',
        edu1_school: 'education[0].school', edu1_degree: 'education[0].degree',
        edu1_major: 'education[0].fieldOfStudy',
        edu2_school: 'education[1].school', edu2_degree: 'education[1].degree',
        edu2_major: 'education[1].fieldOfStudy',
        intern_company: 'internship[0].company', intern_job: 'internship[0].title',
        intern_desc: 'internship[0].desc',
        proj1_name: 'project[0].name', proj1_role: 'project[0].role',
        proj1_desc: 'project[0].desc', proj1_link: 'project[0].link',
        proj2_name: 'project[1].name', proj2_role: 'project[1].role',
        proj2_desc: 'project[1].desc', proj2_link: 'project[1].link',
    };

    let idFilledKeys = new Set();
    let filled = 0;

    // Phase 1: Try ID-based fill (works on legacy Feishu)
    for (const [key, val] of Object.entries(data)) {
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
        // Legacy UI detected — ID-based fill worked well, fill remaining via labels
        console.log('AutoResume: Legacy Feishu UI detected (atsx-*), using ID + label hybrid');
        const fails = [];
        for (const [key, val] of Object.entries(data)) {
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

    // Phase 2: New UI (ud__*) — use full label-based occurrence approach
    console.log('AutoResume: New Feishu UI detected (ud__*), using label-based approach');
    return fillByLabelOccurrence(data, allLabels, inputSelectors);
}

// ==================== Beisen (北森) Filler ====================

function fillBeisen(data) {
    // Beisen has NO element IDs on inputs. All fields use <label> → parent → .phoenix-input__input
    // Every label is exactly 2 levels from its input in the DOM
    const allLabels = {
        // 个人信息
        name: ["姓名"],
        gender: ["性别"],
        birth: ["出生日期", "出生年月"],
        phone: ["手机号码", "手机号", "电话"],
        email: ["邮箱", "Email"],
        edu_level: ["最高学历"],
        id_number: ["证件号码"],
        ethnicity: ["民族"],
        home_address: ["家庭常驻地址", "现居住地"],
        hometown: ["籍贯", "户籍"],
        // 求职意向
        job_city: ["意向工作城市", "期望工作城市"],
        job_city_reason: ["意向城市选择原因"],
        job_channel: ["招聘信息获取渠道"],
        job_salary: ["期望月薪"],
        job_report_time: ["预计报到时间"],
        // 教育经历 ①
        edu1_school: ["学校名称", "学校", "毕业院校"],
        edu1_start: ["开始时间"],
        edu1_end: ["结束时间"],
        edu1_college: ["学院名称", "学院"],
        edu1_major: ["专业名称", "专业"],
        edu1_degree: ["学历"],
        edu1_research: ["研究方向"],
        edu1_study_type: ["学习形式"],
        edu1_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu1_class_rank: ["班级排名"],
        edu1_major_rank: ["专业排名"],
        // 教育经历 ②
        edu2_school: ["学校名称", "学校", "毕业院校"],
        edu2_start: ["开始时间"],
        edu2_end: ["结束时间"],
        edu2_college: ["学院名称", "学院"],
        edu2_major: ["专业名称", "专业"],
        edu2_degree: ["学历"],
        edu2_research: ["研究方向"],
        edu2_study_type: ["学习形式"],
        edu2_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu2_class_rank: ["班级排名"],
        edu2_major_rank: ["专业排名"],
        // 实习经历
        intern_company: ["单位名称", "实习单位", "公司名称"],
        intern_dept: ["所在部门", "部门"],
        intern_start: ["开始时间"],
        intern_end: ["结束时间"],
        intern_job: ["职位名称", "职位"],
        intern_desc: ["实习内容", "工作内容"],
        // 项目经历 ①
        proj1_name: ["项目名称"],
        proj1_role: ["职务", "角色", "项目角色"],
        proj1_start: ["开始时间"],
        proj1_end: ["结束时间"],
        proj1_desc: ["项目描述", "项目内容"],
        // 项目经历 ②
        proj2_name: ["项目名称"],
        proj2_role: ["职务", "角色", "项目角色"],
        proj2_start: ["开始时间"],
        proj2_end: ["结束时间"],
        proj2_desc: ["项目描述", "项目内容"],
        // 获奖情况
        award_name: ["获奖项", "奖项名称", "获奖名称"],
        award_time: ["获奖时间"],
        award_level: ["获奖级别"],
    };

    // Beisen-specific selectors: phoenix-* classes
    const inputSelectors = [
        '.phoenix-input__input',
        '.phoenix-select__input',
        '.phoenix-textarea__realTextarea',
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"])',
        'textarea'
    ];

    return fillByLabelOccurrence(data, allLabels, inputSelectors);
}

// ==================== Moka Filler ====================

function fillMoka(data) {
    // Moka has NO element IDs on inputs but uses sd-Input-* classes
    // Labels are <span> elements, inputs are 3 levels up
    // Some inputs have useful placeholders

    const allLabels = {
        // 个人信息
        name: ["姓名", "Name"],
        gender: ["性别"],
        birth: ["出生日期"],
        phone: ["手机号码", "手机号", "电话"],
        email: ["邮箱", "Email"],
        edu_level: ["最高学历"],
        id_number: ["证件号码", "身份证号"],
        ethnicity: ["民族"],
        home_address: ["家庭常驻地址", "现居住地"],
        hometown: ["籍贯", "户籍"],
        // 求职意向
        job_city: ["意向工作城市", "期望工作城市"],
        job_city_reason: ["意向城市选择原因"],
        job_channel: ["招聘信息获取渠道", "招聘信息"],
        job_salary: ["期望月薪", "期望薪资"],
        job_report_time: ["预计报到时间", "到岗时间"],
        // 教育经历 ①
        edu1_school: ["学校名称", "学校", "毕业院校"],
        edu1_start: ["开始时间"],
        edu1_end: ["结束时间"],
        edu1_college: ["学院名称", "学院"],
        edu1_major: ["专业名称", "专业"],
        edu1_degree: ["学历"],
        edu1_research: ["研究方向"],
        edu1_study_type: ["学习形式"],
        edu1_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu1_class_rank: ["班级排名"],
        edu1_major_rank: ["专业排名"],
        // 教育经历 ②
        edu2_school: ["学校名称", "学校", "毕业院校"],
        edu2_start: ["开始时间"],
        edu2_end: ["结束时间"],
        edu2_college: ["学院名称", "学院"],
        edu2_major: ["专业名称", "专业"],
        edu2_degree: ["学历"],
        edu2_research: ["研究方向"],
        edu2_study_type: ["学习形式"],
        edu2_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu2_class_rank: ["班级排名"],
        edu2_major_rank: ["专业排名"],
        // 实习经历
        intern_company: ["单位名称", "实习单位", "公司名称"],
        intern_dept: ["所在部门", "部门"],
        intern_start: ["开始时间"],
        intern_end: ["结束时间"],
        intern_job: ["职位名称", "职位"],
        intern_desc: ["实习内容", "工作内容"],
        // 项目经历 ①
        proj1_name: ["项目名称"],
        proj1_role: ["职务", "角色", "项目角色"],
        proj1_start: ["开始时间"],
        proj1_end: ["结束时间"],
        proj1_desc: ["项目描述", "项目内容"],
        // 项目经历 ②
        proj2_name: ["项目名称"],
        proj2_role: ["职务", "角色", "项目角色"],
        proj2_start: ["开始时间"],
        proj2_end: ["结束时间"],
        proj2_desc: ["项目描述", "项目内容"],
        // 获奖情况
        award_name: ["奖项名称", "获奖项", "获奖名称"],
        award_time: ["获奖时间"],
        award_level: ["获奖级别"],
    };

    // Moka-specific selectors: sd-Input-* and sd-Textarea-*
    const inputSelectors = [
        '[class*="sd-Input-common-input"]',
        '[class*="sd-Input-input"]',
        '[class*="sd-Textarea-textarea"]',
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"])',
        'textarea'
    ];

    return fillByLabelOccurrence(data, allLabels, inputSelectors);
}

// ==================== Shared: Label-based Occurrence Filler ====================

/**
 * For platforms where labels repeat (e.g. "开始时间" appears for edu1, edu2, intern, proj1, proj2),
 * we pre-scan ALL label→input pairs in DOM order, then pick the Nth occurrence.
 *
 * The `occ` (occurrence index) is computed from the field key:
 *   - edu1_start → "开始时间" occ=0
 *   - edu2_start → "开始时间" occ=1
 *   - intern_start → "开始时间" occ=2
 *   - proj1_start → "开始时间" occ=3
 *   - proj2_start → "开始时间" occ=4
 */
function fillByLabelOccurrence(data, allLabels, inputSelectors) {
    // Determine occurrence index for each field key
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

    for (const [key, val] of Object.entries(data)) {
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
            console.log(`AutoResume: ✅ [${key}] → "${val}"`);
            filled++;
        } else {
            console.warn(`AutoResume: ❌ [${key}] not found on this page`);
            fails.push(key);
        }
    }

    return { filled, fails };
}

/**
 * Compute occurrence index for each field key based on naming convention:
 *   edu1_* → occ 0, edu2_* → occ 1, intern_* → occ 2, proj1_* → occ 3, proj2_* → occ 4
 * For standalone fields (name, email, etc.), occ = 0.
 */
function computeOccurrenceMap(allLabels) {
    // Group keys by their label arrays (same labels = same group)
    const labelToKeys = {};
    for (const [key, labels] of Object.entries(allLabels)) {
        const sigLabels = labels.join('|');
        if (!labelToKeys[sigLabels]) labelToKeys[sigLabels] = [];
        labelToKeys[sigLabels].push(key);
    }

    const occMap = {};
    for (const keys of Object.values(labelToKeys)) {
        if (keys.length === 1) {
            occMap[keys[0]] = 0;
        } else {
            // Sort keys to get consistent ordering:
            // edu1_ < edu2_ < intern_ < proj1_ < proj2_ (alphabetical works here)
            keys.sort();
            keys.forEach((k, i) => { occMap[k] = i; });
        }
    }
    return occMap;
}

// ==================== Core Label → Input Search ====================

/**
 * Find the single closest input for a given label text.
 * Used by Feishu filler (which needs unique matches, not occurrence-based).
 */
function findInputByLabelText(labelTexts, inputSelectors) {
    for (const lbl of labelTexts) {
        const results = findAllInputsByLabelText(lbl, inputSelectors);
        if (results.length > 0) return results[0];
    }
    return null;
}

/**
 * Find ALL inputs associated with a given label keyword, in DOM order.
 * Uses 3 strategies in sequence:
 *   1. Standard <label> tag (with exact text match)
 *   2. Text proximity: span/div/label with exact own-text → walk up DOM to find input
 *   3. Visual proximity: geometric distance calculation (most robust)
 */
function findAllInputsByLabelText(labelText, inputSelectors) {
    let results;

    // Strategy 1: <label> tag with exact text
    results = strat_labelTag(labelText, inputSelectors);
    if (results.length > 0) return results;

    // Strategy 2: Text proximity (walk up DOM)
    results = strat_textWalkUp(labelText, inputSelectors);
    if (results.length > 0) return results;

    // Strategy 3: Visual proximity (geometric distance)
    results = strat_visualProximity(labelText, inputSelectors);
    if (results.length > 0) return results;

    // Strategy 4: Input attribute search (placeholder, name, aria-label)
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
        // Walk up to find input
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
        // Skip big containers (likely not a label)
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

    // Find label elements
    const labels = [];
    const candidates = document.querySelectorAll('span, div, label, td, th, p, dt');
    for (const el of candidates) {
        const ownText = getOwnText(el).replace(/[\*\s:：]/g, '');
        if (ownText === labelText) {
            labels.push(el);
        }
    }
    if (labels.length === 0) return [];

    // Collect all visible form inputs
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

/** Query the first matching input inside a container using multiple selectors */
function queryFirstInput(container, selectors) {
    for (const sel of selectors) {
        const el = container.querySelector(sel);
        if (el && el.type !== 'hidden' && el.type !== 'file') return el;
    }
    return null;
}

// ==================== Generic Fallback ====================

function fillGeneric(data) {
    const allLabels = {
        name: ["姓名", "Name"],
        gender: ["性别", "Gender"],
        birth: ["出生日期", "出生年月", "Birthday"],
        phone: ["手机号码", "手机号", "电话", "Phone"],
        email: ["邮箱", "Email", "电子邮箱"],
        edu_level: ["最高学历"],
        id_number: ["证件号码", "身份证号"],
        ethnicity: ["民族"],
        home_address: ["家庭常驻地址", "现居住地"],
        hometown: ["籍贯", "户籍"],
        job_city: ["意向工作城市", "期望工作城市", "工作城市"],
        job_city_reason: ["意向城市选择原因"],
        job_channel: ["招聘信息获取渠道", "信息来源"],
        job_salary: ["期望月薪", "期望薪资", "薪资"],
        job_report_time: ["预计报到时间", "到岗时间"],
        edu1_school: ["学校名称", "学校", "毕业院校"],
        edu1_start: ["开始时间"],
        edu1_end: ["结束时间"],
        edu1_college: ["学院名称", "学院"],
        edu1_major: ["专业名称", "专业"],
        edu1_degree: ["学历"],
        edu1_research: ["研究方向"],
        edu1_study_type: ["学习形式"],
        edu1_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu1_class_rank: ["班级排名"],
        edu1_major_rank: ["专业排名"],
        edu2_school: ["学校名称", "学校", "毕业院校"],
        edu2_start: ["开始时间"],
        edu2_end: ["结束时间"],
        edu2_college: ["学院名称", "学院"],
        edu2_major: ["专业名称", "专业"],
        edu2_degree: ["学历"],
        edu2_research: ["研究方向"],
        edu2_study_type: ["学习形式"],
        edu2_gpa: ["成绩(GPA)", "GPA", "成绩"],
        edu2_class_rank: ["班级排名"],
        edu2_major_rank: ["专业排名"],
        intern_company: ["单位名称", "实习单位", "公司名称"],
        intern_dept: ["所在部门", "部门"],
        intern_start: ["开始时间"],
        intern_end: ["结束时间"],
        intern_job: ["职位名称", "职位"],
        intern_desc: ["实习内容", "工作内容"],
        proj1_name: ["项目名称"],
        proj1_role: ["职务", "角色", "项目角色"],
        proj1_start: ["开始时间"],
        proj1_end: ["结束时间"],
        proj1_desc: ["项目描述", "项目内容"],
        proj2_name: ["项目名称"],
        proj2_role: ["职务", "角色", "项目角色"],
        proj2_start: ["开始时间"],
        proj2_end: ["结束时间"],
        proj2_desc: ["项目描述", "项目内容"],
        award_name: ["获奖项", "奖项名称", "获奖名称"],
        award_time: ["获奖时间"],
        award_level: ["获奖级别"],
    };

    const inputSelectors = [
        'input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"])',
        'textarea'
    ];

    return fillByLabelOccurrence(data, allLabels, inputSelectors);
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
        chrome.storage.sync.get('resumeData', (result) => {
            if (result.resumeData) {
                processAutofill(result.resumeData);
                sendResponse({ status: "done" });
            } else {
                alert("请先在侧边面板中保存您的个人信息！");
                sendResponse({ status: "no_data" });
            }
        });
        return true;
    }
});

console.log('AutoResume Content Script Loaded (v3 - Platform-Aware).');

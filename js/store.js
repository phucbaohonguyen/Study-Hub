/**
 * Study Hub — Deep State & Persistence Module (window.StudyStore)
 * Quản lý tập trung toàn bộ dữ liệu học tập, tiến độ cá nhân, tuần ISO, đếm ngược kỳ thi,
 * nhận diện/chuyển đổi link nhúng, Pomodoro và sao lưu JSON / GitHub Pages (study-data.js).
 * Không dùng ES Modules hay Web Fetch API để chạy mượt cả trên file:// lẫn GitHub Pages.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'study_hub_state_hk262_v13';
  const LEGACY_STORAGE_KEYS = [
    'study_hub_state_hk262_v12',
    'study_hub_state_hk262_v11',
    'study_hub_state_hk261_v10',
    'study_hub_state_hk261_v9',
    'study_hub_state_hk261_v8',
    'study_hub_state_v1'
  ];

  const RESOURCE_TYPES = Object.freeze({
    folder: Object.freeze({
      key: 'folder',
      label: 'Thư mục Drive',
      shortLabel: 'Folder',
      icon: '📁',
      color: '#f59e0b',
      badgeClass: 'type-folder',
      canEmbedDefault: false
    }),
    pdf: Object.freeze({
      key: 'pdf',
      label: 'Tài liệu PDF',
      shortLabel: 'PDF',
      icon: '📕',
      color: '#ef4444',
      badgeClass: 'type-pdf',
      canEmbedDefault: true
    }),
    doc: Object.freeze({
      key: 'doc',
      label: 'Google Docs',
      shortLabel: 'Docs',
      icon: '📝',
      color: '#2563eb',
      badgeClass: 'type-doc',
      canEmbedDefault: true
    }),
    sheet: Object.freeze({
      key: 'sheet',
      label: 'Google Sheets',
      shortLabel: 'Sheets',
      icon: '📊',
      color: '#16a34a',
      badgeClass: 'type-sheet',
      canEmbedDefault: true
    }),
    slide: Object.freeze({
      key: 'slide',
      label: 'Google Slides',
      shortLabel: 'Slides',
      icon: '🖥️',
      color: '#ea580c',
      badgeClass: 'type-slide',
      canEmbedDefault: true
    }),
    youtube: Object.freeze({
      key: 'youtube',
      label: 'YouTube Video',
      shortLabel: 'YouTube',
      icon: '▶️',
      color: '#dc2626',
      badgeClass: 'type-youtube',
      canEmbedDefault: true
    }),
    github: Object.freeze({
      key: 'github',
      label: 'GitHub Repo',
      shortLabel: 'GitHub',
      icon: '💻',
      color: '#334155',
      badgeClass: 'type-github',
      canEmbedDefault: false
    }),
    web: Object.freeze({
      key: 'web',
      label: 'Trang Web',
      shortLabel: 'Web',
      icon: '🌐',
      color: '#0891b2',
      badgeClass: 'type-web',
      canEmbedDefault: false
    })
  });

  const STATUS_META = Object.freeze({
    todo: Object.freeze({
      key: 'todo',
      label: 'Chưa học',
      shortLabel: 'Chưa học',
      icon: '○',
      next: 'studying',
      color: '#64748b',
      badgeClass: 'status-todo'
    }),
    studying: Object.freeze({
      key: 'studying',
      label: 'Đang học',
      shortLabel: 'Đang học',
      icon: '◐',
      next: 'done',
      color: '#d97706',
      badgeClass: 'status-studying'
    }),
    done: Object.freeze({
      key: 'done',
      label: 'Đã xong',
      shortLabel: 'Đã xong',
      icon: '●',
      next: 'todo',
      color: '#16a34a',
      badgeClass: 'status-done'
    })
  });

  const EXAM_TYPES = Object.freeze({
    CK: Object.freeze({ key: 'CK', label: 'Cuối kỳ', badgeClass: 'exam-ck' }),
    GK: Object.freeze({ key: 'GK', label: 'Giữa kỳ', badgeClass: 'exam-gk' }),
    BTL: Object.freeze({ key: 'BTL', label: 'Bảo vệ BTL', badgeClass: 'exam-btl' })
  });

  const DEFAULT_PREFERENCES = Object.freeze({
    theme: 'light',
    sidebarCollapsed: false,
    docsViewMode: 'grid',
    activeSemester: 'HK262',
    focusDurations: Object.freeze({
      focus: 25,
      short: 5,
      long: 15
    }),
    soundMode: 'off',
    volume: 0.5
  });

  const DEFAULT_VIAM_LAB_URL = 'https://drive.google.com/drive/folders/1JSTUZJqAZ4KijzpY861trTFSSIvYAFJa?usp=sharing';

  const DAY_LABELS = Object.freeze({
    2: { label: 'Thứ Hai', shortLabel: 'T2' },
    3: { label: 'Thứ Ba', shortLabel: 'T3' },
    4: { label: 'Thứ Tư', shortLabel: 'T4' },
    5: { label: 'Thứ Năm', shortLabel: 'T5' },
    6: { label: 'Thứ Sáu', shortLabel: 'T6' },
    7: { label: 'Thứ Bảy', shortLabel: 'T7' },
    8: { label: 'Chủ Nhật', shortLabel: 'CN' }
  });

  // ============================================================================
  // INTERNAL HELPERS
  // ============================================================================

  let idCounter = 0;

  function generateId(prefix) {
    idCounter = (idCounter + 1) % 100000;
    const rand = Math.random().toString(36).slice(2, 7);
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + idCounter.toString(36) + rand;
  }

  function deepClone(val) {
    if (val === null || typeof val !== 'object') {
      return val;
    }
    if (Array.isArray(val)) {
      return val.map(deepClone);
    }
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      out[k] = deepClone(val[k]);
    }
    return out;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function normalizeSearchText(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .trim();
  }

  function parseTimeToMs(isoOrNum) {
    if (typeof isoOrNum === 'number' && Number.isFinite(isoOrNum)) {
      return isoOrNum;
    }
    if (typeof isoOrNum === 'string' && isoOrNum.trim()) {
      const parsed = Date.parse(isoOrNum);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return 0;
  }

  // ============================================================================
  // SAFE STORAGE ADAPTER
  // ============================================================================

  let storageAvailable = true;

  function readRawStorage() {
    try {
      if (!global.localStorage) {
        storageAvailable = false;
        return null;
      }
      return global.localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      storageAvailable = false;
      return null;
    }
  }

  function writeRawStorage(serialized) {
    try {
      if (!global.localStorage) {
        storageAvailable = false;
        return false;
      }
      global.localStorage.setItem(STORAGE_KEY, serialized);
      storageAvailable = true;
      return true;
    } catch (_err) {
      storageAvailable = false;
      return false;
    }
  }

  function isStorageAvailable() {
    return storageAvailable;
  }

  // ============================================================================
  // EVENT BUS
  // ============================================================================

  const listeners = new Map();

  function on(event, fn) {
    if (typeof event !== 'string' || !event || typeof fn !== 'function') {
      return function noop() {};
    }
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event).add(fn);
    return function unsubscribe() {
      off(event, fn);
    };
  }

  function off(event, fn) {
    if (!listeners.has(event)) return;
    const set = listeners.get(event);
    set.delete(fn);
    if (set.size === 0) {
      listeners.delete(event);
    }
  }

  function emit(event, detail) {
    const payload = detail !== undefined ? deepClone(detail) : {};
    const invokeSet = function (set, evtName) {
      if (!set) return;
      Array.from(set).forEach(function (fn) {
        try {
          fn(payload, evtName);
        } catch (err) {
          if (typeof console !== 'undefined' && console.error) {
            console.error('[StudyStore] Listener error on "' + evtName + '":', err);
          }
        }
      });
    };

    invokeSet(listeners.get(event), event);
    if (event !== '*') {
      invokeSet(listeners.get('*'), event);
    }

    try {
      if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('studyhub:' + event, { detail: payload }));
      }
    } catch (_err) {
      // Ignore environments without DOM CustomEvent support
    }
  }

  // ============================================================================
  // URL RECOGNITION & PREVIEW CONVERSION
  // ============================================================================

  function toSafeHttpUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';

    let candidate = trimmed;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      if (trimmed.indexOf('.') > 0 && !/\s/.test(trimmed)) {
        candidate = 'https://' + trimmed;
      } else {
        return '';
      }
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return candidate;
      }
    } catch (_err) {
      return '';
    }
    return '';
  }

  function extractYoutubeId(rawUrl) {
    const safeUrl = toSafeHttpUrl(rawUrl);
    if (!safeUrl) return null;

    // 1. youtu.be/<id>
    const shortMatch = safeUrl.match(/(?:https?:\/\/)?(?:www\.)?youtu\.be\/([a-zA-Z0-9_-]{6,15})(?:[/?#&]|$)/i);
    if (shortMatch) return shortMatch[1];

    // 2. youtube.com/(embed|shorts|live|v)/<id>
    const pathMatch = safeUrl.match(/(?:https?:\/\/)?(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{6,15})(?:[/?#&]|$)/i);
    if (pathMatch) return pathMatch[1];

    // 3. youtube.com/watch?...v=<id>
    if (/youtube(?:-nocookie)?\.com/i.test(safeUrl)) {
      const queryMatch = safeUrl.match(/[?&]v=([a-zA-Z0-9_-]{6,15})(?:[&#]|$)/i);
      if (queryMatch) return queryMatch[1];
    }

    return null;
  }

  function classifyUrlType(rawUrl) {
    const trimmed = toSafeHttpUrl(rawUrl);
    if (!trimmed) return 'web';

    // Google Drive Folder
    if (/drive\.google\.com\/(?:drive\/)?(?:u\/\d+\/)?folders\/[a-zA-Z0-9_-]+/i.test(trimmed)) {
      return 'folder';
    }

    // Google Docs / Sheets / Slides
    if (/docs\.google\.com\/(?:u\/\d+\/)?document\/d\//i.test(trimmed)) {
      return 'doc';
    }
    if (/docs\.google\.com\/(?:u\/\d+\/)?spreadsheets\/d\//i.test(trimmed)) {
      return 'sheet';
    }
    if (/docs\.google\.com\/(?:u\/\d+\/)?presentation\/d\//i.test(trimmed)) {
      return 'slide';
    }

    // Google Drive File (/file/d/ or open?id=) or direct .pdf
    if (
      /(?:drive|docs)\.google\.com\/(?:u\/\d+\/)?file\/d\/[a-zA-Z0-9_-]+/i.test(trimmed) ||
      /drive\.google\.com\/open\?id=[a-zA-Z0-9_-]+/i.test(trimmed) ||
      /\.pdf(?:$|[?#])/i.test(trimmed)
    ) {
      return 'pdf';
    }

    // YouTube
    if (
      extractYoutubeId(trimmed) ||
      /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(trimmed)
    ) {
      return 'youtube';
    }

    // GitHub / Gist
    if (/(?:https?:\/\/)?(?:www\.)?(?:github\.com|gist\.github\.com|raw\.githubusercontent\.com)\//i.test(trimmed)) {
      return 'github';
    }

    return 'web';
  }

  function getPreviewUrl(url, type) {
    const trimmed = toSafeHttpUrl(url);
    if (!trimmed) return null;

    const inferredType = classifyUrlType(trimmed);
    const resolvedType = RESOURCE_TYPES[type] ? type : inferredType;

    // Never embed Drive Folders, GitHub pages, or generic websites
    if (
      resolvedType === 'folder' ||
      resolvedType === 'github' ||
      resolvedType === 'web' ||
      inferredType === 'folder' ||
      inferredType === 'github'
    ) {
      return null;
    }

    // Google Docs / Sheets / Slides -> /preview
    const gdocMatch = trimmed.match(/docs\.google\.com\/(?:u\/\d+\/)?(document|spreadsheets|presentation)\/d\/(?!e\/)([a-zA-Z0-9_-]+)/i);
    if (gdocMatch) {
      return 'https://docs.google.com/' + gdocMatch[1].toLowerCase() + '/d/' + gdocMatch[2] + '/preview';
    }

    // Published Google Docs/Slides/Sheets (/d/e/<pubId>/pub)
    const gdocPubMatch = trimmed.match(/docs\.google\.com\/(?:u\/\d+\/)?(document|spreadsheets|presentation)\/d\/e\/([a-zA-Z0-9_-]+)/i);
    if (gdocPubMatch) {
      const kind = gdocPubMatch[1].toLowerCase();
      const suffix = kind === 'presentation' ? '/embed' : '/pub?embedded=true';
      return 'https://docs.google.com/' + kind + '/d/e/' + gdocPubMatch[2] + suffix;
    }

    // Google Drive File (/file/d/<id> or open?id=<id>) -> /preview
    const driveFileMatch =
      trimmed.match(/(?:drive|docs)\.google\.com\/(?:u\/\d+\/)?file\/d\/([a-zA-Z0-9_-]+)/i) ||
      trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
    if (driveFileMatch) {
      return 'https://drive.google.com/file/d/' + driveFileMatch[1] + '/preview';
    }

    // YouTube -> https://www.youtube.com/embed/{id}?rel=0
    if (resolvedType === 'youtube' || inferredType === 'youtube') {
      const ytId = extractYoutubeId(trimmed);
      return ytId ? 'https://www.youtube.com/embed/' + ytId + '?rel=0' : null;
    }

    // Direct .pdf link (or explicit pdf HTTP URL) -> keep validated HTTP/HTTPS URL
    if (/\.pdf(?:$|[?#])/i.test(trimmed) || resolvedType === 'pdf') {
      return trimmed;
    }

    return null;
  }

  function detectResourceType(url) {
    const type = classifyUrlType(url);
    const meta = RESOURCE_TYPES[type] || RESOURCE_TYPES.web;
    const youtubeId = type === 'youtube' ? extractYoutubeId(url) : null;
    const previewUrl = getPreviewUrl(url, type);
    return {
      type: meta.key,
      label: meta.label,
      icon: meta.icon,
      youtubeId: youtubeId,
      previewUrl: previewUrl,
      canEmbed: Boolean(previewUrl)
    };
  }

  // ============================================================================
  // DATA NORMALIZATION & INITIALIZATION
  // ============================================================================

  function normalizeSemester(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const id = String(item.id || item.code || 'HK262').trim().toUpperCase();
    const weekMode = item.weekMode === 'iso' ? 'iso' : 'academic';
    const isoYear = Number(item.isoYear) || (id === 'HK261' ? 2026 : 2027);
    const maxWeeks = Math.max(1, Math.min(53, Math.round(Number(item.maxWeeks) || (weekMode === 'iso' ? 52 : 18))));
    const w1Raw = item.week1Monday ? String(item.week1Monday).trim() : '';
    const week1Monday = /^\d{4}-\d{2}-\d{2}$/.test(w1Raw) ? w1Raw : null;
    const totalCreditsNum = Number(item.totalCredits);

    return {
      id: id,
      code: String(item.code || (id === 'HK261' ? '20261' : '20262')).trim(),
      name: String(item.name || id).trim(),
      shortLabel: String(item.shortLabel || id).trim(),
      weekMode: weekMode,
      isoYear: isoYear,
      maxWeeks: maxWeeks,
      week1Monday: week1Monday,
      totalCredits: Number.isFinite(totalCreditsNum) && totalCreditsNum >= 0 ? totalCreditsNum : 0
    };
  }

  function normalizeSubject(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const rawColor = String(item.color || '').trim();
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(rawColor) ? rawColor : '#4f46e5';
    const semesterRaw = String(item.semester || 'HK261').trim().toUpperCase();
    const creditsNum = Number(item.credits);
    return {
      id: String(item.id || generateId('sub')).trim(),
      code: String(item.code || '').trim().toUpperCase(),
      name: String(item.name || 'Môn học chưa đặt tên').trim(),
      semester: semesterRaw || 'HK261',
      credits: Number.isFinite(creditsNum) && creditsNum >= 0 ? creditsNum : 0,
      color: safeColor,
      icon: String(item.icon || '📚').trim()
    };
  }

  function normalizeTags(tagsInput) {
    let rawList = [];
    if (Array.isArray(tagsInput)) {
      rawList = tagsInput;
    } else if (typeof tagsInput === 'string') {
      rawList = tagsInput.split(',');
    }
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const t = String(rawList[i] || '').trim();
      if (!t) continue;
      const lower = t.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        out.push(t);
      }
    }
    return out;
  }

  function normalizeChecklist(listInput) {
    if (!Array.isArray(listInput)) return [];
    const out = [];
    for (let i = 0; i < listInput.length; i++) {
      const entry = listInput[i];
      if (typeof entry === 'string') {
        const txt = entry.trim();
        if (txt) out.push({ id: generateId('chk'), text: txt });
      } else if (entry && typeof entry === 'object') {
        const txt = String(entry.text || '').trim();
        if (!txt) continue;
        out.push({
          id: String(entry.id || generateId('chk')).trim(),
          text: txt
        });
      }
    }
    return out;
  }

  function normalizeResource(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const url = toSafeHttpUrl(item.url);
    const detectedType = classifyUrlType(url);
    const type = RESOURCE_TYPES[item.type] ? item.type : detectedType;
    const nowIso = new Date().toISOString();
    const createdAt = item.createdAt ? String(item.createdAt) : nowIso;
    const updatedAt = item.updatedAt ? String(item.updatedAt) : createdAt;

    return {
      id: String(item.id || generateId('res')).trim(),
      subjectId: item.subjectId ? String(item.subjectId).trim() : '',
      title: String(item.title || 'Tài liệu chưa đặt tên').trim(),
      url: url,
      type: type,
      tags: normalizeTags(item.tags),
      note: String(item.note || '').trim(),
      checklist: normalizeChecklist(item.checklist),
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  function parseWeeksInput(input) {
    if (Array.isArray(input)) {
      const validSet = new Set();
      for (let i = 0; i < input.length; i++) {
        const n = Number(input[i]);
        if (Number.isInteger(n) && n >= 1 && n <= 53) {
          validSet.add(n);
        }
      }
      return Array.from(validSet).sort(function (a, b) { return a - b; });
    }

    if (typeof input !== 'string') return [];
    const normalized = input
      .replace(/\s*(?:-|–|—|\.\.)\s*/g, '-')
      .trim();
    if (!normalized) return [];

    const tokens = normalized.split(/[\s,;|]+/);
    const weekSet = new Set();

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].trim();
      if (!token) continue;
      const rangeMatch = token.match(/^(\d+)-(\d+)$/);
      if (rangeMatch) {
        const a = Number(rangeMatch[1]);
        const b = Number(rangeMatch[2]);
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(53, Math.max(a, b));
        for (let w = start; w <= end; w++) {
          weekSet.add(w);
        }
      } else if (/^\d+$/.test(token)) {
        const num = Number(token);
        if (num >= 1 && num <= 53) {
          weekSet.add(num);
        }
      }
    }

    return Array.from(weekSet).sort(function (a, b) { return a - b; });
  }

  function formatWeeksDisplay(weeks) {
    const sorted = parseWeeksInput(weeks);
    if (sorted.length === 0) return '';
    const ranges = [];
    let rangeStart = sorted[0];
    let prev = sorted[0];

    for (let i = 1; i < sorted.length; i++) {
      const curr = sorted[i];
      if (curr === prev + 1) {
        prev = curr;
      } else {
        ranges.push(rangeStart === prev ? String(rangeStart) : rangeStart + '-' + prev);
        rangeStart = curr;
        prev = curr;
      }
    }
    ranges.push(rangeStart === prev ? String(rangeStart) : rangeStart + '-' + prev);
    return ranges.join(', ');
  }

  function normalizeDayValue(dayInput) {
    if (dayInput === null || dayInput === undefined || dayInput === '' || dayInput === 'null') {
      return null;
    }
    const n = Number(dayInput);
    if (Number.isInteger(n) && n >= 2 && n <= 8) {
      return n;
    }
    return null;
  }

  function normalizeTimetableSlot(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const day = normalizeDayValue(item.day);
    let periods = '';
    if (Array.isArray(item.periods)) {
      periods = item.periods.join(', ');
    } else if (item.periods !== undefined && item.periods !== null) {
      periods = String(item.periods).trim();
    }
    const campusRaw = String(item.campus || 'CS1').trim().toUpperCase();
    const campus = campusRaw === 'CS2' ? 'CS2' : 'CS1';
    const semester = String(item.semester || 'HK261').trim().toUpperCase() || 'HK261';
    const rawType = String(item.sessionType || '').trim().toUpperCase();
    const validTypes = ['LT', 'BT/TN', 'SHSV', 'PENDING'];
    const sessionType = validTypes.indexOf(rawType) >= 0
      ? rawType
      : (day === null ? 'PENDING' : 'LT');
    const creditsNum = Number(item.credits);
    const scheduleStatus = item.scheduleStatus === 'pending' || day === null ? 'pending' : 'scheduled';

    return {
      id: String(item.id || generateId('tt')).trim(),
      semester: semester,
      subjectId: item.subjectId ? String(item.subjectId).trim() : '',
      code: String(item.code || '').trim().toUpperCase(),
      name: String(item.name || 'Môn học').trim(),
      group: String(item.group || '').trim(),
      sessionType: sessionType,
      credits: Number.isFinite(creditsNum) && creditsNum >= 0 ? creditsNum : 0,
      lecturer: String(item.lecturer || '').trim(),
      scheduleStatus: scheduleStatus,
      day: day,
      periods: periods,
      time: String(item.time || '').trim(),
      room: String(item.room || '').trim(),
      campus: campus,
      weeks: parseWeeksInput(item.weeks),
      rawWeekString: String(item.rawWeekString || '').trim(),
      note: String(item.note || '').trim()
    };
  }

  function normalizeExam(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const rawType = String(item.type || 'CK').trim().toUpperCase();
    const type = EXAM_TYPES[rawType] ? rawType : 'CK';
    const campusRaw = String(item.campus || 'CS1').trim().toUpperCase();
    const campus = campusRaw === 'CS2' ? 'CS2' : 'CS1';
    const durationNum = Number(item.duration);
    const duration = Number.isFinite(durationNum) && durationNum > 0 ? Math.round(durationNum) : 90;
    const startTime = /^\d{1,2}:\d{2}$/.test(String(item.startTime || '').trim())
      ? pad2(String(item.startTime).trim().split(':')[0]) + ':' + String(item.startTime).trim().split(':')[1]
      : '07:30';
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || '').trim())
      ? String(item.date).trim()
      : getTodayKey(new Date());

    return {
      id: String(item.id || generateId('exam')).trim(),
      subjectId: item.subjectId ? String(item.subjectId).trim() : '',
      code: String(item.code || '').trim().toUpperCase(),
      name: String(item.name || 'Môn thi').trim(),
      type: type,
      date: dateStr,
      startTime: startTime,
      duration: duration,
      room: String(item.room || '').trim(),
      campus: campus,
      group: String(item.group || '').trim(),
      materialsNote: String(item.materialsNote || '').trim()
    };
  }

  function normalizePreferences(rawPrefs, fallbackPrefs) {
    const base = fallbackPrefs && typeof fallbackPrefs === 'object' ? fallbackPrefs : DEFAULT_PREFERENCES;
    const src = rawPrefs && typeof rawPrefs === 'object' ? rawPrefs : {};
    const baseDur = base.focusDurations && typeof base.focusDurations === 'object'
      ? base.focusDurations
      : DEFAULT_PREFERENCES.focusDurations;
    const srcDur = src.focusDurations && typeof src.focusDurations === 'object'
      ? src.focusDurations
      : {};

    const focusVal = Number(srcDur.focus ?? baseDur.focus ?? 25);
    const shortVal = Number(srcDur.short ?? baseDur.short ?? 5);
    const longVal = Number(srcDur.long ?? baseDur.long ?? 15);
    const volVal = Number(src.volume ?? base.volume ?? 0.5);

    return {
      theme: src.theme === 'dark' ? 'dark' : (src.theme === 'light' ? 'light' : (base.theme || 'light')),
      sidebarCollapsed: typeof src.sidebarCollapsed === 'boolean'
        ? src.sidebarCollapsed
        : Boolean(base.sidebarCollapsed),
      docsViewMode: src.docsViewMode === 'list'
        ? 'list'
        : (src.docsViewMode === 'grid' ? 'grid' : (base.docsViewMode || 'grid')),
      activeSemester: typeof src.activeSemester === 'string' && src.activeSemester.trim()
        ? src.activeSemester.trim().toUpperCase()
        : (base.activeSemester || 'HK262'),
      focusDurations: {
        focus: Number.isFinite(focusVal) && focusVal > 0 ? Math.round(focusVal) : 25,
        short: Number.isFinite(shortVal) && shortVal > 0 ? Math.round(shortVal) : 5,
        long: Number.isFinite(longVal) && longVal > 0 ? Math.round(longVal) : 15
      },
      soundMode: typeof src.soundMode === 'string' && src.soundMode.trim()
        ? src.soundMode.trim()
        : (base.soundMode || 'off'),
      volume: Number.isFinite(volVal) ? Math.min(1, Math.max(0, volVal)) : 0.5
    };
  }

  function normalizeUserProgress(rawProgress, defaultProgress) {
    const def = defaultProgress && typeof defaultProgress === 'object' ? defaultProgress : {};
    const src = rawProgress && typeof rawProgress === 'object' ? rawProgress : {};

    const rawStatus = src.resourceStatus && typeof src.resourceStatus === 'object'
      ? src.resourceStatus
      : (def.resourceStatus || {});
    const resourceStatus = {};
    Object.keys(rawStatus).forEach(function (resId) {
      const st = rawStatus[resId];
      if (STATUS_META[st]) {
        resourceStatus[resId] = st;
      }
    });

    const rawPins = Array.isArray(src.pinnedIds)
      ? src.pinnedIds
      : (Array.isArray(def.pinnedIds) ? def.pinnedIds : []);
    const pinnedIds = Array.from(
      new Set(rawPins.map(function (id) { return String(id || '').trim(); }).filter(Boolean))
    );

    const rawOpened = src.lastOpenedMap && typeof src.lastOpenedMap === 'object'
      ? src.lastOpenedMap
      : (def.lastOpenedMap || {});
    const lastOpenedMap = {};
    Object.keys(rawOpened).forEach(function (resId) {
      const ts = Number(rawOpened[resId]);
      if (Number.isFinite(ts) && ts > 0) {
        lastOpenedMap[resId] = ts;
      }
    });

    const rawChecklist = src.checklistDone && typeof src.checklistDone === 'object'
      ? src.checklistDone
      : (def.checklistDone || {});
    const checklistDone = {};
    Object.keys(rawChecklist).forEach(function (resId) {
      const map = rawChecklist[resId];
      if (!map || typeof map !== 'object') return;
      const cleanMap = {};
      Object.keys(map).forEach(function (chkId) {
        if (map[chkId]) {
          cleanMap[chkId] = true;
        }
      });
      if (Object.keys(cleanMap).length > 0) {
        checklistDone[resId] = cleanMap;
      }
    });

    const rawPomo = src.pomodoroStats && typeof src.pomodoroStats === 'object'
      ? src.pomodoroStats
      : (def.pomodoroStats || {});
    const pomodoroStats = {};
    Object.keys(rawPomo).forEach(function (dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
      const entry = rawPomo[dateKey];
      if (!entry || typeof entry !== 'object') return;
      const sessions = Math.max(0, Math.round(Number(entry.sessions) || 0));
      const focusMinutes = Math.max(0, Math.round(Number(entry.focusMinutes) || 0));
      pomodoroStats[dateKey] = { sessions: sessions, focusMinutes: focusMinutes };
    });

    const preferences = normalizePreferences(src.preferences, def.preferences || DEFAULT_PREFERENCES);

    return {
      resourceStatus: resourceStatus,
      pinnedIds: pinnedIds,
      lastOpenedMap: lastOpenedMap,
      checklistDone: checklistDone,
      preferences: preferences,
      pomodoroStats: pomodoroStats
    };
  }

  function normalizeViamLabItem(raw) {
    const item = raw && typeof raw === 'object' ? raw : {};
    const validKinds = { task: true, link: true, note: true };
    const kind = validKinds[item.kind] ? item.kind : 'task';
    const nowIso = new Date().toISOString();
    return {
      id: String(item.id || generateId('vlab')).trim(),
      title: String(item.title || 'Ghi chú VIAM LAB').trim(),
      url: toSafeHttpUrl(item.url || ''),
      note: String(item.note || '').trim(),
      kind: kind,
      done: Boolean(item.done),
      createdAt: item.createdAt ? String(item.createdAt) : nowIso,
      updatedAt: item.updatedAt ? String(item.updatedAt) : nowIso
    };
  }

  function normalizeViamLab(rawViamLab, fallbackViamLab) {
    const def = fallbackViamLab && typeof fallbackViamLab === 'object' ? fallbackViamLab : {};
    const src = rawViamLab && typeof rawViamLab === 'object' ? rawViamLab : {};
    const fallbackUrl = toSafeHttpUrl(def.driveUrl || DEFAULT_VIAM_LAB_URL) || DEFAULT_VIAM_LAB_URL;
    const driveUrl = toSafeHttpUrl(src.driveUrl || '') || fallbackUrl;
    const itemsSrc = Array.isArray(src.items)
      ? src.items
      : (Array.isArray(def.items) ? def.items : []);
    return {
      title: String(src.title || def.title || 'VIAM LAB — Kho tài liệu & Nghiên cứu').trim(),
      subtitle: String(
        src.subtitle ||
        def.subtitle ||
        'Không gian truy cập nhanh thư mục Google Drive chính thức của VIAM LAB và sổ ghi chú nhiệm vụ, liên kết con lưu cục bộ.'
      ).trim(),
      driveUrl: driveUrl,
      items: itemsSrc.map(normalizeViamLabItem)
    };
  }

  function buildNormalizedState(sourceData, fallbackDefaults) {
    const defaults = fallbackDefaults && typeof fallbackDefaults === 'object' ? fallbackDefaults : {};
    const src = sourceData && typeof sourceData === 'object' ? sourceData : {};

    const semestersSrc = Array.isArray(src.semesters) && src.semesters.length > 0
      ? src.semesters
      : (Array.isArray(defaults.semesters) ? defaults.semesters : []);
    const subjectsSrc = Array.isArray(src.subjects) ? src.subjects : (Array.isArray(defaults.subjects) ? defaults.subjects : []);
    const resourcesSrc = Array.isArray(src.resources) ? src.resources : (Array.isArray(defaults.resources) ? defaults.resources : []);
    const timetableSrc = Array.isArray(src.timetable) ? src.timetable : (Array.isArray(defaults.timetable) ? defaults.timetable : []);
    const examsSrc = Array.isArray(src.exams) ? src.exams : (Array.isArray(defaults.exams) ? defaults.exams : []);

    return {
      semesters: semestersSrc.map(normalizeSemester),
      subjects: subjectsSrc.map(normalizeSubject),
      resources: resourcesSrc.map(normalizeResource),
      timetable: timetableSrc.map(normalizeTimetableSlot),
      exams: examsSrc.map(normalizeExam),
      viamLab: normalizeViamLab(src.viamLab, defaults.viamLab),
      userProgress: normalizeUserProgress(src.userProgress, defaults.userProgress)
    };
  }

  let state = null;

  function persistState() {
    if (!state) return false;
    return writeRawStorage(JSON.stringify(state));
  }

  function readLegacyStateFallback() {
    try {
      if (!global.localStorage) return null;
      for (let i = 0; i < LEGACY_STORAGE_KEYS.length; i++) {
        const raw = global.localStorage.getItem(LEGACY_STORAGE_KEYS[i]);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.userProgress) {
          return parsed;
        }
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function initializeStore() {
    const defaultData = (global.DEFAULT_STUDY_DATA && typeof global.DEFAULT_STUDY_DATA === 'object')
      ? deepClone(global.DEFAULT_STUDY_DATA)
      : { semesters: [], subjects: [], resources: [], timetable: [], exams: [], viamLab: {}, userProgress: {} };

    const savedRaw = readRawStorage();
    if (!savedRaw) {
      const legacyState = readLegacyStateFallback();
      if (legacyState && legacyState.userProgress) {
        const legacyProgress = legacyState.userProgress;
        const mergedProgress = Object.assign({}, defaultData.userProgress || {}, legacyProgress);
        if (legacyProgress.preferences && typeof legacyProgress.preferences === 'object') {
          mergedProgress.preferences = Object.assign({}, defaultData.userProgress ? defaultData.userProgress.preferences : {}, legacyProgress.preferences, { activeSemester: 'HK262' });
        }
        defaultData.userProgress = mergedProgress;
        if (legacyState.viamLab && Array.isArray(legacyState.viamLab.items)) {
          defaultData.viamLab = Object.assign({}, defaultData.viamLab || {}, { items: legacyState.viamLab.items });
        }
      }
      state = buildNormalizedState(defaultData, defaultData);
      persistState();
      return;
    }

    try {
      const parsed = JSON.parse(savedRaw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        // Keep user's saved data intact while filling any missing schema fields from defaults
        state = buildNormalizedState(parsed, defaultData);
        persistState();
        return;
      }
    } catch (_err) {
      // Fall through to default initialization if saved JSON was corrupted
    }

    state = buildNormalizedState(defaultData, defaultData);
    persistState();
  }

  // ============================================================================
  // SEMESTERS MODULE
  // ============================================================================

  function getSemesters() {
    return deepClone(state.semesters || []);
  }

  function getSemesterById(id) {
    if (!id) return null;
    const target = String(id).trim().toUpperCase();
    const found = (state.semesters || []).find(function (s) { return s.id === target; });
    return found ? deepClone(found) : null;
  }

  function setSemesterWeek1Monday(semesterId, mondayDateStr) {
    if (!semesterId) return null;
    const target = String(semesterId).trim().toUpperCase();
    const idx = (state.semesters || []).findIndex(function (s) { return s.id === target; });
    if (idx < 0) return null;
    const cleanDate = mondayDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(mondayDateStr).trim())
      ? String(mondayDateStr).trim()
      : null;
    state.semesters[idx].week1Monday = cleanDate;
    persistState();
    const cloned = deepClone(state.semesters[idx]);
    emit('timetable:changed', { action: 'semester-date', semester: cloned });
    emit('state:changed', { domain: 'timetable', action: 'semester-date', id: target });
    return cloned;
  }

  // ============================================================================
  // SUBJECTS MODULE
  // ============================================================================

  function getSubjects() {
    return deepClone(state.subjects);
  }

  function getSubjectById(id) {
    if (!id) return null;
    const target = String(id).trim();
    const found = state.subjects.find(function (s) { return s.id === target; });
    return found ? deepClone(found) : null;
  }

  function findSubjectForCourse(codeOrSubjectId, name, preferredSemester) {
    const key = String(codeOrSubjectId || '').trim();
    const semTarget = preferredSemester ? String(preferredSemester).trim().toUpperCase() : '';

    if (key) {
      const byId = state.subjects.find(function (s) { return s.id === key; });
      if (byId) return deepClone(byId);

      const upperKey = key.toUpperCase();
      if (semTarget) {
        const byCodeSem = state.subjects.find(function (s) {
          return s.semester === semTarget && s.code && s.code.toUpperCase() === upperKey;
        });
        if (byCodeSem) return deepClone(byCodeSem);
      }
      const byCode = state.subjects.find(function (s) {
        return s.code && s.code.toUpperCase() === upperKey;
      });
      if (byCode) return deepClone(byCode);
    }

    const normName = normalizeSearchText(name);
    if (normName) {
      if (semTarget) {
        const exactSem = state.subjects.find(function (s) {
          return s.semester === semTarget && normalizeSearchText(s.name) === normName;
        });
        if (exactSem) return deepClone(exactSem);
      }
      const exactName = state.subjects.find(function (s) {
        return normalizeSearchText(s.name) === normName;
      });
      if (exactName) return deepClone(exactName);

      if (normName.length >= 4) {
        const partial = state.subjects.find(function (s) {
          const sn = normalizeSearchText(s.name);
          return sn && (sn.includes(normName) || normName.includes(sn));
        });
        if (partial) return deepClone(partial);
      }
    }

    return null;
  }

  function saveSubject(data) {
    if (!data || typeof data !== 'object') return null;
    const incomingId = data.id ? String(data.id).trim() : '';
    const idx = incomingId
      ? state.subjects.findIndex(function (s) { return s.id === incomingId; })
      : -1;

    let saved;
    if (idx >= 0) {
      saved = normalizeSubject(Object.assign({}, state.subjects[idx], data, { id: incomingId }));
      state.subjects[idx] = saved;
    } else {
      saved = normalizeSubject(data);
      state.subjects.push(saved);
    }

    persistState();
    const cloned = deepClone(saved);
    emit('subjects:changed', { action: 'save', subject: cloned, id: cloned.id });
    emit('state:changed', { domain: 'subjects', action: 'save', id: cloned.id });
    return cloned;
  }

  function deleteSubject(id) {
    if (!id) return false;
    const target = String(id).trim();
    const idx = state.subjects.findIndex(function (s) { return s.id === target; });
    if (idx < 0) return false;

    state.subjects.splice(idx, 1);

    // Detach deleted subjectId from resources, timetable slots, and exams so user content is never lost
    state.resources.forEach(function (r) {
      if (r.subjectId === target) r.subjectId = '';
    });
    state.timetable.forEach(function (t) {
      if (t.subjectId === target) t.subjectId = '';
    });
    state.exams.forEach(function (e) {
      if (e.subjectId === target) e.subjectId = '';
    });

    persistState();
    emit('subjects:changed', { action: 'delete', id: target });
    emit('state:changed', { domain: 'subjects', action: 'delete', id: target });
    return true;
  }

  // ============================================================================
  // RESOURCES & PROGRESS MODULE
  // ============================================================================

  function enrichResource(rawRes) {
    if (!rawRes) return null;
    const up = state.userProgress;
    const status = STATUS_META[up.resourceStatus[rawRes.id]]
      ? up.resourceStatus[rawRes.id]
      : 'todo';
    const pinned = up.pinnedIds.includes(rawRes.id);
    const lastOpenedAt = up.lastOpenedMap[rawRes.id] || null;
    const subject = getSubjectById(rawRes.subjectId);
    const doneMap = up.checklistDone[rawRes.id] || {};

    let doneCount = 0;
    const enrichedChecklist = rawRes.checklist.map(function (item) {
      const isDone = Boolean(doneMap[item.id]);
      if (isDone) doneCount++;
      return {
        id: item.id,
        text: item.text,
        done: isDone
      };
    });
    const totalCount = enrichedChecklist.length;

    const previewUrl = getPreviewUrl(rawRes.url, rawRes.type);
    const youtubeId = rawRes.type === 'youtube' ? extractYoutubeId(rawRes.url) : null;

    return {
      id: rawRes.id,
      subjectId: rawRes.subjectId,
      title: rawRes.title,
      url: rawRes.url,
      type: rawRes.type,
      tags: deepClone(rawRes.tags),
      note: rawRes.note,
      checklist: enrichedChecklist,
      checklistStats: {
        done: doneCount,
        total: totalCount,
        percent: totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0
      },
      createdAt: rawRes.createdAt,
      updatedAt: rawRes.updatedAt,
      status: status,
      statusMeta: STATUS_META[status],
      typeMeta: RESOURCE_TYPES[rawRes.type] || RESOURCE_TYPES.web,
      pinned: pinned,
      lastOpenedAt: lastOpenedAt,
      subject: subject,
      previewUrl: previewUrl,
      canEmbed: Boolean(previewUrl),
      youtubeId: youtubeId
    };
  }

  function getResources(filterOpts) {
    const opts = filterOpts && typeof filterOpts === 'object' ? filterOpts : {};
    const navFilter = opts.navFilter ? String(opts.navFilter).trim() : 'all';
    const typeFilter = opts.type && opts.type !== 'all' ? String(opts.type).trim() : '';
    const statusFilter = opts.status && opts.status !== 'all' ? String(opts.status).trim() : '';
    const normQuery = normalizeSearchText(opts.query || '');

    let list = state.resources.map(enrichResource);

    // 1. Navigation filter ('all' | 'pinned' | 'recent' | subjectId)
    if (navFilter === 'pinned') {
      list = list.filter(function (r) { return r.pinned; });
    } else if (navFilter === 'recent') {
      list = list.filter(function (r) { return Boolean(r.lastOpenedAt); });
    } else if (navFilter && navFilter !== 'all') {
      list = list.filter(function (r) { return r.subjectId === navFilter; });
    }

    // 2. Resource format type filter
    if (typeFilter) {
      list = list.filter(function (r) { return r.type === typeFilter; });
    }

    // 3. Learning status filter
    if (statusFilter) {
      list = list.filter(function (r) { return r.status === statusFilter; });
    }

    // 4. Full-text search across title, subject code/name, tags, note, and checklist
    if (normQuery) {
      list = list.filter(function (r) {
        const haystackParts = [
          r.title,
          r.note,
          r.subject ? r.subject.code : '',
          r.subject ? r.subject.name : '',
          r.tags.join(' '),
          r.checklist.map(function (c) { return c.text; }).join(' ')
        ];
        const haystack = normalizeSearchText(haystackParts.join(' '));
        return haystack.includes(normQuery);
      });
    }

    // 5. Sorting
    if (navFilter === 'recent') {
      list.sort(function (a, b) {
        return (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0);
      });
    } else {
      list.sort(function (a, b) {
        if (a.pinned !== b.pinned) {
          return a.pinned ? -1 : 1;
        }
        const timeB = parseTimeToMs(b.updatedAt) || parseTimeToMs(b.createdAt);
        const timeA = parseTimeToMs(a.updatedAt) || parseTimeToMs(a.createdAt);
        return timeB - timeA;
      });
    }

    return list;
  }

  function getResourceById(id) {
    if (!id) return null;
    const target = String(id).trim();
    const found = state.resources.find(function (r) { return r.id === target; });
    return found ? enrichResource(found) : null;
  }

  function saveResource(data) {
    if (!data || typeof data !== 'object') return null;
    const incomingId = data.id ? String(data.id).trim() : '';
    const idx = incomingId
      ? state.resources.findIndex(function (r) { return r.id === incomingId; })
      : -1;
    const nowIso = new Date().toISOString();

    let saved;
    if (idx >= 0) {
      const existing = state.resources[idx];
      const merged = Object.assign({}, existing, data, {
        id: existing.id,
        createdAt: existing.createdAt || nowIso,
        updatedAt: nowIso
      });
      // If URL changed and caller didn't explicitly force a type, re-detect
      if (!data.type && data.url) {
        merged.type = classifyUrlType(data.url);
      }
      saved = normalizeResource(merged);
      state.resources[idx] = saved;
    } else {
      saved = normalizeResource(Object.assign({}, data, {
        createdAt: data.createdAt || nowIso,
        updatedAt: nowIso
      }));
      state.resources.push(saved);
      if (!state.userProgress.resourceStatus[saved.id]) {
        state.userProgress.resourceStatus[saved.id] = 'todo';
      }
    }

    // Sync optional progress fields if provided on data payload
    if (data.status && STATUS_META[data.status]) {
      state.userProgress.resourceStatus[saved.id] = data.status;
    }
    if (typeof data.pinned === 'boolean') {
      const pIdx = state.userProgress.pinnedIds.indexOf(saved.id);
      if (data.pinned && pIdx < 0) {
        state.userProgress.pinnedIds.push(saved.id);
      } else if (!data.pinned && pIdx >= 0) {
        state.userProgress.pinnedIds.splice(pIdx, 1);
      }
    }

    // Sync checklist completion flags & prune removed checklist item IDs
    if (Array.isArray(data.checklist)) {
      const validIds = new Set(saved.checklist.map(function (c) { return c.id; }));
      const existingDone = state.userProgress.checklistDone[saved.id] || {};
      const nextDone = {};

      Object.keys(existingDone).forEach(function (chkId) {
        if (validIds.has(chkId) && existingDone[chkId]) {
          nextDone[chkId] = true;
        }
      });

      data.checklist.forEach(function (rawItem, itemIdx) {
        if (rawItem && typeof rawItem === 'object' && typeof rawItem.done === 'boolean') {
          const mappedItem = saved.checklist[itemIdx];
          const targetChkId = rawItem.id || (mappedItem && mappedItem.id);
          if (targetChkId && validIds.has(targetChkId)) {
            if (rawItem.done) {
              nextDone[targetChkId] = true;
            } else {
              delete nextDone[targetChkId];
            }
          }
        }
      });

      if (Object.keys(nextDone).length > 0) {
        state.userProgress.checklistDone[saved.id] = nextDone;
      } else {
        delete state.userProgress.checklistDone[saved.id];
      }
    }

    persistState();
    const enriched = enrichResource(saved);
    emit('resources:changed', { action: 'save', resource: enriched, id: saved.id });
    emit('state:changed', { domain: 'resources', action: 'save', id: saved.id });
    return enriched;
  }

  function deleteResource(id) {
    if (!id) return false;
    const target = String(id).trim();
    const idx = state.resources.findIndex(function (r) { return r.id === target; });
    if (idx < 0) return false;

    state.resources.splice(idx, 1);
    delete state.userProgress.resourceStatus[target];
    delete state.userProgress.lastOpenedMap[target];
    delete state.userProgress.checklistDone[target];
    state.userProgress.pinnedIds = state.userProgress.pinnedIds.filter(function (pid) {
      return pid !== target;
    });

    persistState();
    emit('resources:changed', { action: 'delete', id: target });
    emit('state:changed', { domain: 'resources', action: 'delete', id: target });
    return true;
  }

  function getResourceCounts() {
    const up = state.userProgress;
    const pinnedSet = new Set(up.pinnedIds);
    const bySubject = {};

    state.subjects.forEach(function (s) {
      bySubject[s.id] = 0;
    });

    let pinned = 0;
    let recent = 0;
    let todo = 0;
    let studying = 0;
    let done = 0;

    state.resources.forEach(function (r) {
      if (pinnedSet.has(r.id)) pinned++;
      if (up.lastOpenedMap[r.id]) recent++;

      const st = STATUS_META[up.resourceStatus[r.id]] ? up.resourceStatus[r.id] : 'todo';
      if (st === 'studying') studying++;
      else if (st === 'done') done++;
      else todo++;

      if (r.subjectId) {
        bySubject[r.subjectId] = (bySubject[r.subjectId] || 0) + 1;
      }
    });

    return {
      all: state.resources.length,
      pinned: pinned,
      recent: recent,
      todo: todo,
      studying: studying,
      done: done,
      bySubject: bySubject
    };
  }

  function setResourceStatus(id, status) {
    if (!id || !STATUS_META[status]) return null;
    const target = String(id).trim();
    const exists = state.resources.some(function (r) { return r.id === target; });
    if (!exists) return null;

    state.userProgress.resourceStatus[target] = status;
    persistState();
    emit('progress:changed', { action: 'status', resourceId: target, status: status });
    emit('state:changed', { domain: 'progress', action: 'status', resourceId: target });
    return status;
  }

  function cycleResourceStatus(id) {
    if (!id) return null;
    const target = String(id).trim();
    const exists = state.resources.some(function (r) { return r.id === target; });
    if (!exists) return null;

    const current = STATUS_META[state.userProgress.resourceStatus[target]]
      ? state.userProgress.resourceStatus[target]
      : 'todo';
    const next = STATUS_META[current].next;
    return setResourceStatus(target, next);
  }

  function togglePin(id) {
    if (!id) return false;
    const target = String(id).trim();
    const exists = state.resources.some(function (r) { return r.id === target; });
    if (!exists) return false;

    const idx = state.userProgress.pinnedIds.indexOf(target);
    let nowPinned;
    if (idx >= 0) {
      state.userProgress.pinnedIds.splice(idx, 1);
      nowPinned = false;
    } else {
      state.userProgress.pinnedIds.push(target);
      nowPinned = true;
    }

    persistState();
    emit('progress:changed', { action: 'pin', resourceId: target, pinned: nowPinned });
    emit('state:changed', { domain: 'progress', action: 'pin', resourceId: target });
    return nowPinned;
  }

  function markOpened(id) {
    if (!id) return null;
    const target = String(id).trim();
    const exists = state.resources.some(function (r) { return r.id === target; });
    if (!exists) return null;

    const now = Date.now();
    state.userProgress.lastOpenedMap[target] = now;
    persistState();
    emit('progress:changed', { action: 'open', resourceId: target, lastOpenedAt: now });
    emit('state:changed', { domain: 'progress', action: 'open', resourceId: target });
    return now;
  }

  function toggleChecklistItem(resourceId, itemId) {
    if (!resourceId || !itemId) return false;
    const resKey = String(resourceId).trim();
    const chkKey = String(itemId).trim();
    const res = state.resources.find(function (r) { return r.id === resKey; });
    if (!res) return false;
    const hasItem = res.checklist.some(function (c) { return c.id === chkKey; });
    if (!hasItem) return false;

    if (!state.userProgress.checklistDone[resKey]) {
      state.userProgress.checklistDone[resKey] = {};
    }
    const map = state.userProgress.checklistDone[resKey];
    let nowDone;
    if (map[chkKey]) {
      delete map[chkKey];
      nowDone = false;
      if (Object.keys(map).length === 0) {
        delete state.userProgress.checklistDone[resKey];
      }
    } else {
      map[chkKey] = true;
      nowDone = true;
    }

    persistState();
    emit('progress:changed', { action: 'checklist', resourceId: resKey, itemId: chkKey, done: nowDone });
    emit('state:changed', { domain: 'progress', action: 'checklist', resourceId: resKey });
    return nowDone;
  }

  function addChecklistItem(resourceId, text) {
    if (!resourceId) return null;
    const resKey = String(resourceId).trim();
    const cleanText = String(text || '').trim();
    if (!cleanText) return null;

    const res = state.resources.find(function (r) { return r.id === resKey; });
    if (!res) return null;

    const newItem = {
      id: generateId('chk'),
      text: cleanText
    };
    res.checklist.push(newItem);
    res.updatedAt = new Date().toISOString();

    persistState();
    const result = { id: newItem.id, text: newItem.text, done: false };
    emit('resources:changed', { action: 'checklist-add', resource: enrichResource(res), id: resKey });
    emit('progress:changed', { action: 'checklist-add', resourceId: resKey, item: result });
    emit('state:changed', { domain: 'resources', action: 'checklist-add', id: resKey });
    return result;
  }

  function removeChecklistItem(resourceId, itemId) {
    if (!resourceId || !itemId) return false;
    const resKey = String(resourceId).trim();
    const chkKey = String(itemId).trim();
    const res = state.resources.find(function (r) { return r.id === resKey; });
    if (!res) return false;

    const idx = res.checklist.findIndex(function (c) { return c.id === chkKey; });
    if (idx < 0) return false;

    res.checklist.splice(idx, 1);
    res.updatedAt = new Date().toISOString();

    if (state.userProgress.checklistDone[resKey]) {
      delete state.userProgress.checklistDone[resKey][chkKey];
      if (Object.keys(state.userProgress.checklistDone[resKey]).length === 0) {
        delete state.userProgress.checklistDone[resKey];
      }
    }

    persistState();
    emit('resources:changed', { action: 'checklist-remove', resource: enrichResource(res), id: resKey });
    emit('progress:changed', { action: 'checklist-remove', resourceId: resKey, itemId: chkKey });
    emit('state:changed', { domain: 'resources', action: 'checklist-remove', id: resKey });
    return true;
  }

  // ============================================================================
  // TIMETABLE & ISO WEEK MODULE
  // ============================================================================

  function getIsoWeeksInYear(isoYear) {
    const yr = Number(isoYear);
    // An ISO year has 53 weeks iff Jan 1 is Thursday (4) OR (leap year and Jan 1 is Wednesday (3))
    const jan1Day = new Date(Date.UTC(yr, 0, 1)).getUTCDay();
    const dec31Day = new Date(Date.UTC(yr, 11, 31)).getUTCDay();
    return (jan1Day === 4 || dec31Day === 4) ? 53 : 52;
  }

  function getIsoWeekInfo(dateObj) {
    const d = dateObj instanceof Date
      ? new Date(dateObj.getTime())
      : (dateObj !== undefined ? new Date(dateObj) : new Date());
    const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;

    const utc = new Date(Date.UTC(safeDate.getFullYear(), safeDate.getMonth(), safeDate.getDate()));
    const isoDay = utc.getUTCDay() || 7; // 1 (Mon) .. 7 (Sun)
    utc.setUTCDate(utc.getUTCDate() + 4 - isoDay);
    const isoYear = utc.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);

    return {
      isoYear: isoYear,
      week: week,
      weekNum: week,
      weeksInYear: getIsoWeeksInYear(isoYear),
      isoDay: isoDay,
      day: isoDay + 1, // 2 (Thứ Hai) .. 8 (Chủ Nhật)
      dateKey: getTodayKey(safeDate)
    };
  }

  function getWeekDates(isoYear, weekNum) {
    const yr = Number(isoYear) || getIsoWeekInfo(new Date()).isoYear;
    const maxWeeks = getIsoWeeksInYear(yr);
    const wk = Math.max(1, Math.min(maxWeeks, Number(weekNum) || 1));

    const jan4 = new Date(Date.UTC(yr, 0, 4));
    const jan4IsoDay = jan4.getUTCDay() || 7;
    const week1MondayUtc = new Date(Date.UTC(yr, 0, 4 - (jan4IsoDay - 1)));
    const targetMondayUtc = new Date(week1MondayUtc.getTime() + (wk - 1) * 7 * 86400000);

    const todayKey = getTodayKey(new Date());
    const result = [];

    for (let i = 0; i < 7; i++) {
      const curUtc = new Date(targetMondayUtc.getTime() + i * 86400000);
      const localDate = new Date(curUtc.getUTCFullYear(), curUtc.getUTCMonth(), curUtc.getUTCDate());
      const vnDay = i + 2; // 2..8
      const dKey = getTodayKey(localDate);
      const dd = pad2(localDate.getDate());
      const mm = pad2(localDate.getMonth() + 1);
      const yyyy = localDate.getFullYear();

      result.push({
        day: vnDay,
        isoDay: i + 1,
        label: DAY_LABELS[vnDay].label,
        shortLabel: DAY_LABELS[vnDay].shortLabel,
        date: localDate,
        dateKey: dKey,
        dayOfMonth: dd,
        dayMonth: dd + '/' + mm,
        fullDisplay: dd + '/' + mm + '/' + yyyy,
        isToday: dKey === todayKey
      });
    }

    return result;
  }

  function getAcademicWeekDates(week1MondayStr, academicWeekNum) {
    const wk = Math.max(1, Math.min(53, Math.round(Number(academicWeekNum) || 1)));
    const hasStart = typeof week1MondayStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week1MondayStr.trim());
    const todayKey = getTodayKey(new Date());
    const result = [];

    let startUtcMs = 0;
    if (hasStart) {
      const parts = week1MondayStr.trim().split('-').map(Number);
      startUtcMs = Date.UTC(parts[0], parts[1] - 1, parts[2]) + (wk - 1) * 7 * 86400000;
    }

    for (let i = 0; i < 7; i++) {
      const vnDay = i + 2; // 2..8
      if (hasStart) {
        const curUtc = new Date(startUtcMs + i * 86400000);
        const localDate = new Date(curUtc.getUTCFullYear(), curUtc.getUTCMonth(), curUtc.getUTCDate());
        const dKey = getTodayKey(localDate);
        const dd = pad2(localDate.getDate());
        const mm = pad2(localDate.getMonth() + 1);
        const yyyy = localDate.getFullYear();

        result.push({
          day: vnDay,
          isoDay: i + 1,
          label: DAY_LABELS[vnDay].label,
          shortLabel: DAY_LABELS[vnDay].shortLabel,
          date: localDate,
          dateKey: dKey,
          dayOfMonth: dd,
          dayMonth: dd + '/' + mm,
          fullDisplay: dd + '/' + mm + '/' + yyyy,
          isToday: dKey === todayKey
        });
      } else {
        result.push({
          day: vnDay,
          isoDay: i + 1,
          label: DAY_LABELS[vnDay].label,
          shortLabel: DAY_LABELS[vnDay].shortLabel,
          date: null,
          dateKey: '',
          dayOfMonth: '--',
          dayMonth: 'Tuần ' + pad2(wk),
          fullDisplay: 'Chờ ngày bắt đầu Tuần 1',
          isToday: false
        });
      }
    }

    return result;
  }

  function isSlotActiveOnDate(slot, dateObj) {
    if (!slot || slot.day === null || slot.scheduleStatus === 'pending') return false;
    const d = dateObj instanceof Date ? dateObj : new Date();
    const sem = getSemesterById(slot.semester || 'HK261');
    const weeks = Array.isArray(slot.weeks) ? slot.weeks : [];

    if (sem && sem.weekMode === 'academic') {
      if (!sem.week1Monday) return false;
      const parts = sem.week1Monday.split('-').map(Number);
      const w1Utc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
      const targetUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      const diffDays = Math.floor((targetUtc - w1Utc) / 86400000);
      if (diffDays < 0) return false;
      const acadWeek = Math.floor(diffDays / 7) + 1;
      const vnDay = (diffDays % 7) + 2;
      if (acadWeek > (sem.maxWeeks || 18)) return false;
      return slot.day === vnDay && (weeks.length === 0 || weeks.indexOf(acadWeek) >= 0);
    }

    const isoInfo = getIsoWeekInfo(d);
    if (sem && sem.isoYear && isoInfo.isoYear !== sem.isoYear) return false;
    return slot.day === isoInfo.day && (weeks.length === 0 || weeks.indexOf(isoInfo.week) >= 0);
  }

  function getSlotsForDate(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    return getTimetable().filter(function (slot) {
      return isSlotActiveOnDate(slot, d);
    });
  }

  function enrichTimetableSlot(rawSlot) {
    if (!rawSlot) return null;
    const clone = deepClone(rawSlot);
    clone.subject = findSubjectForCourse(clone.subjectId || clone.code, clone.name, clone.semester);
    clone.weeksLabel = formatWeeksDisplay(clone.weeks);
    clone.dayLabel = clone.day && DAY_LABELS[clone.day] ? DAY_LABELS[clone.day].label : 'Chưa xếp lịch';
    return clone;
  }

  function getTimetable(filterOpts) {
    const opts = filterOpts && typeof filterOpts === 'object' ? filterOpts : {};
    const semFilter = opts.semester ? String(opts.semester).trim().toUpperCase() : '';
    let list = state.timetable.map(enrichTimetableSlot);
    if (semFilter && semFilter !== 'ALL') {
      list = list.filter(function (s) { return s.semester === semFilter; });
    }
    return list;
  }

  function getTimetableSlotById(id) {
    if (!id) return null;
    const target = String(id).trim();
    const found = state.timetable.find(function (t) { return t.id === target; });
    return found ? enrichTimetableSlot(found) : null;
  }

  function saveTimetableSlot(data) {
    if (!data || typeof data !== 'object') return null;
    const incomingId = data.id ? String(data.id).trim() : '';
    const idx = incomingId
      ? state.timetable.findIndex(function (t) { return t.id === incomingId; })
      : -1;

    const merged = idx >= 0
      ? Object.assign({}, state.timetable[idx], data, { id: incomingId })
      : Object.assign({}, data);

    if (!merged.semester) {
      merged.semester = (state.userProgress && state.userProgress.preferences && state.userProgress.preferences.activeSemester) || 'HK262';
    }

    if (!merged.subjectId) {
      const matchedSub = findSubjectForCourse(merged.code, merged.name, merged.semester);
      if (matchedSub) merged.subjectId = matchedSub.id;
    }

    const saved = normalizeTimetableSlot(merged);
    if (idx >= 0) {
      state.timetable[idx] = saved;
    } else {
      state.timetable.push(saved);
    }

    persistState();
    const enriched = enrichTimetableSlot(saved);
    emit('timetable:changed', { action: 'save', slot: enriched, id: saved.id });
    emit('state:changed', { domain: 'timetable', action: 'save', id: saved.id });
    return enriched;
  }

  function deleteTimetableSlot(id) {
    if (!id) return false;
    const target = String(id).trim();
    const idx = state.timetable.findIndex(function (t) { return t.id === target; });
    if (idx < 0) return false;

    state.timetable.splice(idx, 1);
    persistState();
    emit('timetable:changed', { action: 'delete', id: target });
    emit('state:changed', { domain: 'timetable', action: 'delete', id: target });
    return true;
  }

  // ============================================================================
  // EXAMS & COUNTDOWN MODULE
  // ============================================================================

  function parseExamLocalDateTime(dateStr, startTimeStr) {
    const dParts = String(dateStr || '').split('-').map(Number);
    const tParts = String(startTimeStr || '07:30').split(':').map(Number);
    const y = dParts[0] || 2026;
    const m = (dParts[1] || 1) - 1;
    const d = dParts[2] || 1;
    const hh = Number.isFinite(tParts[0]) ? tParts[0] : 7;
    const mm = Number.isFinite(tParts[1]) ? tParts[1] : 30;
    return {
      dateObj: new Date(y, m, d, hh, mm, 0, 0),
      dayUtcMs: Date.UTC(y, m, d)
    };
  }

  function enrichExam(rawExam, nowMs) {
    if (!rawExam) return null;
    const refMs = typeof nowMs === 'number' && Number.isFinite(nowMs)
      ? nowMs
      : (nowMs instanceof Date ? nowMs.getTime() : Date.now());

    const parsed = parseExamLocalDateTime(rawExam.date, rawExam.startTime);
    const startAtMs = parsed.dateObj.getTime();
    const endAtMs = startAtMs + (rawExam.duration || 90) * 60000;
    const diffMs = startAtMs - refMs;

    const isPast = refMs > endAtMs;
    const isOngoing = refMs >= startAtMs && refMs <= endAtMs;

    const posDiffSec = Math.max(0, Math.floor(diffMs / 1000));
    const fullDaysRemaining = Math.floor(posDiffSec / 86400);
    const hoursLeft = Math.floor((posDiffSec % 86400) / 3600);
    const minutesLeft = Math.floor((posDiffSec % 3600) / 60);

    const refDate = new Date(refMs);
    const isSameLocalDay =
      refDate.getFullYear() === parsed.dateObj.getFullYear() &&
      refDate.getMonth() === parsed.dateObj.getMonth() &&
      refDate.getDate() === parsed.dateObj.getDate();

    let daysLeft = 0;
    if (isPast) {
      const passedFullDays = Math.floor(Math.max(0, refMs - endAtMs) / 86400000);
      daysLeft = isSameLocalDay ? 0 : -Math.max(1, passedFullDays);
    } else if (!isOngoing) {
      daysLeft = fullDaysRemaining;
    }

    let urgency = 'calm';
    if (isPast) {
      urgency = 'past';
    } else if (daysLeft <= 7) {
      urgency = 'urgent';
    } else if (daysLeft <= 21) {
      urgency = 'warning';
    }

    let countdownText = '';
    if (isOngoing) {
      countdownText = '🔥 Đang diễn ra';
    } else if (isPast) {
      const passedDays = Math.abs(daysLeft);
      countdownText = passedDays === 0 ? 'Đã thi hôm nay' : 'Đã qua ' + passedDays + ' ngày';
    } else if (daysLeft === 0) {
      if (hoursLeft > 0) {
        countdownText = (isSameLocalDay ? 'Hôm nay • còn ' : 'Còn ') + hoursLeft + 'g ' + pad2(minutesLeft) + 'p';
      } else {
        countdownText = (isSameLocalDay ? 'Hôm nay • còn ' : 'Còn ') + Math.max(1, minutesLeft) + ' phút';
      }
    } else if (daysLeft === 1) {
      countdownText = hoursLeft > 0 ? 'Còn 1 ngày ' + hoursLeft + 'g' : 'Còn 1 ngày';
    } else {
      countdownText = 'Còn ' + daysLeft + ' ngày';
    }

    const clone = deepClone(rawExam);
    clone.subject = findSubjectForCourse(clone.subjectId || clone.code, clone.name);
    clone.typeMeta = EXAM_TYPES[clone.type] || EXAM_TYPES.CK;
    clone.startAtMs = startAtMs;
    clone.endAtMs = endAtMs;
    clone.diffMs = diffMs;
    clone.daysLeft = daysLeft;
    clone.hoursLeft = hoursLeft;
    clone.minutesLeft = minutesLeft;
    clone.isOngoing = isOngoing;
    clone.isPast = isPast;
    clone.urgency = urgency;
    clone.countdownText = countdownText;
    return clone;
  }

  function getExams() {
    const now = Date.now();
    return state.exams
      .map(function (e) { return enrichExam(e, now); })
      .sort(function (a, b) { return a.startAtMs - b.startAtMs; });
  }

  function getExamById(id) {
    if (!id) return null;
    const target = String(id).trim();
    const found = state.exams.find(function (e) { return e.id === target; });
    return found ? enrichExam(found, Date.now()) : null;
  }

  function saveExam(data) {
    if (!data || typeof data !== 'object') return null;
    const incomingId = data.id ? String(data.id).trim() : '';
    const idx = incomingId
      ? state.exams.findIndex(function (e) { return e.id === incomingId; })
      : -1;

    const merged = idx >= 0
      ? Object.assign({}, state.exams[idx], data, { id: incomingId })
      : Object.assign({}, data);

    if (!merged.subjectId) {
      const matchedSub = findSubjectForCourse(merged.code, merged.name);
      if (matchedSub) merged.subjectId = matchedSub.id;
    }

    const saved = normalizeExam(merged);
    if (idx >= 0) {
      state.exams[idx] = saved;
    } else {
      state.exams.push(saved);
    }

    persistState();
    const enriched = enrichExam(saved, Date.now());
    emit('exams:changed', { action: 'save', exam: enriched, id: saved.id });
    emit('state:changed', { domain: 'exams', action: 'save', id: saved.id });
    return enriched;
  }

  function deleteExam(id) {
    if (!id) return false;
    const target = String(id).trim();
    const idx = state.exams.findIndex(function (e) { return e.id === target; });
    if (idx < 0) return false;

    state.exams.splice(idx, 1);
    persistState();
    emit('exams:changed', { action: 'delete', id: target });
    emit('state:changed', { domain: 'exams', action: 'delete', id: target });
    return true;
  }

  function getSplitExams(nowMs) {
    const refMs = typeof nowMs === 'number' && Number.isFinite(nowMs)
      ? nowMs
      : (nowMs instanceof Date ? nowMs.getTime() : (typeof nowMs === 'string' && !Number.isNaN(Date.parse(nowMs)) ? Date.parse(nowMs) : Date.now()));

    const upcoming = [];
    const past = [];

    state.exams.forEach(function (rawExam) {
      const enriched = enrichExam(rawExam, refMs);
      if (enriched.isPast) {
        past.push(enriched);
      } else {
        upcoming.push(enriched);
      }
    });

    upcoming.sort(function (a, b) { return a.startAtMs - b.startAtMs; });
    past.sort(function (a, b) { return b.startAtMs - a.startAtMs; });

    return {
      upcoming: upcoming,
      past: past
    };
  }

  // ============================================================================
  // PREFERENCES & POMODORO MODULE
  // ============================================================================

  function getPreferences() {
    return deepClone(state.userProgress.preferences);
  }

  function setPreference(key, value) {
    if (!key || typeof key !== 'string') return getPreferences();
    const patch = {};
    patch[key] = value;
    return updatePreferences(patch);
  }

  function updatePreferences(patch) {
    if (!patch || typeof patch !== 'object') return getPreferences();
    const current = state.userProgress.preferences;
    const mergedRaw = Object.assign({}, current, patch);
    if (patch.focusDurations && typeof patch.focusDurations === 'object') {
      mergedRaw.focusDurations = Object.assign({}, current.focusDurations, patch.focusDurations);
    }
    state.userProgress.preferences = normalizePreferences(mergedRaw, current);

    persistState();
    const cloned = getPreferences();
    emit('preferences:changed', { preferences: cloned, patch: deepClone(patch) });
    emit('state:changed', { domain: 'preferences', action: 'update' });
    return cloned;
  }

  function getTodayKey(dateObj) {
    const d = dateObj instanceof Date
      ? dateObj
      : (dateObj !== undefined ? new Date(dateObj) : new Date());
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    return safe.getFullYear() + '-' + pad2(safe.getMonth() + 1) + '-' + pad2(safe.getDate());
  }

  function getPomodoroToday(dateObj) {
    const key = getTodayKey(dateObj);
    const entry = state.userProgress.pomodoroStats[key];
    return {
      date: key,
      sessions: entry ? entry.sessions : 0,
      focusMinutes: entry ? entry.focusMinutes : 0
    };
  }

  function getPomodoroHistory(days, refDateObj) {
    const count = Math.max(1, Math.min(365, Math.round(Number(days) || 7)));
    const baseDate = refDateObj instanceof Date
      ? new Date(refDateObj.getTime())
      : (refDateObj !== undefined ? new Date(refDateObj) : new Date());
    const safeBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
    const todayKey = getTodayKey(safeBase);
    const history = [];

    for (let offset = count - 1; offset >= 0; offset--) {
      const d = new Date(safeBase.getFullYear(), safeBase.getMonth(), safeBase.getDate() - offset);
      const key = getTodayKey(d);
      const isoDay = d.getDay() || 7;
      const vnDay = isoDay + 1;
      const stats = state.userProgress.pomodoroStats[key];

      history.push({
        date: key,
        shortLabel: pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1),
        dayLabel: DAY_LABELS[vnDay].shortLabel,
        sessions: stats ? stats.sessions : 0,
        focusMinutes: stats ? stats.focusMinutes : 0,
        isToday: key === todayKey
      });
    }

    return history;
  }

  function recordPomodoroSession(minutes, dateObj) {
    const mins = Math.max(1, Math.round(Number(minutes) || state.userProgress.preferences.focusDurations.focus || 25));
    const key = getTodayKey(dateObj);
    const current = state.userProgress.pomodoroStats[key] || { sessions: 0, focusMinutes: 0 };

    state.userProgress.pomodoroStats[key] = {
      sessions: current.sessions + 1,
      focusMinutes: current.focusMinutes + mins
    };

    persistState();
    const today = getPomodoroToday(dateObj);
    emit('pomodoro:changed', { dateKey: key, today: today, addedMinutes: mins });
    emit('state:changed', { domain: 'pomodoro', action: 'record', dateKey: key });
    return today;
  }

  // ============================================================================
  // VIAM LAB MODULE
  // ============================================================================

  function getViamLab() {
    return deepClone(state.viamLab || normalizeViamLab({}, {}));
  }

  function saveViamLabItem(input) {
    const item = input && typeof input === 'object' ? input : {};
    const title = String(item.title || '').trim();
    if (!title) return null;
    if (!state.viamLab || typeof state.viamLab !== 'object') {
      state.viamLab = normalizeViamLab({}, {});
    }
    if (!Array.isArray(state.viamLab.items)) {
      state.viamLab.items = [];
    }

    const nowIso = new Date().toISOString();
    const existingIdx = item.id
      ? state.viamLab.items.findIndex(function (it) { return it.id === item.id; })
      : -1;

    const existing = existingIdx >= 0 ? state.viamLab.items[existingIdx] : null;
    const normalized = normalizeViamLabItem({
      id: existing ? existing.id : (item.id || generateId('vlab')),
      title: title,
      url: item.url !== undefined ? item.url : (existing ? existing.url : ''),
      note: item.note !== undefined ? item.note : (existing ? existing.note : ''),
      kind: item.kind !== undefined ? item.kind : (existing ? existing.kind : 'task'),
      done: item.done !== undefined ? Boolean(item.done) : (existing ? existing.done : false),
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso
    });

    const action = existingIdx >= 0 ? 'update' : 'create';
    if (existingIdx >= 0) {
      state.viamLab.items[existingIdx] = normalized;
    } else {
      state.viamLab.items.unshift(normalized);
    }

    persistState();
    const cloned = deepClone(normalized);
    emit('viamlab:changed', { action: action, item: cloned });
    emit('state:changed', { domain: 'viamlab', action: action, id: cloned.id });
    return cloned;
  }

  function toggleViamLabItemDone(id) {
    if (!id || !state.viamLab || !Array.isArray(state.viamLab.items)) return null;
    const idx = state.viamLab.items.findIndex(function (it) { return it.id === id; });
    if (idx < 0) return null;
    state.viamLab.items[idx].done = !state.viamLab.items[idx].done;
    state.viamLab.items[idx].updatedAt = new Date().toISOString();
    persistState();
    const cloned = deepClone(state.viamLab.items[idx]);
    emit('viamlab:changed', { action: 'toggle', item: cloned });
    emit('state:changed', { domain: 'viamlab', action: 'toggle', id: id });
    return cloned;
  }

  function deleteViamLabItem(id) {
    if (!id || !state.viamLab || !Array.isArray(state.viamLab.items)) return false;
    const idx = state.viamLab.items.findIndex(function (it) { return it.id === id; });
    if (idx < 0) return false;
    state.viamLab.items.splice(idx, 1);
    persistState();
    emit('viamlab:changed', { action: 'delete', id: id });
    emit('state:changed', { domain: 'viamlab', action: 'delete', id: id });
    return true;
  }

  // ============================================================================
  // IMPORT / EXPORT / GITHUB PAGES SYNC MODULE
  // ============================================================================

  function triggerBrowserDownload(filename, content, mimeType) {
    try {
      if (
        typeof document === 'undefined' ||
        typeof Blob === 'undefined' ||
        typeof URL === 'undefined' ||
        typeof URL.createObjectURL !== 'function'
      ) {
        return false;
      }
      const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(function () {
        URL.revokeObjectURL(blobUrl);
      }, 1500);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function buildExportPayload() {
    return {
      app: 'Study Hub',
      version: 2,
      exportedAt: new Date().toISOString(),
      semesters: deepClone(state.semesters),
      subjects: deepClone(state.subjects),
      resources: deepClone(state.resources),
      timetable: deepClone(state.timetable),
      exams: deepClone(state.exams),
      viamLab: deepClone(state.viamLab),
      userProgress: deepClone(state.userProgress)
    };
  }

  function exportJSON() {
    const payload = buildExportPayload();
    const serialized = JSON.stringify(payload, null, 2);
    const filename = 'study-hub-backup-' + getTodayKey(new Date()) + '.json';
    triggerBrowserDownload(filename, serialized, 'application/json;charset=utf-8');
    return serialized;
  }

  function importJSON(rawText) {
    let parsed = null;
    if (typeof rawText === 'string') {
      const trimmed = rawText.trim();
      if (!trimmed) {
        return { ok: false, message: 'Nội dung tệp JSON trống.' };
      }
      try {
        parsed = JSON.parse(trimmed);
      } catch (_err) {
        return { ok: false, message: 'Tệp không đúng cú pháp JSON hợp lệ.' };
      }
    } else if (rawText && typeof rawText === 'object' && !Array.isArray(rawText)) {
      parsed = rawText;
    } else {
      return { ok: false, message: 'Dữ liệu đầu vào không hợp lệ.' };
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, message: 'Cấu trúc JSON phải là một đối tượng dữ liệu.' };
    }

    const candidate = (parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data))
      ? parsed.data
      : parsed;

    const hasKnownDomainKey =
      Array.isArray(candidate.subjects) ||
      Array.isArray(candidate.resources) ||
      Array.isArray(candidate.timetable) ||
      Array.isArray(candidate.exams) ||
      Boolean(candidate.viamLab && typeof candidate.viamLab === 'object') ||
      Boolean(candidate.userProgress && typeof candidate.userProgress === 'object');

    if (!hasKnownDomainKey) {
      return {
        ok: false,
        message: 'Tệp JSON không chứa dữ liệu hợp lệ của Study Hub (subjects, resources, timetable, exams, userProgress).'
      };
    }

    state = buildNormalizedState(candidate, state);
    persistState();

    const summaryMsg =
      'Đã nhập dữ liệu thành công: ' +
      state.subjects.length + ' môn học, ' +
      state.resources.length + ' tài liệu, ' +
      state.timetable.length + ' ca học, ' +
      state.exams.length + ' lịch thi.';

    emit('data:imported', { counts: getResourceCounts() });
    emit('state:changed', { domain: 'import', action: 'replace' });
    return {
      ok: true,
      message: summaryMsg
    };
  }

  function buildStudyDataJS() {
    const snapshot = {
      semesters: deepClone(state.semesters),
      subjects: deepClone(state.subjects),
      resources: deepClone(state.resources),
      timetable: deepClone(state.timetable),
      exams: deepClone(state.exams),
      viamLab: deepClone(state.viamLab),
      userProgress: deepClone(state.userProgress)
    };
    const jsonBody = JSON.stringify(snapshot, null, 2);
    return [
      '/**',
      ' * Study Hub — Dữ liệu Học tập & Tiến độ Cá nhân',
      ' * Xuất lúc: ' + new Date().toISOString(),
      ' * Hướng dẫn đồng bộ GitHub Pages: Chép đè file này vào data/study-data.js rồi git commit & push.',
      ' */',
      "if (typeof window === 'undefined') { globalThis.window = globalThis; }",
      '',
      'window.DEFAULT_STUDY_DATA = ' + jsonBody + ';',
      ''
    ].join('\n');
  }

  function exportStudyDataJS() {
    const jsContent = buildStudyDataJS();
    triggerBrowserDownload('study-data.js', jsContent, 'application/javascript;charset=utf-8');
    return jsContent;
  }

  function getUserProgress() {
    return deepClone(state.userProgress);
  }

  function resetToDefault() {
    const defaultData = (global.DEFAULT_STUDY_DATA && typeof global.DEFAULT_STUDY_DATA === 'object')
      ? deepClone(global.DEFAULT_STUDY_DATA)
      : { subjects: [], resources: [], timetable: [], exams: [], userProgress: {} };
    state = buildNormalizedState(defaultData, defaultData);
    persistState();
    emit('state:changed', { domain: 'system', action: 'reset' });
    return { ok: true, message: 'Đã khôi phục dữ liệu mặc định từ study-data.js.' };
  }

  // ============================================================================
  // BOOTSTRAP & EXPORT PUBLIC INTERFACE
  // ============================================================================

  initializeStore();

  const StudyStore = Object.freeze({
    STORAGE_KEY: STORAGE_KEY,
    RESOURCE_TYPES: RESOURCE_TYPES,
    STATUS_META: STATUS_META,
    EXAM_TYPES: EXAM_TYPES,
    DAY_LABELS: DAY_LABELS,
    isStorageAvailable: isStorageAvailable,

    // Event Bus
    on: on,
    off: off,
    emit: emit,

    // Semesters
    getSemesters: getSemesters,
    getSemesterById: getSemesterById,
    setSemesterWeek1Monday: setSemesterWeek1Monday,

    // Subjects
    getSubjects: getSubjects,
    getSubjectById: getSubjectById,
    findSubjectForCourse: findSubjectForCourse,
    saveSubject: saveSubject,
    deleteSubject: deleteSubject,

    // Resources & Progress
    getResources: getResources,
    getResourceById: getResourceById,
    saveResource: saveResource,
    deleteResource: deleteResource,
    getResourceCounts: getResourceCounts,
    cycleResourceStatus: cycleResourceStatus,
    setResourceStatus: setResourceStatus,
    togglePin: togglePin,
    markOpened: markOpened,
    toggleChecklistItem: toggleChecklistItem,
    addChecklistItem: addChecklistItem,
    removeChecklistItem: removeChecklistItem,

    // Timetable & ISO/Academic Week
    getTimetable: getTimetable,
    getTimetableSlotById: getTimetableSlotById,
    saveTimetableSlot: saveTimetableSlot,
    deleteTimetableSlot: deleteTimetableSlot,
    getIsoWeekInfo: getIsoWeekInfo,
    getWeekDates: getWeekDates,
    getAcademicWeekDates: getAcademicWeekDates,
    isSlotActiveOnDate: isSlotActiveOnDate,
    getSlotsForDate: getSlotsForDate,
    parseWeeksInput: parseWeeksInput,
    formatWeeksDisplay: formatWeeksDisplay,

    // Exams
    getExams: getExams,
    getExamById: getExamById,
    saveExam: saveExam,
    deleteExam: deleteExam,
    getSplitExams: getSplitExams,

    // VIAM LAB
    getViamLab: getViamLab,
    saveViamLabItem: saveViamLabItem,
    toggleViamLabItemDone: toggleViamLabItemDone,
    deleteViamLabItem: deleteViamLabItem,

    // Preferences & Pomodoro
    getPreferences: getPreferences,
    setPreference: setPreference,
    updatePreferences: updatePreferences,
    getTodayKey: getTodayKey,
    getPomodoroToday: getPomodoroToday,
    getPomodoroHistory: getPomodoroHistory,
    recordPomodoroSession: recordPomodoroSession,

    // URL Utilities
    detectResourceType: detectResourceType,
    getPreviewUrl: getPreviewUrl,

    // Import / Export / Sync
    buildExportPayload: buildExportPayload,
    exportJSON: exportJSON,
    importJSON: importJSON,
    buildStudyDataJS: buildStudyDataJS,
    exportStudyDataJS: exportStudyDataJS,
    getUserProgress: getUserProgress,
    resetToDefault: resetToDefault
  });

  global.StudyStore = StudyStore;
})(typeof window !== 'undefined' ? window : globalThis);

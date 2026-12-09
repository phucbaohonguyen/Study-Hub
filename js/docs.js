/**
 * Study Hub — Document Repository, Subjects, Quick Paste & Preview Module (window.StudyDocs)
 * Quản lý danh mục môn học, dán link thông minh nhận diện 8 định dạng học liệu,
 * xem nhanh nhúng (Google Docs/Sheets/Slides/Drive File/PDF/YouTube) kèm fallback an toàn,
 * checklist mục tiêu trên từng thẻ tài liệu và lọc đa chiều thời gian thực.
 */
(function (global) {
  'use strict';

  var initialized = false;

  var filterState = {
    navFilter: 'all',
    type: 'all',
    status: 'all',
    query: ''
  };

  var viewMode = 'grid';
  var resTypeManuallyLocked = false;
  var draftChecklist = [];

  // ============================================================================
  // SAFE FALLBACK HELPERS
  // ============================================================================

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(val) {
    if (global.StudyApp && typeof global.StudyApp.escapeHtml === 'function') {
      return global.StudyApp.escapeHtml(val);
    }
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    if (global.StudyApp && typeof global.StudyApp.sanitizeUrl === 'function') {
      return global.StudyApp.sanitizeUrl(url);
    }
    if (!url || typeof url !== 'string') return '';
    try {
      var parsed = new URL(url.trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
    } catch (_err) {
      return '';
    }
  }

  function normalizeUrlInput(raw) {
    if (global.StudyApp && typeof global.StudyApp.normalizeHttpUrlInput === 'function') {
      return global.StudyApp.normalizeHttpUrlInput(raw);
    }
    return sanitizeUrl(raw);
  }

  function sanitizeColor(color) {
    if (global.StudyApp && typeof global.StudyApp.sanitizeColor === 'function') {
      return global.StudyApp.sanitizeColor(color);
    }
    return /^#[0-9a-fA-F]{3,8}$/.test(String(color || '').trim()) ? String(color).trim() : '#4f46e5';
  }

  function notify(msg, type, duration) {
    if (global.StudyApp && typeof global.StudyApp.showToast === 'function') {
      global.StudyApp.showToast(msg, type, duration);
    }
  }

  // ============================================================================
  // 1. SUBJECT SELECTS SYNC & SIDEBAR RENDERING
  // ============================================================================

  function formatSubjectOptionText(sub) {
    var icon = sub.icon ? sub.icon + ' ' : '';
    var code = sub.code ? sub.code + ' — ' : '';
    return icon + code + sub.name;
  }

  function populateSelectWithSubjects(selectEl, defaultLabel, subjects) {
    if (!selectEl) return;
    var previousValue = selectEl.value;
    var groups = { HK262: [], HK261: [], OTHER: [] };
    for (var i = 0; i < subjects.length; i++) {
      var s = subjects[i];
      if (s.semester === 'HK262') groups.HK262.push(s);
      else if (s.semester === 'HK261') groups.HK261.push(s);
      else groups.OTHER.push(s);
    }

    var renderGroup = function (label, items) {
      if (!items.length) return '';
      var out = '<optgroup label="' + escapeHtml(label) + '">';
      for (var j = 0; j < items.length; j++) {
        out +=
          '<option value="' +
          escapeHtml(items[j].id) +
          '">' +
          escapeHtml(formatSubjectOptionText(items[j])) +
          '</option>';
      }
      out += '</optgroup>';
      return out;
    };

    var html = '<option value="">' + escapeHtml(defaultLabel) + '</option>';
    html += renderGroup('HK262 — Học kỳ 2 (26-27)', groups.HK262);
    html += renderGroup('HK261 — Học kỳ 1 (26-27)', groups.HK261);
    html += renderGroup('Khóa học & Kỹ năng', groups.OTHER);
    selectEl.innerHTML = html;

    if (
      previousValue &&
      subjects.some(function (item) { return item.id === previousValue; })
    ) {
      selectEl.value = previousValue;
    }
  }

  function syncAllSubjectSelects() {
    if (!global.StudyStore) return;
    var subjects = global.StudyStore.getSubjects();

    populateSelectWithSubjects(byId('quickAddSubjectSelect'), '-- Chọn môn học --', subjects);
    populateSelectWithSubjects(byId('resFormSubject'), '-- Chưa phân môn --', subjects);
    populateSelectWithSubjects(byId('slotFormSubject'), '-- Chọn môn để tự điền mã & tên --', subjects);
    populateSelectWithSubjects(byId('examFormSubject'), '-- Chọn môn để tự điền --', subjects);
    populateSelectWithSubjects(byId('focusSubjectSelect'), '🎯 Chọn môn đang ôn tập (tuỳ chọn)', subjects);

    var mobileSelect = byId('docsSubjectSelect');
    if (mobileSelect) {
      var counts = global.StudyStore.getResourceCounts();
      var baseHtml =
        '<option value="all">📚 Tất cả tài liệu (' + counts.all + ')</option>' +
        '<option value="pinned">⭐ Đã ghim quan trọng (' + counts.pinned + ')</option>' +
        '<option value="recent">🕒 Mở gần đây (' + counts.recent + ')</option>';

      var renderMobileGroup = function (label, items) {
        if (!items.length) return '';
        var out = '<optgroup label="' + escapeHtml(label) + '">';
        for (var j = 0; j < items.length; j++) {
          var sub = items[j];
          var subCount = counts.bySubject[sub.id] || 0;
          out +=
            '<option value="' +
            escapeHtml(sub.id) +
            '">' +
            escapeHtml(formatSubjectOptionText(sub) + ' (' + subCount + ')') +
            '</option>';
        }
        out += '</optgroup>';
        return out;
      };

      baseHtml += renderMobileGroup('HK262 — Học kỳ 2 (26-27)', subjects.filter(function (s) { return s.semester === 'HK262'; }));
      baseHtml += renderMobileGroup('HK261 — Học kỳ 1 (26-27)', subjects.filter(function (s) { return s.semester === 'HK261'; }));
      baseHtml += renderMobileGroup('Khóa học & Kỹ năng', subjects.filter(function (s) { return s.semester !== 'HK262' && s.semester !== 'HK261'; }));

      mobileSelect.innerHTML = baseHtml;
      var validNav =
        filterState.navFilter === 'all' ||
        filterState.navFilter === 'pinned' ||
        filterState.navFilter === 'recent' ||
        subjects.some(function (s) { return s.id === filterState.navFilter; });

      if (!validNav) {
        filterState.navFilter = 'all';
      }
      mobileSelect.value = filterState.navFilter;
    }
  }

  function renderSidebarNavigation() {
    if (!global.StudyStore) return;
    var subjects = global.StudyStore.getSubjects();
    var counts = global.StudyStore.getResourceCounts();

    if (
      filterState.navFilter !== 'all' &&
      filterState.navFilter !== 'pinned' &&
      filterState.navFilter !== 'recent' &&
      !subjects.some(function (s) { return s.id === filterState.navFilter; })
    ) {
      filterState.navFilter = 'all';
    }

    var countAll = byId('countNavAll');
    var countPinned = byId('countNavPinned');
    var countRecent = byId('countNavRecent');

    if (countAll) countAll.textContent = String(counts.all);
    if (countPinned) countPinned.textContent = String(counts.pinned);
    if (countRecent) countRecent.textContent = String(counts.recent);

    var quickBtns = [
      { el: byId('navFilterAll'), key: 'all' },
      { el: byId('navFilterPinned'), key: 'pinned' },
      { el: byId('navFilterRecent'), key: 'recent' }
    ];
    for (var q = 0; q < quickBtns.length; q++) {
      if (quickBtns[q].el) {
        quickBtns[q].el.classList.toggle('is-active', filterState.navFilter === quickBtns[q].key);
      }
    }

    var listContainer = byId('sidebarSubjectList');
    if (listContainer) {
      if (subjects.length === 0) {
        listContainer.innerHTML =
          '<div style="padding:8px;font-size:var(--text-xs);color:var(--text-muted);text-align:center;">Chưa có môn học nào. Nhấn "＋ Thêm" để tạo mới.</div>';
      } else {
        var buildSubjectRow = function (sub) {
          var isActive = filterState.navFilter === sub.id;
          var safeColor = sanitizeColor(sub.color);
          var subCount = counts.bySubject[sub.id] || 0;
          var fullLabel = (sub.code ? sub.code + ' — ' : '') + sub.name;

          return (
            '<div class="sidebar-subject-row' +
            (isActive ? ' is-active' : '') +
            '" role="listitem" style="--subject-color: ' +
            safeColor +
            ';">' +
            '<button type="button" class="sidebar-subject-btn" data-subject-id="' +
            escapeHtml(sub.id) +
            '" title="' +
            escapeHtml(fullLabel) +
            '">' +
            '<span class="subject-dot" style="--subject-color: ' +
            safeColor +
            ';" aria-hidden="true"></span>' +
            '<span class="subject-emoji" aria-hidden="true">' +
            escapeHtml(sub.icon || '📚') +
            '</span>' +
            '<span class="subject-meta">' +
            (sub.code
              ? '<span class="subject-meta-code">' + escapeHtml(sub.code) + '</span>'
              : '') +
            '<span class="subject-meta-name">' +
            escapeHtml(sub.name) +
            '</span>' +
            '</span>' +
            '<span class="sidebar-count">' +
            subCount +
            '</span>' +
            '</button>' +
            '<button type="button" class="subject-edit-btn" data-edit-subject="' +
            escapeHtml(sub.id) +
            '" aria-label="' +
            escapeHtml('Chỉnh sửa môn ' + sub.name) +
            '" title="Chỉnh sửa môn học">✏️</button>' +
            '</div>'
          );
        };

        var secHk262 = subjects.filter(function (s) { return s.semester === 'HK262'; });
        var secHk261 = subjects.filter(function (s) { return s.semester === 'HK261'; });
        var secOther = subjects.filter(function (s) { return s.semester !== 'HK262' && s.semester !== 'HK261'; });

        var renderSubSection = function (label, items) {
          if (!items.length) return '';
          var out =
            '<div class="sidebar-section-title" style="padding:8px 8px 3px;font-size:0.68rem;letter-spacing:0.04em;">' +
            escapeHtml(label) +
            '</div>';
          for (var j = 0; j < items.length; j++) {
            out += buildSubjectRow(items[j]);
          }
          return out;
        };

        var rowsHtml =
          renderSubSection('HK262 • Học kỳ 2 (26-27)', secHk262) +
          renderSubSection('HK261 • Học kỳ 1 (26-27)', secHk261) +
          renderSubSection('Tự học & Kỹ năng', secOther);
        listContainer.innerHTML = rowsHtml;
      }
    }

    syncAllSubjectSelects();
  }

  // ============================================================================
  // 2. HEADER, FILTER CONTROLS & RESOURCE CARDS RENDERING
  // ============================================================================

  function applyViewModeUI(mode) {
    viewMode = mode === 'list' ? 'list' : 'grid';
    var container = byId('resourcesContainer');
    var btnGrid = byId('btnViewGrid');
    var btnList = byId('btnViewList');

    if (container) {
      container.classList.toggle('view-grid', viewMode === 'grid');
      container.classList.toggle('view-list', viewMode === 'list');
    }
    if (btnGrid) btnGrid.classList.toggle('is-active', viewMode === 'grid');
    if (btnList) btnList.classList.toggle('is-active', viewMode === 'list');
  }

  function updateDocsHeaderAndFilterUI() {
    if (!global.StudyStore) return;

    var headingEl = byId('docsHeading');
    var subheadingEl = byId('docsSubheading');

    if (headingEl && subheadingEl) {
      if (filterState.navFilter === 'all') {
        headingEl.textContent = 'Tất cả tài liệu';
        subheadingEl.textContent =
          'Quản lý tập trung link Drive, PDF, bài giảng, mã nguồn và checklist ôn tập từng môn';
      } else if (filterState.navFilter === 'pinned') {
        headingEl.textContent = '⭐ Tài liệu đã ghim quan trọng';
        subheadingEl.textContent = 'Các học liệu trọng tâm được ưu tiên hiển thị hàng đầu';
      } else if (filterState.navFilter === 'recent') {
        headingEl.textContent = '🕒 Tài liệu mở gần đây';
        subheadingEl.textContent = 'Lịch sử các học liệu bạn vừa xem nhanh hoặc mở sang tab mới';
      } else {
        var sub = global.StudyStore.getSubjectById(filterState.navFilter);
        if (sub) {
          headingEl.textContent =
            (sub.icon ? sub.icon + ' ' : '') + (sub.code ? sub.code + ' — ' : '') + sub.name;
          subheadingEl.textContent = 'Danh sách học liệu và tiến độ checklist thuộc môn ' + sub.name;
        }
      }
    }

    var typeGroup = byId('docsTypeFilterGroup');
    if (typeGroup) {
      var chips = typeGroup.querySelectorAll('[data-type-filter]');
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.toggle(
          'is-active',
          chips[i].getAttribute('data-type-filter') === filterState.type
        );
      }
    }

    var statusGroup = byId('docsStatusFilterGroup');
    if (statusGroup) {
      var statusBtns = statusGroup.querySelectorAll('[data-status-filter]');
      for (var j = 0; j < statusBtns.length; j++) {
        statusBtns[j].classList.toggle(
          'is-active',
          statusBtns[j].getAttribute('data-status-filter') === filterState.status
        );
      }
    }

    var mobileSelect = byId('docsSubjectSelect');
    if (mobileSelect && mobileSelect.value !== filterState.navFilter) {
      mobileSelect.value = filterState.navFilter;
    }

    var hasActiveFilter =
      filterState.navFilter !== 'all' ||
      filterState.type !== 'all' ||
      filterState.status !== 'all' ||
      Boolean(filterState.query && filterState.query.trim());

    var resetBtn = byId('btnResetDocsFilters');
    if (resetBtn) {
      resetBtn.classList.toggle('is-hidden', !hasActiveFilter);
    }
  }

  function buildResourceCardHtml(res) {
    var safeHref = sanitizeUrl(res.url) || '#';
    var typeMeta = res.typeMeta || { badgeClass: 'type-web', icon: '🌐', shortLabel: 'Web', label: 'Trang Web' };
    var statusMeta = res.statusMeta || { badgeClass: 'status-todo', icon: '○', label: 'Chưa học' };

    var tagsHtml = '';
    if (Array.isArray(res.tags) && res.tags.length > 0) {
      tagsHtml = '<div class="resource-tags">';
      for (var t = 0; t < res.tags.length; t++) {
        tagsHtml += '<span class="tag-chip">#' + escapeHtml(res.tags[t]) + '</span>';
      }
      tagsHtml += '</div>';
    }

    var checklistHtml = '';
    if (Array.isArray(res.checklist) && res.checklist.length > 0) {
      var stats = res.checklistStats || { done: 0, total: res.checklist.length, percent: 0 };
      checklistHtml =
        '<div class="resource-checklist">' +
        '<div class="checklist-header">' +
        '<span>✅ Checklist ôn tập</span>' +
        '<span class="mono">' +
        stats.done +
        '/' +
        stats.total +
        ' (' +
        stats.percent +
        '%)</span>' +
        '</div>' +
        '<div class="checklist-progress">' +
        '<div class="checklist-progress-bar' +
        (stats.percent === 100 ? ' is-complete' : '') +
        '" style="width: ' +
        stats.percent +
        '%"></div>' +
        '</div>' +
        '<ul class="checklist-items">';

      for (var c = 0; c < res.checklist.length; c++) {
        var chk = res.checklist[c];
        checklistHtml +=
          '<li class="checklist-item' +
          (chk.done ? ' is-done' : '') +
          '">' +
          '<label class="checklist-label">' +
          '<input type="checkbox" class="checklist-checkbox" data-res-action="toggle-check" data-res-id="' +
          escapeHtml(res.id) +
          '" data-check-id="' +
          escapeHtml(chk.id) +
          '"' +
          (chk.done ? ' checked' : '') +
          '>' +
          '<span class="checklist-text">' +
          escapeHtml(chk.text) +
          '</span>' +
          '</label>' +
          '</li>';
      }

      checklistHtml += '</ul></div>';
    }

    var subjectPillHtml = '';
    if (res.subject) {
      var subColor = sanitizeColor(res.subject.color);
      var subText = (res.subject.icon ? res.subject.icon + ' ' : '') +
        (res.subject.code ? res.subject.code + ' • ' + res.subject.name : res.subject.name);
      subjectPillHtml =
        '<span class="subject-pill" style="--subject-color: ' +
        subColor +
        ';">' +
        '<span class="subject-dot" style="--subject-color: ' +
        subColor +
        ';" aria-hidden="true"></span>' +
        '<span class="subject-pill-text">' +
        escapeHtml(subText) +
        '</span>' +
        '</span>';
    } else {
      subjectPillHtml =
        '<span class="subject-pill"><span class="subject-pill-text">📂 Chưa phân môn</span></span>';
    }

    return (
      '<article class="resource-card' +
      (res.pinned ? ' is-pinned' : '') +
      '" data-resource-id="' +
      escapeHtml(res.id) +
      '">' +
      '<div class="resource-card-header">' +
      '<div class="resource-header-badges">' +
      '<span class="badge ' +
      escapeHtml(typeMeta.badgeClass) +
      '">' +
      escapeHtml(typeMeta.icon) +
      ' ' +
      escapeHtml(typeMeta.label) +
      '</span>' +
      (res.pinned ? '<span class="pin-indicator">⭐ Đã ghim</span>' : '') +
      '</div>' +
      '<div class="resource-actions">' +
      '<button type="button" class="card-action-btn" data-res-action="preview" data-res-id="' +
      escapeHtml(res.id) +
      '" title="' +
      escapeHtml(res.canEmbed ? 'Xem nhanh ngay trong ứng dụng' : 'Xem thông tin & mở tab mới') +
      '" aria-label="Xem nhanh tài liệu">👁️</button>' +
      '<button type="button" class="card-action-btn' +
      (res.pinned ? ' is-pinned' : '') +
      '" data-res-action="pin" data-res-id="' +
      escapeHtml(res.id) +
      '" title="' +
      (res.pinned ? 'Bỏ ghim tài liệu' : 'Ghim lên đầu danh sách') +
      '" aria-label="Ghim tài liệu">⭐</button>' +
      '<button type="button" class="card-action-btn" data-res-action="edit" data-res-id="' +
      escapeHtml(res.id) +
      '" title="Chỉnh sửa tài liệu & checklist" aria-label="Chỉnh sửa tài liệu">✏️</button>' +
      '<button type="button" class="card-action-btn delete-btn" data-res-action="delete" data-res-id="' +
      escapeHtml(res.id) +
      '" title="Xóa tài liệu" aria-label="Xóa tài liệu">🗑️</button>' +
      '</div>' +
      '</div>' +
      '<h2 class="resource-title">' +
      '<a href="' +
      escapeHtml(safeHref) +
      '" target="_blank" rel="noopener noreferrer" class="resource-title-link" data-res-action="open-link" data-res-id="' +
      escapeHtml(res.id) +
      '">' +
      escapeHtml(res.title) +
      '<span class="external-arrow" aria-hidden="true">↗</span>' +
      '</a>' +
      '</h2>' +
      (res.note ? '<p class="resource-note">' + escapeHtml(res.note) + '</p>' : '') +
      tagsHtml +
      checklistHtml +
      '<div class="resource-card-footer">' +
      subjectPillHtml +
      '<button type="button" class="status-cycle-btn ' +
      escapeHtml(statusMeta.badgeClass) +
      '" data-res-action="cycle-status" data-res-id="' +
      escapeHtml(res.id) +
      '" title="Đổi trạng thái học: Chưa học → Đang học → Đã xong">' +
      '<span aria-hidden="true">' +
      escapeHtml(statusMeta.icon) +
      '</span>' +
      '<span>' +
      escapeHtml(statusMeta.label) +
      '</span>' +
      '</button>' +
      '</div>' +
      '</article>'
    );
  }

  function renderResources() {
    if (!global.StudyStore) return;

    updateDocsHeaderAndFilterUI();

    var container = byId('resourcesContainer');
    var emptyState = byId('docsEmptyState');
    var emptyMsg = byId('docsEmptyMessage');
    if (!container) return;

    var list = global.StudyStore.getResources({
      navFilter: filterState.navFilter,
      type: filterState.type,
      status: filterState.status,
      query: filterState.query
    });

    if (list.length === 0) {
      container.innerHTML = '';
      container.classList.add('is-hidden');
      if (emptyState) emptyState.classList.remove('is-hidden');
      if (emptyMsg) {
        if (filterState.query && filterState.query.trim()) {
          emptyMsg.textContent =
            'Không tìm thấy học liệu nào khớp từ khóa "' +
            filterState.query.trim() +
            '". Hãy thử từ khóa khác hoặc đặt lại bộ lọc.';
        } else if (filterState.navFilter === 'recent') {
          emptyMsg.textContent =
            'Bạn chưa mở hoặc xem nhanh tài liệu nào gần đây. Bấm vào tiêu đề hoặc nút 👁️ trên thẻ để lưu lịch sử mở gần đây.';
        } else if (filterState.navFilter === 'pinned') {
          emptyMsg.textContent =
            'Chưa có tài liệu nào được ghim quan trọng. Nhấn biểu tượng ⭐ trên thẻ học liệu để ghim lên đầu.';
        } else {
          emptyMsg.textContent =
            'Thử thay đổi bộ lọc hoặc dán nhanh một đường dẫn tài liệu mới ở thanh phía trên.';
        }
      }
      return;
    }

    if (emptyState) emptyState.classList.add('is-hidden');
    container.classList.remove('is-hidden');

    var html = '';
    for (var i = 0; i < list.length; i++) {
      html += buildResourceCardHtml(list[i]);
    }
    container.innerHTML = html;
  }

  // ============================================================================
  // 3. SMART QUICK ADD & DETECTED BADGE
  // ============================================================================

  function updateDetectedBadge(badgeEl, rawUrl) {
    if (!badgeEl || !global.StudyStore) return null;
    var trimmed = String(rawUrl || '').trim();
    if (!trimmed) {
      badgeEl.classList.add('is-hidden');
      return null;
    }
    var candidate = normalizeUrlInput(trimmed) || trimmed;
    var detected = global.StudyStore.detectResourceType(candidate);
    var typeMeta = global.StudyStore.RESOURCE_TYPES[detected.type] || global.StudyStore.RESOURCE_TYPES.web;

    badgeEl.className = 'badge ' + typeMeta.badgeClass;
    badgeEl.textContent = detected.icon + ' ' + detected.label;
    badgeEl.classList.remove('is-hidden');
    return detected;
  }

  function buildSuggestedTitle(safeUrl, detected, subjectId) {
    var subject = subjectId && global.StudyStore ? global.StudyStore.getSubjectById(subjectId) : null;
    var subPrefix = subject ? (subject.code || subject.name) : '';

    try {
      var u = new URL(safeUrl);
      if (detected.type === 'github') {
        var ghParts = u.pathname.split('/').filter(Boolean);
        if (ghParts.length >= 2) {
          return 'GitHub: ' + ghParts[0] + '/' + ghParts[1] + (subPrefix ? ' (' + subPrefix + ')' : '');
        }
      }
      if (detected.type === 'pdf') {
        var lastSeg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
        if (/\.pdf$/i.test(lastSeg)) {
          var cleanPdf = lastSeg.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
          if (cleanPdf.length >= 3) {
            return cleanPdf + (subPrefix ? ' — ' + subPrefix : '');
          }
        }
      }
      var host = u.hostname.replace(/^www\./i, '');
      if (subPrefix) {
        return detected.label + ' — ' + subPrefix;
      }
      return detected.label + ' (' + host + ')';
    } catch (_err) {
      return (detected ? detected.label : 'Tài liệu học tập') + (subPrefix ? ' — ' + subPrefix : '');
    }
  }

  // ============================================================================
  // 4. PREVIEW MODAL (#previewModal)
  // ============================================================================

  function openPreviewModal(resId, triggerEl) {
    if (!global.StudyStore || !global.StudyApp) return;
    var res = global.StudyStore.getResourceById(resId);
    if (!res) return;

    global.StudyStore.markOpened(res.id);

    var badgeEl = byId('previewModalBadge');
    var titleEl = byId('previewModalTitle');
    var extLink = byId('previewExternalLink');
    var frameWrap = byId('previewFrameWrap');
    var iframe = byId('previewIframe');
    var fallbackBox = byId('previewFallbackBox');
    var fallbackUrl = byId('previewFallbackUrl');
    var fallbackBtn = byId('previewFallbackOpenBtn');

    var safeExternal = sanitizeUrl(res.url) || '#';
    var safePreview = res.canEmbed ? sanitizeUrl(res.previewUrl) : '';
    var typeMeta = res.typeMeta || { badgeClass: 'type-web', icon: '🌐', shortLabel: 'Web' };

    if (badgeEl) {
      badgeEl.className = 'badge ' + typeMeta.badgeClass;
      badgeEl.textContent = typeMeta.icon + ' ' + typeMeta.shortLabel;
    }
    if (titleEl) {
      titleEl.textContent = res.title;
    }
    if (extLink) {
      extLink.href = safeExternal;
    }
    if (fallbackBtn) {
      fallbackBtn.href = safeExternal;
    }
    if (fallbackUrl) {
      fallbackUrl.textContent = safeExternal !== '#' ? safeExternal : '--';
    }

    if (safePreview && iframe && frameWrap && fallbackBox) {
      frameWrap.classList.remove('is-hidden');
      fallbackBox.classList.add('is-hidden');
      iframe.src = safePreview;
    } else {
      if (iframe) iframe.src = 'about:blank';
      if (frameWrap) frameWrap.classList.add('is-hidden');
      if (fallbackBox) fallbackBox.classList.remove('is-hidden');
    }

    global.StudyApp.openModal('previewModal', triggerEl);
  }

  // ============================================================================
  // 5. RESOURCE MODAL (#resourceModal) & DRAFT CHECKLIST
  // ============================================================================

  function renderDraftChecklist() {
    var listEl = byId('resChecklistDraftList');
    if (!listEl) return;

    if (draftChecklist.length === 0) {
      listEl.innerHTML =
        '<li style="font-size:var(--text-xs);color:var(--text-muted);padding:4px 2px;">Chưa có đầu việc nào. Nhập mục tiêu ôn tập ở trên rồi nhấn "＋ Thêm".</li>';
      return;
    }

    var html = '';
    for (var i = 0; i < draftChecklist.length; i++) {
      var item = draftChecklist[i];
      html +=
        '<li class="checklist-draft-item" data-draft-idx="' +
        i +
        '">' +
        '<input type="checkbox" class="checklist-checkbox" data-draft-toggle="' +
        i +
        '" title="Đánh dấu hoàn thành"' +
        (item.done ? ' checked' : '') +
        '>' +
        '<input type="text" class="form-input" data-draft-edit="' +
        i +
        '" value="' +
        escapeHtml(item.text) +
        '" aria-label="Nội dung mục checklist" style="min-height:34px;padding:4px 8px;font-size:var(--text-sm);flex:1 1 auto;">' +
        '<button type="button" class="card-action-btn delete-btn" data-draft-remove="' +
        i +
        '" aria-label="Xóa mục này" title="Xóa mục này">✕</button>' +
        '</li>';
    }
    listEl.innerHTML = html;
  }

  function addDraftChecklistFromInput() {
    var input = byId('resChecklistInput');
    if (!input) return;
    var text = String(input.value || '').trim();
    if (!text) return;

    draftChecklist.push({
      id: '',
      text: text,
      done: false
    });
    input.value = '';
    renderDraftChecklist();
    input.focus();
  }

  function openResourceModal(options) {
    if (!global.StudyStore || !global.StudyApp) return;
    var opts = options && typeof options === 'object' ? options : {};
    var editingRes = opts.resourceId ? global.StudyStore.getResourceById(opts.resourceId) : null;

    syncAllSubjectSelects();

    var titleEl = byId('resourceModalTitle');
    var idInput = byId('resFormId');
    var urlInput = byId('resFormUrl');
    var detectedBadge = byId('resFormDetectedBadge');
    var resTitleInput = byId('resFormTitle');
    var subjectSelect = byId('resFormSubject');
    var typeSelect = byId('resFormType');
    var statusSelect = byId('resFormStatus');
    var pinnedCheck = byId('resFormPinned');
    var tagsInput = byId('resFormTags');
    var noteInput = byId('resFormNote');
    var chkInput = byId('resChecklistInput');
    var deleteBtn = byId('btnDeleteResourceModal');

    if (chkInput) chkInput.value = '';

    if (editingRes) {
      resTypeManuallyLocked = true;
      if (titleEl) titleEl.textContent = 'Chỉnh sửa học liệu';
      if (idInput) idInput.value = editingRes.id;
      if (urlInput) urlInput.value = editingRes.url;
      if (resTitleInput) resTitleInput.value = editingRes.title;
      if (subjectSelect) subjectSelect.value = editingRes.subjectId || '';
      if (typeSelect) typeSelect.value = editingRes.type || 'web';
      if (statusSelect) statusSelect.value = editingRes.status || 'todo';
      if (pinnedCheck) pinnedCheck.checked = Boolean(editingRes.pinned);
      if (tagsInput) tagsInput.value = (editingRes.tags || []).join(', ');
      if (noteInput) noteInput.value = editingRes.note || '';
      if (deleteBtn) deleteBtn.classList.remove('is-hidden');

      updateDetectedBadge(detectedBadge, editingRes.url);
      draftChecklist = (editingRes.checklist || []).map(function (c) {
        return {
          id: c.id,
          text: c.text,
          done: Boolean(c.done)
        };
      });
    } else {
      resTypeManuallyLocked = false;
      if (titleEl) titleEl.textContent = 'Thêm tài liệu học tập';
      if (idInput) idInput.value = '';

      var prefillUrl = String(opts.url || '').trim();
      var defaultSubjectId = opts.subjectId || '';
      if (!defaultSubjectId && filterState.navFilter !== 'all' && filterState.navFilter !== 'pinned' && filterState.navFilter !== 'recent') {
        defaultSubjectId = filterState.navFilter;
      }

      if (urlInput) urlInput.value = prefillUrl;
      if (subjectSelect) subjectSelect.value = defaultSubjectId;
      if (statusSelect) statusSelect.value = 'todo';
      if (pinnedCheck) pinnedCheck.checked = filterState.navFilter === 'pinned';
      if (tagsInput) tagsInput.value = '';
      if (noteInput) noteInput.value = '';
      if (deleteBtn) deleteBtn.classList.add('is-hidden');

      var detected = updateDetectedBadge(detectedBadge, prefillUrl);
      if (typeSelect) {
        typeSelect.value = detected ? detected.type : 'folder';
      }
      if (resTitleInput) {
        var safePrefill = normalizeUrlInput(prefillUrl);
        resTitleInput.value = safePrefill && detected
          ? buildSuggestedTitle(safePrefill, detected, defaultSubjectId)
          : '';
      }
      draftChecklist = [];
    }

    renderDraftChecklist();
    global.StudyApp.openModal('resourceModal', opts.triggerEl);
  }

  function confirmAndDeleteResource(resId, triggerEl, closeResourceModalAfter) {
    if (!global.StudyStore || !global.StudyApp) return;
    var res = global.StudyStore.getResourceById(resId);
    if (!res) return;

    global.StudyApp.confirmDialog({
      title: 'Xóa tài liệu học tập',
      message: 'Bạn có chắc chắn muốn xóa "' + res.title + '" cùng tiến độ checklist của tài liệu này?',
      confirmText: 'Xóa tài liệu',
      danger: true,
      triggerEl: triggerEl
    }).then(function (confirmed) {
      if (!confirmed) return;
      global.StudyStore.deleteResource(resId);
      if (closeResourceModalAfter) {
        global.StudyApp.closeModal('resourceModal');
      }
      notify('Đã xóa tài liệu "' + res.title + '".', 'info');
    });
  }

  // ============================================================================
  // 6. SUBJECT MODAL (#subjectModal)
  // ============================================================================

  function syncSubjectSwatchesUI(selectedIcon, selectedColor) {
    var emojiWrap = byId('subEmojiPresets');
    if (emojiWrap) {
      var chips = emojiWrap.querySelectorAll('.emoji-chip');
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.toggle('is-active', chips[i].getAttribute('data-emoji') === selectedIcon);
      }
    }

    var colorWrap = byId('subColorSwatches');
    var normColor = String(selectedColor || '').toLowerCase();
    if (colorWrap) {
      var swatches = colorWrap.querySelectorAll('.color-swatch');
      for (var j = 0; j < swatches.length; j++) {
        var c = String(swatches[j].getAttribute('data-color') || '').toLowerCase();
        swatches[j].classList.toggle('is-active', c === normColor);
      }
    }
  }

  function openSubjectModal(subjectId, triggerEl) {
    if (!global.StudyStore || !global.StudyApp) return;
    var editingSub = subjectId ? global.StudyStore.getSubjectById(subjectId) : null;

    var titleEl = byId('subjectModalTitle');
    var idInput = byId('subFormId');
    var codeInput = byId('subFormCode');
    var iconInput = byId('subFormIcon');
    var nameInput = byId('subFormName');
    var colorInput = byId('subFormColor');
    var deleteBtn = byId('btnDeleteSubject');

    if (editingSub) {
      if (titleEl) titleEl.textContent = 'Chỉnh sửa môn học';
      if (idInput) idInput.value = editingSub.id;
      if (codeInput) codeInput.value = editingSub.code || '';
      if (iconInput) iconInput.value = editingSub.icon || '📚';
      if (nameInput) nameInput.value = editingSub.name || '';
      if (colorInput) colorInput.value = sanitizeColor(editingSub.color);
      if (deleteBtn) deleteBtn.classList.remove('is-hidden');
      syncSubjectSwatchesUI(editingSub.icon || '📚', sanitizeColor(editingSub.color));
    } else {
      if (titleEl) titleEl.textContent = 'Thêm môn học mới';
      if (idInput) idInput.value = '';
      if (codeInput) codeInput.value = '';
      if (iconInput) iconInput.value = '📚';
      if (nameInput) nameInput.value = '';
      if (colorInput) colorInput.value = '#4f46e5';
      if (deleteBtn) deleteBtn.classList.add('is-hidden');
      syncSubjectSwatchesUI('📚', '#4f46e5');
    }

    global.StudyApp.openModal('subjectModal', triggerEl);
  }

  // ============================================================================
  // 7. PUBLIC FILTER METHODS & CROSS-MODULE LINKING
  // ============================================================================

  function selectNavFilter(nextNavFilter, closeMobileDrawer) {
    filterState.navFilter = nextNavFilter || 'all';

    var quickSubject = byId('quickAddSubjectSelect');
    if (
      quickSubject &&
      filterState.navFilter !== 'all' &&
      filterState.navFilter !== 'pinned' &&
      filterState.navFilter !== 'recent'
    ) {
      quickSubject.value = filterState.navFilter;
    }

    if (global.StudyApp && global.StudyApp.getActiveView() !== 'docs') {
      global.StudyApp.switchView('docs', { keepDrawer: !closeMobileDrawer });
    } else if (closeMobileDrawer && global.StudyApp) {
      global.StudyApp.closeDrawer();
    }

    renderSidebarNavigation();
    renderResources();
  }

  function setSearchQuery(queryText) {
    filterState.query = String(queryText || '');
    renderResources();
  }

  function resetFilters() {
    filterState.navFilter = 'all';
    filterState.type = 'all';
    filterState.status = 'all';
    filterState.query = '';

    var searchInput = byId('globalSearchInput');
    var clearBtn = byId('btnClearSearch');
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.classList.add('is-hidden');

    renderSidebarNavigation();
    renderResources();
  }

  function filterBySubjectOrKeyword(courseInfo) {
    if (!global.StudyStore) return;
    var info = courseInfo && typeof courseInfo === 'object' ? courseInfo : {};

    filterState.type = 'all';
    filterState.status = 'all';

    var matchedSub = global.StudyStore.findSubjectForCourse(
      info.subjectId || info.code || '',
      info.name || ''
    );

    var searchInput = byId('globalSearchInput');
    var clearBtn = byId('btnClearSearch');

    if (matchedSub) {
      filterState.navFilter = matchedSub.id;
      filterState.query = '';
      if (searchInput) searchInput.value = '';
      if (clearBtn) clearBtn.classList.add('is-hidden');

      var quickSub = byId('quickAddSubjectSelect');
      if (quickSub) quickSub.value = matchedSub.id;

      renderSidebarNavigation();
      renderResources();
      notify('Đang hiển thị học liệu môn ' + (matchedSub.code ? matchedSub.code + ' — ' : '') + matchedSub.name, 'info', 2600);
    } else {
      var keyword = String(info.code || info.name || '').trim();
      filterState.navFilter = 'all';
      filterState.query = keyword;
      if (searchInput) searchInput.value = keyword;
      if (clearBtn) clearBtn.classList.toggle('is-hidden', !keyword);

      renderSidebarNavigation();
      renderResources();
      if (keyword) {
        notify('Đang lọc học liệu theo từ khóa "' + keyword + '"', 'info', 2600);
      }
    }
  }

  // ============================================================================
  // 8. EVENT BINDINGS
  // ============================================================================

  function bindSidebarEvents() {
    var quickSection = byId('sidebarQuickFilters');
    if (quickSection) {
      quickSection.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-nav-filter]');
        if (!btn) return;
        selectNavFilter(btn.getAttribute('data-nav-filter'), true);
      });
    }

    var subjectList = byId('sidebarSubjectList');
    if (subjectList) {
      subjectList.addEventListener('click', function (e) {
        var editBtn = e.target.closest('[data-edit-subject]');
        if (editBtn) {
          e.stopPropagation();
          openSubjectModal(editBtn.getAttribute('data-edit-subject'), editBtn);
          return;
        }
        var selectBtn = e.target.closest('[data-subject-id]');
        if (selectBtn) {
          selectNavFilter(selectBtn.getAttribute('data-subject-id'), true);
        }
      });
    }

    var btnAddSubject = byId('btnAddSubject');
    if (btnAddSubject) {
      btnAddSubject.addEventListener('click', function () {
        openSubjectModal('', btnAddSubject);
      });
    }
  }

  function bindDocsToolbarAndFilters() {
    var btnGrid = byId('btnViewGrid');
    var btnList = byId('btnViewList');

    if (btnGrid) {
      btnGrid.addEventListener('click', function () {
        applyViewModeUI('grid');
        if (global.StudyStore) global.StudyStore.setPreference('docsViewMode', 'grid');
      });
    }
    if (btnList) {
      btnList.addEventListener('click', function () {
        applyViewModeUI('list');
        if (global.StudyStore) global.StudyStore.setPreference('docsViewMode', 'list');
      });
    }

    var mobileSelect = byId('docsSubjectSelect');
    if (mobileSelect) {
      mobileSelect.addEventListener('change', function () {
        selectNavFilter(mobileSelect.value, false);
      });
    }

    var typeGroup = byId('docsTypeFilterGroup');
    if (typeGroup) {
      typeGroup.addEventListener('click', function (e) {
        var chip = e.target.closest('[data-type-filter]');
        if (!chip) return;
        filterState.type = chip.getAttribute('data-type-filter') || 'all';
        renderResources();
      });
    }

    var statusGroup = byId('docsStatusFilterGroup');
    if (statusGroup) {
      statusGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-status-filter]');
        if (!btn) return;
        filterState.status = btn.getAttribute('data-status-filter') || 'all';
        renderResources();
      });
    }

    var resetBtn = byId('btnResetDocsFilters');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetFilters);
    }

    var emptyResetBtn = byId('btnEmptyResetFilters');
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener('click', resetFilters);
    }

    var btnOpenResModal = byId('btnOpenResourceModal');
    if (btnOpenResModal) {
      btnOpenResModal.addEventListener('click', function () {
        if (global.StudyApp && global.StudyApp.getActiveView() !== 'docs') {
          global.StudyApp.switchView('docs');
        }
        openResourceModal({ triggerEl: btnOpenResModal });
      });
    }

    var btnEmptyAdd = byId('btnEmptyAddResource');
    if (btnEmptyAdd) {
      btnEmptyAdd.addEventListener('click', function () {
        openResourceModal({ triggerEl: btnEmptyAdd });
      });
    }
  }

  function bindQuickAddBar() {
    var quickForm = byId('quickAddBar');
    var urlInput = byId('quickAddUrlInput');
    var badge = byId('quickAddDetectedBadge');
    var subjectSelect = byId('quickAddSubjectSelect');
    var detailBtn = byId('btnQuickAddDetail');

    if (quickForm) {
      quickForm.noValidate = true;
    }

    if (urlInput) {
      urlInput.addEventListener('input', function () {
        updateDetectedBadge(badge, urlInput.value);
      });
    }

    if (quickForm) {
      quickForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore || !urlInput) return;

        var rawVal = String(urlInput.value || '').trim();
        var safeUrl = normalizeUrlInput(rawVal);
        if (!safeUrl) {
          notify('Vui lòng dán đường dẫn hợp lệ (http:// hoặc https://).', 'warning');
          urlInput.focus();
          return;
        }

        var chosenSubject = subjectSelect ? subjectSelect.value : '';
        if (
          !chosenSubject &&
          filterState.navFilter !== 'all' &&
          filterState.navFilter !== 'pinned' &&
          filterState.navFilter !== 'recent'
        ) {
          chosenSubject = filterState.navFilter;
        }

        var detected = global.StudyStore.detectResourceType(safeUrl);
        var autoTitle = buildSuggestedTitle(safeUrl, detected, chosenSubject);

        var saved = global.StudyStore.saveResource({
          url: safeUrl,
          title: autoTitle,
          type: detected.type,
          subjectId: chosenSubject
        });

        urlInput.value = '';
        updateDetectedBadge(badge, '');
        if (saved) {
          notify('Đã lưu nhanh "' + saved.title + '" (' + detected.label + ').', 'success');
        }
      });
    }

    if (detailBtn) {
      detailBtn.addEventListener('click', function () {
        var currentUrl = urlInput ? urlInput.value : '';
        var currentSubject = subjectSelect ? subjectSelect.value : '';
        openResourceModal({
          url: currentUrl,
          subjectId: currentSubject,
          triggerEl: detailBtn
        });
      });
    }
  }

  function bindResourceCardsDelegation() {
    var container = byId('resourcesContainer');
    if (!container) return;

    container.addEventListener('click', function (e) {
      if (!global.StudyStore) return;

      var checkInput = e.target.closest('input[data-res-action="toggle-check"]');
      if (checkInput) {
        var chkResId = checkInput.getAttribute('data-res-id');
        var chkId = checkInput.getAttribute('data-check-id');
        if (chkResId && chkId) {
          global.StudyStore.toggleChecklistItem(chkResId, chkId);
        }
        return;
      }

      var actionEl = e.target.closest('[data-res-action]');
      if (!actionEl) return;

      var action = actionEl.getAttribute('data-res-action');
      var resId = actionEl.getAttribute('data-res-id');
      if (!resId) return;

      if (action === 'open-link') {
        var href = actionEl.getAttribute('href') || '';
        if (!href || href === '#') {
          e.preventDefault();
          notify('Liên kết tài liệu không hợp lệ.', 'error');
          return;
        }
        setTimeout(function () {
          if (global.StudyStore) {
            global.StudyStore.markOpened(resId);
          }
        }, 0);
        return;
      }

      e.preventDefault();
      if (action === 'preview') {
        openPreviewModal(resId, actionEl);
      } else if (action === 'pin') {
        var nowPinned = global.StudyStore.togglePin(resId);
        notify(nowPinned ? '⭐ Đã ghim tài liệu lên đầu.' : 'Đã bỏ ghim tài liệu.', 'info', 2200);
      } else if (action === 'cycle-status') {
        var nextStatus = global.StudyStore.cycleResourceStatus(resId);
        var meta = nextStatus && global.StudyStore.STATUS_META[nextStatus];
        if (meta) {
          notify(meta.icon + ' Trạng thái: ' + meta.label, 'info', 2000);
        }
      } else if (action === 'edit') {
        openResourceModal({ resourceId: resId, triggerEl: actionEl });
      } else if (action === 'delete') {
        confirmAndDeleteResource(resId, actionEl, false);
      }
    });
  }

  function bindResourceModalForm() {
    var form = byId('resourceForm');
    var urlInput = byId('resFormUrl');
    var badge = byId('resFormDetectedBadge');
    var typeSelect = byId('resFormType');
    var chkInput = byId('resChecklistInput');
    var addChkBtn = byId('btnAddChecklistDraft');
    var draftList = byId('resChecklistDraftList');
    var deleteBtn = byId('btnDeleteResourceModal');

    if (urlInput) {
      urlInput.addEventListener('input', function () {
        var detected = updateDetectedBadge(badge, urlInput.value);
        if (detected && typeSelect && !resTypeManuallyLocked) {
          typeSelect.value = detected.type;
        }
      });
    }

    if (typeSelect) {
      typeSelect.addEventListener('change', function () {
        resTypeManuallyLocked = true;
      });
    }

    if (addChkBtn) {
      addChkBtn.addEventListener('click', addDraftChecklistFromInput);
    }

    if (chkInput) {
      chkInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          addDraftChecklistFromInput();
        }
      });
    }

    if (draftList) {
      draftList.addEventListener('input', function (e) {
        var editField = e.target.closest('input[data-draft-edit]');
        if (!editField) return;
        var idx = Number(editField.getAttribute('data-draft-edit'));
        if (draftChecklist[idx]) {
          draftChecklist[idx].text = editField.value;
        }
      });

      draftList.addEventListener('change', function (e) {
        var toggleField = e.target.closest('input[data-draft-toggle]');
        if (!toggleField) return;
        var idx = Number(toggleField.getAttribute('data-draft-toggle'));
        if (draftChecklist[idx]) {
          draftChecklist[idx].done = Boolean(toggleField.checked);
        }
      });

      draftList.addEventListener('click', function (e) {
        var removeBtn = e.target.closest('[data-draft-remove]');
        if (!removeBtn) return;
        var idx = Number(removeBtn.getAttribute('data-draft-remove'));
        if (idx >= 0 && idx < draftChecklist.length) {
          draftChecklist.splice(idx, 1);
          renderDraftChecklist();
        }
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', function () {
        var idInput = byId('resFormId');
        if (idInput && idInput.value) {
          confirmAndDeleteResource(idInput.value, deleteBtn, true);
        }
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore || !global.StudyApp) return;

        var idInput = byId('resFormId');
        var resTitleInput = byId('resFormTitle');
        var subjectSelect = byId('resFormSubject');
        var statusSelect = byId('resFormStatus');
        var pinnedCheck = byId('resFormPinned');
        var tagsInput = byId('resFormTags');
        var noteInput = byId('resFormNote');

        var safeUrl = normalizeUrlInput(urlInput ? urlInput.value : '');
        if (!safeUrl) {
          notify('Vui lòng nhập đường dẫn tài liệu hợp lệ (http:// hoặc https://).', 'warning');
          if (urlInput) urlInput.focus();
          return;
        }

        var cleanTitle = String(resTitleInput ? resTitleInput.value : '').trim();
        if (!cleanTitle) {
          notify('Vui lòng nhập tiêu đề hiển thị cho tài liệu.', 'warning');
          if (resTitleInput) resTitleInput.focus();
          return;
        }

        if (chkInput && String(chkInput.value || '').trim()) {
          draftChecklist.push({
            id: '',
            text: String(chkInput.value).trim(),
            done: false
          });
          chkInput.value = '';
        }

        var cleanedChecklist = draftChecklist
          .map(function (item) {
            return {
              id: item.id || undefined,
              text: String(item.text || '').trim(),
              done: Boolean(item.done)
            };
          })
          .filter(function (item) {
            return Boolean(item.text);
          });

        var isEdit = Boolean(idInput && idInput.value);
        var saved = global.StudyStore.saveResource({
          id: isEdit ? idInput.value : undefined,
          url: safeUrl,
          title: cleanTitle,
          subjectId: subjectSelect ? subjectSelect.value : '',
          type: typeSelect ? typeSelect.value : 'web',
          status: statusSelect ? statusSelect.value : 'todo',
          pinned: pinnedCheck ? Boolean(pinnedCheck.checked) : false,
          tags: tagsInput ? tagsInput.value : '',
          note: noteInput ? noteInput.value : '',
          checklist: cleanedChecklist
        });

        var quickUrl = byId('quickAddUrlInput');
        var quickBadge = byId('quickAddDetectedBadge');
        if (!isEdit && quickUrl && normalizeUrlInput(quickUrl.value) === safeUrl) {
          quickUrl.value = '';
          updateDetectedBadge(quickBadge, '');
        }

        global.StudyApp.closeModal('resourceModal');
        if (saved) {
          notify(
            isEdit
              ? 'Đã cập nhật tài liệu "' + saved.title + '".'
              : 'Đã thêm tài liệu "' + saved.title + '".',
            'success'
          );
        }
      });
    }
  }

  function bindSubjectModalForm() {
    var form = byId('subjectForm');
    var idInput = byId('subFormId');
    var codeInput = byId('subFormCode');
    var iconInput = byId('subFormIcon');
    var nameInput = byId('subFormName');
    var colorInput = byId('subFormColor');
    var emojiPresets = byId('subEmojiPresets');
    var colorSwatches = byId('subColorSwatches');
    var deleteBtn = byId('btnDeleteSubject');

    if (emojiPresets) {
      emojiPresets.addEventListener('click', function (e) {
        var chip = e.target.closest('.emoji-chip');
        if (!chip) return;
        var emoji = chip.getAttribute('data-emoji') || '📚';
        if (iconInput) iconInput.value = emoji;
        syncSubjectSwatchesUI(emoji, colorInput ? colorInput.value : '#4f46e5');
      });
    }

    if (iconInput) {
      iconInput.addEventListener('input', function () {
        syncSubjectSwatchesUI(iconInput.value.trim(), colorInput ? colorInput.value : '#4f46e5');
      });
    }

    if (colorSwatches) {
      colorSwatches.addEventListener('click', function (e) {
        var swatch = e.target.closest('.color-swatch');
        if (!swatch) return;
        var color = sanitizeColor(swatch.getAttribute('data-color'));
        if (colorInput) colorInput.value = color;
        syncSubjectSwatchesUI(iconInput ? iconInput.value.trim() : '📚', color);
      });
    }

    if (colorInput) {
      colorInput.addEventListener('input', function () {
        syncSubjectSwatchesUI(iconInput ? iconInput.value.trim() : '📚', colorInput.value);
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', function () {
        if (!global.StudyStore || !global.StudyApp || !idInput || !idInput.value) return;
        var sub = global.StudyStore.getSubjectById(idInput.value);
        if (!sub) return;

        global.StudyApp.confirmDialog({
          title: 'Xóa môn học',
          message:
            'Xóa môn "' +
            sub.name +
            '"? Các tài liệu, ca học và lịch thi liên quan sẽ vẫn được giữ an toàn ở trạng thái chưa phân môn.',
          confirmText: 'Xóa môn học',
          danger: true,
          triggerEl: deleteBtn
        }).then(function (confirmed) {
          if (!confirmed) return;
          var targetId = sub.id;
          if (filterState.navFilter === targetId) {
            filterState.navFilter = 'all';
          }
          global.StudyStore.deleteSubject(targetId);
          global.StudyApp.closeModal('subjectModal');
          notify('Đã xóa môn học "' + sub.name + '".', 'info');
        });
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore || !global.StudyApp) return;

        var cleanName = String(nameInput ? nameInput.value : '').trim();
        if (!cleanName) {
          notify('Vui lòng nhập tên môn học.', 'warning');
          if (nameInput) nameInput.focus();
          return;
        }

        var isEdit = Boolean(idInput && idInput.value);
        var saved = global.StudyStore.saveSubject({
          id: isEdit ? idInput.value : undefined,
          code: codeInput ? codeInput.value.trim().toUpperCase() : '',
          name: cleanName,
          icon: (iconInput && iconInput.value.trim()) || '📚',
          color: sanitizeColor(colorInput ? colorInput.value : '#4f46e5')
        });

        global.StudyApp.closeModal('subjectModal');
        if (saved) {
          notify(
            isEdit
              ? 'Đã cập nhật môn "' + saved.name + '".'
              : 'Đã thêm môn "' + saved.name + '".',
            'success'
          );
        }
      });
    }
  }

  // ============================================================================
  // 9. INIT & EXPORT PUBLIC INTERFACE
  // ============================================================================

  function init() {
    if (initialized) return;
    initialized = true;

    if (global.StudyStore) {
      var prefs = global.StudyStore.getPreferences();
      applyViewModeUI(prefs.docsViewMode);
    }

    bindSidebarEvents();
    bindDocsToolbarAndFilters();
    bindQuickAddBar();
    bindResourceCardsDelegation();
    bindResourceModalForm();
    bindSubjectModalForm();

    renderSidebarNavigation();
    renderResources();

    if (global.StudyStore && typeof global.StudyStore.on === 'function') {
      global.StudyStore.on('state:changed', function (detail) {
        if (!detail) return;
        if (
          detail.domain === 'subjects' ||
          detail.domain === 'resources' ||
          detail.domain === 'progress' ||
          detail.domain === 'import' ||
          detail.domain === 'system'
        ) {
          renderSidebarNavigation();
          renderResources();
        }
        if (
          detail.domain === 'preferences' ||
          detail.domain === 'import' ||
          detail.domain === 'system'
        ) {
          var prefs = global.StudyStore.getPreferences();
          applyViewModeUI(prefs.docsViewMode);
        }
      });
    }
  }

  var StudyDocs = Object.freeze({
    init: init,
    renderResources: renderResources,
    renderSidebarNavigation: renderSidebarNavigation,
    syncAllSubjectSelects: syncAllSubjectSelects,
    selectNavFilter: selectNavFilter,
    setSearchQuery: setSearchQuery,
    resetFilters: resetFilters,
    filterBySubjectOrKeyword: filterBySubjectOrKeyword,
    openResourceModal: openResourceModal,
    openSubjectModal: openSubjectModal,
    openPreviewModal: openPreviewModal
  });

  global.StudyDocs = StudyDocs;
})(typeof window !== 'undefined' ? window : globalThis);

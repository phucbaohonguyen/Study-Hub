/**
 * Study Hub — Central Coordinator & UI Infrastructure Module (window.StudyApp)
 * Điều phối khởi tạo ứng dụng, chuyển đổi View responsive (Desktop / Tablet / Mobile),
 * quản lý Light/Dark Theme, Sidebar Collapse & Off-canvas Drawer, Modal Stack, Confirm Dialog,
 * Toast Notification, Phím tắt toàn cục, Sao lưu JSON / GitHub Pages và bảo mật XSS.
 * Tương thích 100% file:// và GitHub Pages (không dùng ES Modules hay fetch).
 */
(function (global) {
  'use strict';

  var initialized = false;
  var activeView = 'docs';
  var lastNonFocusView = 'docs';
  var modalStack = [];
  var modalReturnFocus = new Map();
  var activeConfirmResolver = null;

  var VIEW_TITLES_MOBILE = {
    docs: 'Study Hub',
    timetable: 'Thời khóa biểu',
    exams: 'Lịch thi',
    viamlab: 'VIAM LAB',
    focus: 'Focus Pomodoro'
  };

  // ============================================================================
  // 1. XSS SANITIZATION & URL SAFETY UTILITIES
  // ============================================================================

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed) return '';
    try {
      var parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch (_err) {
      return '';
    }
    return '';
  }

  function normalizeHttpUrlInput(rawInput) {
    if (!rawInput || typeof rawInput !== 'string') return '';
    var trimmed = rawInput.trim();
    if (!trimmed) return '';
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return sanitizeUrl(trimmed);
    }
    if (trimmed.indexOf('.') > 0 && !/\s/.test(trimmed)) {
      return sanitizeUrl('https://' + trimmed);
    }
    return '';
  }

  function sanitizeColor(rawColor, fallback) {
    var fb = fallback || '#4f46e5';
    if (!rawColor || typeof rawColor !== 'string') return fb;
    var trimmed = rawColor.trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fb;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  // ============================================================================
  // 2. TOAST NOTIFICATIONS
  // ============================================================================

  function showToast(message, type, durationMs) {
    var container = byId('toastContainer');
    if (!container || !message) return;

    while (container.children.length >= 4) {
      container.removeChild(container.firstElementChild);
    }

    var toast = document.createElement('div');
    var variant = type === 'success' || type === 'error' || type === 'warning' ? ' toast-' + type : '';
    toast.className = 'toast' + variant;

    var textSpan = document.createElement('span');
    textSpan.textContent = String(message);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'card-action-btn';
    closeBtn.setAttribute('aria-label', 'Đóng thông báo');
    closeBtn.style.width = '26px';
    closeBtn.style.height = '26px';
    closeBtn.style.minWidth = '26px';
    closeBtn.style.minHeight = '26px';
    closeBtn.textContent = '✕';

    var removed = false;
    var removeToast = function () {
      if (removed) return;
      removed = true;
      if (toast.parentNode === container) {
        container.removeChild(toast);
      }
    };

    closeBtn.addEventListener('click', removeToast);
    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    var ttl = typeof durationMs === 'number' && durationMs > 0 ? durationMs : 3800;
    setTimeout(removeToast, ttl);
  }

  // ============================================================================
  // 3. MODAL STACK & CONFIRMATION DIALOG
  // ============================================================================

  function openModal(modalId, triggerEl) {
    var modal = byId(modalId);
    if (!modal) return;

    var opener = triggerEl || document.activeElement;
    if (opener && opener !== document.body) {
      modalReturnFocus.set(modalId, opener);
    }

    var existingIdx = modalStack.indexOf(modalId);
    if (existingIdx >= 0) {
      modalStack.splice(existingIdx, 1);
    }
    modalStack.push(modalId);

    modal.style.zIndex = String(110 + modalStack.length * 2);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');

    setTimeout(function () {
      if (!modal.classList.contains('is-open')) return;
      var firstInput = modal.querySelector(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button.btn-danger, button.btn-primary'
      );
      if (firstInput && typeof firstInput.focus === 'function') {
        firstInput.focus();
      }
    }, 30);
  }

  function closeModal(modalId) {
    var modal = byId(modalId);
    if (!modal) return;

    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.style.zIndex = '';

    if (modalId === 'previewModal') {
      var iframe = byId('previewIframe');
      if (iframe) {
        iframe.src = 'about:blank';
      }
    }

    var idx = modalStack.indexOf(modalId);
    if (idx >= 0) {
      modalStack.splice(idx, 1);
    }

    if (modalId === 'confirmModal' && typeof activeConfirmResolver === 'function') {
      var resolveCancel = activeConfirmResolver;
      activeConfirmResolver = null;
      resolveCancel(false);
    }

    var returnEl = modalReturnFocus.get(modalId);
    modalReturnFocus.delete(modalId);
    if (returnEl && typeof returnEl.focus === 'function' && document.contains(returnEl)) {
      try {
        returnEl.focus();
      } catch (_err) {
        // Ignore focus restoration error
      }
    }
  }

  function closeAllModals() {
    var copy = modalStack.slice().reverse();
    for (var i = 0; i < copy.length; i++) {
      closeModal(copy[i]);
    }
  }

  function confirmDialog(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var titleEl = byId('confirmModalTitle');
    var msgEl = byId('confirmModalMessage');
    var cancelBtn = byId('btnConfirmCancel');
    var acceptBtn = byId('btnConfirmAccept');

    if (typeof activeConfirmResolver === 'function') {
      var prev = activeConfirmResolver;
      activeConfirmResolver = null;
      prev(false);
    }

    if (titleEl) {
      titleEl.textContent = opts.title || 'Xác nhận thao tác';
    }
    if (msgEl) {
      msgEl.textContent = opts.message || 'Bạn có chắc chắn muốn thực hiện thao tác này không?';
    }
    if (cancelBtn) {
      cancelBtn.textContent = opts.cancelText || 'Hủy bỏ';
    }
    if (acceptBtn) {
      acceptBtn.textContent = opts.confirmText || 'Xác nhận';
      var isDanger = opts.danger !== false;
      acceptBtn.classList.toggle('btn-danger', isDanger);
      acceptBtn.classList.toggle('btn-primary', !isDanger);
    }

    return new Promise(function (resolve) {
      activeConfirmResolver = function (confirmed) {
        if (typeof opts.onConfirm === 'function' && confirmed) {
          opts.onConfirm();
        }
        resolve(Boolean(confirmed));
      };
      openModal('confirmModal', opts.triggerEl);
    });
  }

  function bindModalDelegation() {
    document.addEventListener('click', function (e) {
      var closeTrigger = e.target.closest('[data-close-modal]');
      if (closeTrigger) {
        var targetId = closeTrigger.getAttribute('data-close-modal');
        if (targetId) {
          e.preventDefault();
          closeModal(targetId);
        }
        return;
      }

      if (e.target && e.target.classList && e.target.classList.contains('modal-overlay') && e.target.id) {
        closeModal(e.target.id);
      }
    });

    var acceptBtn = byId('btnConfirmAccept');
    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        var resolver = activeConfirmResolver;
        activeConfirmResolver = null;
        closeModal('confirmModal');
        if (typeof resolver === 'function') {
          resolver(true);
        }
      });
    }

    var cancelBtn = byId('btnConfirmCancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        closeModal('confirmModal');
      });
    }
  }

  // ============================================================================
  // 4. THEME, SIDEBAR COLLAPSE & OFF-CANVAS DRAWER
  // ============================================================================

  function applyThemeUI(theme) {
    var resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);

    var metaTheme = byId('metaThemeColor');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolved === 'dark' ? '#0b1120' : '#4f46e5');
    }

    var btnTheme = byId('btnToggleTheme');
    if (btnTheme) {
      var label = resolved === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối';
      btnTheme.setAttribute('title', label);
      btnTheme.setAttribute('aria-label', label);
    }
  }

  function applySidebarCollapsedUI(collapsed) {
    var layout = byId('appLayout');
    var btnCollapse = byId('btnCollapseSidebar');
    var isCol = Boolean(collapsed);

    if (layout) {
      layout.classList.toggle('is-collapsed', isCol);
    }
    if (btnCollapse) {
      btnCollapse.textContent = isCol ? '⇥' : '⇤';
      btnCollapse.setAttribute('aria-expanded', String(!isCol));
      btnCollapse.setAttribute('title', isCol ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên');
    }
  }

  function openDrawer() {
    var sidebar = byId('appSidebar');
    var backdrop = byId('drawerBackdrop');
    var btnOpen = byId('btnOpenDrawer');
    var layout = byId('appLayout');

    toggleFocusPopover(false);

    if (sidebar) sidebar.classList.add('is-open');
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (layout) layout.classList.add('is-drawer-open');
    if (btnOpen) btnOpen.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    var sidebar = byId('appSidebar');
    var backdrop = byId('drawerBackdrop');
    var btnOpen = byId('btnOpenDrawer');
    var layout = byId('appLayout');

    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (layout) layout.classList.remove('is-drawer-open');
    if (btnOpen) btnOpen.setAttribute('aria-expanded', 'false');
  }

  function toggleDrawer() {
    var sidebar = byId('appSidebar');
    if (sidebar && sidebar.classList.contains('is-open')) {
      closeDrawer();
    } else {
      openDrawer();
    }
  }

  // ============================================================================
  // 5. RESPONSIVE VIEW SWITCHING & FOCUS POPOVER
  // ============================================================================

  function isMobileViewport() {
    return typeof global.innerWidth === 'number' && global.innerWidth < 768;
  }

  function isDesktopViewport() {
    return typeof global.innerWidth === 'number' && global.innerWidth >= 1024;
  }

  function toggleFocusPopover(forceState) {
    var panel = byId('focusPanel');
    var btnTrigger = byId('btnToggleFocus');
    if (!panel || !btnTrigger) return;

    if (isMobileViewport()) {
      var wantOpenMobile = typeof forceState === 'boolean' ? forceState : activeView !== 'focus';
      switchView(wantOpenMobile ? 'focus' : (lastNonFocusView || 'docs'));
      return;
    }

    var nextOpen = typeof forceState === 'boolean' ? forceState : !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', nextOpen);
    btnTrigger.classList.toggle('is-open', nextOpen);
    btnTrigger.setAttribute('aria-expanded', String(nextOpen));
  }

  function switchView(viewName, options) {
    var opts = options && typeof options === 'object' ? options : {};
    var validViews = { docs: true, timetable: true, exams: true, viamlab: true, focus: true };
    var target = validViews[viewName] ? viewName : 'docs';

    if (target === 'focus' && !isMobileViewport()) {
      toggleFocusPopover(true);
      return;
    }

    activeView = target;
    if (target !== 'focus') {
      lastNonFocusView = target;
    }

    var layout = byId('appLayout');
    if (layout) {
      layout.dataset.activeView = target;
    }

    var viewPanels = {
      docs: byId('viewDocs'),
      timetable: byId('viewTimetable'),
      exams: byId('viewExams'),
      viamlab: byId('viewViamLab')
    };

    Object.keys(viewPanels).forEach(function (key) {
      var el = viewPanels[key];
      if (!el) return;
      var shouldShow = target === key;
      el.classList.toggle('is-active', shouldShow);
    });

    var focusPanel = byId('focusPanel');
    if (focusPanel) {
      var isMobileFocus = target === 'focus' && isMobileViewport();
      focusPanel.classList.toggle('is-active-view', isMobileFocus);
      if (isMobileFocus) {
        focusPanel.classList.remove('is-open');
      }
    }

    var desktopTabs = {
      docs: byId('tabViewDocs'),
      timetable: byId('tabViewTimetable'),
      exams: byId('tabViewExams'),
      viamlab: byId('tabViewViamLab')
    };
    Object.keys(desktopTabs).forEach(function (key) {
      var btn = desktopTabs[key];
      if (!btn) return;
      var active = (target === 'focus' ? lastNonFocusView : target) === key;
      btn.classList.toggle('is-active', active);
    });

    var navSidebarViamLab = byId('navSidebarViamLab');
    if (navSidebarViamLab) {
      navSidebarViamLab.classList.toggle(
        'is-active',
        (target === 'focus' ? lastNonFocusView : target) === 'viamlab'
      );
    }

    var mobileTabs = {
      docs: byId('mNavDocs'),
      timetable: byId('mNavTimetable'),
      exams: byId('mNavExams'),
      viamlab: byId('mNavViamLab'),
      focus: byId('mNavFocus')
    };
    Object.keys(mobileTabs).forEach(function (key) {
      var btn = mobileTabs[key];
      if (!btn) return;
      btn.classList.toggle('is-active', target === key);
    });

    var mobileTitle = byId('topbarMobileTitle');
    if (mobileTitle) {
      mobileTitle.textContent = VIEW_TITLES_MOBILE[target] || 'Study Hub';
    }

    if (!opts.keepDrawer) {
      closeDrawer();
    }

    if (!opts.preserveScroll && typeof global.scrollTo === 'function') {
      global.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function handleViewportResize() {
    if (isDesktopViewport()) {
      closeDrawer();
    }

    var focusPanel = byId('focusPanel');
    var btnTrigger = byId('btnToggleFocus');

    if (!isMobileViewport() && activeView === 'focus') {
      switchView(lastNonFocusView || 'docs', { preserveScroll: true });
      toggleFocusPopover(true);
    } else if (isMobileViewport() && focusPanel && focusPanel.classList.contains('is-open')) {
      focusPanel.classList.remove('is-open');
      if (btnTrigger) {
        btnTrigger.classList.remove('is-open');
        btnTrigger.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function getActiveView() {
    return activeView;
  }

  // ============================================================================
  // 6. CROSS-MODULE COURSE -> DOCS NAVIGATION
  // ============================================================================

  function jumpToDocsForCourse(courseInfo) {
    closeDrawer();
    if (!isMobileViewport()) {
      toggleFocusPopover(false);
    }
    switchView('docs');
    if (global.StudyDocs && typeof global.StudyDocs.filterBySubjectOrKeyword === 'function') {
      global.StudyDocs.filterBySubjectOrKeyword(courseInfo || {});
    }
  }

  // ============================================================================
  // 7. TOPBAR BADGES, SIDEBAR PROGRESS & STORAGE STATUS
  // ============================================================================

  function countTodayClasses() {
    if (!global.StudyStore || typeof global.StudyStore.getSlotsForDate !== 'function') return 0;
    return global.StudyStore.getSlotsForDate(new Date()).length;
  }

  function refreshGlobalBadgesAndStats() {
    if (!global.StudyStore) return;

    var counts = global.StudyStore.getResourceCounts();
    var splitExams = global.StudyStore.getSplitExams(Date.now());
    var todayClassesCount = countTodayClasses();

    var badgeDocs = byId('badgeDocsTotal');
    var badgeToday = byId('badgeTodayClasses');
    var badgeExams = byId('badgeUpcomingExams');
    var badgeViamLab = byId('badgeViamLabCount');
    var countNavViamLab = byId('countNavViamLab');

    if (badgeDocs) badgeDocs.textContent = String(counts.all);
    if (badgeToday) badgeToday.textContent = String(todayClassesCount);
    if (badgeExams) badgeExams.textContent = String(splitExams.upcoming.length);
    if (typeof global.StudyStore.getViamLab === 'function') {
      var viamLabCount = global.StudyStore.getViamLab().items.length;
      if (badgeViamLab) badgeViamLab.textContent = String(viamLabCount);
      if (countNavViamLab) countNavViamLab.textContent = String(viamLabCount);
    }

    var doneEl = byId('countStatusDone');
    var studyingEl = byId('countStatusStudying');
    var todoEl = byId('countStatusTodo');
    var pctEl = byId('sidebarProgressPercent');
    var barEl = byId('sidebarOverallBar');

    if (doneEl) doneEl.textContent = String(counts.done);
    if (studyingEl) studyingEl.textContent = String(counts.studying);
    if (todoEl) todoEl.textContent = String(counts.todo);

    var pct = counts.all > 0 ? Math.round((counts.done / counts.all) * 100) : 0;
    if (pctEl) pctEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';

    var storageNote = byId('storageStatusBadge');
    if (storageNote) {
      storageNote.classList.toggle('is-hidden', global.StudyStore.isStorageAvailable());
    }
  }

  // ============================================================================
  // 8. GLOBAL SEARCH, KEYBOARD SHORTCUTS & BACKUP ACTIONS
  // ============================================================================

  function bindNavigationAndShellEvents() {
    var desktopNav = byId('desktopViewNav');
    if (desktopNav) {
      desktopNav.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-view]');
        if (!btn) return;
        switchView(btn.getAttribute('data-view'));
      });
    }

    var mobileNav = byId('mobileBottomNav');
    if (mobileNav) {
      mobileNav.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-view]');
        if (!btn) return;
        switchView(btn.getAttribute('data-view'));
      });
    }

    var brandLink = byId('brandHomeLink');
    if (brandLink) {
      brandLink.addEventListener('click', function (e) {
        e.preventDefault();
        switchView('docs');
      });
    }

    var btnBannerGoExams = byId('btnBannerGoExams');
    if (btnBannerGoExams) {
      btnBannerGoExams.addEventListener('click', function () {
        switchView('exams');
      });
    }

    var navSidebarViamLab = byId('navSidebarViamLab');
    if (navSidebarViamLab) {
      navSidebarViamLab.addEventListener('click', function () {
        switchView('viamlab');
      });
    }

    var btnOpenDrawer = byId('btnOpenDrawer');
    if (btnOpenDrawer) {
      btnOpenDrawer.addEventListener('click', toggleDrawer);
    }

    var btnCloseDrawer = byId('btnCloseDrawer');
    if (btnCloseDrawer) {
      btnCloseDrawer.addEventListener('click', closeDrawer);
    }

    var backdrop = byId('drawerBackdrop');
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    var btnCollapse = byId('btnCollapseSidebar');
    if (btnCollapse) {
      btnCollapse.addEventListener('click', function () {
        if (!global.StudyStore) return;
        var prefs = global.StudyStore.getPreferences();
        var next = !prefs.sidebarCollapsed;
        global.StudyStore.setPreference('sidebarCollapsed', next);
        applySidebarCollapsedUI(next);
      });
    }

    var btnTheme = byId('btnToggleTheme');
    if (btnTheme) {
      btnTheme.addEventListener('click', function () {
        if (!global.StudyStore) return;
        var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyThemeUI(next);
        global.StudyStore.setPreference('theme', next);
      });
    }

    var btnToggleFocus = byId('btnToggleFocus');
    if (btnToggleFocus) {
      btnToggleFocus.addEventListener('click', function () {
        toggleFocusPopover();
      });
    }

    var btnCloseFocus = byId('btnCloseFocusPopover');
    if (btnCloseFocus) {
      btnCloseFocus.addEventListener('click', function () {
        toggleFocusPopover(false);
      });
    }

    global.addEventListener('resize', handleViewportResize);
  }

  function bindGlobalSearchAndShortcuts() {
    var searchInput = byId('globalSearchInput');
    var clearBtn = byId('btnClearSearch');

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var val = searchInput.value || '';
        if (clearBtn) {
          clearBtn.classList.toggle('is-hidden', val.trim().length === 0);
        }
        if (val.trim().length > 0 && activeView !== 'docs') {
          switchView('docs', { preserveScroll: true });
        }
        if (global.StudyDocs && typeof global.StudyDocs.setSearchQuery === 'function') {
          global.StudyDocs.setSearchQuery(val);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        clearBtn.classList.add('is-hidden');
        if (global.StudyDocs && typeof global.StudyDocs.setSearchQuery === 'function') {
          global.StudyDocs.setSearchQuery('');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (modalStack.length > 0) {
          e.preventDefault();
          closeModal(modalStack[modalStack.length - 1]);
          return;
        }
        var focusPanel = byId('focusPanel');
        if (focusPanel && focusPanel.classList.contains('is-open')) {
          e.preventDefault();
          toggleFocusPopover(false);
          return;
        }
        var sidebar = byId('appSidebar');
        if (sidebar && sidebar.classList.contains('is-open')) {
          e.preventDefault();
          closeDrawer();
        }
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (modalStack.length > 0) return;
        var activeEl = document.activeElement;
        var tag = activeEl && activeEl.tagName ? activeEl.tagName.toUpperCase() : '';
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (activeEl && activeEl.isContentEditable)
        ) {
          return;
        }
        if (searchInput) {
          e.preventDefault();
          if (activeView !== 'docs') {
            switchView('docs');
          }
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }

  function bindBackupAndSyncControls() {
    var btnExportStudyData = byId('btnExportStudyData');
    var btnExportJson = byId('btnExportJson');
    var btnImportTrigger = byId('btnImportJsonTrigger');
    var fileInput = byId('importJsonFileInput');
    var btnResetDefault = byId('btnResetDefault');

    if (btnExportStudyData) {
      btnExportStudyData.addEventListener('click', function () {
        if (!global.StudyStore) return;
        global.StudyStore.exportStudyDataJS();
        showToast(
          'Đã xuất study-data.js! Hãy chép đè vào data/study-data.js rồi git commit & push lên GitHub Pages.',
          'success',
          6000
        );
      });
    }

    if (btnExportJson) {
      btnExportJson.addEventListener('click', function () {
        if (!global.StudyStore) return;
        global.StudyStore.exportJSON();
        showToast('Đã tải bản sao lưu JSON về thiết bị.', 'success');
      });
    }

    if (btnImportTrigger && fileInput) {
      btnImportTrigger.addEventListener('click', function () {
        fileInput.value = '';
        fileInput.click();
      });

      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file || !global.StudyStore) return;

        var reader = new FileReader();
        reader.onload = function (ev) {
          var text = ev && ev.target ? String(ev.target.result || '') : '';
          var result = global.StudyStore.importJSON(text);
          if (result && result.ok) {
            var prefs = global.StudyStore.getPreferences();
            applyThemeUI(prefs.theme);
            applySidebarCollapsedUI(prefs.sidebarCollapsed);
            closeDrawer();
            showToast(result.message, 'success', 5000);
          } else {
            showToast((result && result.message) || 'Không thể nhập tệp JSON.', 'error', 5000);
          }
        };
        reader.onerror = function () {
          showToast('Lỗi khi đọc tệp JSON từ thiết bị.', 'error');
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    if (btnResetDefault) {
      btnResetDefault.addEventListener('click', function () {
        confirmDialog({
          title: 'Khôi phục dữ liệu mẫu',
          message:
            'Toàn bộ dữ liệu và tiến độ hiện tại trong trình duyệt sẽ được đặt lại về bộ dữ liệu mẫu trong data/study-data.js. Bạn có chắc chắn muốn tiếp tục?',
          confirmText: 'Khôi phục mặc định',
          cancelText: 'Giữ lại',
          danger: true,
          triggerEl: btnResetDefault
        }).then(function (confirmed) {
          if (!confirmed || !global.StudyStore) return;
          var res = global.StudyStore.resetToDefault();
          var prefs = global.StudyStore.getPreferences();
          applyThemeUI(prefs.theme);
          applySidebarCollapsedUI(prefs.sidebarCollapsed);

          var searchInput = byId('globalSearchInput');
          var clearBtn = byId('btnClearSearch');
          if (searchInput) searchInput.value = '';
          if (clearBtn) clearBtn.classList.add('is-hidden');

          if (global.StudyDocs && typeof global.StudyDocs.resetFilters === 'function') {
            global.StudyDocs.resetFilters();
          }

          closeDrawer();
          showToast((res && res.message) || 'Đã khôi phục dữ liệu mẫu ban đầu.', 'success');
        });
      });
    }
  }

  // ============================================================================
  // 9. BOOTSTRAP & PUBLIC INTERFACE
  // ============================================================================

  function syncPreferencesFromStore() {
    if (!global.StudyStore) return;
    var prefs = global.StudyStore.getPreferences();
    applyThemeUI(prefs.theme);
    applySidebarCollapsedUI(prefs.sidebarCollapsed);
  }

  function init() {
    if (initialized) return;
    initialized = true;

    syncPreferencesFromStore();
    bindModalDelegation();
    bindNavigationAndShellEvents();
    bindGlobalSearchAndShortcuts();
    bindBackupAndSyncControls();

    if (global.StudyStore && typeof global.StudyStore.on === 'function') {
      global.StudyStore.on('state:changed', function (detail) {
        refreshGlobalBadgesAndStats();
        if (
          detail &&
          (detail.domain === 'preferences' || detail.domain === 'import' || detail.domain === 'system')
        ) {
          syncPreferencesFromStore();
        }
      });
    }

    if (global.StudyDocs && typeof global.StudyDocs.init === 'function') {
      global.StudyDocs.init();
    }
    if (global.StudySchedule && typeof global.StudySchedule.init === 'function') {
      global.StudySchedule.init();
    }
    if (global.StudyFocus && typeof global.StudyFocus.init === 'function') {
      global.StudyFocus.init();
    }
    if (global.StudyViamLab && typeof global.StudyViamLab.init === 'function') {
      global.StudyViamLab.init();
    }

    refreshGlobalBadgesAndStats();
    switchView('docs', { preserveScroll: true });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  var StudyApp = Object.freeze({
    init: init,
    escapeHtml: escapeHtml,
    sanitizeUrl: sanitizeUrl,
    normalizeHttpUrlInput: normalizeHttpUrlInput,
    sanitizeColor: sanitizeColor,
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    closeAllModals: closeAllModals,
    confirmDialog: confirmDialog,
    switchView: switchView,
    getActiveView: getActiveView,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    toggleDrawer: toggleDrawer,
    toggleFocusPopover: toggleFocusPopover,
    jumpToDocsForCourse: jumpToDocsForCourse,
    refreshGlobalBadgesAndStats: refreshGlobalBadgesAndStats
  });

  global.StudyApp = StudyApp;
})(typeof window !== 'undefined' ? window : globalThis);

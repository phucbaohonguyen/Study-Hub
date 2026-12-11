/**
 * Study Hub — VIAM LAB Workspace & Local Research Tracker Module (window.StudyViamLab)
 * Cung cấp quyền truy cập nhanh thư mục Google Drive chính thức của VIAM LAB,
 * sao chép liên kết một chạm và sổ ghi chú/nhiệm vụ/liên kết con lưu cục bộ (localStorage).
 * Tương thích 100% file:// và GitHub Pages (không dùng ES Modules hay fetch).
 */
(function (global) {
  'use strict';

  var initialized = false;
  var activeFilter = 'all';

  var KIND_META = {
    task: { label: '📌 Nhiệm vụ', badgeClass: 'type-doc' },
    link: { label: '🔗 Liên kết con', badgeClass: 'type-folder' },
    note: { label: '📝 Ghi chú', badgeClass: 'type-web' }
  };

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

  function sanitizeUrl(rawUrl) {
    if (global.StudyApp && typeof global.StudyApp.sanitizeUrl === 'function') {
      return global.StudyApp.sanitizeUrl(rawUrl);
    }
    return /^https?:\/\//i.test(String(rawUrl || '').trim()) ? String(rawUrl).trim() : '';
  }

  function normalizeHttpUrlInput(rawInput) {
    if (global.StudyApp && typeof global.StudyApp.normalizeHttpUrlInput === 'function') {
      return global.StudyApp.normalizeHttpUrlInput(rawInput);
    }
    return sanitizeUrl(rawInput);
  }

  function notify(msg, type, duration) {
    if (global.StudyApp && typeof global.StudyApp.showToast === 'function') {
      global.StudyApp.showToast(msg, type, duration);
    }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_err) {
      // Ignore copy failure on restricted contexts
    }
    document.body.removeChild(ta);
  }

  function formatShortDate(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = d.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }

  function render() {
    if (!global.StudyStore || typeof global.StudyStore.getViamLab !== 'function') return;

    var lab = global.StudyStore.getViamLab();
    var driveUrl = sanitizeUrl(lab.driveUrl) || 'https://drive.google.com/drive/folders/1JSTUZJqAZ4KijzpY861trTFSSIvYAFJa?usp=sharing';

    var driveLinkEl = byId('viamLabDriveLink');
    var driveUrlTextEl = byId('viamLabDriveUrlText');
    var itemsCountEl = byId('viamLabItemsCount');
    var listEl = byId('viamLabItemsList');
    var emptyEl = byId('viamLabEmptyState');
    var filterGroupEl = byId('viamLabFilterGroup');

    if (driveLinkEl) {
      driveLinkEl.setAttribute('href', driveUrl);
      driveLinkEl.setAttribute('target', '_blank');
      driveLinkEl.setAttribute('rel', 'noopener noreferrer');
    }
    if (driveUrlTextEl) {
      driveUrlTextEl.textContent = driveUrl;
    }

    var allItems = Array.isArray(lab.items) ? lab.items : [];
    if (itemsCountEl) {
      itemsCountEl.textContent = String(allItems.length);
    }

    if (filterGroupEl) {
      var chips = filterGroupEl.querySelectorAll('[data-viamlab-filter]');
      for (var i = 0; i < chips.length; i++) {
        var chipFilter = chips[i].getAttribute('data-viamlab-filter');
        chips[i].classList.toggle('is-active', chipFilter === activeFilter);
      }
    }

    var filtered = allItems.filter(function (item) {
      if (activeFilter === 'open') return !item.done;
      if (activeFilter === 'done') return Boolean(item.done);
      return true;
    });

    if (!listEl || !emptyEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('is-hidden');
      return;
    }

    emptyEl.classList.add('is-hidden');

    listEl.innerHTML = filtered
      .map(function (item) {
        var meta = KIND_META[item.kind] || KIND_META.task;
        var safeUrl = sanitizeUrl(item.url);
        var doneClass = item.done ? ' is-done' : '';
        var checkLabel = item.done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành';
        var dateLabel = formatShortDate(item.updatedAt || item.createdAt);

        return (
          '<article class="viamlab-item-card' + doneClass + '" data-viamlab-id="' + escapeHtml(item.id) + '">' +
            '<div class="viamlab-item-left">' +
              '<button type="button" class="viamlab-item-check' + doneClass + '" data-action="toggle-vlab" data-id="' + escapeHtml(item.id) + '" aria-label="' + escapeHtml(checkLabel) + '" aria-pressed="' + (item.done ? 'true' : 'false') + '">' +
                (item.done ? '✓' : '') +
              '</button>' +
              '<div class="viamlab-item-body">' +
                '<div class="viamlab-item-top">' +
                  '<span class="badge ' + meta.badgeClass + '">' + meta.label + '</span>' +
                  '<h3 class="viamlab-item-title">' + escapeHtml(item.title) + '</h3>' +
                  (dateLabel ? '<span class="mono" style="font-size:0.72rem;color:var(--text-muted);">' + escapeHtml(dateLabel) + '</span>' : '') +
                '</div>' +
                (item.note ? '<p class="viamlab-item-note">' + escapeHtml(item.note) + '</p>' : '') +
                (safeUrl
                  ? '<a class="viamlab-item-link" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">🔗 ' + escapeHtml(safeUrl) + ' ↗</a>'
                  : '') +
              '</div>' +
            '</div>' +
            '<div class="viamlab-item-actions">' +
              (safeUrl
                ? '<a class="btn btn-xs btn-soft" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">Mở ↗</a>'
                : '') +
              '<button type="button" class="card-action-btn" data-action="delete-vlab" data-id="' + escapeHtml(item.id) + '" aria-label="Xóa mục ' + escapeHtml(item.title) + '" title="Xóa mục">' +
                '🗑️' +
              '</button>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function bindEvents() {
    var copyBtn = byId('btnViamLabCopyLink');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lab = global.StudyStore && typeof global.StudyStore.getViamLab === 'function'
          ? global.StudyStore.getViamLab()
          : null;
        var url = sanitizeUrl(lab && lab.driveUrl) || 'https://drive.google.com/drive/folders/1JSTUZJqAZ4KijzpY861trTFSSIvYAFJa?usp=sharing';
        copyTextToClipboard(url).then(function () {
          notify('Đã sao chép đường dẫn Google Drive VIAM LAB.', 'success');
        });
      });
    }

    var formEl = byId('viamLabQuickForm');
    if (formEl) {
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore) return;

        var titleInput = byId('viamLabItemTitle');
        var kindSelect = byId('viamLabItemKind');
        var urlInput = byId('viamLabItemUrl');
        var noteInput = byId('viamLabItemNote');

        var title = titleInput ? titleInput.value.trim() : '';
        if (!title) {
          notify('Vui lòng nhập tiêu đề ghi chú hoặc liên kết con.', 'warning');
          if (titleInput) titleInput.focus();
          return;
        }

        var rawUrl = urlInput ? urlInput.value.trim() : '';
        var safeUrl = rawUrl ? normalizeHttpUrlInput(rawUrl) : '';
        if (rawUrl && !safeUrl) {
          notify('Đường dẫn phụ phải là URL http:// hoặc https:// hợp lệ.', 'error');
          if (urlInput) urlInput.focus();
          return;
        }

        global.StudyStore.saveViamLabItem({
          title: title,
          kind: kindSelect ? kindSelect.value : 'task',
          url: safeUrl,
          note: noteInput ? noteInput.value.trim() : ''
        });

        formEl.reset();
        activeFilter = 'all';
        render();
        notify('Đã lưu mục mới vào không gian VIAM LAB.', 'success');
      });
    }

    var filterGroup = byId('viamLabFilterGroup');
    if (filterGroup) {
      filterGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-viamlab-filter]');
        if (!btn) return;
        activeFilter = btn.getAttribute('data-viamlab-filter') || 'all';
        render();
      });
    }

    var listEl = byId('viamLabItemsList');
    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-action]');
        if (!actionBtn || !global.StudyStore) return;

        var action = actionBtn.getAttribute('data-action');
        var id = actionBtn.getAttribute('data-id');
        if (!id) return;

        if (action === 'toggle-vlab') {
          global.StudyStore.toggleViamLabItemDone(id);
        } else if (action === 'delete-vlab') {
          global.StudyStore.deleteViamLabItem(id);
          notify('Đã xóa mục khỏi VIAM LAB.', 'success');
        }
      });
    }

    if (global.StudyStore && typeof global.StudyStore.on === 'function') {
      global.StudyStore.on('viamlab:changed', render);
      global.StudyStore.on('state:changed', function (detail) {
        if (detail && (detail.domain === 'import' || detail.domain === 'system')) {
          render();
        }
      });
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;
    bindEvents();
    render();
  }

  global.StudyViamLab = Object.freeze({
    init: init,
    render: render
  });
})(typeof window !== 'undefined' ? window : globalThis);

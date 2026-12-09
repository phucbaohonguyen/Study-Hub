/**
 * Study Hub — ISO 8601 Weekly Timetable & Live Exam Countdown Module (window.StudySchedule)
 * Quản lý Thời khóa biểu tuần chuẩn ISO (7 cột Desktop / Day Tabs Mobile, lọc cơ sở CS1/CS2,
 * môn chưa xếp lịch cố định) và Lịch thi đếm ngược từng giây (Top Banner + Hero Card + 3 cấp độ gấp).
 */
(function (global) {
  'use strict';

  var initialized = false;

  // Timetable state
  var activeSemester = 'HK262';
  var academicWeek = 1;
  var viewIsoYear = 2026;
  var viewWeek = 1;
  var selectedDay = 2;
  var showAllWeeks = false;
  var campusFilter = 'all';

  // Exams & live countdown state
  var examTypeFilter = 'all';
  var topBannerExamRef = null;
  var heroExamRef = null;
  var countdownTimerId = null;
  var lastDayKeySnapshot = '';

  // Auto-fill tracking in modals
  var lastSlotAutoSubject = null;
  var lastExamAutoSubject = null;

  // ============================================================================
  // SAFE HELPERS
  // ============================================================================

  function byId(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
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

  function formatDateVN(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '--/--/----';
    var parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function extractSlotSortOrder(slot) {
    if (slot.time) {
      var timeMatch = String(slot.time).match(/(\d{1,2}):(\d{2})/);
      if (timeMatch) {
        return Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
      }
    }
    if (slot.periods) {
      var periodMatch = String(slot.periods).match(/(\d+)/);
      if (periodMatch) {
        return Number(periodMatch[1]) * 60;
      }
    }
    return 9999;
  }

  function jumpToCourseDocs(item) {
    if (!item || !global.StudyApp) return;
    global.StudyApp.jumpToDocsForCourse({
      subjectId: item.subjectId || (item.subject && item.subject.id) || '',
      code: item.code || '',
      name: item.name || ''
    });
  }

  // ============================================================================
  // 1. TIMETABLE RENDERING (#viewTimetable)
  // ============================================================================

  function getActiveSemesterMeta() {
    if (!global.StudyStore || typeof global.StudyStore.getSemesterById !== 'function') return null;
    return global.StudyStore.getSemesterById(activeSemester);
  }

  function stepIsoWeek(deltaWeeks) {
    if (!global.StudyStore) return;
    var sem = getActiveSemesterMeta();
    if (sem && sem.weekMode === 'academic') {
      var maxW = sem.maxWeeks || 18;
      academicWeek = Math.max(1, Math.min(maxW, academicWeek + deltaWeeks));
      showAllWeeks = false;
      renderTimetable();
      return;
    }
    var dates = global.StudyStore.getWeekDates(viewIsoYear, viewWeek);
    var monday = dates[0].date;
    var targetDate = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + deltaWeeks * 7
    );
    var nextInfo = global.StudyStore.getIsoWeekInfo(targetDate);
    viewIsoYear = nextInfo.isoYear;
    viewWeek = nextInfo.week;
    showAllWeeks = false;
    renderTimetable();
  }

  function jumpToTodayWeek() {
    if (!global.StudyStore) return;
    var today = global.StudyStore.getIsoWeekInfo(new Date());
    var sem = getActiveSemesterMeta();
    selectedDay = today.day;
    showAllWeeks = false;

    if (sem && sem.weekMode === 'academic') {
      if (sem.week1Monday) {
        var parts = sem.week1Monday.split('-').map(Number);
        var w1Utc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
        var nowD = new Date();
        var todayUtc = Date.UTC(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
        var diffDays = Math.floor((todayUtc - w1Utc) / 86400000);
        if (diffDays >= 0) {
          academicWeek = Math.min(sem.maxWeeks || 18, Math.floor(diffDays / 7) + 1);
        } else {
          academicWeek = 1;
        }
      } else {
        academicWeek = 1;
      }
      renderTimetable();
      return;
    }

    viewIsoYear = today.isoYear;
    viewWeek = today.week;
    renderTimetable();
  }

  function slotMatchesActiveWeek(slot) {
    if (showAllWeeks) return true;
    if (!Array.isArray(slot.weeks) || slot.weeks.length === 0) return true;
    var sem = getActiveSemesterMeta();
    var targetWeek = (sem && sem.weekMode === 'academic') ? academicWeek : viewWeek;
    return slot.weeks.indexOf(targetWeek) >= 0;
  }

  function buildSlotCardHtml(slot) {
    var subColor = sanitizeColor(slot.subject ? slot.subject.color : '#4f46e5');
    var campusClass = slot.campus === 'CS2' ? 'campus-cs2' : 'campus-cs1';
    var timeLabel = slot.time || (slot.day === null ? 'Chờ phân lịch' : 'Cả buổi');
    var sType = slot.sessionType || (slot.day === null ? 'PENDING' : 'LT');
    var typeBadgeStyle = sType === 'BT/TN'
      ? 'background:rgba(217,119,6,0.14);color:#b45309;'
      : (sType === 'PENDING'
        ? 'background:rgba(124,58,237,0.14);color:#6d28d9;'
        : (sType === 'SHSV'
          ? 'background:rgba(100,116,139,0.15);color:var(--text-secondary);'
          : 'background:rgba(79,70,229,0.12);color:var(--brand-primary);'));

    return (
      '<article class="slot-card" style="--subject-color: ' +
      subColor +
      ';" data-slot-id="' +
      escapeHtml(slot.id) +
      '">' +
      '<div class="slot-card-top">' +
      '<span class="slot-time-badge">' +
      escapeHtml(timeLabel) +
      '</span>' +
      '<span style="display:inline-flex;align-items:center;gap:4px;">' +
      '<span class="badge mono" style="padding:2px 6px;font-size:0.65rem;' + typeBadgeStyle + '">' +
      escapeHtml(sType === 'PENDING' ? '⏳ Pending' : sType) +
      '</span>' +
      (slot.periods
        ? '<span class="slot-periods">Tiết ' + escapeHtml(slot.periods) + '</span>'
        : '') +
      '</span>' +
      '</div>' +
      '<h3 class="slot-title">' +
      escapeHtml(slot.name) +
      '</h3>' +
      '<div class="slot-code-line">' +
      escapeHtml(slot.code || 'HỌC PHẦN') +
      (slot.group ? ' • Nhóm ' + escapeHtml(slot.group) : '') +
      (slot.credits ? ' • ' + slot.credits + ' TC' : '') +
      '</div>' +
      '<div class="slot-location-row">' +
      '<span class="campus-badge ' +
      campusClass +
      '">' +
      escapeHtml(slot.campus) +
      '</span>' +
      (slot.room ? '<span>🏫 ' + escapeHtml(slot.room) + '</span>' : '') +
      (slot.weeksLabel
        ? '<span class="mono" style="font-size:0.68rem;color:var(--text-muted);">Tuần ' +
          escapeHtml(slot.weeksLabel) +
          '</span>'
        : '') +
      '</div>' +
      (slot.lecturer
        ? '<p class="slot-note" style="color:var(--text-secondary);">👤 GV: ' + escapeHtml(slot.lecturer) + '</p>'
        : '') +
      (slot.note ? '<p class="slot-note">' + escapeHtml(slot.note) + '</p>' : '') +
      '<div class="slot-card-actions">' +
      '<button type="button" class="btn btn-xs btn-soft" data-slot-action="docs" data-slot-id="' +
      escapeHtml(slot.id) +
      '">📚 Tài liệu</button>' +
      '<div style="display:inline-flex;gap:4px;">' +
      '<button type="button" class="card-action-btn" data-slot-action="edit" data-slot-id="' +
      escapeHtml(slot.id) +
      '" title="Chỉnh sửa ca học" aria-label="Chỉnh sửa ca học">✏️</button>' +
      '<button type="button" class="card-action-btn delete-btn" data-slot-action="delete" data-slot-id="' +
      escapeHtml(slot.id) +
      '" title="Xóa ca học" aria-label="Xóa ca học">🗑️</button>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderTodayBanner() {
    if (!global.StudyStore) return;
    var titleEl = byId('todayBannerTitle');
    var metaEl = byId('todayBannerMeta');
    var slotsWrap = byId('todayBannerSlots');
    if (!slotsWrap) return;

    var now = new Date();
    var realToday = global.StudyStore.getIsoWeekInfo(now);
    var realWeekDates = global.StudyStore.getWeekDates(realToday.isoYear, realToday.week);
    var todayDateItem = realWeekDates.find(function (d) {
      return d.day === realToday.day;
    });
    var dayName = global.StudyStore.DAY_LABELS[realToday.day]
      ? global.StudyStore.DAY_LABELS[realToday.day].label
      : 'Hôm nay';

    if (titleEl) {
      titleEl.textContent =
        '📍 Lịch học hôm nay — ' +
        dayName +
        (todayDateItem ? ' (' + todayDateItem.fullDisplay + ')' : '');
    }
    if (metaEl) {
      metaEl.textContent = 'Tuần ISO ' + pad2(realToday.week);
    }

    var todaySlots = (typeof global.StudyStore.getSlotsForDate === 'function'
      ? global.StudyStore.getSlotsForDate(now)
      : [])
      .sort(function (a, b) {
        return extractSlotSortOrder(a) - extractSlotSortOrder(b);
      });

    if (todaySlots.length === 0) {
      slotsWrap.innerHTML =
        '<span style="font-size:var(--text-sm);color:var(--text-secondary);">🎉 Hôm nay không có lịch học cố định trên lớp — thời điểm lý tưởng để ôn tập hoặc bật Focus Pomodoro!</span>';
      return;
    }

    var html = '';
    for (var i = 0; i < todaySlots.length; i++) {
      var sl = todaySlots[i];
      var cBadge = sl.campus === 'CS2' ? 'campus-cs2' : 'campus-cs1';
      html +=
        '<div class="today-slot-pill">' +
        '<strong class="mono" style="color:var(--brand-primary);">' +
        escapeHtml(sl.time || ('Tiết ' + sl.periods)) +
        '</strong>' +
        '<span><strong>' +
        escapeHtml(sl.code ? sl.code + ' • ' : '') +
        escapeHtml(sl.name) +
        '</strong></span>' +
        (sl.room ? '<span>🏫 ' + escapeHtml(sl.room) + '</span>' : '') +
        '<span class="campus-badge ' +
        cBadge +
        '">' +
        escapeHtml(sl.campus) +
        '</span>' +
        '<button type="button" class="btn btn-xs btn-soft" data-slot-action="docs" data-slot-id="' +
        escapeHtml(sl.id) +
        '">📚 Tài liệu</button>' +
        '</div>';
    }
    slotsWrap.innerHTML = html;
  }

  function renderTimetable() {
    if (!global.StudyStore) return;

    var semSelect = byId('timetableSemesterFilter');
    if (semSelect && semSelect.value !== activeSemester) {
      semSelect.value = activeSemester;
    }

    var sem = getActiveSemesterMeta();
    var allSlots = global.StudyStore.getTimetable({ semester: activeSemester });
    renderTodayBanner();

    var subheadingEl = byId('timetableSubheading');
    if (subheadingEl && sem) {
      subheadingEl.textContent = sem.weekMode === 'academic'
        ? sem.name + ' • ' + (sem.totalCredits || 19) + ' TC • Phân tách LT & BT/TN và liên kết 1-chạm tới tài liệu môn'
        : sem.name + ' • Lịch học theo tuần chuẩn ISO 8601, phòng học, cơ sở và liên kết tài liệu môn';
    }

    var isAcademic = Boolean(sem && sem.weekMode === 'academic');
    var weekDates = isAcademic
      ? global.StudyStore.getAcademicWeekDates(sem.week1Monday, academicWeek)
      : global.StudyStore.getWeekDates(viewIsoYear, viewWeek);

    var weekLabelEl = byId('timetableWeekLabel');
    var dateRangeEl = byId('timetableDateRange');
    var btnAllWeeks = byId('btnToggleAllWeeks');

    if (showAllWeeks) {
      if (weekLabelEl) weekLabelEl.textContent = 'Toàn bộ ' + activeSemester;
      if (dateRangeEl) dateRangeEl.textContent = isAcademic ? 'Tuần 1 – ' + (sem.maxWeeks || 18) + ' (Nghỉ Tết: T4–5, Dự trữ: T10)' : 'Tất cả các tuần ISO';
    } else if (isAcademic) {
      if (weekLabelEl) weekLabelEl.textContent = 'Tuần HK ' + pad2(academicWeek) + ' / ' + (sem.maxWeeks || 18);
      if (dateRangeEl) {
        dateRangeEl.textContent = sem.week1Monday && weekDates.length === 7
          ? weekDates[0].dayMonth + ' – ' + weekDates[6].fullDisplay
          : 'Chờ xác nhận ngày Thứ Hai Tuần 1';
      }
    } else {
      if (weekLabelEl) weekLabelEl.textContent = 'Tuần ' + pad2(viewWeek) + ' • ' + viewIsoYear;
      if (dateRangeEl && weekDates.length === 7) {
        dateRangeEl.textContent = weekDates[0].dayMonth + ' – ' + weekDates[6].fullDisplay;
      }
    }

    if (btnAllWeeks) {
      btnAllWeeks.setAttribute('aria-pressed', String(showAllWeeks));
      btnAllWeeks.classList.toggle('btn-primary', showAllWeeks);
      btnAllWeeks.classList.toggle('btn-outline', !showAllWeeks);
    }

    var campusFiltered = allSlots.filter(function (s) {
      return campusFilter === 'all' || s.campus === campusFilter;
    });

    for (var i = 0; i < weekDates.length; i++) {
      var dInfo = weekDates[i];
      var dayNum = dInfo.day; // 2..8

      var daySlots = campusFiltered
        .filter(function (s) {
          return s.day === dayNum && slotMatchesActiveWeek(s);
        })
        .sort(function (a, b) {
          return extractSlotSortOrder(a) - extractSlotSortOrder(b);
        });

      var isTodayHighlight = dInfo.isToday && !showAllWeeks;
      var isSelected = dayNum === selectedDay;

      var tabBtn = byId('dayTab' + dayNum);
      if (tabBtn) {
        tabBtn.classList.toggle('is-active', isSelected);
        tabBtn.classList.toggle('is-selected-day', isSelected);
        tabBtn.classList.toggle('is-today', isTodayHighlight);
        tabBtn.classList.toggle('has-classes', daySlots.length > 0);
        tabBtn.setAttribute('aria-selected', String(isSelected));

        var tabDateEl = tabBtn.querySelector('.day-tab-date');
        if (tabDateEl) {
          tabDateEl.textContent = showAllWeeks ? 'Cả kỳ' : dInfo.dayMonth;
        }
      }

      var colEl = byId('timetableDay' + dayNum);
      if (colEl) {
        colEl.classList.toggle('is-selected-day', isSelected);
        colEl.classList.toggle('is-active', isSelected);
        colEl.classList.toggle('is-today', isTodayHighlight);

        var headerEl = colEl.querySelector('.day-col-header');
        if (headerEl) {
          headerEl.innerHTML =
            '<span class="day-col-name">' +
            escapeHtml(dInfo.label) +
            '</span>' +
            '<span style="display:inline-flex;align-items:center;gap:6px;">' +
            (isTodayHighlight ? '<span class="today-tag">Hôm nay</span>' : '') +
            '<span class="day-col-date">' +
            escapeHtml(showAllWeeks ? 'Mọi tuần' : dInfo.dayMonth) +
            '</span>' +
            '</span>';
        }

        var listWrap = colEl.querySelector('.day-slots-list');
        if (listWrap) {
          if (daySlots.length === 0) {
            listWrap.innerHTML = '<div class="day-empty-slot">Trống lịch</div>';
          } else {
            var cardsHtml = '';
            for (var k = 0; k < daySlots.length; k++) {
              cardsHtml += buildSlotCardHtml(daySlots[k]);
            }
            listWrap.innerHTML = cardsHtml;
          }
        }
      }
    }

    var unscheduled = campusFiltered.filter(function (s) {
      return s.day === null;
    });
    var unscheduledSection = byId('unscheduledSection');
    var unscheduledCount = byId('unscheduledCount');
    var unscheduledList = byId('unscheduledList');

    if (unscheduledSection) {
      if (unscheduled.length === 0) {
        unscheduledSection.classList.add('is-hidden');
      } else {
        unscheduledSection.classList.remove('is-hidden');
        if (unscheduledCount) unscheduledCount.textContent = String(unscheduled.length);
        if (unscheduledList) {
          var unHtml = '';
          for (var u = 0; u < unscheduled.length; u++) {
            unHtml += buildSlotCardHtml(unscheduled[u]);
          }
          unscheduledList.innerHTML = unHtml;
        }
      }
    }
  }

  // ============================================================================
  // 2. SLOT MODAL (#slotModal)
  // ============================================================================

  function openSlotModal(slotId, triggerEl) {
    if (!global.StudyStore || !global.StudyApp) return;
    if (global.StudyDocs && typeof global.StudyDocs.syncAllSubjectSelects === 'function') {
      global.StudyDocs.syncAllSubjectSelects();
    }

    var editing = slotId ? global.StudyStore.getTimetableSlotById(slotId) : null;
    lastSlotAutoSubject = null;

    var titleEl = byId('slotModalTitle');
    var idInput = byId('slotFormId');
    var semSelect = byId('slotFormSemester');
    var typeSelect = byId('slotFormSessionType');
    var subSelect = byId('slotFormSubject');
    var codeInput = byId('slotFormCode');
    var groupInput = byId('slotFormGroup');
    var nameInput = byId('slotFormName');
    var daySelect = byId('slotFormDay');
    var campusSelect = byId('slotFormCampus');
    var periodsInput = byId('slotFormPeriods');
    var timeInput = byId('slotFormTime');
    var roomInput = byId('slotFormRoom');
    var weeksInput = byId('slotFormWeeks');
    var noteInput = byId('slotFormNote');
    var deleteBtn = byId('btnDeleteSlotModal');

    if (editing) {
      if (titleEl) titleEl.textContent = 'Chỉnh sửa ca học';
      if (idInput) idInput.value = editing.id;
      if (semSelect) semSelect.value = editing.semester || activeSemester;
      if (typeSelect) typeSelect.value = editing.sessionType || 'LT';
      if (subSelect) subSelect.value = editing.subjectId || '';
      if (codeInput) codeInput.value = editing.code || '';
      if (groupInput) groupInput.value = editing.group || '';
      if (nameInput) nameInput.value = editing.name || '';
      if (daySelect) daySelect.value = editing.day !== null ? String(editing.day) : '';
      if (campusSelect) campusSelect.value = editing.campus || 'CS1';
      if (periodsInput) periodsInput.value = editing.periods || '';
      if (timeInput) timeInput.value = editing.time || '';
      if (roomInput) roomInput.value = editing.room || '';
      if (weeksInput) weeksInput.value = editing.weeksLabel || '';
      if (noteInput) noteInput.value = editing.note || '';
      if (deleteBtn) deleteBtn.classList.remove('is-hidden');
    } else {
      if (titleEl) titleEl.textContent = 'Thêm ca học vào Thời khóa biểu';
      if (idInput) idInput.value = '';
      if (semSelect) semSelect.value = activeSemester;
      if (typeSelect) typeSelect.value = 'LT';
      if (subSelect) subSelect.value = '';
      if (codeInput) codeInput.value = '';
      if (groupInput) groupInput.value = '';
      if (nameInput) nameInput.value = '';
      if (daySelect) daySelect.value = String(selectedDay || 2);
      if (campusSelect) campusSelect.value = campusFilter === 'CS2' ? 'CS2' : 'CS1';
      if (periodsInput) periodsInput.value = '';
      if (timeInput) timeInput.value = '';
      if (roomInput) roomInput.value = '';
      if (weeksInput) weeksInput.value = '36-52';
      if (noteInput) noteInput.value = '';
      if (deleteBtn) deleteBtn.classList.add('is-hidden');
    }

    global.StudyApp.openModal('slotModal', triggerEl);
  }

  function confirmAndDeleteSlot(slotId, triggerEl, closeAfter) {
    if (!global.StudyStore || !global.StudyApp) return;
    var slot = global.StudyStore.getTimetableSlotById(slotId);
    if (!slot) return;

    global.StudyApp.confirmDialog({
      title: 'Xóa ca học',
      message:
        'Bạn có chắc chắn muốn xóa ca học "' +
        slot.name +
        '" (' +
        slot.dayLabel +
        ') khỏi Thời khóa biểu?',
      confirmText: 'Xóa ca học',
      danger: true,
      triggerEl: triggerEl
    }).then(function (confirmed) {
      if (!confirmed) return;
      global.StudyStore.deleteTimetableSlot(slotId);
      if (closeAfter) {
        global.StudyApp.closeModal('slotModal');
      }
      notify('Đã xóa ca học "' + slot.name + '".', 'info');
    });
  }

  // ============================================================================
  // 3. EXAMS & ZERO-THRASH LIVE COUNTDOWN (#viewExams + #topExamBanner)
  // ============================================================================

  function setUrgencyClass(el, urgency) {
    if (!el) return;
    el.classList.remove('urgency-urgent', 'urgency-warning', 'urgency-calm', 'urgency-past');
    el.classList.add('urgency-' + (urgency || 'calm'));
  }

  function computeCountdownParts(targetStartMs, nowMs) {
    var diffSec = Math.max(0, Math.floor((targetStartMs - nowMs) / 1000));
    var days = Math.floor(diffSec / 86400);
    var hours = Math.floor((diffSec % 86400) / 3600);
    var minutes = Math.floor((diffSec % 3600) / 60);
    var seconds = diffSec % 60;
    return {
      days: pad2(days),
      hours: pad2(hours),
      minutes: pad2(minutes),
      seconds: pad2(seconds)
    };
  }

  function setTextIfChanged(id, val) {
    var el = byId(id);
    if (el && el.textContent !== val) {
      el.textContent = val;
    }
  }

  function tickCountdownDigitsOnly() {
    if (!global.StudyStore) return;
    var now = Date.now();

    var currentDayKey = global.StudyStore.getTodayKey(new Date(now));
    if (lastDayKeySnapshot && currentDayKey !== lastDayKeySnapshot) {
      lastDayKeySnapshot = currentDayKey;
      renderTimetable();
      renderExams();
      if (global.StudyApp) global.StudyApp.refreshGlobalBadgesAndStats();
      return;
    }

    if (
      (topBannerExamRef && now > topBannerExamRef.endAtMs) ||
      (heroExamRef && now > heroExamRef.endAtMs)
    ) {
      renderExams();
      if (global.StudyApp) global.StudyApp.refreshGlobalBadgesAndStats();
      return;
    }

    if (topBannerExamRef) {
      var topParts = computeCountdownParts(topBannerExamRef.startAtMs, now);
      setTextIfChanged('topBannerDays', topParts.days);
      setTextIfChanged('topBannerHours', topParts.hours);
      setTextIfChanged('topBannerMins', topParts.minutes);
      setTextIfChanged('topBannerSecs', topParts.seconds);
    }

    if (heroExamRef) {
      var heroParts = computeCountdownParts(heroExamRef.startAtMs, now);
      setTextIfChanged('heroDays', heroParts.days);
      setTextIfChanged('heroHours', heroParts.hours);
      setTextIfChanged('heroMinutes', heroParts.minutes);
      setTextIfChanged('heroSeconds', heroParts.seconds);

      if (now >= heroExamRef.startAtMs && now <= heroExamRef.endAtMs) {
        setTextIfChanged('heroExamUrgencyBadge', '🔥 Đang diễn ra');
      } else if (now < heroExamRef.startAtMs) {
        var dNum = Number(heroParts.days);
        var hNum = Number(heroParts.hours);
        var mNum = Number(heroParts.minutes);
        var nowDate = new Date(now);
        var exDate = new Date(heroExamRef.startAtMs);
        var sameDay =
          nowDate.getFullYear() === exDate.getFullYear() &&
          nowDate.getMonth() === exDate.getMonth() &&
          nowDate.getDate() === exDate.getDate();
        var liveBadge = '';
        if (dNum === 0) {
          liveBadge = hNum > 0
            ? (sameDay ? 'Hôm nay • còn ' : 'Còn ') + hNum + 'g ' + heroParts.minutes + 'p'
            : (sameDay ? 'Hôm nay • còn ' : 'Còn ') + Math.max(1, mNum) + ' phút';
        } else if (dNum === 1) {
          liveBadge = hNum > 0 ? 'Còn 1 ngày ' + hNum + 'g' : 'Còn 1 ngày';
        } else {
          liveBadge = 'Còn ' + dNum + ' ngày';
        }
        setTextIfChanged('heroExamUrgencyBadge', liveBadge);
      }
    }
  }

  function buildExamCardHtml(exam) {
    var typeMeta = exam.typeMeta || { badgeClass: 'exam-ck', label: 'Cuối kỳ' };
    var campusClass = exam.campus === 'CS2' ? 'campus-cs2' : 'campus-cs1';
    var campusFull = exam.campus === 'CS2' ? 'CS2 (Dĩ An)' : 'CS1 (LTK)';

    return (
      '<article class="exam-card urgency-' +
      escapeHtml(exam.urgency) +
      '" data-exam-id="' +
      escapeHtml(exam.id) +
      '">' +
      '<div class="exam-card-header">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">' +
      '<span class="badge ' +
      escapeHtml(typeMeta.badgeClass) +
      '">' +
      escapeHtml(typeMeta.label) +
      '</span>' +
      '<span class="campus-badge ' +
      campusClass +
      '">' +
      escapeHtml(exam.campus) +
      '</span>' +
      '</div>' +
      '<span class="urgency-pill urgency-' +
      escapeHtml(exam.urgency) +
      '">' +
      escapeHtml(exam.countdownText) +
      '</span>' +
      '</div>' +
      '<div>' +
      '<h3 class="exam-card-title">' +
      escapeHtml(exam.name) +
      '</h3>' +
      '<div class="slot-code-line" style="margin-top:2px;">' +
      escapeHtml(exam.code || 'MÔN THI') +
      (exam.group ? ' • Nhóm ' + escapeHtml(exam.group) : '') +
      '</div>' +
      '</div>' +
      '<div class="exam-meta-grid">' +
      '<div class="exam-meta-item">' +
      '<span class="exam-meta-label">Ngày thi</span>' +
      '<span class="exam-meta-val mono">📅 ' +
      escapeHtml(formatDateVN(exam.date)) +
      '</span>' +
      '</div>' +
      '<div class="exam-meta-item">' +
      '<span class="exam-meta-label">Giờ &amp; Thời lượng</span>' +
      '<span class="exam-meta-val mono">⏰ ' +
      escapeHtml(exam.startTime) +
      ' (' +
      Number(exam.duration || 90) +
      'p)</span>' +
      '</div>' +
      '<div class="exam-meta-item">' +
      '<span class="exam-meta-label">Phòng thi</span>' +
      '<span class="exam-meta-val">🏫 ' +
      escapeHtml(exam.room || 'Chưa cập nhật') +
      '</span>' +
      '</div>' +
      '<div class="exam-meta-item">' +
      '<span class="exam-meta-label">Cơ sở</span>' +
      '<span class="exam-meta-val">📍 ' +
      escapeHtml(campusFull) +
      '</span>' +
      '</div>' +
      '</div>' +
      (exam.materialsNote
        ? '<div class="exam-materials-box">📋 ' + escapeHtml(exam.materialsNote) + '</div>'
        : '') +
      '<div class="exam-card-footer">' +
      '<button type="button" class="btn btn-xs btn-soft" data-exam-action="docs" data-exam-id="' +
      escapeHtml(exam.id) +
      '">📚 Ôn tài liệu môn này</button>' +
      '<div style="display:inline-flex;gap:4px;">' +
      '<button type="button" class="card-action-btn" data-exam-action="edit" data-exam-id="' +
      escapeHtml(exam.id) +
      '" title="Chỉnh sửa lịch thi" aria-label="Chỉnh sửa lịch thi">✏️</button>' +
      '<button type="button" class="card-action-btn delete-btn" data-exam-action="delete" data-exam-id="' +
      escapeHtml(exam.id) +
      '" title="Xóa lịch thi" aria-label="Xóa lịch thi">🗑️</button>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderTopExamBanner(nextExam) {
    var banner = byId('topExamBanner');
    if (!banner) return;

    topBannerExamRef = nextExam || null;
    if (!nextExam) {
      banner.classList.add('is-hidden');
      return;
    }

    banner.classList.remove('is-hidden');
    setUrgencyClass(banner, nextExam.urgency);

    var badgeEl = byId('topBannerBadge');
    var titleEl = byId('topBannerExamTitle');
    var metaEl = byId('topBannerExamMeta');

    var typeMeta = nextExam.typeMeta || { badgeClass: 'exam-ck', label: 'Cuối kỳ' };
    if (badgeEl) {
      badgeEl.className = 'badge ' + typeMeta.badgeClass;
      badgeEl.textContent = typeMeta.label;
    }
    if (titleEl) {
      titleEl.textContent = (nextExam.code ? nextExam.code + ' — ' : '') + nextExam.name;
    }
    if (metaEl) {
      metaEl.textContent =
        formatDateVN(nextExam.date) +
        ' • ' +
        nextExam.startTime +
        (nextExam.room ? ' • Phòng ' + nextExam.room : '') +
        ' (' +
        nextExam.campus +
        ')';
    }
  }

  function renderHeroExamCard(heroExam) {
    var heroCard = byId('examHeroCard');
    if (!heroCard) return;

    heroExamRef = heroExam || null;
    if (!heroExam) {
      heroCard.classList.add('is-hidden');
      return;
    }

    heroCard.classList.remove('is-hidden');
    setUrgencyClass(heroCard, heroExam.urgency);

    var typeBadge = byId('heroExamTypeBadge');
    var urgencyBadge = byId('heroExamUrgencyBadge');
    var campusBadge = byId('heroExamCampusBadge');
    var titleEl = byId('heroExamTitle');
    var codeMeta = byId('heroExamCodeMeta');
    var datePill = byId('heroExamDatePill');
    var timePill = byId('heroExamTimePill');
    var roomPill = byId('heroExamRoomPill');
    var materialsBox = byId('heroExamMaterials');

    var typeMeta = heroExam.typeMeta || { badgeClass: 'exam-ck', label: 'Cuối kỳ' };
    if (typeBadge) {
      typeBadge.className = 'badge ' + typeMeta.badgeClass;
      typeBadge.textContent = typeMeta.label;
    }
    if (urgencyBadge) {
      urgencyBadge.className = 'urgency-pill urgency-' + heroExam.urgency;
      urgencyBadge.textContent = heroExam.countdownText;
    }
    if (campusBadge) {
      campusBadge.className =
        'campus-badge ' + (heroExam.campus === 'CS2' ? 'campus-cs2' : 'campus-cs1');
      campusBadge.textContent = heroExam.campus === 'CS2' ? 'CS2 • Dĩ An' : 'CS1 • Lý Thường Kiệt';
    }
    if (titleEl) {
      titleEl.textContent = heroExam.name;
    }
    if (codeMeta) {
      codeMeta.textContent =
        (heroExam.code || 'MÔN THI') + (heroExam.group ? ' • Nhóm ' + heroExam.group : '');
    }
    if (datePill) {
      datePill.textContent = '📅 ' + formatDateVN(heroExam.date);
    }
    if (timePill) {
      timePill.textContent = '⏰ ' + heroExam.startTime + ' (' + heroExam.duration + ' phút)';
    }
    if (roomPill) {
      roomPill.textContent = '🏫 Phòng ' + (heroExam.room || 'Chưa báo');
    }
    if (materialsBox) {
      if (heroExam.materialsNote) {
        materialsBox.classList.remove('is-hidden');
        materialsBox.textContent = '📋 Lưu ý phòng thi & tài liệu: ' + heroExam.materialsNote;
      } else {
        materialsBox.classList.remove('is-hidden');
        materialsBox.textContent = '📋 Lưu ý phòng thi & tài liệu: Mang thẻ sinh viên và dụng cụ làm bài theo quy chế.';
      }
    }
  }

  function renderExams() {
    if (!global.StudyStore) return;
    var now = Date.now();
    lastDayKeySnapshot = global.StudyStore.getTodayKey(new Date(now));

    var split = global.StudyStore.getSplitExams(now);
    var allUpcoming = split.upcoming;
    var allPast = split.past;

    renderTopExamBanner(allUpcoming.length > 0 ? allUpcoming[0] : null);

    var filteredUpcoming =
      examTypeFilter === 'all'
        ? allUpcoming
        : allUpcoming.filter(function (e) { return e.type === examTypeFilter; });

    var filteredPast =
      examTypeFilter === 'all'
        ? allPast
        : allPast.filter(function (e) { return e.type === examTypeFilter; });

    var heroEmpty = byId('examHeroEmpty');
    var upcomingSection = byId('upcomingExamsSection');
    var upcomingCount = byId('upcomingExamsCount');
    var upcomingGrid = byId('upcomingExamsGrid');
    var examsEmptyState = byId('examsEmptyState');

    if (allUpcoming.length === 0) {
      renderHeroExamCard(null);
      if (heroEmpty) heroEmpty.classList.remove('is-hidden');
      if (upcomingSection) upcomingSection.classList.add('is-hidden');
    } else {
      if (heroEmpty) heroEmpty.classList.add('is-hidden');
      if (upcomingSection) upcomingSection.classList.remove('is-hidden');
      if (upcomingCount) upcomingCount.textContent = String(filteredUpcoming.length);

      if (filteredUpcoming.length === 0) {
        renderHeroExamCard(null);
        if (upcomingGrid) upcomingGrid.innerHTML = '';
        if (examsEmptyState) examsEmptyState.classList.remove('is-hidden');
      } else {
        renderHeroExamCard(filteredUpcoming[0]);
        if (examsEmptyState) examsEmptyState.classList.add('is-hidden');
        if (upcomingGrid) {
          var upHtml = '';
          for (var i = 0; i < filteredUpcoming.length; i++) {
            upHtml += buildExamCardHtml(filteredUpcoming[i]);
          }
          upcomingGrid.innerHTML = upHtml;
        }
      }
    }

    var pastDetails = byId('pastExamsDetails');
    var pastCount = byId('pastExamsCount');
    var pastList = byId('pastExamsList');

    if (pastDetails) {
      if (filteredPast.length === 0) {
        pastDetails.classList.add('is-hidden');
      } else {
        pastDetails.classList.remove('is-hidden');
        if (pastCount) pastCount.textContent = String(filteredPast.length);
        if (pastList) {
          var pHtml = '';
          for (var p = 0; p < filteredPast.length; p++) {
            pHtml += buildExamCardHtml(filteredPast[p]);
          }
          pastList.innerHTML = pHtml;
        }
      }
    }

    tickCountdownDigitsOnly();
  }

  // ============================================================================
  // 4. EXAM MODAL (#examModal)
  // ============================================================================

  function openExamModal(examId, triggerEl) {
    if (!global.StudyStore || !global.StudyApp) return;
    if (global.StudyDocs && typeof global.StudyDocs.syncAllSubjectSelects === 'function') {
      global.StudyDocs.syncAllSubjectSelects();
    }

    var editing = examId ? global.StudyStore.getExamById(examId) : null;
    lastExamAutoSubject = null;

    var titleEl = byId('examModalTitle');
    var idInput = byId('examFormId');
    var subSelect = byId('examFormSubject');
    var typeSelect = byId('examFormType');
    var codeInput = byId('examFormCode');
    var groupInput = byId('examFormGroup');
    var nameInput = byId('examFormName');
    var dateInput = byId('examFormDate');
    var startInput = byId('examFormStartTime');
    var durInput = byId('examFormDuration');
    var roomInput = byId('examFormRoom');
    var campusSelect = byId('examFormCampus');
    var matInput = byId('examFormMaterials');
    var deleteBtn = byId('btnDeleteExamModal');

    if (editing) {
      if (titleEl) titleEl.textContent = 'Chỉnh sửa lịch thi / Bảo vệ BTL';
      if (idInput) idInput.value = editing.id;
      if (subSelect) subSelect.value = editing.subjectId || '';
      if (typeSelect) typeSelect.value = editing.type || 'CK';
      if (codeInput) codeInput.value = editing.code || '';
      if (groupInput) groupInput.value = editing.group || '';
      if (nameInput) nameInput.value = editing.name || '';
      if (dateInput) dateInput.value = editing.date || global.StudyStore.getTodayKey(new Date());
      if (startInput) startInput.value = editing.startTime || '07:30';
      if (durInput) durInput.value = String(editing.duration || 90);
      if (roomInput) roomInput.value = editing.room || '';
      if (campusSelect) campusSelect.value = editing.campus || 'CS1';
      if (matInput) matInput.value = editing.materialsNote || '';
      if (deleteBtn) deleteBtn.classList.remove('is-hidden');
    } else {
      if (titleEl) titleEl.textContent = 'Thêm lịch thi / Bảo vệ BTL';
      if (idInput) idInput.value = '';
      if (subSelect) subSelect.value = '';
      if (typeSelect) typeSelect.value = examTypeFilter !== 'all' ? examTypeFilter : 'CK';
      if (codeInput) codeInput.value = '';
      if (groupInput) groupInput.value = '';
      if (nameInput) nameInput.value = '';
      if (dateInput) dateInput.value = global.StudyStore.getTodayKey(new Date());
      if (startInput) startInput.value = '07:30';
      if (durInput) durInput.value = '90';
      if (roomInput) roomInput.value = '';
      if (campusSelect) campusSelect.value = 'CS1';
      if (matInput) matInput.value = '';
      if (deleteBtn) deleteBtn.classList.add('is-hidden');
    }

    global.StudyApp.openModal('examModal', triggerEl);
  }

  function confirmAndDeleteExam(examId, triggerEl, closeAfter) {
    if (!global.StudyStore || !global.StudyApp) return;
    var exam = global.StudyStore.getExamById(examId);
    if (!exam) return;

    global.StudyApp.confirmDialog({
      title: 'Xóa lịch thi',
      message:
        'Bạn có chắc chắn muốn xóa lịch thi "' +
        exam.name +
        '" (' +
        formatDateVN(exam.date) +
        ')?',
      confirmText: 'Xóa lịch thi',
      danger: true,
      triggerEl: triggerEl
    }).then(function (confirmed) {
      if (!confirmed) return;
      global.StudyStore.deleteExam(examId);
      if (closeAfter) {
        global.StudyApp.closeModal('examModal');
      }
      notify('Đã xóa lịch thi "' + exam.name + '".', 'info');
    });
  }

  // ============================================================================
  // 5. EVENT BINDINGS
  // ============================================================================

  function bindTimetableEvents() {
    var btnPrev = byId('btnPrevWeek');
    var btnNext = byId('btnNextWeek');
    var btnToday = byId('btnTodayWeek');
    var btnAllWeeks = byId('btnToggleAllWeeks');
    var semSelect = byId('timetableSemesterFilter');
    var campusSelect = byId('timetableCampusFilter');
    var mobileTabs = byId('mobileDayTabs');
    var btnOpenSlot = byId('btnOpenSlotModal');
    var viewTimetableEl = byId('viewTimetable');

    if (btnPrev) btnPrev.addEventListener('click', function () { stepIsoWeek(-1); });
    if (btnNext) btnNext.addEventListener('click', function () { stepIsoWeek(1); });
    if (btnToday) btnToday.addEventListener('click', jumpToTodayWeek);

    if (btnAllWeeks) {
      btnAllWeeks.addEventListener('click', function () {
        showAllWeeks = !showAllWeeks;
        renderTimetable();
      });
    }

    if (semSelect) {
      semSelect.addEventListener('change', function () {
        activeSemester = semSelect.value || 'HK262';
        showAllWeeks = false;
        academicWeek = 1;
        if (global.StudyStore) {
          global.StudyStore.setPreference('activeSemester', activeSemester);
        }
        renderTimetable();
      });
    }

    if (campusSelect) {
      campusSelect.addEventListener('change', function () {
        campusFilter = campusSelect.value || 'all';
        renderTimetable();
      });
    }

    if (mobileTabs) {
      mobileTabs.addEventListener('click', function (e) {
        var tab = e.target.closest('[data-day]');
        if (!tab) return;
        var dayNum = Number(tab.getAttribute('data-day'));
        if (dayNum >= 2 && dayNum <= 8) {
          selectedDay = dayNum;
          renderTimetable();
        }
      });
    }

    if (btnOpenSlot) {
      btnOpenSlot.addEventListener('click', function () {
        openSlotModal('', btnOpenSlot);
      });
    }

    if (viewTimetableEl) {
      viewTimetableEl.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-slot-action]');
        if (!actionBtn || !global.StudyStore) return;

        var action = actionBtn.getAttribute('data-slot-action');
        var slotId = actionBtn.getAttribute('data-slot-id');
        var slot = global.StudyStore.getTimetableSlotById(slotId);
        if (!slot) return;

        if (action === 'docs') {
          jumpToCourseDocs(slot);
        } else if (action === 'edit') {
          openSlotModal(slot.id, actionBtn);
        } else if (action === 'delete') {
          confirmAndDeleteSlot(slot.id, actionBtn, false);
        }
      });
    }

    var slotSubSelect = byId('slotFormSubject');
    var slotCodeInput = byId('slotFormCode');
    var slotNameInput = byId('slotFormName');
    var slotDeleteBtn = byId('btnDeleteSlotModal');
    var slotForm = byId('slotForm');

    if (slotSubSelect) {
      slotSubSelect.addEventListener('change', function () {
        if (!global.StudyStore) return;
        var sub = global.StudyStore.getSubjectById(slotSubSelect.value);
        if (!sub) return;
        if (
          slotCodeInput &&
          (!slotCodeInput.value.trim() ||
            (lastSlotAutoSubject && slotCodeInput.value.trim() === lastSlotAutoSubject.code))
        ) {
          slotCodeInput.value = sub.code || '';
        }
        if (
          slotNameInput &&
          (!slotNameInput.value.trim() ||
            (lastSlotAutoSubject && slotNameInput.value.trim() === lastSlotAutoSubject.name))
        ) {
          slotNameInput.value = sub.name || '';
        }
        lastSlotAutoSubject = sub;
      });
    }

    if (slotDeleteBtn) {
      slotDeleteBtn.addEventListener('click', function () {
        var idInput = byId('slotFormId');
        if (idInput && idInput.value) {
          confirmAndDeleteSlot(idInput.value, slotDeleteBtn, true);
        }
      });
    }

    if (slotForm) {
      slotForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore || !global.StudyApp) return;

        var idInput = byId('slotFormId');
        var cleanName = String(slotNameInput ? slotNameInput.value : '').trim();
        if (!cleanName) {
          notify('Vui lòng nhập tên học phần / buổi học.', 'warning');
          if (slotNameInput) slotNameInput.focus();
          return;
        }

        var dayVal = byId('slotFormDay') ? byId('slotFormDay').value : '';
        var parsedDay = dayVal ? Number(dayVal) : null;
        var isEdit = Boolean(idInput && idInput.value);

        var saved = global.StudyStore.saveTimetableSlot({
          id: isEdit ? idInput.value : undefined,
          semester: byId('slotFormSemester') ? byId('slotFormSemester').value : activeSemester,
          sessionType: byId('slotFormSessionType') ? byId('slotFormSessionType').value : 'LT',
          subjectId: slotSubSelect ? slotSubSelect.value : '',
          code: slotCodeInput ? slotCodeInput.value.trim().toUpperCase() : '',
          group: byId('slotFormGroup') ? byId('slotFormGroup').value.trim() : '',
          name: cleanName,
          day: parsedDay,
          campus: byId('slotFormCampus') ? byId('slotFormCampus').value : 'CS1',
          periods: byId('slotFormPeriods') ? byId('slotFormPeriods').value.trim() : '',
          time: byId('slotFormTime') ? byId('slotFormTime').value.trim() : '',
          room: byId('slotFormRoom') ? byId('slotFormRoom').value.trim() : '',
          weeks: byId('slotFormWeeks') ? byId('slotFormWeeks').value : '',
          note: byId('slotFormNote') ? byId('slotFormNote').value.trim() : ''
        });

        if (saved && saved.day >= 2 && saved.day <= 8) {
          selectedDay = saved.day;
        }

        global.StudyApp.closeModal('slotModal');
        if (saved) {
          notify(
            isEdit
              ? 'Đã cập nhật ca học "' + saved.name + '".'
              : 'Đã thêm ca học "' + saved.name + '".',
            'success'
          );
        }
      });
    }
  }

  function bindExamEvents() {
    var filterSelect = byId('examTypeFilter');
    var btnOpenExam = byId('btnOpenExamModal');
    var btnEmptyAddExam = byId('btnHeroEmptyAddExam');
    var btnBannerDocs = byId('btnBannerStudyDocs');
    var btnHeroDocs = byId('btnHeroStudyDocs');
    var btnHeroEdit = byId('btnHeroEditExam');
    var viewExamsEl = byId('viewExams');

    if (filterSelect) {
      filterSelect.addEventListener('change', function () {
        examTypeFilter = filterSelect.value || 'all';
        renderExams();
      });
    }

    if (btnOpenExam) {
      btnOpenExam.addEventListener('click', function () {
        openExamModal('', btnOpenExam);
      });
    }

    if (btnEmptyAddExam) {
      btnEmptyAddExam.addEventListener('click', function () {
        openExamModal('', btnEmptyAddExam);
      });
    }

    if (btnBannerDocs) {
      btnBannerDocs.addEventListener('click', function () {
        if (topBannerExamRef) {
          jumpToCourseDocs(topBannerExamRef);
        }
      });
    }

    if (btnHeroDocs) {
      btnHeroDocs.addEventListener('click', function () {
        if (heroExamRef) {
          jumpToCourseDocs(heroExamRef);
        }
      });
    }

    if (btnHeroEdit) {
      btnHeroEdit.addEventListener('click', function () {
        if (heroExamRef) {
          openExamModal(heroExamRef.id, btnHeroEdit);
        }
      });
    }

    if (viewExamsEl) {
      viewExamsEl.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-exam-action]');
        if (!actionBtn || !global.StudyStore) return;

        var action = actionBtn.getAttribute('data-exam-action');
        var examId = actionBtn.getAttribute('data-exam-id');
        var exam = global.StudyStore.getExamById(examId);
        if (!exam) return;

        if (action === 'docs') {
          jumpToCourseDocs(exam);
        } else if (action === 'edit') {
          openExamModal(exam.id, actionBtn);
        } else if (action === 'delete') {
          confirmAndDeleteExam(exam.id, actionBtn, false);
        }
      });
    }

    var examSubSelect = byId('examFormSubject');
    var examCodeInput = byId('examFormCode');
    var examNameInput = byId('examFormName');
    var examDeleteBtn = byId('btnDeleteExamModal');
    var examForm = byId('examForm');

    if (examSubSelect) {
      examSubSelect.addEventListener('change', function () {
        if (!global.StudyStore) return;
        var sub = global.StudyStore.getSubjectById(examSubSelect.value);
        if (!sub) return;
        if (
          examCodeInput &&
          (!examCodeInput.value.trim() ||
            (lastExamAutoSubject && examCodeInput.value.trim() === lastExamAutoSubject.code))
        ) {
          examCodeInput.value = sub.code || '';
        }
        if (
          examNameInput &&
          (!examNameInput.value.trim() ||
            (lastExamAutoSubject && examNameInput.value.trim() === lastExamAutoSubject.name))
        ) {
          examNameInput.value = sub.name || '';
        }
        lastExamAutoSubject = sub;
      });
    }

    if (examDeleteBtn) {
      examDeleteBtn.addEventListener('click', function () {
        var idInput = byId('examFormId');
        if (idInput && idInput.value) {
          confirmAndDeleteExam(idInput.value, examDeleteBtn, true);
        }
      });
    }

    if (examForm) {
      examForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!global.StudyStore || !global.StudyApp) return;

        var idInput = byId('examFormId');
        var dateInput = byId('examFormDate');
        var startInput = byId('examFormStartTime');
        var cleanName = String(examNameInput ? examNameInput.value : '').trim();

        if (!cleanName) {
          notify('Vui lòng nhập tên môn thi.', 'warning');
          if (examNameInput) examNameInput.focus();
          return;
        }
        if (!dateInput || !dateInput.value) {
          notify('Vui lòng chọn ngày thi.', 'warning');
          if (dateInput) dateInput.focus();
          return;
        }

        var isEdit = Boolean(idInput && idInput.value);
        var saved = global.StudyStore.saveExam({
          id: isEdit ? idInput.value : undefined,
          subjectId: examSubSelect ? examSubSelect.value : '',
          type: byId('examFormType') ? byId('examFormType').value : 'CK',
          code: examCodeInput ? examCodeInput.value.trim().toUpperCase() : '',
          group: byId('examFormGroup') ? byId('examFormGroup').value.trim() : '',
          name: cleanName,
          date: dateInput.value,
          startTime: (startInput && startInput.value) || '07:30',
          duration: byId('examFormDuration') ? Number(byId('examFormDuration').value) || 90 : 90,
          room: byId('examFormRoom') ? byId('examFormRoom').value.trim() : '',
          campus: byId('examFormCampus') ? byId('examFormCampus').value : 'CS1',
          materialsNote: byId('examFormMaterials') ? byId('examFormMaterials').value.trim() : ''
        });

        global.StudyApp.closeModal('examModal');
        if (saved) {
          notify(
            isEdit
              ? 'Đã cập nhật lịch thi "' + saved.name + '".'
              : 'Đã thêm lịch thi "' + saved.name + '".',
            'success'
          );
        }
      });
    }
  }

  // ============================================================================
  // 6. INIT & EXPORT PUBLIC INTERFACE
  // ============================================================================

  function init() {
    if (initialized) return;
    initialized = true;

    if (global.StudyStore) {
      var prefs = global.StudyStore.getPreferences();
      if (prefs && prefs.activeSemester) {
        activeSemester = prefs.activeSemester;
      }
      var today = global.StudyStore.getIsoWeekInfo(new Date());
      viewIsoYear = today.isoYear;
      viewWeek = today.week;
      selectedDay = today.day;
      lastDayKeySnapshot = today.dateKey;
    }

    bindTimetableEvents();
    bindExamEvents();

    renderTimetable();
    renderExams();

    if (countdownTimerId) {
      clearInterval(countdownTimerId);
    }
    countdownTimerId = setInterval(tickCountdownDigitsOnly, 1000);

    if (global.StudyStore && typeof global.StudyStore.on === 'function') {
      global.StudyStore.on('state:changed', function (detail) {
        if (!detail) return;
        if (
          detail.domain === 'timetable' ||
          detail.domain === 'subjects' ||
          detail.domain === 'import' ||
          detail.domain === 'system'
        ) {
          renderTimetable();
        }
        if (
          detail.domain === 'exams' ||
          detail.domain === 'subjects' ||
          detail.domain === 'import' ||
          detail.domain === 'system'
        ) {
          renderExams();
        }
      });
    }
  }

  var StudySchedule = Object.freeze({
    init: init,
    renderTimetable: renderTimetable,
    renderExams: renderExams,
    jumpToTodayWeek: jumpToTodayWeek,
    openSlotModal: openSlotModal,
    openExamModal: openExamModal
  });

  global.StudySchedule = StudySchedule;
})(typeof window !== 'undefined' ? window : globalThis);

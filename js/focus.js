/**
 * Study Hub — Anti-Drift Pomodoro Timer & Offline Web Audio Synthesizer (window.StudyFocus)
 * Đồng hồ Pomodoro 3 chế độ (Tập trung / Nghỉ ngắn / Nghỉ dài) chống trôi giây bằng targetEndMs,
 * tổng hợp âm thanh nền hoàn toàn offline bằng Web Audio API (Tiếng mưa Pink Noise + LFO,
 * Nhiễu nâu trầm ấm, Chuông báo hợp âm êm dịu) và biểu đồ thống kê 7 ngày gần nhất.
 */
(function (global) {
  'use strict';

  var RING_CIRCUMFERENCE = 565.49;

  var MODE_META = {
    focus: {
      key: 'focus',
      label: 'Phiên Tập trung',
      idleStatus: 'Sẵn sàng tập trung sâu',
      runningStatus: 'Đang tập trung cao độ…'
    },
    short: {
      key: 'short',
      label: 'Nghỉ giải lao ngắn',
      idleStatus: 'Thư giãn mắt & hít thở sâu',
      runningStatus: 'Đang nghỉ ngắn phục hồi…'
    },
    long: {
      key: 'long',
      label: 'Nghỉ giải lao dài',
      idleStatus: 'Nạp lại năng lượng sau 4 phiên',
      runningStatus: 'Đang nghỉ giải lao dài…'
    }
  };

  var initialized = false;
  var baseDocTitle = 'Study Hub — Quản lý Học tập Cá nhân';

  // Timer state
  var currentMode = 'focus';
  var durations = { focus: 25, short: 5, long: 15 };
  var totalSeconds = 25 * 60;
  var remainingSeconds = 25 * 60;
  var isRunning = false;
  var targetEndMs = null;
  var timerIntervalId = null;

  // Offline Web Audio state
  var soundMode = 'off';
  var volume = 0.5;
  var audioCtx = null;
  var masterGain = null;
  var activeAmbientNodes = [];
  var isAmbientPlaying = false;

  // ============================================================================
  // SAFE HELPERS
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

  function notify(msg, type, duration) {
    if (global.StudyApp && typeof global.StudyApp.showToast === 'function') {
      global.StudyApp.showToast(msg, type, duration);
    }
  }

  function formatTimerMMSS(sec) {
    var safe = Math.max(0, Math.floor(Number(sec) || 0));
    var mm = Math.floor(safe / 60);
    var ss = safe % 60;
    return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  }

  // ============================================================================
  // 1. OFFLINE WEB AUDIO SYNTHESIZER (RAIN, BROWN NOISE & CHIME)
  // ============================================================================

  function ensureAudioContext() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    }

    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;

    try {
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (_err) {
      audioCtx = null;
      masterGain = null;
      return null;
    }
  }

  function stopAmbientNodes() {
    for (var i = 0; i < activeAmbientNodes.length; i++) {
      var node = activeAmbientNodes[i];
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch (_e1) {}
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch (_e2) {}
    }
    activeAmbientNodes = [];
    isAmbientPlaying = false;
  }

  function createPinkNoiseBuffer(ctx, seconds) {
    var length = Math.floor(ctx.sampleRate * seconds);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var out = buffer.getChannelData(0);

    var b0 = 0;
    var b1 = 0;
    var b2 = 0;
    var b3 = 0;
    var b4 = 0;
    var b5 = 0;
    var b6 = 0;

    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function createBrownNoiseBuffer(ctx, seconds) {
    var length = Math.floor(ctx.sampleRate * seconds);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var out = buffer.getChannelData(0);
    var lastOut = 0.0;

    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      out[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = out[i];
      out[i] *= 1.85;
    }
    return buffer;
  }

  function applyMasterVolumeSmooth() {
    if (!audioCtx || !masterGain) return;
    var targetGain = soundMode === 'off' ? 0.0001 : Math.max(0.0001, volume * 0.55);
    try {
      masterGain.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.06);
    } catch (_err) {
      masterGain.gain.value = targetGain;
    }
  }

  function startAmbientAudio(modeToPlay) {
    stopAmbientNodes();
    if (modeToPlay === 'off') return;

    var ctx = ensureAudioContext();
    if (!ctx || !masterGain) return;

    if (modeToPlay === 'rain') {
      var pinkBuffer = createPinkNoiseBuffer(ctx, 4);
      var src = ctx.createBufferSource();
      src.buffer = pinkBuffer;
      src.loop = true;

      var bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 0.72;

      var lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 3400;

      var modGain = ctx.createGain();
      modGain.gain.value = 0.85;

      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;

      var lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.15;

      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);

      src.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(modGain);
      modGain.connect(masterGain);

      src.start();
      lfo.start();
      activeAmbientNodes.push(src, lfo, bandpass, lowpass, modGain, lfoDepth);
      isAmbientPlaying = true;
    } else if (modeToPlay === 'brown') {
      var brownBuffer = createBrownNoiseBuffer(ctx, 4);
      var bSrc = ctx.createBufferSource();
      bSrc.buffer = brownBuffer;
      bSrc.loop = true;

      var warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 460;

      bSrc.connect(warmFilter);
      warmFilter.connect(masterGain);

      bSrc.start();
      activeAmbientNodes.push(bSrc, warmFilter);
      isAmbientPlaying = true;
    }

    applyMasterVolumeSmooth();
  }

  function playCompletionChime() {
    var ctx = ensureAudioContext();
    if (!ctx) return;

    var notes = [523.25, 659.25, 783.99, 1046.5];
    var now = ctx.currentTime;

    for (var i = 0; i < notes.length; i++) {
      var startAt = now + i * 0.14;
      var stopAt = startAt + 1.05;

      var osc = ctx.createOscillator();
      var subOsc = ctx.createOscillator();
      var noteGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], startAt);

      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(notes[i] * 0.5, startAt);

      var peak = Math.max(0.06, Math.min(0.22, (volume || 0.5) * 0.25));
      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.linearRampToValueAtTime(peak, startAt + 0.025);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

      osc.connect(noteGain);
      subOsc.connect(noteGain);
      noteGain.connect(ctx.destination);

      osc.start(startAt);
      subOsc.start(startAt);
      osc.stop(stopAt + 0.02);
      subOsc.stop(stopAt + 0.02);
    }
  }

  function updateSoundUI() {
    var btnOff = byId('btnSoundOff');
    var btnRain = byId('btnSoundRain');
    var btnBrown = byId('btnSoundBrown');
    var slider = byId('focusVolumeSlider');
    var valLabel = byId('focusVolumeValue');

    if (btnOff) btnOff.classList.toggle('is-active', soundMode === 'off');
    if (btnRain) btnRain.classList.toggle('is-active', soundMode === 'rain');
    if (btnBrown) btnBrown.classList.toggle('is-active', soundMode === 'brown');

    var pct = Math.round(Math.min(1, Math.max(0, volume)) * 100);
    if (slider && Number(slider.value) !== pct) {
      slider.value = String(pct);
    }
    if (valLabel) {
      valLabel.textContent = pct + '%';
    }
  }

  function setSoundMode(nextMode, fromUserGesture) {
    var valid = nextMode === 'rain' || nextMode === 'brown' ? nextMode : 'off';
    soundMode = valid;
    updateSoundUI();

    if (global.StudyStore) {
      global.StudyStore.updatePreferences({ soundMode: soundMode });
    }

    if (soundMode === 'off') {
      stopAmbientNodes();
      applyMasterVolumeSmooth();
    } else if (fromUserGesture) {
      startAmbientAudio(soundMode);
    }
  }

  // ============================================================================
  // 2. ANTI-DRIFT POMODORO TIMER LOGIC
  // ============================================================================

  function updateTimerUI() {
    var formatted = formatTimerMMSS(remainingSeconds);
    var meta = MODE_META[currentMode] || MODE_META.focus;

    var panel = byId('focusPanel');
    var display = byId('focusTimerDisplay');
    var topbarTimer = byId('topbarFocusTimer');
    var modeBadge = byId('focusModeBadge');
    var statusText = byId('focusStatusText');
    var ring = byId('focusRingProgress');
    var startPauseBtn = byId('btnFocusStartPause');
    var topbarBtn = byId('btnToggleFocus');
    var mNavDot = byId('mNavFocusDot');

    if (panel) panel.dataset.mode = currentMode;
    if (display) display.textContent = formatted;
    if (topbarTimer) topbarTimer.textContent = formatted;
    if (modeBadge) modeBadge.textContent = meta.label;

    if (statusText) {
      if (isRunning) {
        statusText.textContent = meta.runningStatus;
      } else if (remainingSeconds < totalSeconds && remainingSeconds > 0) {
        statusText.textContent = 'Đang tạm dừng • Nhấn Tiếp tục để chạy tiếp';
      } else {
        statusText.textContent = meta.idleStatus;
      }
    }

    if (ring) {
      var ratio = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 1;
      var offset = RING_CIRCUMFERENCE * (1 - ratio);
      ring.style.strokeDashoffset = offset.toFixed(2);
    }

    if (startPauseBtn) {
      if (isRunning) {
        startPauseBtn.textContent = '⏸ Tạm dừng';
      } else if (remainingSeconds < totalSeconds && remainingSeconds > 0) {
        startPauseBtn.textContent = '▶ Tiếp tục';
      } else {
        startPauseBtn.textContent = '▶ Bắt đầu';
      }
    }

    if (topbarBtn) topbarBtn.classList.toggle('is-running', isRunning);
    if (mNavDot) mNavDot.classList.toggle('is-hidden', !isRunning);

    var modeButtons = [
      { el: byId('btnModeFocus'), key: 'focus' },
      { el: byId('btnModeShort'), key: 'short' },
      { el: byId('btnModeLong'), key: 'long' }
    ];
    for (var i = 0; i < modeButtons.length; i++) {
      var mb = modeButtons[i];
      if (mb.el) {
        var active = mb.key === currentMode;
        mb.el.classList.toggle('is-active', active);
        mb.el.setAttribute('aria-selected', String(active));
      }
    }

    var currentMins = durations[currentMode] || 25;
    var customInput = byId('focusCustomMinutes');
    if (customInput && document.activeElement !== customInput) {
      customInput.value = String(currentMins);
    }

    var presetRow = byId('focusPresetRow');
    if (presetRow) {
      var chips = presetRow.querySelectorAll('[data-focus-preset]');
      for (var c = 0; c < chips.length; c++) {
        var pVal = Number(chips[c].getAttribute('data-focus-preset'));
        chips[c].classList.toggle('is-active', pVal === currentMins);
      }
    }

    if (typeof document !== 'undefined') {
      if (isRunning) {
        document.title = '(' + formatted + ') ' + meta.label + ' — Study Hub';
      } else if (document.title !== baseDocTitle) {
        document.title = baseDocTitle;
      }
    }
  }

  function clearTickInterval() {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function switchMode(nextMode) {
    clearTickInterval();
    isRunning = false;
    targetEndMs = null;

    currentMode = MODE_META[nextMode] ? nextMode : 'focus';
    var mins = durations[currentMode] || 25;
    totalSeconds = mins * 60;
    remainingSeconds = totalSeconds;
    updateTimerUI();
  }

  function handleSessionCompleted() {
    clearTickInterval();
    isRunning = false;
    targetEndMs = null;
    remainingSeconds = 0;
    updateTimerUI();

    playCompletionChime();

    if (currentMode === 'focus' && global.StudyStore) {
      var focusMins = Math.max(1, Math.round(totalSeconds / 60));
      var todayStats = global.StudyStore.recordPomodoroSession(focusMins);

      var subSelect = byId('focusSubjectSelect');
      var subObj = subSelect && subSelect.value ? global.StudyStore.getSubjectById(subSelect.value) : null;
      var subNote = subObj ? ' môn ' + (subObj.code || subObj.name) : '';

      var nextBreak = todayStats.sessions % 4 === 0 ? 'long' : 'short';
      notify(
        '🎉 Hoàn thành ' +
          focusMins +
          ' phút tập trung' +
          subNote +
          '! Hôm nay: ' +
          todayStats.sessions +
          ' phiên (' +
          todayStats.focusMinutes +
          ' phút).',
        'success',
        5500
      );
      switchMode(nextBreak);
    } else {
      notify('⏰ Đã hết thời gian nghỉ giải lao! Sẵn sàng bắt đầu phiên tập trung mới.', 'info', 4500);
      switchMode('focus');
    }
  }

  function onTimerTick() {
    if (!isRunning || !targetEndMs) return;
    var diffMs = targetEndMs - Date.now();
    if (diffMs <= 0) {
      handleSessionCompleted();
      return;
    }
    var nextRem = Math.ceil(diffMs / 1000);
    if (nextRem !== remainingSeconds) {
      remainingSeconds = nextRem;
      updateTimerUI();
    }
  }

  function startTimer() {
    if (isRunning) return;
    ensureAudioContext();
    if (soundMode !== 'off' && !isAmbientPlaying) {
      startAmbientAudio(soundMode);
    }

    if (remainingSeconds <= 0) {
      remainingSeconds = totalSeconds;
    }

    isRunning = true;
    targetEndMs = Date.now() + remainingSeconds * 1000;
    updateTimerUI();

    clearTickInterval();
    timerIntervalId = setInterval(onTimerTick, 250);
  }

  function pauseTimer() {
    if (!isRunning) return;
    if (targetEndMs) {
      remainingSeconds = Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000));
    }
    clearTickInterval();
    isRunning = false;
    targetEndMs = null;
    updateTimerUI();
  }

  function toggleStartPause() {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    clearTickInterval();
    isRunning = false;
    targetEndMs = null;
    totalSeconds = (durations[currentMode] || 25) * 60;
    remainingSeconds = totalSeconds;
    updateTimerUI();
  }

  function skipSession() {
    clearTickInterval();
    isRunning = false;
    targetEndMs = null;

    if (currentMode === 'focus') {
      var today = global.StudyStore ? global.StudyStore.getPomodoroToday() : { sessions: 0 };
      var nextBreak = (today.sessions + 1) % 4 === 0 ? 'long' : 'short';
      switchMode(nextBreak);
      notify('⏭ Đã chuyển sang ' + MODE_META[nextBreak].label + '.', 'info', 2400);
    } else {
      switchMode('focus');
      notify('⏭ Đã chuyển sang Phiên Tập trung.', 'info', 2400);
    }
  }

  function applyCustomDurationMinutes(rawMinutes) {
    var clamped = Math.max(1, Math.min(180, Math.round(Number(rawMinutes) || 25)));
    durations[currentMode] = clamped;

    clearTickInterval();
    isRunning = false;
    targetEndMs = null;
    totalSeconds = clamped * 60;
    remainingSeconds = totalSeconds;

    if (global.StudyStore) {
      var patch = {};
      patch[currentMode] = clamped;
      global.StudyStore.updatePreferences({ focusDurations: patch });
    }

    updateTimerUI();
  }

  // ============================================================================
  // 3. POMODORO STATS & 7-DAY BAR CHART
  // ============================================================================

  function renderStats() {
    if (!global.StudyStore) return;

    var today = global.StudyStore.getPomodoroToday();
    var sessionsEl = byId('focusTodaySessions');
    var minsEl = byId('focusTodayMinutes');
    var chartEl = byId('focusHistoryChart');

    if (sessionsEl) sessionsEl.textContent = String(today.sessions);
    if (minsEl) minsEl.textContent = String(today.focusMinutes);
    if (!chartEl) return;

    var history = global.StudyStore.getPomodoroHistory(7);
    var maxMins = 60;
    for (var i = 0; i < history.length; i++) {
      if (history[i].focusMinutes > maxMins) {
        maxMins = history[i].focusMinutes;
      }
    }

    var html = '';
    for (var j = 0; j < history.length; j++) {
      var item = history[j];
      var heightPct =
        item.focusMinutes > 0
          ? Math.max(8, Math.round((item.focusMinutes / maxMins) * 100))
          : 4;
      var tooltip =
        item.dayLabel +
        ' (' +
        item.shortLabel +
        '): ' +
        item.focusMinutes +
        ' phút • ' +
        item.sessions +
        ' phiên';

      html +=
        '<div class="chart-col' +
        (item.isToday ? ' is-today' : '') +
        '" title="' +
        escapeHtml(tooltip) +
        '">' +
        '<span class="chart-val">' +
        item.focusMinutes +
        '</span>' +
        '<div class="chart-bar-wrap">' +
        '<div class="chart-bar" style="height: ' +
        heightPct +
        '%;"></div>' +
        '</div>' +
        '<span class="chart-day">' +
        escapeHtml(item.dayLabel) +
        '</span>' +
        '</div>';
    }
    chartEl.innerHTML = html;
  }

  // ============================================================================
  // 4. EVENT BINDINGS & INIT
  // ============================================================================

  function syncPrefsFromStore() {
    if (!global.StudyStore) return;
    var prefs = global.StudyStore.getPreferences();
    if (prefs.focusDurations) {
      durations = {
        focus: prefs.focusDurations.focus || 25,
        short: prefs.focusDurations.short || 5,
        long: prefs.focusDurations.long || 15
      };
    }
    volume = typeof prefs.volume === 'number' ? prefs.volume : 0.5;
    soundMode = prefs.soundMode === 'rain' || prefs.soundMode === 'brown' ? prefs.soundMode : 'off';

    if (!isRunning) {
      totalSeconds = (durations[currentMode] || 25) * 60;
      remainingSeconds = totalSeconds;
    }
    updateSoundUI();
    updateTimerUI();
  }

  function bindFocusEvents() {
    var modeTabs = byId('focusModeTabs');
    if (modeTabs) {
      modeTabs.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-focus-mode]');
        if (!btn) return;
        switchMode(btn.getAttribute('data-focus-mode'));
      });
    }

    var presetRow = byId('focusPresetRow');
    if (presetRow) {
      presetRow.addEventListener('click', function (e) {
        var chip = e.target.closest('[data-focus-preset]');
        if (!chip) return;
        var mins = Number(chip.getAttribute('data-focus-preset'));
        if (mins > 0) {
          applyCustomDurationMinutes(mins);
        }
      });
    }

    var customInput = byId('focusCustomMinutes');
    if (customInput) {
      customInput.addEventListener('change', function () {
        applyCustomDurationMinutes(customInput.value);
      });
    }

    var startPauseBtn = byId('btnFocusStartPause');
    if (startPauseBtn) {
      startPauseBtn.addEventListener('click', toggleStartPause);
    }

    var resetBtn = byId('btnFocusReset');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetTimer);
    }

    var skipBtn = byId('btnFocusSkip');
    if (skipBtn) {
      skipBtn.addEventListener('click', skipSession);
    }

    var soundGroup = byId('focusSoundGroup');
    if (soundGroup) {
      soundGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sound]');
        if (!btn) return;
        var chosen = btn.getAttribute('data-sound') || 'off';
        setSoundMode(chosen, true);
      });
    }

    var volSlider = byId('focusVolumeSlider');
    if (volSlider) {
      volSlider.addEventListener('input', function () {
        var rawPct = Math.max(0, Math.min(100, Number(volSlider.value) || 0));
        volume = rawPct / 100;
        var valLabel = byId('focusVolumeValue');
        if (valLabel) valLabel.textContent = rawPct + '%';
        applyMasterVolumeSmooth();
      });

      volSlider.addEventListener('change', function () {
        if (global.StudyStore) {
          global.StudyStore.updatePreferences({ volume: volume });
        }
      });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && isRunning) {
          onTimerTick();
        }
      });
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    if (typeof document !== 'undefined' && document.title) {
      baseDocTitle = document.title;
    }

    syncPrefsFromStore();
    bindFocusEvents();
    renderStats();

    if (global.StudyStore && typeof global.StudyStore.on === 'function') {
      global.StudyStore.on('state:changed', function (detail) {
        if (!detail) return;
        if (
          detail.domain === 'pomodoro' ||
          detail.domain === 'import' ||
          detail.domain === 'system'
        ) {
          renderStats();
        }
        if (detail.domain === 'import' || detail.domain === 'system') {
          syncPrefsFromStore();
          if (soundMode === 'off') {
            stopAmbientNodes();
          }
        }
      });
    }
  }

  var StudyFocus = Object.freeze({
    init: init,
    startTimer: startTimer,
    pauseTimer: pauseTimer,
    resetTimer: resetTimer,
    skipSession: skipSession,
    switchMode: switchMode,
    setSoundMode: setSoundMode,
    playCompletionChime: playCompletionChime,
    renderStats: renderStats,
    isRunning: function () {
      return isRunning;
    }
  });

  global.StudyFocus = StudyFocus;
})(typeof window !== 'undefined' ? window : globalThis);

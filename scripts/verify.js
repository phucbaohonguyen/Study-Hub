'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const mode = process.argv.includes('--build') ? 'build' : 'typecheck';

function readText(relPath) {
  const fullPath = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), 'Missing required file: ' + relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

function parseTimeMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function verifyStaticIntegrity() {
  // 1. Backup snapshot
  const backupText = readText('data/study-data.hk261.backup.js');
  new vm.Script(backupText, { filename: 'data/study-data.hk261.backup.js' });
  [
    'data/study-data.viamlab.backup.js',
    'js/store.viamlab.backup.js',
    'js/app.viamlab.backup.js',
    'index.viamlab.backup.html',
    'scripts/verify.viamlab.backup.js'
  ].forEach((bPath) => {
    readText(bPath);
  });

  // 2. JSON files
  const manifest = JSON.parse(readText('manifest.json'));
  assert.strictEqual(manifest.display, 'standalone', 'manifest.json display must be standalone');
  const pkg = JSON.parse(readText('package.json'));
  assert.ok(pkg.scripts && pkg.scripts.typecheck && pkg.scripts.build, 'package.json scripts required');

  // 3. JS syntax + zero ES module / fetch usage
  const jsFiles = [
    'data/study-data.js',
    'js/store.js',
    'js/docs.js',
    'js/schedule.js',
    'js/focus.js',
    'js/viamlab.js',
    'js/app.js',
    'scripts/verify.js'
  ];

  const html = readText('index.html');
  assert.ok(!/type\s*=\s*["']module["']/i.test(html), 'index.html must not use type="module"');

  const VIAM_DRIVE_URL = 'https://drive.google.com/drive/folders/1thgbwSJul8l3hAjedESaln1Rj0MCLtzU';
  assert.ok(html.includes('id="viewViamLab"'), 'index.html must include #viewViamLab section');
  assert.ok(html.includes('id="viamLabDriveLink"'), 'index.html must include #viamLabDriveLink anchor');
  assert.ok(html.includes(VIAM_DRIVE_URL), 'index.html must include exact VIAM LAB Google Drive URL');
  const viamAnchorMatch = html.match(/<a[^>]*id="viamLabDriveLink"[^>]*>/i);
  assert.ok(viamAnchorMatch, '#viamLabDriveLink tag must be well-formed');
  assert.ok(/target="_blank"/.test(viamAnchorMatch[0]), '#viamLabDriveLink must include target="_blank"');
  assert.ok(/rel="noopener noreferrer"/.test(viamAnchorMatch[0]), '#viamLabDriveLink must include rel="noopener noreferrer"');

  const htmlIds = new Set();
  const idAttrRe = /\sid\s*=\s*["']([^"']+)["']/g;
  let m;
  while ((m = idAttrRe.exec(html)) !== null) {
    assert.ok(!htmlIds.has(m[1]), 'Duplicate HTML id: ' + m[1]);
    htmlIds.add(m[1]);
  }

  for (const rel of jsFiles) {
    const src = readText(rel);
    new vm.Script(src, { filename: rel });
    if (rel !== 'scripts/verify.js') {
      assert.ok(!/\bfetch\s*\(/m.test(src), rel + ' must not call fetch()');
      assert.ok(!/^\s*(?:import|export)\s+/m.test(src), rel + ' must not use ES module syntax');

      const byIdRe = /\b(?:byId|getElementById)\(\s*['"]([A-Za-z0-9_-]+)['"]\s*\)/g;
      let idMatch;
      while ((idMatch = byIdRe.exec(src)) !== null) {
        const refId = idMatch[1];
        if (!htmlIds.has(refId)) {
          throw new Error(rel + ' references missing DOM id #' + refId);
        }
      }
    }
  }

  // 4. CSS braces & tokens check
  const tokensCss = readText('css/tokens.css');
  const definedVars = new Set(['--subject-color']);
  const varDefRe = /(--[a-zA-Z0-9_-]+)\s*:/g;
  while ((m = varDefRe.exec(tokensCss)) !== null) {
    definedVars.add(m[1]);
  }

  for (const cssPath of ['css/tokens.css', 'css/layout.css', 'css/components.css']) {
    const css = readText(cssPath);
    let braces = 0;
    let parens = 0;
    for (let i = 0; i < css.length; i++) {
      const ch = css[i];
      if (ch === '{') braces++;
      else if (ch === '}') braces--;
      else if (ch === '(') parens++;
      else if (ch === ')') parens--;
      assert.ok(braces >= 0, cssPath + ' has unmatched closing }');
      assert.ok(parens >= 0, cssPath + ' has unmatched closing )');
    }
    assert.strictEqual(braces, 0, cssPath + ' has unclosed {');
    assert.strictEqual(parens, 0, cssPath + ' has unclosed (');

    const varUseRe = /var\(\s*(--[a-zA-Z0-9_-]+)/g;
    while ((m = varUseRe.exec(css)) !== null) {
      assert.ok(definedVars.has(m[1]), cssPath + ' uses undefined CSS var ' + m[1]);
    }
  }
}

function verifyRuntimeDataAndInvariants() {
  const storageData = {};
  const ctx = {
    window: null,
    globalThis: null,
    console,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    URL,
    CustomEvent: function CustomEvent(name, opts) {
      return { name, detail: opts ? opts.detail : {} };
    },
    dispatchEvent: function () {},
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(storageData, k) ? storageData[k] : null; },
      setItem(k, v) { storageData[k] = String(v); },
      removeItem(k) { delete storageData[k]; }
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInNewContext(readText('data/study-data.js'), ctx);
  vm.runInNewContext(readText('js/store.js'), ctx);

  const S = ctx.StudyStore;
  assert.ok(S, 'StudyStore must be exposed on window');

  // Verify semesters
  const sems = S.getSemesters();
  assert.strictEqual(sems.length, 2, 'Expected 2 semesters (HK262, HK261)');
  const hk262Meta = S.getSemesterById('HK262');
  assert.strictEqual(hk262Meta.week1Monday, '2027-01-11', 'HK262 week1Monday must be 2027-01-11');

  // Verify HK262 courses & credits
  const hk262Subjects = S.getSubjects().filter((s) => s.semester === 'HK262');
  assert.strictEqual(hk262Subjects.length, 9, 'HK262 must have 9 unique courses');
  const totalCredits = hk262Subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  assert.strictEqual(totalCredits, 19, 'HK262 total credits must equal 19.0');

  // Verify HK262 timetable sessions (14 total = 13 scheduled + 1 pending)
  const hk262Slots = S.getTimetable({ semester: 'HK262' });
  assert.strictEqual(hk262Slots.length, 14, 'HK262 must have 14 deduplicated sessions');
  const saSlots = hk262Slots.filter((s) => s.code === 'SA0004');
  assert.strictEqual(saSlots.length, 1, 'SA0004 must be deduplicated to 1 entry');
  assert.strictEqual(saSlots[0].group, 'L07', 'SA0004 group must be L07');
  assert.strictEqual(saSlots[0].day, 5, 'SA0004 day must be 5 (Thứ 5)');
  assert.strictEqual(saSlots[0].periods, '8 - 9', 'SA0004 periods must be 8 - 9');
  assert.strictEqual(saSlots[0].time, '13:00 - 14:50', 'SA0004 time must be 13:00 - 14:50');
  const pendingSlots = hk262Slots.filter((s) => s.day === null);
  assert.strictEqual(pendingSlots.length, 1, 'Expected 1 pending slot (EE3185)');
  assert.strictEqual(pendingSlots[0].code, 'EE3185');
  const ee3023Slot = hk262Slots.find((s) => s.code === 'EE3023');
  assert.deepStrictEqual(Array.from(ee3023Slot.weeks), [1, 2, 3, 6, 7, 8, 9], 'EE3023 weeks must be [1,2,3,6,7,8,9]');

  // Verify zero time overlaps & >= 180 min buffer for CS1 <-> CS2 transitions across weeks 1..18
  for (let w = 1; w <= 18; w++) {
    for (let d = 2; d <= 8; d++) {
      const daySlots = hk262Slots
        .filter((s) => s.day === d && s.weeks.includes(w))
        .map((s) => {
          const parts = s.time.split('-').map((x) => parseTimeMinutes(x.trim()));
          return { slot: s, start: parts[0], end: parts[1] };
        })
        .sort((a, b) => a.start - b.start);

      for (let i = 0; i < daySlots.length; i++) {
        assert.ok(daySlots[i].start !== null && daySlots[i].end !== null, 'Valid time range required');
        for (let j = i + 1; j < daySlots.length; j++) {
          const a = daySlots[i];
          const b = daySlots[j];
          assert.ok(a.end < b.start, 'Overlap in HK262 Week ' + w + ' Day ' + d + ': ' + a.slot.code + ' vs ' + b.slot.code);
          if (a.slot.campus !== b.slot.campus) {
            const gap = b.start - a.end;
            const minGap = (a.slot.code === 'SA0004' || b.slot.code === 'SA0004') ? 60 : 180;
            assert.ok(gap >= minGap, 'Insufficient CS1<->CS2 transit gap (' + gap + 'm) on Week ' + w + ' Day ' + d);
          }
        }
      }
    }
  }

  // Verify HK261 preservation
  const hk261Slots = S.getTimetable({ semester: 'HK261' });
  assert.strictEqual(hk261Slots.length, 15, 'HK261 must retain all 15 timetable sessions');
  const exams = S.getExams();
  assert.strictEqual(exams.length, 9, 'HK261 must retain all 9 exam records');
  assert.strictEqual(S.getResources().length, 16, 'All 16 resources must remain intact');

  // Verify academic week date helper & HK262 schedule mapping (Tuần 1 = 2027-01-11)
  const placeholderDates = S.getAcademicWeekDates(null, 1);
  assert.strictEqual(placeholderDates.length, 7);
  assert.strictEqual(placeholderDates[0].date, null);

  const w1Dates = S.getAcademicWeekDates('2027-01-11', 1);
  assert.strictEqual(w1Dates[0].dateKey, '2027-01-11');
  assert.strictEqual(S.getAcademicWeekDates('2027-01-11', 4)[0].dateKey, '2027-02-01');
  assert.strictEqual(S.getAcademicWeekDates('2027-01-11', 6)[0].dateKey, '2027-02-15');

  const tueW1Classes = S.getSlotsForDate(new Date(2027, 0, 12, 8, 0, 0)).filter((s) => s.semester === 'HK262');
  assert.strictEqual(tueW1Classes.length, 3, 'Expected 3 HK262 classes on Week 1 Tuesday (2027-01-12)');
  assert.strictEqual(S.getSlotsForDate(new Date(2027, 1, 2, 8, 0, 0)).filter((s) => s.semester === 'HK262').length, 0, 'Tết break Week 4 must have 0 HK262 classes');

  const sampleDates = S.getAcademicWeekDates('2027-01-11', 2);
  assert.strictEqual(sampleDates[0].dateKey, '2027-01-18');
  assert.strictEqual(sampleDates[6].dateKey, '2027-01-24');

  // Verify VIAM LAB schema & CRUD
  const VIAM_DRIVE_URL = 'https://drive.google.com/drive/folders/1thgbwSJul8l3hAjedESaln1Rj0MCLtzU';
  const labInit = S.getViamLab();
  assert.strictEqual(labInit.title, 'VIAM LAB — Kho tài liệu & Nghiên cứu');
  assert.strictEqual(labInit.driveUrl, VIAM_DRIVE_URL, 'VIAM LAB driveUrl must match exactly');
  const savedLabItem = S.saveViamLabItem({
    title: 'Kiểm tra tài liệu lab',
    kind: 'link',
    url: VIAM_DRIVE_URL,
    note: 'Ghi chú kiểm thử'
  });
  assert.ok(savedLabItem && savedLabItem.id, 'saveViamLabItem must return saved item');
  const toggledLabItem = S.toggleViamLabItemDone(savedLabItem.id);
  assert.strictEqual(toggledLabItem.done, true, 'toggleViamLabItemDone must flip done state');
  assert.strictEqual(S.deleteViamLabItem(savedLabItem.id), true, 'deleteViamLabItem must delete item');
  assert.strictEqual(S.getViamLab().items.length, 0, 'VIAM LAB items must return to 0 after delete');

  // Verify buildStudyDataJS executes cleanly
  const exportedJs = S.buildStudyDataJS();
  const reCtx = { window: {}, globalThis: {} };
  reCtx.window = reCtx;
  reCtx.globalThis = reCtx;
  vm.runInNewContext(exportedJs, reCtx);
  assert.strictEqual(reCtx.DEFAULT_STUDY_DATA.timetable.length, 29);
  assert.strictEqual(reCtx.DEFAULT_STUDY_DATA.viamLab.driveUrl, VIAM_DRIVE_URL);

  return {
    hk262Courses: hk262Subjects.length,
    hk262Credits: totalCredits,
    hk262Sessions: hk262Slots.length,
    hk261Sessions: hk261Slots.length,
    resources: S.getResources().length,
    exams: exams.length,
    viamLabVerified: true
  };
}

verifyStaticIntegrity();
const summary = verifyRuntimeDataAndInvariants();
console.log('[Study Hub ' + mode + '] PASS:', JSON.stringify(summary));

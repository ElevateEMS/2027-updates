/* =========================================================
   PREVIEW ONLY — "2027 updates - test layout" site.
   Never copy this file (or the two lines that load it in index.html's
   <head>) to the real Student Hub repo.

   STUDENT SIGN-IN IS SAMPLE: the email → 6-digit code sign-in isn't in the
   live script yet, so any email works, no email is sent, and any 6 digits
   sign you in. "Sign in as" in the yellow bar picks what the script would
   say: Full, Limited (Assignments only + banner), Former (Course Content
   only), Blocked, or Not on a roster.

   THE STAFF LOGIN IS REAL: its password check goes to the live Student Hub
   script, read-only (the same checkAccess question the real portal asks; it
   only reads the config + roster sheets). If that check can't be reached,
   nobody gets in (the real portal lets people in then).

   EVERYTHING ELSE is caught here and answered with made-up sample data:
   nothing is ever written to the real script or any sheet. The staff login
   does NOT use the real adminTestLogin (that adds an "Admin Test" row to
   the Test roster); logins are NOT written to the Login Log.

   QUIZZES, EXAMS & NREMT PRACTICE use MADE-UP sample questions (this repo is public; the real question bank never
   comes here), graded in this file. "Quizzes:" in the yellow bar picks a starting point (some done, fresh, a
   retake unlocked, exam open on another device) and "Deadlines:" the cohort's quiz & exam deadlines (Standard,
   Standard already passed, Custom weekly, Custom with one extension). Exam results show what would be logged.

   What you submit (assignments, attestations, CPR choice, review-session
   dates) is remembered in this browser only, so cards stay completed when
   you reload. "Reset sample data" in the yellow bar clears it.
   ========================================================= */
(function () {
  const SCRIPT_HOST = 'script.google.com';
  const STORE_KEY = 'preview-2027-state';

  // ---- remembered sample state (this browser only) ----
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {} };
  let state = Object.assign({ items: {}, cpr: null, review: { selectedDates: [], questions: [] }, draft: null }, load());

  // ---- sample dates, always relative to today ----
  const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const long = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const short = d => (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
  const AW = day(45), CPR_DAY = day(20);
  const saturdays = () => { const out = []; const d = day(1); while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    for (let i = 0; i < 5; i++) { out.push(short(d)); d.setDate(d.getDate() + 7); } return out; };

  // ---- the two real, read-only checks ----
  const REAL_GETS = ['checkAccess'];
  let checkFailed = false; // (set when the live login check couldn't be reached: see the access-denied swap below)
  async function realCheck(url) {
    try {
      const res = await realFetch(url);
      const data = await res.json();
      if (data.status === 'error') throw new Error(data.message);
      return data;
    } catch (err) {
      console.error('[preview] live login check failed:', err);
      checkFailed = true;
      return { status: 'ok', access: 'denied' };
    }
  }
  const SCRIPT_URL = () => (typeof APPS_SCRIPT_URL === 'string' ? APPS_SCRIPT_URL : '');

  const sample = {
    getAssignmentStatus: () => ({ items: Object.assign({}, state.items, state.reviewDone ? { 'Review Session Assessment': { link: '' } } : {}), pwReview: PW_SAMPLES[state.pwReview || ''] || null, reviewAssess: true }),
    getAssignmentDeadlines: () => ({ deadlines: {
      firstClassPaperwork: 'Due by the first day of class',
      orientationRoster: 'Due by the first day of class',
      rideAlongAgreement: 'Due by the first day of class',
      tuitionFinalPayment: long(day(30)),
      backgroundCheck: 'Due by ' + long(day(15)) + ' (1 month before Academy Week)',
      academyWeekReadiness: 'Due by 8:00 AM on ' + long(day(44)),
      cprCard: 'Due before you begin clinical shifts (if scheduling through ElevateEMS) or by 8:00 AM on ' + long(day(44))
    } }),
    getCprSignupInfo: () => ({ info: cprInfo() }),
    getResourcesInfo: () => ({ info: { meetLink: 'https://meet.google.com/', jblCourseCode: 'SAMPLE-1234',
      syllabusAvailable: false, scheduleAvailable: false, scheduleCustom: /^custom/.test(state.qzDlPick || ''), announcement: 'Sample announcement: this is the preview site with made-up data.' } }),
    getCohortDocument: () => ({ found: false, doc: null }),
    getReviewSessionInfo: () => ({ info: { availableDates: saturdays(), selectedDates: state.review.selectedDates,
      questions: state.review.questions || [] } }),
    loadDraft: () => ({ found: !!state.draft, draft: state.draft }),
    getOrientationRosterInfo: () => ({ info: rosterInfo() })
  };
  // Paperwork review (Patient Contacts card): picked in the yellow bar (preview only).
  const PW_SAMPLES = { approved: { status: 'approved', note: '' },
    revisions: { status: 'revisions', note: 'Contact #3 is missing the preceptor signature. Please add it and resubmit.' },
    rejected: { status: 'rejected', note: 'These contacts were not from a clinical shift.' } };
  // Orientation Roster card: which state to show is picked in the yellow bar (preview only).
  const ROSTER_STATES = [['locked', 'Opens later'], ['open', 'Sign now'], ['overdue', 'Overdue'], ['signed', 'Signed'], ['absent', 'Marked absent']];
  function rosterInfo() {
    const pick = state.rosterState || 'open', orient = day(-3);
    const dateText = orient.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return { state: pick === 'overdue' ? 'open' : pick, pastDue: pick === 'overdue',
      opensText: day(2).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' at 11:00 AM',
      dueText: '11:59 PM on ' + dateText, dateText: dateText, signedText: 'on ' + dateText + ' at 2:47 PM',
      signUrl: 'https://admin.elevateemsacademy.com/sign.html' }; // (the real link will name the cohort; this one just opens the page)
  }
  function cprInfo() {
    return { cprDayDate: long(CPR_DAY), academyWeekStartDate: long(AW), earlySelectable: true, academySelectable: true,
      currentChoice: state.cpr, canEdit: true };
  }
  const shortDay = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const done = (name, extra) => { state.items[name] = Object.assign({ link: '#' }, extra || {}); save(state); };

  /* ---------- QUIZZES, MODULE EXAMS & NREMT PRACTICE (sample) ----------
     Made-up sample questions only (this repo is public: the real bank never comes here). Graded right here, scores
     remembered in this browser. "Quizzes:" in the yellow bar picks a starting point. The real server = Cloud Functions. */
  const SQ = [ // { cat, type, stem, choices, correct | gaps (+ groups, gapGroups for dropdowns) }
    { cat: 'airway', type: 'mc', stem: 'What is the normal resting respiratory rate for an adult?', choices: ['12–20 breaths/min', '8–10 breaths/min', '22–30 breaths/min', '30–40 breaths/min'], correct: [0] },
    { cat: 'ops', type: 'mc', stem: 'You arrive on scene. What is your first priority?', choices: ['Make sure the scene is safe', 'Check the patient’s pulse', 'Get a SAMPLE history', 'Put the patient on oxygen'], correct: [0] },
    { cat: 'medical', type: 'mc', stem: 'In OPQRST, what does the “P” stand for?', choices: ['Provocation / palliation', 'Pulse', 'Pupils', 'Past medical history'], correct: [0] },
    { cat: 'medical', type: 'mc', stem: 'A patient opens their eyes only when you pinch their shoulder. Where are they on the AVPU scale?', choices: ['P (pain)', 'A (alert)', 'V (verbal)', 'U (unresponsive)'], correct: [0] },
    { cat: 'cardio', type: 'mc', stem: 'How deep should chest compressions be for an adult?', choices: ['At least 2 inches (5 cm)', 'About 1 inch', 'About 1½ inches', 'At least 3½ inches'], correct: [0] },
    { cat: 'cardio', type: 'mc', stem: 'What compression rate is recommended for adult CPR?', choices: ['100–120 per minute', '60–80 per minute', '80–100 per minute', '130–150 per minute'], correct: [0] },
    { cat: 'airway', type: 'mc', stem: 'An unresponsive patient has no suspected spinal injury. Which maneuver opens the airway?', choices: ['Head tilt–chin lift', 'Jaw-thrust maneuver', 'Recovery position', 'Sellick maneuver'], correct: [0] },
    { cat: 'airway', type: 'mc', stem: 'How do you size an oropharyngeal airway?', choices: ['Corner of the mouth to the earlobe', 'Tip of the nose to the earlobe', 'Chin to the sternal notch', 'Lips to the tip of the nose'], correct: [0] },
    { cat: 'trauma', type: 'mc', stem: 'Which is an early sign of shock (hypoperfusion)?', choices: ['A rapid pulse', 'A slow pulse', 'High blood pressure', 'Warm, dry skin'], correct: [0] },
    { cat: 'cardio', type: 'mc', stem: 'What is a normal resting pulse rate for an adult?', choices: ['60–100 beats/min', '40–60 beats/min', '100–140 beats/min', '120–160 beats/min'], correct: [0] },
    { cat: 'trauma', type: 'mc', stem: 'Bright red blood spurting from a wound is most likely coming from:', choices: ['An artery', 'A vein', 'Capillaries', 'An internal organ'], correct: [0] },
    { cat: 'trauma', type: 'mc', stem: 'What is the first step for heavy bleeding from a forearm wound?', choices: ['Direct pressure', 'An ice pack', 'Elevation alone', 'Rinsing the wound'], correct: [0] },
    { cat: 'obped', type: 'mc', stem: 'What is a normal respiratory rate for a newborn?', choices: ['30–60 breaths/min', '12–20 breaths/min', '20–30 breaths/min', '60–80 breaths/min'], correct: [0] },
    { cat: 'obped', type: 'mc', stem: 'When is the APGAR score taken?', choices: ['1 and 5 minutes after birth', 'Only at birth', '10 and 20 minutes after birth', '30 minutes after birth'], correct: [0] },
    { cat: 'medical', type: 'mc', stem: 'Before you give oral glucose, the patient must:', choices: ['Be able to swallow and protect their airway', 'Be unresponsive', 'Have a blood sugar above 200', 'Be having a seizure'], correct: [0] },
    { cat: 'ops', type: 'mc', stem: 'At a hazardous materials scene, where should you stage?', choices: ['Uphill and upwind', 'Downhill and downwind', 'Right next to the spill', 'Anywhere with shade'], correct: [0] },
    { cat: 'ops', type: 'mc', stem: 'In START triage, a patient who can walk is tagged:', choices: ['Green (minor)', 'Yellow (delayed)', 'Red (immediate)', 'Black (expectant)'], correct: [0] },
    { cat: 'ops', type: 'mc', stem: 'HIPAA mainly protects:', choices: ['The privacy of patients’ health information', 'EMTs from lawsuits', 'Hospitals’ billing records', 'Ambulance traffic laws'], correct: [0] },
    { cat: 'trauma', type: 'mc', stem: 'Using the rule of nines, one entire adult arm is about:', choices: ['9%', '18%', '4.5%', '1%'], correct: [0] },
    { cat: 'medical', type: 'mc', stem: 'Which findings are part of a quick stroke check?', choices: ['Facial droop, arm drift, speech', 'Pupils, pulse, skin color', 'Blood sugar, temperature, pain', 'Lung sounds, oxygen level, breathing rate'], correct: [0] },
    { cat: 'airway', type: 'tf', stem: 'A pulse oximeter can read normal in carbon monoxide poisoning even when the patient is low on oxygen.', choices: ['True', 'False'], correct: [0] },
    { cat: 'trauma', type: 'tf', stem: 'An EMT should remove an object impaled in the chest before transport.', choices: ['True', 'False'], correct: [1] },
    { cat: 'airway', type: 'multi', stem: 'Which are signs of respiratory distress?', choices: ['Using neck and chest muscles to breathe', 'Nasal flaring', 'Sitting in the tripod position', 'A respiratory rate of 16'], correct: [0, 1, 2] },
    { cat: 'medical', type: 'multi', stem: 'Which are part of a SAMPLE history?', choices: ['Allergies', 'Medications', 'Last oral intake', 'Blood pressure'], correct: [0, 1, 2] },
    { cat: 'medical', type: 'drag', stem: 'Put the primary assessment in order:<br>1. {{0}}<br>2. {{1}}<br>3. {{2}}<br>4. {{3}}', choices: ['Form a general impression', 'Check responsiveness (AVPU)', 'Check airway and breathing', 'Check circulation'], gaps: [0, 1, 2, 3] },
    { cat: 'cardio', type: 'dropdown', stem: 'Pick the normal adult range for each:<br>Pulse: {{0}}<br>Respirations: {{1}}', choices: ['60–100 per minute', '120–160 per minute', '12–20 per minute', '30–60 per minute'], groups: [1, 1, 2, 2], gaps: [0, 2], gapGroups: [1, 2] },
  ];
  const QZ_REF = 'Sample page reference (the real questions show the textbook page)';
  const qGrade = (t, v) => t.gaps ? Array.isArray(v) && t.gaps.every((g, i) => v[i] === g)
    : t.type === 'multi' ? Array.isArray(v) && JSON.stringify([...v].sort()) === JSON.stringify([...t.correct].sort()) : t.correct.includes(v);
  const qRight = t => t.gaps ? t.gaps : t.type === 'multi' ? t.correct : t.correct[0];
  const qPlayer = (id, t) => ({ id, type: t.type, stem: t.stem, choices: t.choices, groups: t.groups || null,
    gapCount: t.gaps ? t.gaps.length : 0, gapGroups: t.gapGroups || (t.gaps ? t.gaps.map(() => 1) : null) });
  const pick = (start, n) => Array.from({ length: n }, (_, i) => (start + i * 7) % SQ.length); // (template numbers, spread out)

  // Starting points for the yellow bar's "Quizzes:" picker.
  const QZ_SEEDS = [['progress', 'Some done'], ['fresh', 'Fresh start'], ['retake', 'Exam retake unlocked'], ['elsewhere', 'Exam open on another device']];
  // Deadlines (Admin: Course Details → Quiz & exam deadlines). Standard = 24 h before Academy Week (8 AM the day before);
  // Custom = a weekly schedule like Hatzalah's (11:59 PM the Saturday ending each week, orientation 5 weeks ago).
  const DL_PICKS = [['standard', 'Standard (24 h before AW)'], ['passed', 'Standard, already passed'], ['custom', 'Custom (weekly)'], ['customExt', 'Custom + 1 extension']];
  const CH_WEEK = [0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 12, 13, 13, 14, 14, 15, 15, 16, 17, 17, 18, 18];
  const EXAM_WEEK = { 1: 3, 2: 7, 3: 11, 4: 14, 5: 19 };
  function qzSeed(seed) {
    const r = { quizzes: {}, exams: {} };
    if (seed === 'fresh') return r;
    [95, 80, 90, 100, 85, 75, 90, 88, 70, 85, 92].forEach((b, i) => { r.quizzes[String(i + 1).padStart(2, '0')] = { best: b, tries: [1, 2, 1, 1, 3, 2, 1, 2, 2, 1, 1][i] }; });
    r.quizzes.pharm = { best: 87, tries: 2 };
    r.exams['1'] = seed === 'retake' ? { score: 72, tries: 1, retake: 'unlocked' } : { score: 84, tries: 1, retake: 'none' };
    return r;
  }
  const qzRes = () => { if (!state.qz || state.qzSeedPick === 'pastdue') { state.qz = qzSeed('progress'); state.qzSeedPick = 'progress'; } return state.qz; };
  const dueText = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' at '
    + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  // One quiz / exam's deadline ('01'…'38', 'pharm', 'ride', 'exam-1'…): { due: Date, extended }. Custom: Clinical
  // Readiness with the Module 2 Exam (Admin's Fill from Schedule does the same).
  function qzDue(key) {
    const pick = state.qzDlPick || 'standard', std = day(pick === 'passed' ? -1 : 44); std.setHours(8, 0, 0, 0);
    if (!/^custom/.test(pick)) return { due: std };
    if (pick === 'customExt' && key === '12') { const d = day(3); d.setHours(23, 59, 0, 0); return { due: d, extended: true }; }
    const w = key === 'ride' ? EXAM_WEEK[2] : /^exam-/.test(key) ? EXAM_WEEK[key.slice(5)] : CH_WEEK[key === 'pharm' ? 12 : Number(key)];
    const d = day(-35 + w * 7); d.setDate(d.getDate() + 6 - d.getDay()); d.setHours(23, 59, 0, 0);
    return { due: d > std ? std : d };
  }
  const QUIZ_INTRO = 'Open note. You can take this quiz as many times as you like; your highest score counts.';
  const PHARM_INTRO = 'You must obtain an 80% to pass this quiz. You have multiple attempts. You are to complete this quiz without your notes, as you must know your meds and dosages from memory in order to successfully complete both Academy Week and pass the NREMT exam.';
  const RIDE_INTRO = 'This quiz is designed to review foundational patient assessment and vital signs concepts prior to beginning clinical shifts and patient contacts. Topics include scene safety, primary assessment, SAMPLE/OPQRST, normal vital sign ranges, and basic patient assessment principles. Be sure to complete the following items prior to beginning any clinical shifts:\n• All coursework through Module 2\n• Review patient assessment and vital signs skills videos\n• Complete the Vital Signs Practice Assignment and upload\n• This Clinical Readiness Quiz';
  const sampleNote = (n, real, what) => '\n\nPreview: ' + n + ' made-up sample questions (the real ' + what + ' has ' + real + ').';
  function qzQuizInfo(key) {
    const r = qzRes().quizzes[key] || {}, dl = qzDue(key) || {};
    const base = { due: dl.due || null, extended: !!dl.extended, best: r.best, tries: r.tries || 0 };
    if (key === 'pharm') return Object.assign(base, { title: 'Pharmacology Quiz', passMark: 80, count: 15, sample: 10, intro: PHARM_INTRO + sampleNote(10, 15, 'quiz') });
    if (key === 'ride') return Object.assign(base, { title: 'Clinical Readiness Quiz', passMark: 90, count: 20, sample: 10, intro: RIDE_INTRO + sampleNote(10, 20, 'quiz') });
    return Object.assign(base, { title: 'Chapter ' + Number(key) + ' Quiz', count: 20, sample: 10, intro: QUIZ_INTRO + sampleNote(10, 20, 'quiz') });
  }
  function qzExamInfo(m) {
    const r = qzRes().exams[m], dl = qzDue('exam-' + m), due = dl.due;
    const st = r && r.score != null ? (r.retake === 'unlocked' ? 'retake' : 'done') : due < new Date() ? 'closed' : 'open';
    return { title: 'Module ' + m + ' Exam', count: 70, minutes: 120, state: st, opensText: '', dueText: dueText(due), extended: !!dl.extended,
      score: r ? r.score : null, tries: r ? r.tries : 0, retake: r ? r.retake : 'none', intro: 'Preview: 20 made-up sample questions (the real exam has 70).' };
  }
  function quizStatus() {
    const quizzes = {}, now = new Date();
    [...Array.from({ length: 38 }, (_, i) => String(i + 1).padStart(2, '0')), 'pharm', 'ride'].forEach(k => {
      const q = qzQuizInfo(k);
      quizzes[k] = { title: q.title, best: q.best == null ? null : q.best, tries: q.tries, passMark: q.passMark || null, count: q.count,
        dueText: q.due ? dueText(q.due) : '', closed: !!q.due && q.due < now, extended: q.extended, intro: q.intro };
    });
    const exams = {}; [1, 2, 3, 4, 5].forEach(m => { exams[m] = qzExamInfo(String(m)); });
    return { quizzes, exams, weights: { quizzes: 20, exams: 50, final: 30 } };
  }
  const qzAttempts = {}; // attempt id → { key | module, ids: { id: template # } }
  function qzStart(p) {
    if (state.access === 'limited') return { status: 'error', message: 'limited' };
    const exam = p.type === 'examStart', key = exam ? String(p.module) : p.quiz;
    let n, start;
    if (exam) {
      const e = qzExamInfo(key);
      if (state.qzSeedPick === 'elsewhere') return { status: 'error', message: 'openElsewhere' };
      if (e.state === 'done') return { status: 'error', message: 'noRetake' };
      if (e.state === 'closed' || e.state === 'notOpen') return { status: 'error', message: e.state };
      n = 20; start = Number(key) * 3;
    } else {
      const q = qzQuizInfo(key);
      if (q.due && q.due < new Date()) return { status: 'error', message: 'closed' };
      n = q.sample; start = key === 'pharm' ? 14 : key === 'ride' ? 0 : Number(key);
    }
    const attempt = 'a' + Date.now(), ids = {};
    pick(start, n).forEach((t, i) => { ids[key + '-' + i] = t; });
    qzAttempts[attempt] = { exam, key, ids };
    return { attempt, questions: Object.entries(ids).map(([id, t]) => qPlayer(id, SQ[t])) };
  }
  function qzSubmit(p) {
    const a = qzAttempts[p.attempt];
    if (!a) return { status: 'error', message: 'That attempt has expired. Please start again.' };
    delete qzAttempts[p.attempt];
    const answers = p.answers || {}, ids = Object.keys(a.ids);
    const review = ids.map(id => ({ id, ok: qGrade(SQ[a.ids[id]], answers[id]), right: qRight(SQ[a.ids[id]]), ref: QZ_REF }));
    const score = review.filter(r => r.ok).length, pct = Math.round(score / ids.length * 100), R = qzRes();
    if (a.exam) {
      const old = R.exams[a.key];
      R.exams[a.key] = old ? { score: Math.max(old.score, pct), tries: 2, retake: 'used' } : { score: pct, tries: 1, retake: 'none' };
      save(state);
      // What the real server would log and flag (nothing is sent anywhere in the preview).
      const ev = p.events || [], left = ev.filter(e => e.what === 'left').length, away = ev.filter(e => e.what === 'back').reduce((s, e) => s + e.secs, 0);
      const per = Math.round((p.seconds || 0) / ids.length), flags = [];
      if (left) flags.push('left the exam screen');
      if (per < 30) flags.push('average under 30 seconds per question');
      const note = 'Preview: what would be logged · left the exam screen ' + left + ' time' + (left === 1 ? '' : 's') + (left ? ' (away ' + away + ' s in all)' : '')
        + ' · ' + per + ' s per question on average · ' + (flags.length ? 'FLAGGED (' + flags.join(', ') + '): Bella and Nick would get the flag email.' : 'no flags.')
        + (old ? ' This was the retake: the higher score counts.' : '');
      return { score, total: ids.length, pct, note };
    }
    const q = qzQuizInfo(a.key), old = R.quizzes[a.key] || { best: null, tries: 0 };
    R.quizzes[a.key] = { best: old.best == null ? pct : Math.max(old.best, pct), tries: (old.tries || 0) + 1 };
    save(state);
    return { score, total: ids.length, pct, passed: q.passMark ? pct >= q.passMark : null, review,
      note: q.passMark ? '' : 'Your best score counts' + (old.best != null && old.best > pct ? ' (still ' + old.best + '%).' : '.') };
  }

  // NREMT Practice: the same rules as Admin's preview (testbank.js), on a sample pool (8 per chapter, repeating).
  const PR_CATS = [
    { key: 'airway', label: 'Airway and Breathing', ch: [11, 16], sim: 22 }, { key: 'cardio', label: 'Cardiology', ch: [13, 14, 17], sim: 24 },
    { key: 'medical', label: 'Medical', ch: [12, 15, 18, 19, 20, 21, 22, 23, 32], sim: 30 }, { key: 'obped', label: 'Obstetrics and Pediatrics', ch: [7, 33, 34], sim: 12 },
    { key: 'trauma', label: 'Trauma', ch: [24, 25, 26, 27, 28, 29, 30, 31], sim: 18 }, { key: 'ops', label: 'Operations', ch: [1, 2, 3, 4, 8, 9, 35, 36, 37, 38, 39], sim: 14 }];
  const PR_MODS = { 1: [1, 8], 2: [9, 15], 3: [16, 23], 4: [24, 31], 5: [32, 39] };
  const prLabel = k => (PR_CATS.find(c => c.key === k) || {}).label || '';
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  let PR_POOL = null;
  function prPool() {
    if (PR_POOL) return PR_POOL;
    PR_POOL = [];
    for (let n = 1; n <= 39; n++) {
      const c = PR_CATS.find(x => x.ch.includes(n)), cid = String(n).padStart(2, '0');
      const fits = SQ.map((t, i) => i).filter(i => !c || SQ[i].cat === c.key);
      for (let k = 0; k < 8; k++) { const t = fits[(n + k) % fits.length], cat = c ? c.key : SQ[t].cat;
        PR_POOL.push({ id: 'p' + cid + '-' + k, t, cid, cat, fancy: ['multi', 'drag', 'dropdown'].includes(SQ[t].type) }); }
    }
    return PR_POOL;
  }
  const prState = () => { if (!state.prac) { const d = n => Date.now() - n * 864e5; state.prac = { seen: {}, attempts: [
    { at: d(21), mode: 'study', label: 'Airway and Breathing, Cardiology', total: 25, right: 16, pct: 64, secs: 1260, sample: true },
    { at: d(16), mode: 'study', label: 'Module 3', total: 50, right: 36, pct: 72, secs: 2580, sample: true },
    { at: d(10), mode: 'sim', label: 'All categories', total: 120, right: 89, pct: 74, secs: 6120, passed: false, sample: true },
    { at: d(3), mode: 'sim', label: 'All categories', total: 84, right: 74, pct: 88, secs: 4310, passed: true, sample: true }] }; } return state.prac; };
  function prHome() {
    const P = prState(), cats = {}, chs = {}, names = typeof chapters !== 'undefined' ? chapters : [];
    PR_CATS.forEach(c => { cats[c.key] = { key: c.key, label: c.label, total: 0, spec: 0, fresh: 0 }; });
    prPool().forEach(x => { const h = chs[x.cid] = chs[x.cid] || { cid: x.cid, n: Number(x.cid), title: (names.find(c => c.n === Number(x.cid)) || {}).name || 'Chapter ' + Number(x.cid), total: 0, spec: 0, fresh: 0 };
      [cats[x.cat], h].forEach(o => { o.total++; if (x.fancy) o.spec++; if (!(x.id in P.seen)) o.fresh++; }); });
    const mods = Object.entries(PR_MODS).map(([m, [a, b]]) => ({ m: Number(m), chapters: Array.from({ length: b - a + 1 }, (_, i) => chs[String(a + i).padStart(2, '0')]).filter(Boolean) }));
    return { cats: PR_CATS.map(c => cats[c.key]), modules: mods, attempts: P.attempts.map(a => ({ at: a.at, mode: a.mode, label: a.label, total: a.total, right: a.right, pct: a.pct, secs: a.secs, passed: a.passed, sample: a.sample, canReview: !!a.result })) };
  }
  const prSessions = {};
  function prStudy(o) {
    const P = prState(), chosen = prPool().filter(x => (o.by === 'cat' ? o.cats.includes(x.cat) : o.chapters.includes(x.cid)) && (o.cases || !x.fancy));
    const first = [], rest = [];
    chosen.forEach(x => (!(x.id in P.seen) || (o.wrong && P.seen[x.id] === false) ? first : rest).push(x));
    const list = [...shuffle(first), ...shuffle(rest)].slice(0, o.count || chosen.length);
    const label = o.by === 'cat' ? (o.cats.length === PR_CATS.length ? 'All categories' : o.cats.map(prLabel).join(', '))
      : Object.entries(PR_MODS).map(([m, [a, b]]) => { const ids = Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(2, '0')), got = ids.filter(id => o.chapters.includes(id));
          return got.length === ids.length ? 'Module ' + m : got.length ? 'Ch ' + got.map(Number).join(', ') : ''; }).filter(Boolean).join(' · ');
    const session = 's' + Date.now();
    prSessions[session] = { mode: 'study', label, byId: Object.fromEntries(list.map(x => [x.id, x])), res: {}, order: [] };
    return { session, label, questions: list.map(x => qPlayer(x.id, SQ[x.t])) };
  }
  function prCheck(p) {
    const s = prSessions[p.session], x = s && s.byId[p.id];
    if (!x) return { status: 'error', message: 'That session has expired.' };
    const ok = qGrade(SQ[x.t], p.value); s.res[p.id] = ok; prState().seen[p.id] = ok; save(state);
    return { ok, right: qRight(SQ[x.t]), ref: QZ_REF };
  }
  function prSim() {
    const P = prState(), pool = prPool(), slots = [], got = Object.fromEntries(PR_CATS.map(c => [c.key, 0]));
    for (let i = 1; i <= 120; i++) { const c = PR_CATS.reduce((best, x) => (x.sim * i / 120 - got[x.key]) > (best.sim * i / 120 - got[best.key]) ? x : best); got[c.key]++; slots.push(c.key); }
    const byCat = {}; PR_CATS.forEach(c => { const l = pool.filter(x => x.cat === c.key); byCat[c.key] = [...shuffle(l.filter(x => !(x.id in P.seen))), ...shuffle(l.filter(x => x.id in P.seen))]; });
    const list = slots.map(k => byCat[k].shift()).filter(Boolean), session = 's' + Date.now();
    prSessions[session] = { mode: 'sim', label: 'All categories', byId: Object.fromEntries(list.map(x => [x.id, x])), res: {}, order: [], verdict: null };
    return { session, questions: list.map(x => qPlayer(x.id, SQ[x.t])) };
  }
  function prSure(k, n) { const z = 1.96, p = k / n, d = 1 + z * z / n, mid = (p + z * z / (2 * n)) / d, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
    return mid - half > .8 ? 'pass' : mid + half < .8 ? 'fail' : null; }
  function prSimAnswer(p) {
    const s = prSessions[p.session], x = s && s.byId[p.id];
    if (!x) return { status: 'error', message: 'That session has expired.' };
    const ok = qGrade(SQ[x.t], p.value); s.res[p.id] = ok; s.order.push(p.id); prState().seen[p.id] = ok; save(state);
    const n = s.order.length, k = s.order.filter(id => s.res[id]).length;
    if (n >= 70) s.verdict = prSure(k, n);
    return { stop: !!s.verdict || n >= 120 };
  }
  function prFinish(p) {
    const s = prSessions[p.session];
    if (!s) return { status: 'error', message: 'That session has expired.' };
    delete prSessions[p.session];
    const m = p.meta || {}, answers = p.answers || {};
    const ids = s.mode === 'sim' ? s.order : (m.checked || []).filter(id => id in s.res);
    const review = ids.map(id => ({ id, ok: s.res[id], right: qRight(SQ[s.byId[id].t]), ref: QZ_REF, cat: prLabel(s.byId[id].cat) }));
    const score = review.filter(r => r.ok).length, n = review.length, pct = n ? Math.round(score / n * 100) : 0;
    const breakdown = PR_CATS.map(c => { const r = ids.filter(id => s.byId[id].cat === c.key); return { label: c.label, right: r.filter(id => s.res[id]).length, total: r.length }; }).filter(b => b.total);
    let passed = null, note = '';
    if (s.mode === 'sim') {
      passed = s.verdict ? s.verdict === 'pass' : n < 70 ? false : pct >= 80;
      note = s.verdict ? 'It stopped at question ' + n + ': it was clear you’re ' + (s.verdict === 'pass' ? 'above' : 'below') + ' 80%.'
        : n < 70 ? (m.timeUp ? 'Time ran out' : 'You ended it') + ' before question 70, so it counts as not passed.' : 'All ' + n + ' questions: 80% or higher passes.';
      note += ' (Preview: the sample pool repeats questions.)';
    } else if (!n) note = 'You didn’t check any answers, so there’s no score this time.';
    const result = { score, total: n, pct, passed, note, review, breakdown, seconds: m.seconds, skipped: s.mode === 'study' ? Math.max(0, (m.reached || 0) - n) : 0 };
    if (n) { prState().attempts.push({ at: Date.now(), mode: s.mode, label: s.label, total: n, right: score, pct, secs: m.seconds, passed,
      result, answers: Object.fromEntries(ids.map(id => [id, answers[id]])), qs: Object.fromEntries(ids.map(id => [id, s.byId[id].t])) }); save(state); }
    return result;
  }
  function prReview(p) {
    const a = prState().attempts[p.index];
    if (!a || !a.result) return { status: 'error', message: 'Nothing to review for that one.' };
    return { mode: a.mode, questions: Object.entries(a.qs).map(([id, t]) => qPlayer(id, SQ[t])), answers: a.answers, result: a.result };
  }

  // ---- sample sign-in (email → code → session) ----
  const ACCESS_PICKS = [['full', 'Full'], ['limited', 'Limited'], ['resources', 'Former'], ['blocked', 'Blocked'], ['notFound', 'Not on a roster']];
  const session = email => ({ token: 'preview-' + Date.now(), email: email, fullName: 'Sample Student', cohort: 'Spring 2027',
    cohortName: 'Spring 2027', access: state.access === 'notFound' ? 'full' : (state.access || 'full') });
  function post(body) {
    const p = (() => { try { return JSON.parse(body || '{}'); } catch (e) { return {}; } })();
    switch (p.type) {
      case 'sendLoginCode': return state.access === 'notFound' ? { status: 'error', message: 'notFound' } : {};
      case 'verifyLoginCode': return /^\d{6}$/.test(String(p.code || '')) ? session(p.email) : { status: 'error', message: 'badCode' };
      case 'resumeSession': return session(p.email);
      case 'endSession': return {};
      case 'logLogin': return { loginLogRow: 2 };
      case 'logSessionEnd': return {};
      case 'adminTestLogin': return null; // (handled in adminLogin below: password checked for real, nothing written)
      case 'cprSignup': state.cpr = p.choice === 'academy' ? 'academy' : 'early'; save(state); return { info: cprInfo() };
      case 'assignmentUpload': case 'assignmentAttestation': if (p.assignment) done(p.assignment); return {};
      case 'agreement': done('Ride Along Agreement'); return { pdfUrl: '#' };
      case 'academyWeekAttestation': done('Academy Week Compliance'); return { pdfUrl: '#' };
      case 'saveDraft': state.draft = p.draft || state.draft; save(state); return {};
      case 'finalizeContacts': done('Ride Along Paperwork & Patient Contacts'); return {};
      case 'reviewSessionDatesUpdate': state.review.selectedDates = p.selectedDates || p.dates || []; save(state); return {};
      case 'reviewSessionQuestionSubmit': { const list = state.review.questions = state.review.questions || [];
        list.push({ id: 'q' + Date.now(), date: p.sessionDate || '', question: p.question || '', shotLink: p.file ? 'https://drive.google.com/' : '', at: new Date().toISOString() });
        save(state); return { questions: list }; }
      case 'reviewSessionQuestionDelete': state.review.questions = (state.review.questions || []).filter(q => q.id !== p.id); save(state); return { questions: state.review.questions };
      case 'rideAlongsScheduled': done('Ride Alongs Scheduled', { how: 'Self Scheduled', agency: p.agency || '', date: shortDay() }); return {};
      case 'request': done('Ride Alongs Scheduled', { how: 'Requested', date: shortDay() }); return {};
      case 'quizStatus': return quizStatus();
      case 'quizStart': case 'examStart': return qzStart(p);
      case 'quizSubmit': return qzSubmit(p);
      case 'practiceHome': return prHome();
      case 'practiceStudy': return prStudy(p.settings || {});
      case 'practiceCheck': return prCheck(p);
      case 'practiceSim': return prSim();
      case 'practiceSimAnswer': return prSimAnswer(p);
      case 'practiceFinish': return prFinish(p);
      case 'practiceReview': return prReview(p);
      default: return {}; // (anything new: just "ok")
    }
  }

  // Staff login: ask the live script's read-only checkAccess with the password. Right password = full access (the script
  // says so for staff); wrong = refused, like the real login pop-up says.
  async function adminLogin(p) {
    const cohort = p.cohortChoice || 'Test';
    const data = await realCheck(SCRIPT_URL() + '?action=checkAccess&cohort=' + encodeURIComponent(cohort)
      + '&email=' + encodeURIComponent('preview-staff-check@example.invalid') + '&adminPassword=' + encodeURIComponent(p.adminPassword || ''));
    checkFailed = false; // (the pop-up shows its own message either way)
    if (data.access !== 'full') return { status: 'error', message: 'Wrong password' };
    return { status: 'ok', cohort: cohort, fullName: 'Admin Test (preview)', email: 'admin-test@example.com' };
  }

  function answer(obj) {
    return new Promise(r => setTimeout(() => r(new Response(JSON.stringify(Object.assign({ status: 'ok' }, obj)),
      { status: 200, headers: { 'Content-Type': 'application/json' } })), 250)); // (a little delay, like the real thing)
  }

  // ---- catch every request meant for the Apps Script ----
  const realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.includes(SCRIPT_HOST)) return realFetch(input, init);
    const method = ((init && init.method) || 'GET').toUpperCase();
    if (method === 'POST') {
      const p = (() => { try { return JSON.parse((init && init.body) || '{}'); } catch (e) { return {}; } })();
      if (p.type === 'adminTestLogin') return adminLogin(p).then(r => new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } }));
      return answer(post(init && init.body));
    }
    const action = new URL(url).searchParams.get('action');
    if (REAL_GETS.includes(action)) return realCheck(url).then(r => new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } }));
    const fn = sample[action];
    if (!fn) console.warn('[preview] no sample answer for', action);
    return answer(fn ? fn() : {});
  };
  const realBeacon = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
  if (realBeacon) navigator.sendBeacon = (url, data) => String(url).includes(SCRIPT_HOST) ? true : realBeacon(url, data);

  // ---- the yellow bar ----
  document.addEventListener('DOMContentLoaded', () => {
    document.title = 'PREVIEW · ' + document.title;
    const bar = document.createElement('div');
    bar.id = 'preview-bar';
    bar.innerHTML = '<b>PREVIEW SITE</b> · sample sign-in &amp; data · not the real Student Portal · '
      + '<button type="button" id="preview-reset">Reset sample data</button>'
      + ' · Sign in as: <select id="preview-access"></select>'
      + ' · Roster card: <select id="preview-roster"></select>'
      + ' · Review session: <select id="preview-rv"><option value="">Not completed</option><option value="1">Completed</option></select>'
      + ' · Quizzes: <select id="preview-qz"></select>'
      + ' · Deadlines: <select id="preview-dl"></select>'
      + ' · Paperwork review: <select id="preview-pw"><option value="">None</option><option value="approved">Approved</option><option value="revisions">Needs revisions</option><option value="rejected">Rejected</option></select>';
    bar.style.cssText = 'background:#fff4d6;color:#5c4300;border-bottom:1px solid #ecd9a6;padding:7px 16px;text-align:center;'
      + 'font:500 13.5px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;position:relative;z-index:9999;';
    document.body.prepend(bar);
    // Login check couldn't be reached: say so on the login screen instead of letting them in (the real portal's
    // checkSiteAccess lets people in on any error) or showing "access denied" (they may well be on the roster).
    const deniedModal = window.showAccessDeniedModal;
    if (typeof deniedModal === 'function') window.showAccessDeniedModal = function () {
      if (!checkFailed) return deniedModal.apply(this, arguments);
      checkFailed = false;
      const st = document.getElementById('site-login-status');
      if (st) { st.className = 'login-status err'; st.textContent = 'Couldn\u2019t check your login right now. Please try again in a moment.'; }
    };
    const sel = bar.querySelector('#preview-roster');
    sel.innerHTML = ROSTER_STATES.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('');
    sel.value = state.rosterState || 'open';
    sel.style.cssText = 'font:inherit;color:inherit;background:#fff;border:1px solid #ecd9a6;border-radius:6px;padding:1px 4px;';
    sel.onchange = () => { state.rosterState = sel.value; save(state); if (typeof loadRosterInfo_ === 'function') loadRosterInfo_(); };
    const ac = bar.querySelector('#preview-access');
    ac.innerHTML = ACCESS_PICKS.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('');
    ac.value = state.access || 'full';
    ac.style.cssText = sel.style.cssText;
    ac.onchange = () => { state.access = ac.value; save(state); }; // (takes effect at the next sign-in, or reload)
    const pw = bar.querySelector('#preview-pw');
    pw.value = state.pwReview || '';
    pw.style.cssText = sel.style.cssText;
    pw.onchange = () => { state.pwReview = pw.value; save(state); if (typeof loadAssignmentStatus === 'function') loadAssignmentStatus(); };
    const rv = bar.querySelector('#preview-rv');
    rv.value = state.reviewDone ? '1' : '';
    rv.style.cssText = sel.style.cssText;
    rv.onchange = () => { state.reviewDone = !!rv.value; save(state); if (typeof loadAssignmentStatus === 'function') loadAssignmentStatus(); };
    const qz = bar.querySelector('#preview-qz');
    qz.innerHTML = QZ_SEEDS.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('');
    qz.value = state.qzSeedPick || 'progress';
    qz.style.cssText = sel.style.cssText;
    qz.onchange = () => { state.qzSeedPick = qz.value; state.qz = qzSeed(qz.value); save(state); if (typeof qzLoad === 'function') qzLoad(); };
    const dl = bar.querySelector('#preview-dl');
    dl.innerHTML = DL_PICKS.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('');
    dl.value = state.qzDlPick || 'standard';
    dl.style.cssText = sel.style.cssText;
    dl.onchange = () => { state.qzDlPick = dl.value; save(state); if (typeof qzLoad === 'function') qzLoad(); if (typeof loadResourcesPageInfo === 'function') loadResourcesPageInfo(); };
    const btn = bar.querySelector('#preview-reset');
    btn.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;';
    btn.onclick = () => { if (confirm('Clear the sample submissions and start fresh?')) { localStorage.removeItem(STORE_KEY); location.reload(); } };
  });
})();

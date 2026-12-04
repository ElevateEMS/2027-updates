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
      syllabusAvailable: false, scheduleAvailable: false, announcement: 'Sample announcement: this is the preview site with made-up data.' } }),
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
    const btn = bar.querySelector('#preview-reset');
    btn.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;';
    btn.onclick = () => { if (confirm('Clear the sample submissions and start fresh?')) { localStorage.removeItem(STORE_KEY); location.reload(); } };
  });
})();

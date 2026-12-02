/* =========================================================
   PREVIEW ONLY — "2027 updates - test layout" site.
   Never copy this file (or the two lines that load it in index.html's
   <head>) to the real Student Hub repo.

   Every request the page would send to the Student Hub Apps Script is
   caught here and answered with made-up sample data, so this site never
   talks to Google, the real script, or any real sheet. Log in with any
   cohort, any name and any email.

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
  let state = Object.assign({ items: {}, cpr: null, review: { selectedDates: [], question: '' }, draft: null }, load());

  // ---- sample dates, always relative to today ----
  const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const long = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const short = d => (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
  const AW = day(45), CPR_DAY = day(20);
  const saturdays = () => { const out = []; const d = day(1); while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    for (let i = 0; i < 5; i++) { out.push(short(d)); d.setDate(d.getDate() + 7); } return out; };

  const sample = {
    checkAccess: () => ({ access: 'full' }),
    getCustomCohortInfo: () => ({ name: '' }),
    getAssignmentStatus: () => ({ items: state.items }),
    getAssignmentDeadlines: () => ({ deadlines: {
      firstClassPaperwork: 'Due by the first day of class',
      orientationRoster: 'Due by the first day of class',
      rideAlongAgreement: 'Due by the first day of class',
      tuitionFinalPayment: long(day(30)),
      backgroundCheck: 'Due by ' + long(day(15)) + ' (1 month before Academy Week)',
      academyWeekReadiness: 'Due by 8:00 AM on ' + long(day(44)),
      cprCard: 'Due before you begin ride-alongs (if scheduling through ElevateEMS) or by 8:00 AM on ' + long(day(44))
    } }),
    getCprSignupInfo: () => ({ info: cprInfo() }),
    getResourcesInfo: () => ({ info: { meetLink: 'https://meet.google.com/', jblCourseCode: 'SAMPLE-1234',
      syllabusAvailable: false, scheduleAvailable: false, announcement: 'Sample announcement: this is the preview site with made-up data.' } }),
    getCohortDocument: () => ({ found: false, doc: null }),
    getReviewSessionInfo: () => ({ info: { availableDates: saturdays(), selectedDates: state.review.selectedDates,
      question: state.review.question, hasScreenshot: false, screenshotLink: '' } }),
    loadDraft: () => ({ found: !!state.draft, draft: state.draft })
  };
  function cprInfo() {
    return { cprDayDate: long(CPR_DAY), academyWeekStartDate: long(AW), earlySelectable: true, academySelectable: true,
      currentChoice: state.cpr, canEdit: true };
  }
  const done = (name, extra) => { state.items[name] = Object.assign({ link: '#' }, extra || {}); save(state); };

  function post(body) {
    const p = (() => { try { return JSON.parse(body || '{}'); } catch (e) { return {}; } })();
    switch (p.type) {
      case 'logLogin': return { loginLogRow: 2 };
      case 'logSessionEnd': return {};
      case 'adminTestLogin': return { cohort: p.cohortChoice || 'Test', fullName: 'Admin Test (preview)', email: 'admin-test@example.com' };
      case 'cprSignup': state.cpr = p.choice === 'academy' ? 'academy' : 'early'; save(state); return { info: cprInfo() };
      case 'assignmentUpload': case 'assignmentAttestation': if (p.assignment) done(p.assignment); return {};
      case 'agreement': done('Ride Along Agreement'); return { pdfUrl: '#' };
      case 'academyWeekAttestation': done('Academy Week Compliance'); return { pdfUrl: '#' };
      case 'saveDraft': state.draft = p.draft || state.draft; save(state); return {};
      case 'finalizeContacts': done('Ride Along Paperwork & Patient Contacts'); return {};
      case 'reviewSessionDatesUpdate': state.review.selectedDates = p.selectedDates || p.dates || []; save(state); return {};
      case 'reviewSessionQuestionSubmit': state.review.question = p.question || ''; save(state); return {};
      default: return {}; // (ride-along requests and anything new: just "ok")
    }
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
    if (method === 'POST') return answer(post(init && init.body));
    const action = new URL(url).searchParams.get('action');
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
    bar.innerHTML = '<b>PREVIEW SITE</b> · sample data, not the real Student Portal · '
      + '<button type="button" id="preview-reset">Reset sample data</button>';
    bar.style.cssText = 'background:#fff4d6;color:#5c4300;border-bottom:1px solid #ecd9a6;padding:7px 16px;text-align:center;'
      + 'font:500 13.5px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;position:relative;z-index:9999;';
    document.body.prepend(bar);
    const btn = bar.querySelector('#preview-reset');
    btn.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;';
    btn.onclick = () => { if (confirm('Clear the sample submissions and start fresh?')) { localStorage.removeItem(STORE_KEY); location.reload(); } };
  });
})();

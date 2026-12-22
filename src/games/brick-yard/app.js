// The state machine of docs 5.1: title, opening, street, jobs, benches, chest, ending. It owns the session, the sound and
// the voice, and exposes the read-only test hook.
import { PUZZLES, byId, bySheet } from './data/puzzles.js';
import { LINES, STREET_LINES } from './data/story.js';
import { loadSession, saveSession, freshSession, SAVE_KEY } from './state/save.js';
import { builtIds, isBuilt, suggestions, sheetDone, sheetOf, allBuilt, MENDS } from './state/session.js';
import { createSpeech } from './speech.js';
import { createFx } from './audio/fx.js';
import { ensureDefs } from './view/paper.js';
import { TitleScene, OpeningScene, askModal, grownModal } from './view/scenes.js';
import { PuzzleScreen, benchPuzzle } from './view/puzzle.js';
import { CubeScreen } from './view/cubes.js';
import { StreetScene, PlansScene, EndingScene } from './view/street.js';
import { screenLayout } from './layout.js';
import { reduced } from './motion/tween.js';

export function createApp(root, { audio, onHome, dev = null }) {
  ensureDefs();
  const speech = createSpeech(audio);
  const app = {
    root, audio, session: loadSession(), lines: LINES, streetLines: STREET_LINES, screen: null, W: 0, H: 0, ins: { top: 0, right: 0, bottom: 0, left: 0 }, lite: false, reduced: reduced(),
    solvedThisVisit: 0, sittingSheets: 0, restShown: new Set(), pauseShown: false, isReady: false, justFinished: null, waiting: new Set(),
  };
  app.fx = createFx(audio, { enabled: () => app.session.settings.sound });
  const safe = () => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(p); const s = getComputedStyle(p); const r = { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 }; p.remove(); return r; };
  const measure = () => { app.W = Math.round(root.clientWidth || innerWidth); app.H = Math.round(root.clientHeight || innerHeight); app.ins = safe(); };
  measure();

  app.line = (key, pid) => LINES[key] || (pid && LINES[`${pid}.${key}`]) || null;
  app.save = () => { saveSession(app.session); };
  app.hasProgress = () => { const s = app.session; return s.seen.opening || builtIds(s).length > 0 || Object.keys(s.draft).length > 0 || s.plans.length > 0; };
  app.ready = (screen, ms) => { app.isReady = false; clearTimeout(app._rt); app._rt = setTimeout(() => { app.isReady = true; }, ms); };
  app.speak = (line, force = false) => {
    if (!line || !line.text || (!app.session.settings.voice && !force)) return;
    if (!app.session.settings.voice) return; try { speech.speak(line.text, line.who || 'narrator'); } catch { /* optional */ }
  };
  app.say = (line) => { try { speech.cancel(); } catch { /* optional */ } };
  app.voicePrepare = (lines) => { if (app.session.settings.voice) speech.prepare((lines || []).filter(Boolean)); };
  app.toggleSetting = (k) => { app.session.settings[k] = !app.session.settings[k]; if (k === 'voice' && !app.session.settings.voice) try { speech.cancel(); } catch { /* optional */ } if (k === 'sound' && !app.session.settings.sound) app.fx.stopAmbience(); app.save(); };
  app.cycleSound = (screen) => {
    const s = app.session.settings; if (s.sound && s.voice) { s.voice = false; } else if (s.sound && !s.voice) { s.sound = false; } else { s.sound = true; s.voice = true; }
    if (!s.voice) try { speech.cancel(); } catch { /* optional */ } if (!s.sound) app.fx.stopAmbience(); app.save();
    const b = root.querySelector('[data-pt="sound"]'); if (b) { const lab = b.querySelector('.lab'); if (lab) lab.textContent = s.sound ? (s.voice ? 'ALL ON' : 'VOICE OFF') : 'ALL OFF'; }
    app.refreshSoundIcon();
  };
  app.refreshSoundIcon = () => { const s = app.session.settings; const b = root.querySelector('[data-pt="sound"] .in'); if (!b) return; const icon = s.sound ? (s.voice ? 'sound' : 'voiceoff') : 'soundoff'; import('./view/ui.js').then((m) => { const tmp = document.createElement('div'); tmp.innerHTML = m.ICONS[icon]; const old = b.querySelector('.ico'); if (old && tmp.firstChild) old.replaceWith(tmp.firstChild); }); };

  // Buttons act on pointerdown (a quick second tap on an iPad is cancelled by the shared guards, which would drop its click).
  // The real click that follows is swallowed. Drawers, the lever and CLEAR run their own pointer logic.
  const PRESS = 'button.cell:not([data-pt="clear"]), button.note, button.lothit, button.plan, button.dhit, .tapall';
  let repTimer = 0; app.hushUntil = 0;
  root.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.isPrimary === false || performance.now() < app.hushUntil) return;
    const b = e.target.closest?.(PRESS); if (!b) return;
    b.__pd = performance.now(); b.click();
    if (b.classList.contains('rep')) { clearTimeout(repTimer); repTimer = setTimeout(function again() { b.click(); repTimer = setTimeout(again, 180); }, 380); }
  }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => clearTimeout(repTimer), true);
  root.addEventListener('click', (e) => { const b = e.target.closest?.(PRESS); if (b && e.isTrusted && b.__pd && performance.now() - b.__pd < 900) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  const show = (scene) => { app.hushUntil = performance.now() + 250; try { app.screen?.destroy?.(); } catch { /* old screen */ } speechCancel(); app.fx.stopAmbience(); app.screen = scene; scene.mount(); };
  const speechCancel = () => { try { speech.cancel(); } catch { /* optional */ } };
  app.show = show;
  app.home = () => {
    const m = root.querySelector('#modal:not([hidden])'); if (m && m.innerHTML) { m.hidden = true; m.innerHTML = ''; return; }
    try { speech.cancel(); } catch { /* optional */ } onHome?.();
  };

  /* ---- navigation ---- */
  app.showTitle = () => show(new TitleScene(app));
  app.begin = () => { if (!app.session.seen.opening) show(new OpeningScene(app)); else app.toStreet(); };
  app.finishOpening = () => { app.session.seen.opening = true; app.session.scene = { screen: 'street', sheet: 1, puzzle: null, bench: null }; app.save(); app.toStreet(1); };
  app.replayOpening = () => show(new OpeningScene(app));
  app.continueGame = () => {
    const sc = app.session.scene;
    if (sc.screen === 'puzzle' && sc.puzzle) return app.openJob(sc.puzzle);
    if (sc.screen === 'bench' && sc.bench) return app.openBench(sc.bench);
    if (sc.screen === 'ending') return app.showEnding();
    app.toStreet(sc.sheet);
  };
  app.askNewGame = () => askModal(app, { line: LINES.NEWGAME, yes: 'ERASE, START NEW', no: 'KEEP MY STREET', pic: 'torn', yesIcon: 'erase', noIcon: 'keep' }, (ok) => {
    if (!ok) return; const keep = { ...app.session.settings }; app.session = freshSession(); app.session.settings = { ...app.session.settings, ...keep }; app.waiting = new Set(); app.solvedThisVisit = 0; app.sittingSheets = 0; app.restShown = new Set(); app.save(); show(new OpeningScene(app));
  });
  app.ask = (cfg, cb) => askModal(app, cfg, cb);
  app.openGrown = () => grownModal(app);
  app.toStreet = (sheet) => {
    const s = app.session; if (sheet) s.scene.sheet = sheet;
    s.scene = { screen: 'street', sheet: s.scene.sheet || 1, puzzle: null, bench: null }; app.save();
    const rest = app.justFinished; app.justFinished = null;
    show(new StreetScene(app, { rest }));
  };
  app.openJob = (id) => {
    const p = byId(id); if (!p) return app.toStreet();
    app.session.scene = { screen: 'puzzle', sheet: p.chapter, puzzle: id, bench: null }; app.save();
    show(p.family === 'cubes' ? new CubeScreen(app, p) : new PuzzleScreen(app, p));
  };
  app.openBench = (kind) => {
    if (kind === 'cubes') { app.session.scene = { screen: 'bench', sheet: 1, puzzle: null, bench: 'cubes' }; app.save(); return show(new CubeScreen(app, CubeScreen.bench())); }
    const def = benchPuzzle(kind, app.session.draft[kind === 'rivet' ? 'rivet' : 'bench:elev'] || {});
    app.session.scene = { screen: 'bench', sheet: 1, puzzle: null, bench: kind }; app.save();
    show(new PuzzleScreen(app, def));
  };
  app.openPlans = (opts) => show(new PlansScene(app, opts || {}));
  app.showEnding = (o) => show(new EndingScene(app, o));
  app.finishRivet = (pieces) => { app.session.rivet = pieces; delete app.session.draft.rivet; app.save(); app.showEnding({ house: true }); };

  /* ---- progress ---- */
  app.markBuilt = (p, layout, helped) => {
    const s = app.session; const was = sheetDone(s, p.chapter);
    s.built[p.id] = { layout: p.family === 'cubes' ? { h: layout.map((r) => r.slice()) } : layout.map((q) => { const o = { kind: q.kind, x: q.x, y: q.y }; if (q.mat && q.mat !== 'white') o.mat = q.mat; return o; }), helped: !!helped, migrated: false };
    app.solvedThisVisit += 1;
    if (!was && sheetDone(s, p.chapter)) { app.justFinished = p.chapter; app.sittingSheets += 1; }
    if (p.id === 'shelter' || p.id === 'sign' || p.id === 'seesaw') { /* choices are recorded when she picks */ }
    app.waiting.delete(p.id); s.scene = { screen: 'street', sheet: p.chapter, puzzle: null, bench: null }; app.save();
  };
  app.wasWaiting = (id) => app.waiting.has(id);
  app.onResult = () => {};
  app.stayedOn = () => {};
  app.savePlan = (plan) => { const s = app.session; if (s.plans.length >= 6) { app.openPlans({ replace: plan }); return false; } s.plans.push({ id: `q${Date.now().toString(36)}${s.plans.length}`, ...plan }); app.save(); return true; };

  /* ---- the test hook: read only ---- */
  const hookState = () => {
    const s = app.session; const sc = app.screen?.hook?.() || { screen: 'title' };
    return {
      version: 2, screen: sc.screen, sheet: sc.sheet || s.scene.sheet, puzzleId: sc.puzzleId ?? null, family: sc.family ?? null, phase: sc.phase || null, outcome: sc.outcome ?? null,
      placed: sc.placed || [], h: sc.h || null, rack: sc.rack || {}, built: builtIds(s), builtCount: builtIds(s).length, solvedThisVisit: app.solvedThisVisit, hasSave: app.hasProgress(),
      hint: sc.hint || { rung: 0 }, plumb: !!sc.plumb, sound: s.settings.sound, voice: s.settings.voice, ready: !!(app.isReady && sc.ready !== false),
    };
  };
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } : null; };
  window.__sparkleTest = {
    state: () => JSON.parse(JSON.stringify(hookState())),
    solution: () => { const r = app.screen?.solution?.(); return r ? JSON.parse(JSON.stringify(r)) : null; },
    nextStep: () => { const r = app.screen?.stepScreen?.(); return r ? JSON.parse(JSON.stringify(r)) : null; },
    point: (name) => { const lp = app.screen?.pointOf?.(name); if (lp) return lp; const sel = `[data-pt="${CSS.escape(name)}"]`; const el = root.querySelector(`#modal:not([hidden]) ${sel}`) || root.querySelector(sel); return el ? rectOf(el) : null; },
    cell: (x, y) => app.screen?.cellPoint?.(x, y) || null,
    sheet: () => app.screen?.sheetMap?.() || null,
  };

  /* ---- layout changes ---- */
  let rt = 0; const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { measure(); const sc = app.screen; if (sc?.build && sc.phase === 'build') sc.build(); else if (sc?.build && sc.phase === 'result') sc.relayout(); else if (sc?.build) sc.stale = true; else if (app.screen?.resize) app.screen.resize(); else if (app.screen?.mount && !app.screen.phase) app.screen.mount(); }, 140); };
  addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
  const vis = () => { if (document.hidden) { app.fx.stopAmbience(); try { speech.cancel(); } catch { /* optional */ } } };
  document.addEventListener('visibilitychange', vis);
  // a frame-time probe: below 24 ms median the chalk filters stay; above it the scene goes lite
  const probe = () => { const t = []; let last = 0; const step = (now) => { if (last) t.push(now - last); last = now; if (t.length < 60) requestAnimationFrame(step); else { t.sort((a, b) => a - b); if (t[30] > 24) { app.lite = true; document.documentElement.dataset.lite = '1'; } } }; requestAnimationFrame(step); };

  if (dev && (dev.puzzle || dev.screen)) {
    if (dev.puzzle) { app.openJob(dev.puzzle); } else if (dev.screen === 'street') app.toStreet(+dev.sheet || 1); else app.showTitle();
  } else app.showTitle();
  setTimeout(probe, 2500);
  return { destroy() { removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', vis); try { app.screen?.destroy?.(); speech.destroy(); } catch { /* done */ } delete window.__sparkleTest; } };
}

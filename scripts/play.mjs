// The acceptance script (read by qa/gate.mjs): plays Brick Yard with real pointer input through the test hook.
// export async function play({ page, shot, reload, assert, tap, drag }) -> { solved >= 2, continued, reset }
export async function play({ page, shot, reload, assert, tap, drag }) {
  const state = () => page.evaluate(() => window.__sparkleTest.state());
  const point = (name) => page.evaluate((n) => window.__sparkleTest.point(n), name);
  const nextStep = () => page.evaluate(() => window.__sparkleTest.nextStep());
  const ready = () => page.waitForFunction(() => window.__sparkleTest?.state().ready === true, null, { timeout: 20000 });
  const screen = (name) => page.waitForFunction((n) => window.__sparkleTest.state().screen === n, name, { timeout: 25000 });
  const press = async (name) => { await ready(); const p = await point(name); assert(p, `no control ${name}`); await tap(p.x, p.y); await page.waitForTimeout(120); };

  async function solveCurrent(id) {
    await ready();
    for (let guard = 0; guard < 60; guard++) {
      await ready();
      const step = await nextStep();
      if (!step) break;
      const before = (await state()).placed.length;
      await drag(step.from.x, step.from.y, step.to.x, step.to.y);
      await page.waitForTimeout(100);
      if (step.type === 'place') assert((await state()).placed.length === before + 1, `${id}: brick did not land`);
    }
    await shot(`${id}-built`);
    await press('lever');
    await screen('result');
    assert((await state()).outcome === 'stands', `${id}: it should stand`);
    await shot(`${id}-bloom`);
    await press('street');
    await screen('street');
  }

  let solved = 0;
  assert((await state()).screen === 'title', 'starts on the title');
  await press('begin'); await screen('opening'); await press('skip'); await screen('street');
  for (const id of ['perch', 'lookout']) { await press(`lot:${id}`); await screen('puzzle'); await solveCurrent(id); solved += 1; }
  assert((await state()).builtCount >= 2, 'progress is kept');
  await shot('street-two-built');
  await reload();
  await ready(); await press('continue'); await screen('street');
  const continued = (await state()).builtCount >= 2;
  await reload();
  await ready(); await press('new-game'); await press('erase'); await screen('opening');
  const reset = (await state()).builtCount === 0;
  return { solved, continued, reset };
}

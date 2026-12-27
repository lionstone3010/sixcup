/* Sounds: jeder Klang ist hörbar und nicht übersteuert, kommt im richtigen Moment, und „Ton aus“ macht wirklich stumm */
module.exports.titel = "Sounds";
const KLAENGE = ["roll", "tick", "fill", "drink", "tusch", "card", "ko", "win", "rule", "ding"];

module.exports.lauf = async ({ H, browser, ok }) => {
  const page = await H.neueSeite(browser, H.GERAETE[2], { seed: 3 });
  await H.oeffneApp(page);

  // 1) Jeden Klang offline berechnen und messen
  const mess = await page.evaluate(async namen => {
    const T = __tw, out = {};
    T.setHeadless(false); T.SND.on = true;
    for (const n of namen){
      const c = new OfflineAudioContext(1, 44100 * 2.5, 44100);
      c.resume = () => Promise.resolve(); T.SND.ctx = c; T.sfx(n);
      const buf = await c.startRendering(); const d = buf.getChannelData(0);
      let peak = 0, sum = 0, last = 0;
      for (let i = 0; i < d.length; i++){ const v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; if (v > 0.001) last = i; }
      out[n] = { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), dauer: +(last / 44100).toFixed(2) };
    }
    T.SND.ctx = null;
    return out;
  }, KLAENGE);
  for (const n of KLAENGE){
    const m = mess[n];
    ok(m.peak > 0.02, `Klang „${n}“ ist hörbar (Spitze ${m.peak})`);
    ok(m.peak <= 0.99, `Klang „${n}“ ist nicht übersteuert (Spitze ${m.peak})`);
    ok(m.dauer > 0.02 && m.dauer < 2.2, `Klang „${n}“ hat eine sinnvolle Länge (${m.dauer} s)`);
  }

  // 2) Wann kommt welcher Klang? Mitschreiben über SND.last
  await page.evaluate(() => { const S = __tw.SND; window.__klang = []; let l = S.last; Object.defineProperty(S, "last", { configurable: true, get(){ return l; }, set(v){ l = v; window.__klang.push(v); } }); });
  const klaenge = () => page.evaluate(() => window.__klang.splice(0));
  const tippe = async (sel, w = 250) => { const el = await page.$(sel); if (!el) return false; await el.click(); await page.waitForTimeout(w); return true; };
  const wuerfle = async () => { const r0 = await page.evaluate(() => __tw.state.rollId); await tippe('.app [data-act="roll"]', 50);
    await page.waitForFunction(r0 => __tw.state.rollId !== r0 && !document.querySelector(".die.rolling, .die.teeter"), r0, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(400); };

  await H.baueSpiel(page, ["Anna", "Ben", "Cem"], { cards: true, ko: true, hearts: 1, order: "circle", addons: { full: true, doppel: true, drilling: false, rache: false, joker: false, duell: false } });
  await page.evaluate(() => { const S = __tw.state; S.full = [false, false, false, false, false, false]; S.settings.rules = [{ trig: "num", n: 2, text: "Alle stoßen an" }]; });
  await H.zeige(page); await klaenge();
  await page.evaluate(() => { __tw.state.full = [false, false, false, false, false, false]; });
  // Würfeln + Auffüllen
  await page.evaluate(() => { window.__rnd = __tw.rnd6; });
  await wuerfle(); let k = await klaenge();
  ok(k.includes("roll"), "Würfeln spielt das Würfelgeräusch");
  const st = await page.evaluate(() => __tw.state.steps[0] && __tw.state.steps[0].t);
  if (st === "fill"){ await tippe('.app [data-act="confirm"]'); ok((await klaenge()).includes("fill"), "Auffüllen spielt den Auffüll-Klang"); }
  else if (st === "drink"){ ok(k.includes("drink"), "Voller Becher spielt den Trink-Klang"); }
  // Voller Becher gezielt: Trink-Klang
  await page.evaluate(() => { const T = __tw; T.setHeadless(true); const S = T.state; S.steps = []; S.after = null; while (!S.players[S.turn].active) S.turn = (S.turn + 1) % S.players.length; S.full = S.full.map(() => true); T.setHeadless(false); T.render(); });
  await H.ueberspringeFx(page); await klaenge();
  await wuerfle(); k = await klaenge();
  ok(k.includes("drink"), "Voller Becher gewürfelt: Trink-Klang " + k.join(","));
  // Hausregel bei der 2
  await page.evaluate(() => { const T = __tw; T.setHeadless(true); const S = T.state; S.steps = []; S.after = null; S.full = S.full.map(() => false); T.E.roll(2); T.setHeadless(false); T.render(); });
  await page.waitForTimeout(300); k = await klaenge(); await H.ueberspringeFx(page);
  ok(k.includes("rule"), "Hausregel spielt den Regel-Klang " + k.join(","));
  // Karte spielen
  await page.evaluate(() => { const T = __tw; T.setHeadless(true); const S = T.state; S.steps = []; S.after = null; const p = S.players[S.turn]; p.card = "umleitung"; p.cardUsed = false; T.setHeadless(false); T.render(); });
  await klaenge(); await tippe('[data-act="card"]'); await tippe('[data-act="card-play"]', 500);
  ok((await klaenge()).includes("card"), "Karte spielen: Karten-Klang");
  await H.ueberspringeFx(page);
  // K.O. und Sieg
  await page.evaluate(() => { const T = __tw; T.setHeadless(true); const S = T.state; S.steps = []; S.after = null; S.redirect = null; S.full = S.full.map(() => true); T.E.roll(1); T.setHeadless(false); T.render(); });
  await klaenge(); await H.ueberspringeFx(page); await tippe('.app [data-act="confirm"]', 500);
  k = await klaenge();
  ok(k.includes("ko"), "Herz weg, K.O.: K.O.-Klang " + k.join(","));
  await page.evaluate(() => { const T = __tw; T.setHeadless(true); const S = T.state; let g = 0; while (S.phase === "game" && g++ < 20){ while (S.steps.length) T.E.confirm(); S.full = S.full.map(() => true); T.E.roll(1); } T.setHeadless(false); });
  await page.evaluate(() => { const T = __tw; window.__klang.length = 0; T.state.phase = "game"; if (!T.state.winners) T.state.winners = [T.state.players[0].id]; T.setHeadless(false); T.E.end(); T.render(); });
  await page.waitForTimeout(300);
  ok((await klaenge()).includes("win"), "Gewinner: Sieger-Klang");

  // 3) Ton aus: kein Klang mehr
  await H.baueSpiel(page, ["Anna", "Ben"], { cards: false }); await H.zeige(page);
  const vorher = await page.evaluate(() => __tw.SND.count);
  await tippe('.app [data-act="sound"]');
  const aus = await page.evaluate(() => !__tw.SND.on && localStorage.getItem("tw_sound") === "0");
  ok(aus, "Lautsprecher-Knopf schaltet den Ton aus und merkt es sich");
  await page.evaluate(() => { const T = __tw; T.sfx("drink"); T.sfx("tusch"); });
  ok(await page.evaluate(v => __tw.SND.count === v, vorher), "Bei Ton aus wird nichts abgespielt");
  await tippe('.app [data-act="sound"]');
  ok(await page.evaluate(v => __tw.SND.on && __tw.SND.count > v, vorher), "Wieder an: Bestätigungs-Klang");
  ok(page._fehler.length === 0, "Keine Skriptfehler " + page._fehler.slice(0, 3).join(" | "));
};

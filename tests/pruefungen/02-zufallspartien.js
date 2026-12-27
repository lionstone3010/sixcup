/* Viele Partien mit Zufallszügen: keine Abstürze, keine kaputten Zähler, jedes Spiel endet sauber */
module.exports.titel = "Zufallspartien";
module.exports.lauf = async ({ H, browser, ok }) => {
  const page = await H.neueSeite(browser, null, { seed: 7 });
  await H.oeffneApp(page);
  await H.baueSpiel(page, ["A", "B", "C", "D", "E"], { cards: true });
  const r = await page.evaluate(() => {
    const T = __tw, E = T.E; const keys = Object.keys(T.state.settings.addons);
    const out = { partien: 0, fehler: [], zaehler: 0, haenger: 0, ende: 0, karten: 0, joker: 0, konter: 0 };
    const zufall = n => Math.floor(Math.random() * n);
    for (let gi = 0; gi < 2000; gi++){
      try {
        const S0 = T.state.settings;
        keys.forEach(k => S0.addons[k] = Math.random() < 0.6); S0.ko = Math.random() < 0.5; S0.hearts = 1 + zufall(5);
        S0.order = ["circle", "random", "chaos"][zufall(3)]; S0.cards = Math.random() < 0.8;
        E.rematch(); while (T.state.phase === "peek") E.peekDone();
        let n = 0;
        while (T.state.phase === "game" && n++ < 500){
          const S = T.state, s = S.steps[0];
          if (!s){
            if (Math.random() < 0.08 && E.playCard() === "ok"){ out.karten++; continue; }
            if (Math.random() < 0.01){ const q = S.players[zufall(S.players.length)]; q.active ? E.leave(q.id) : E.rejoin(q.id); continue; }
            if (!E.roll(1 + zufall(6))) { out.haenger++; break; }
          } else if (s.t === "pick"){
            if (s.purpose === "sabotage"){ const leer = S.full.map((f, i) => f ? -1 : i).filter(i => i >= 0); if (!leer.length) S.steps.shift(); else E.pickGlass(leer[zufall(leer.length)]); }
            else if (s.purpose === "tausch"){ E.pickGlass(zufall(6)); if (S.steps[0] === s) E.pickGlass((s.first + 1 + zufall(5)) % 6); }
            else { const t = E.pickTargets(s); if (!t.length){ out.haenger++; break; } E.pickPlayer(t[zufall(t.length)].id); }
          } else {
            if (Math.random() < 0.12 && E.canJoker()){ E.joker(); out.joker++; }
            else if (Math.random() < 0.1){ const q = S.players[zufall(S.players.length)]; if (E.konter(q.id) === "ok") out.konter++; }
            else E.confirm();
          }
          // Zähler müssen immer stimmen
          for (const p of T.state.players){
            if (p.drinks < 0 || p.extras < 0 || p.shots > p.drinks || p.hearts < 0 || (T.state.settings.ko && p.hearts > T.state.settings.hearts)) { out.zaehler++; break; }
          }
          if (T.state.full.length !== 6) out.zaehler++;
        }
        if (T.state.phase === "game") E.end();
        if (T.state.phase === "end") out.ende++;
        out.partien++;
      } catch(e){ if (out.fehler.length < 3) out.fehler.push(e.message + " " + (e.stack || "").split("\n")[1]); }
    }
    return out;
  });
  ok(r.fehler.length === 0, `${r.partien} Partien ohne Absturz ${r.fehler.join(" | ")}`);
  ok(r.zaehler === 0, `Zähler (Becher, Gold, Extra, Herzen) immer plausibel (${r.zaehler} Auffälligkeiten)`);
  ok(r.haenger === 0, `Kein Spiel bleibt hängen (${r.haenger})`);
  ok(r.ende === r.partien, `Jedes Spiel endet auf dem Endbildschirm (${r.ende}/${r.partien})`);
  ok(r.karten > 100 && r.joker > 100 && r.konter > 20, `Karten, Joker und Konter kamen oft genug vor (${r.karten} Karten, ${r.joker} Joker, ${r.konter} Konter)`);
  ok(page._fehler.length === 0, "Keine Skriptfehler " + page._fehler.slice(0, 3).join(" | "));
};

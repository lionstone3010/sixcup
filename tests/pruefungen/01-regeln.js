/* Spielregeln, Add-ons, Karten, K.O.-Modus und Reihenfolge – direkt an der Spiel-Logik geprüft */
module.exports.titel = "Spielregeln";
module.exports.lauf = async ({ H, browser, ok }) => {
  const page = await H.neueSeite(browser);
  await H.oeffneApp(page);
  const spiel = (namen, einst) => H.baueSpiel(page, namen, einst);
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const OHNE = { full: false, doppel: false, drilling: false, rache: false, joker: false, duell: false };

  // ---- Grundregeln ----
  await spiel(["Anna", "Ben", "Cem"], { cards: false, ko: false, order: "circle", addons: OHNE });
  let r = await ev(() => { const T = __tw, E = T.E, S = T.state; const a = S.turn;
    E.roll(1); const fill = S.steps[0] && S.steps[0].t; E.confirm(); const voll = S.full[0]; const weiter = S.turn !== a;
    const b = S.turn; S.full[2] = true; E.roll(3); const drink = S.steps[0] && S.steps[0].t; E.confirm();
    const leer = !S.full[2], nochmal = S.turn === b && !S.steps.length, d = S.players[b].drinks;
    return { fill, voll, weiter, drink, leer, nochmal, d }; });
  ok(r.fill === "fill" && r.voll, "Leerer Becher gewürfelt: auffüllen");
  ok(r.weiter, "Nach dem Auffüllen ist die nächste Person dran");
  ok(r.drink === "drink" && r.leer && r.d === 1, "Voller Becher gewürfelt: austrinken, Becher wird leer");
  ok(r.nochmal, "Nach dem Trinken darf dieselbe Person nochmal würfeln");

  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const gi = S.glasses.findIndex(g => g.type === "shot"); if (gi < 0) return { gi };
    const p = S.players[S.turn]; const d0 = p.drinks, s0 = p.shots; S.full[gi] = true; E.roll(gi + 1); E.confirm(); return { gi, shots: p.shots - s0, drinks: p.drinks - d0 }; });
  ok(r.gi >= 0, "Es gibt einen goldenen Becher");
  ok(r.shots === 1 && r.drinks === 1, "Goldener Becher wird als Gold gezählt " + JSON.stringify(r));

  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const seq = [];
    for (let k = 0; k < 6; k++){ seq.push(S.players[S.turn].name); const i = S.full.findIndex(f => !f); E.roll(i + 1); E.confirm(); if (S.full.every(Boolean)) S.full = S.full.map(() => false); }
    return seq; });
  ok(r.join() === "Anna,Ben,Cem,Anna,Ben,Cem" || r.join() === "Ben,Cem,Anna,Ben,Cem,Anna" || r.join() === "Cem,Anna,Ben,Cem,Anna,Ben", "Im Kreis: reihum " + r.join(" → "));

  // ---- Reihenfolge Zufall / Chaos ----
  await spiel(["A", "B", "C", "D"], { cards: false, ko: false, order: "random", addons: OHNE });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const runden = [];
    for (let rd = 0; rd < 5; rd++){ const seen = []; for (let k = 0; k < 4; k++){ seen.push(S.players[S.turn].name); S.full = S.full.map(() => false); E.roll(1); E.confirm(); } runden.push(seen); }
    return runden; });
  ok(r.slice(1).every(x => new Set(x).size === 4), "Zufall: jeder kommt einmal pro Runde dran");
  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "chaos", addons: OHNE });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const seq = [];
    for (let k = 0; k < 60; k++){ seq.push(S.turn); S.full = S.full.map(() => false); E.roll(1); E.confirm(); }
    return { zweimal: seq.some((x, i) => i && x === seq[i - 1]), alle: new Set(seq).size }; });
  ok(r.alle === 3 && r.zweimal, "Chaos: purer Zufall, auch zweimal hintereinander möglich");

  // ---- Add-ons ----
  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: { ...OHNE, full: true } });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; S.full = [true, true, true, true, true, false]; E.roll(6); E.confirm();
    const st = S.steps[0] && S.steps[0].t; E.confirm(); return { st, extras: S.players.map(p => p.extras) }; });
  ok(r.st === "allDrink" && r.extras.every(x => x === 1), "Volles Haus: alle trinken einen Extra-Schluck");

  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: { ...OHNE, doppel: true, drilling: true } });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const p = S.players[S.turn];
    S.full[3] = true; E.roll(4); E.confirm(); E.roll(4); const st = S.steps.map(s => s.via || s.t);
    while (S.steps.length) E.confirm(); const nach = S.players[S.turn];
    E.roll(4); const st2 = S.steps.map(s => s.via || s.t); while (S.steps.length) E.confirm();
    return { st, ex: p.extras, gleich: nach === p, st2, ex2: nach.extras }; });
  ok(r.st.includes("doppel") && r.ex === 1, "Doppel: zweimal dieselbe Zahl, Extra-Schluck");
  ok(r.st2.includes("drilling"), "Drilling: danach nochmal dieselbe Zahl, Extra-Schluck " + r.st2.join(","));

  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: { ...OHNE, rache: true } });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const p = S.players[S.turn];
    for (let k = 0; k < 3; k++){ S.full[k] = true; E.roll(k + 1); E.confirm(); }
    const pick = S.steps[0]; return { purpose: pick && pick.purpose, by: pick && pick.by === p.id }; });
  ok(r.purpose === "rache" && r.by, "Rache: nach 3 Bechern am Stück darf man jemanden bestimmen");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const t = E.pickTargets(S.steps[0])[0]; E.pickPlayer(t.id);
    S.full[4] = true; E.roll(5); const who = S.steps[0].who; return { ok: who === t.id }; });
  ok(r.ok, "Rache: der nächste volle Becher geht an die bestimmte Person");

  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: { ...OHNE, joker: true } });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const zaehl = {};
    for (let k = 0; k < 9; k++){ const p = S.players[S.turn]; S.full = S.full.map(() => true); S.steps = []; E.roll(1);
      const can = E.canJoker(); if (can){ E.joker(); E.pickPlayer(E.pickTargets(S.steps[0])[0].id); }
      zaehl[p.name] = (zaehl[p.name] || 0) + (can ? 1 : 0);
      S.steps = []; S.after = null; S.full = S.full.map(() => false); E.roll(1); E.confirm(); }
    return zaehl; });
  ok(Object.values(r).every(n => n === 1), "Joker: jede Person genau einmal pro Spiel " + JSON.stringify(r));

  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: { ...OHNE, duell: true } });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const gi = S.glasses.findIndex(g => g.type === "shot"); S.full[gi] = true; E.roll(gi + 1); E.confirm();
    const pick = S.steps[0]; const t = E.pickTargets(pick)[0]; E.pickPlayer(t.id); const st = S.steps[0]; E.confirm();
    return { purpose: pick && pick.purpose, kurz: st && st.kurz, ex: S.players.find(q => q.id === t.id).extras }; });
  ok(r.purpose === "duell" && r.kurz && r.ex === 1, "Gold-Duell: wer Gold trinkt, bestimmt jemanden für einen Extra-Schluck");

  // ---- Karten ----
  const karte = async (karte, vorbereitung) => {
    await spiel(["A", "B", "C"], { cards: true, ko: false, order: "circle", addons: OHNE });
    return ev(([karte, vb]) => { const T = __tw, E = T.E, S = T.state; S.players.forEach(q => { q.card = null; q.cardUsed = false; });
      const me = S.players[S.turn]; me.card = karte; (new Function("S", "E", "me", vb))(S, E, me); return true; }, [karte, vorbereitung || ""]);
  };
  await karte("sabotage", "S.full = [false,true,true,true,true,true];");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const res = E.playCard(); const p = S.steps[0] && S.steps[0].purpose; E.pickGlass(0); return { res, p, voll: S.full[0] }; });
  ok(r.res === "ok" && r.p === "sabotage" && r.voll, "Sabotage: ein leerer Becher wird sofort voll");
  await karte("tausch");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; S.full[0] = true; const g0 = JSON.stringify(S.glasses[0]), g5 = JSON.stringify(S.glasses[5]);
    E.playCard(); E.pickGlass(0); E.pickGlass(5); return { ok: JSON.stringify(S.glasses[5]) === g0 && JSON.stringify(S.glasses[0]) === g5 && S.full[5] && !S.full[0] }; });
  ok(r.ok, "Tausch: zwei Becher tauschen komplett den Platz");
  await karte("umleitung");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const me = S.players[S.turn]; E.playCard(); const t = E.pickTargets(S.steps[0])[0]; E.pickPlayer(t.id);
    while (S.steps.length) E.confirm(); S.full = S.full.map(() => true); S.steps = []; E.roll(2); return { ok: S.steps[0].who === t.id }; });
  ok(r.ok, "Umleitung: der nächste volle Becher geht an die bestimmte Person");
  await karte("barkeeper");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const f0 = JSON.stringify(S.full); E.playCard(); const t = E.pickTargets(S.steps[0])[0]; E.pickPlayer(t.id);
    const st = S.steps[0]; E.confirm(); const q = S.players.find(x => x.id === t.id); return { ganz: st.ganz, d: q.drinks, e: q.extras, gleich: f0 === JSON.stringify(S.full) }; });
  ok(r.ganz && r.d === 1 && r.e === 0 && r.gleich, "Gastgeber: die bestimmte Person trinkt einen ganzen Becher, die 6 Becher bleiben");
  await karte("glueckspilz");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const me = S.players[S.turn]; S.full[1] = true; E.roll(2); const k = E.konter(me.id); return { k, d: me.drinks, voll: S.full[1] }; });
  ok(r.k === "ok" && r.d === 0, "Glückspilz: wer trinken müsste, muss nicht");
  await karte(null, "S.players[(S.turn + 1) % 3].card = 'spiegel'; me.card = 'barkeeper';");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const me = S.players[S.turn]; const t = S.players.find(q => q.card === "spiegel");
    E.playCard(); E.pickPlayer(t.id); const k = E.konter(t.id); E.confirm(); return { k, me: me.drinks, t: t.drinks }; });
  ok(r.k === "ok" && r.me === 1 && r.t === 0, "Spiegel: gezielter Angriff geht an den Absender zurück");
  await karte(null, "S.players[(S.turn + 1) % 3].card = 'schutzengel';");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const me = S.players[S.turn]; const t = S.players.find(q => q.card === "schutzengel");
    S.full[1] = true; E.roll(2); const k = E.konter(t.id); return { k, d: me.drinks, dt: t.drinks }; });
  ok(r.k === "ok" && r.d === 0 && r.dt === 0, "Schutzengel: rettet jemand anderen vorm Trinken");
  await karte("glueckspilz");
  r = await ev(() => { const T = __tw, E = T.E; return E.playCard(); });
  ok(r === "mismatch", "Konterkarte lässt sich nicht als Angriff spielen");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const me = S.players[S.turn]; S.full[1] = true; E.roll(2); E.konter(me.id); S.full[1] = true; S.steps = []; S.turn = S.players.indexOf(me); E.roll(2); return E.konter(me.id); });
  ok(r === "none", "Jede Karte gilt nur einmal");
  r = await ev(() => { const T = __tw; T.setHeadless(true); T.E.rematch(); const S = T.state; const mit = S.players.filter(p => p.card).length; return { mit, n: S.players.length }; });
  ok(r.mit >= 1 && r.mit <= r.n, `Karten werden verteilt (${r.mit} von ${r.n} haben eine)`);

  // ---- K.O.-Modus ----
  await spiel(["A", "B", "C"], { cards: false, ko: true, hearts: 3, order: "circle", addons: OHNE });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const p = S.players[S.turn]; const gi = S.glasses.findIndex(g => g.type === "shot");
    S.full[gi] = true; E.roll(gi + 1); E.confirm(); const nachGold = p.hearts; S.full[0] = true; E.roll(1); E.confirm(); const r = { nachGold, ko: p.ko, aktiv: p.active }; while (S.steps.length) E.confirm(); return r; });
  ok(r.nachGold === 1, "K.O.: goldener Becher kostet zwei Herzen");
  ok(r.ko && !r.aktiv, "K.O.: ohne Herzen ist man raus");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; let g = 0; while (S.phase === "game" && g++ < 50){ while (S.steps.length && S.phase === "game") E.confirm(); S.full = S.full.map(() => true); E.roll(1); }
    return { phase: S.phase, win: (S.winners || []).length, aktiv: S.players.filter(p => p.active).length }; });
  ok(r.phase === "end" && r.win === 1 && r.aktiv === 1, "K.O.: wer zuletzt übrig ist, gewinnt " + JSON.stringify(r));

  // ---- Aussteigen, wieder einsteigen, rückgängig ----
  await spiel(["A", "B", "C"], { cards: false, ko: false, order: "circle", addons: OHNE });
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const b = S.players[1]; E.leave(b.id); const raus = !b.active;
    const seq = []; for (let k = 0; k < 4; k++){ seq.push(S.players[S.turn].name); S.full = S.full.map(() => false); E.roll(1); E.confirm(); }
    E.rejoin(b.id); return { raus, ohneB: !seq.includes("B"), wieder: b.active }; });
  ok(r.raus && r.ohneB, "Aussteigen: wer aussteigt, ist nicht mehr dran");
  ok(r.wieder, "Wieder einsteigen funktioniert");
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const vorher = JSON.stringify({ full: S.full, turn: S.turn }); E.roll(1);
    const st = T.undoStack(); T.state = JSON.parse(st.pop()); const S2 = T.state; return { ok: JSON.stringify({ full: S2.full, turn: S2.turn }) === vorher }; });
  ok(r.ok, "Rückgängig stellt den Stand vor dem Wurf wieder her");

  // ---- Später dazukommen ----
  r = await ev(() => { const T = __tw, E = T.E, S = T.state; const n = S.players.length; const p = E.add("Neu", null); return { n2: S.players.length, nach: S.players.indexOf(p) === S.turn + 1 }; });
  ok(r.n2 === 4 && r.nach, "Jemand kommt dazu und sitzt direkt nach der Person, die dran ist");

  ok(page._fehler.length === 0, "Keine Skriptfehler " + page._fehler.slice(0, 3).join(" | "));
};

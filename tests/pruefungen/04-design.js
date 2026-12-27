/* Design auf iPhone und iPad: kein Scrollen auf Start, Eintragen, Karte und Spiel, nichts abgeschnitten,
   nichts überlappt, alles im Bild. Von jedem Bildschirm entsteht ein Bild für den Bericht. */
module.exports.titel = "Design auf iPhone und iPad";

const LANG = ["Maximilian-Alexan", "Anna", "Ben", "Charlotte-Sophie", "Cem", "Dörte", "Emil", "Fatima"];
const OHNE = { full: true, doppel: false, drilling: true, rache: false, joker: true, duell: false };

/* Jeder Bildschirm: wie man hinkommt und ob er ohne Scrollen passen muss */
const BILDSCHIRME = [
  { name: "start", ohneScroll: true, hin: async (p, H) => { await p.evaluate(() => __tw.go("home")); } },
  { name: "spielmodi", hin: async p => { await p.evaluate(() => __tw.go("modes")); } },
  { name: "eigenes-spiel", hin: async p => { await p.evaluate(() => __tw.go("custom")); } },
  { name: "anleitung", hin: async p => { await p.evaluate(() => __tw.go("guide")); } },
  { name: "eintragen-1", ohneScroll: true, hin: async p => { await p.evaluate(() => { const T = __tw; T.setHeadless(true); T.E.startJoin(); T.setHeadless(false); T.render(); }); } },
  { name: "eintragen-4", ohneScroll: true, hin: async (p, H) => { await p.evaluate(names => { const T = __tw, E = T.E; T.setHeadless(true); T.state.settings.cards = false; E.startJoin(); for (const n of names){ E.join(n, null); E.roll(T.state.full.findIndex(f => !f) + 1); E.confirm(); } T.setHeadless(false); T.render(); }, LANG.slice(0, 4)); }, pruefe: () => __tw.state.phase === "join" && __tw.state.players.length === 4 },
  { name: "karte-ansehen", ohneScroll: true, hin: async p => { await p.evaluate(() => { const T = __tw, E = T.E; T.setHeadless(true); T.state.settings.cards = true; E.startJoin(); E.join("Charlotte-Sophie", null); const q = T.state.players[0]; q.card = "schutzengel"; T.setHeadless(false); T.render(); }); } },
  { name: "spiel-wuerfeln", ohneScroll: true, spiel: [LANG.slice(1, 5), {}], stand: () => { const S = __tw.state; S.full = [true, false, true, false, false, true]; } },
  { name: "spiel-auffuellen", ohneScroll: true, spiel: [LANG.slice(1, 5), {}], stand: () => { const S = __tw.state; S.full = [true, false, true, false, false, false]; __tw.E.roll(2); } },
  { name: "spiel-trinken", ohneScroll: true, spiel: [LANG.slice(0, 5), {}], stand: () => { const S = __tw.state; S.players.forEach(p => { p.card = "spiegel"; p.cardUsed = false; }); S.full = [true, true, true, false, false, true]; __tw.E.roll(1); } },
  { name: "spiel-auswahl", ohneScroll: true, spiel: [LANG.slice(0, 6), {}], stand: () => { const S = __tw.state; const p = S.players[S.turn]; p.card = "umleitung"; p.cardUsed = false; __tw.E.playCard(); } },
  { name: "spiel-becher-auswahl", ohneScroll: true, spiel: [LANG.slice(1, 4), {}], stand: () => { const S = __tw.state; const p = S.players[S.turn]; p.card = "sabotage"; p.cardUsed = false; __tw.E.playCard(); } },
  { name: "spiel-ko-8-leute", ohneScroll: true, spiel: [LANG, { ko: true, hearts: 5 }], stand: () => { const S = __tw.state; S.players.forEach((p, i) => { p.hearts = 5 - (i % 5); p.drinks = i * 2; }); S.players[3].ko = true; S.players[3].active = false; S.players[3].hearts = 0; S.full = [true, true, false, true, false, true]; } },
  { name: "fenster-karte", ohneScroll: true, spiel: [LANG.slice(1, 4), {}], stand: () => { const S = __tw.state; const p = S.players[S.turn]; p.card = "barkeeper"; p.cardUsed = false; }, danach: async p => { await p.evaluate(() => document.querySelector('[data-act="card"]').click()); } },
  { name: "fenster-konter", spiel: [LANG, {}], stand: () => { const S = __tw.state; S.players.forEach(p => { p.card = "schutzengel"; p.cardUsed = false; }); S.full = [true, true, true, true, true, true]; __tw.E.roll(3); }, danach: async p => { await p.evaluate(() => document.querySelector('[data-act="konter"]').click()); } },
  { name: "fenster-menue", spiel: [LANG.slice(1, 4), {}], stand: () => {}, danach: async p => { await p.evaluate(() => document.querySelector('[data-act="menu"]').click()); } },
  { name: "fenster-rangliste", spiel: [LANG, {}], stand: () => { __tw.state.players.forEach((p, i) => { p.drinks = 8 - i; p.shots = i % 3; p.extras = i % 2; }); }, danach: async p => { await p.evaluate(() => document.querySelector('[data-act="board"]').click()); } },
  { name: "ende", spiel: [LANG.slice(0, 6), {}], stand: () => { __tw.state.players.forEach((p, i) => { p.drinks = 9 - i; p.shots = i % 3; p.extras = i % 2; }); __tw.E.end(); } }
];

module.exports.lauf = async ({ H, browser, ok, hinweis, bild }) => {
  for (const g of H.GERAETE){
    const page = await H.neueSeite(browser, g, { seed: 5 });
    await H.oeffneApp(page);
    for (const b of BILDSCHIRME){
      try {
        if (b.spiel){ await H.baueSpiel(page, b.spiel[0], { cards: true, ko: false, order: "circle", addons: OHNE, ...b.spiel[1] }); await page.evaluate(b.stand); }
        else await b.hin(page, H);
        await H.zeige(page);
        if (b.danach){ await b.danach(page); await page.waitForTimeout(250); }
        await page.waitForTimeout(150);
        if (b.pruefe) ok(await page.evaluate(b.pruefe), `${g.name} · ${b.name}: richtiger Bildschirm aufgebaut`);
        const L = await H.pruefeLayout(page, { ohneScroll: b.ohneScroll });
        const wo = `${g.name} · ${b.name}`;
        if (b.ohneScroll){
          const sc = L.scroll.seite + L.scroll.app;
          ok(sc === 0, `${wo}: passt ohne Scrollen${sc ? ` (${sc}px zu lang${L.scroll.notfall ? ", Notfall-Scrollen aktiv" : ""})` : ""}`);
        }
        ok(!L.ausserhalb.length, `${wo}: alle Knöpfe im Bild${L.ausserhalb.length ? " – außerhalb: " + L.ausserhalb.slice(0, 3).join("; ") : ""}`);
        ok(!L.abgeschnitten.length, `${wo}: kein Text abgeschnitten${L.abgeschnitten.length ? " – " + [...new Set(L.abgeschnitten)].slice(0, 3).join("; ") : ""}`);
        ok(!L.ueberlappt.length, `${wo}: nichts überlappt${L.ueberlappt.length ? " – " + L.ueberlappt.slice(0, 3).join("; ") : ""}`);
        if (L.wischen.length) hinweis(`${wo}: Spielerleiste zum Wischen (${L.wischen.join(", ")})`);
        if (L.klein.length) hinweis(`${wo}: kleine Tippflächen (unter 30 px): ${L.klein.slice(0, 4).join("; ")}`);
        await bild(page, `${g.name}-${b.name}`);
      } catch(e){ ok(false, `${g.name} · ${b.name}: ließ sich nicht aufbauen (${e.message.split("\n")[0]})`); }
      await page.evaluate(() => { document.getElementById("sheet-root").innerHTML = ""; document.getElementById("fx-root").innerHTML = ""; });
    }
    ok(page._fehler.length === 0, `${g.name}: keine Skriptfehler ${page._fehler.slice(0, 3).join(" | ")}`);
    await page.context().close();
  }
};

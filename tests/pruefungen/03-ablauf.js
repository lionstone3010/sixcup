/* Ein ganzer Abend, nur mit Antippen wie am Handy: Start, Eintragen mit Selfie, Karte, Würfeln, Karten, Joker, Menü, Ende, Revanche, Rückblick */
module.exports.titel = "Ablauf wie am Handy";
module.exports.lauf = async ({ H, browser, ok, bild }) => {
  const page = await H.neueSeite(browser, H.GERAETE[2], { seed: 11 });
  await H.oeffneApp(page);
  const da = sel => page.$(sel).then(Boolean);
  const tippe = async (sel, warte = 200) => { const el = await page.$(sel); if (!el) return false; await el.tap().catch(() => el.click()); await page.waitForTimeout(warte); return true; };
  const wuerfle = async () => { const r0 = await page.evaluate(() => __tw.state.rollId); if (!(await tippe('.app [data-act="roll"]', 50))) return false;
    await page.waitForFunction(r0 => __tw.state.rollId !== r0 && !document.querySelector(".die.rolling, .die.teeter"), r0, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(150); return true; };
  const zustand = () => page.evaluate(() => ({ phase: __tw.state.phase, view: __tw.view, n: __tw.state.players.length, steps: __tw.state.steps.map(s => s.t + (s.purpose ? ":" + s.purpose : "")) }));

  // Selfie: das Handy öffnet die Kamera, wir geben ein Bild zurück
  const selfie = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#e85d3a"; x.fillRect(0, 0, 200, 200); x.fillStyle = "#fff"; x.beginPath(); x.arc(100, 90, 45, 0, 7); x.fill(); return c.toDataURL("image/jpeg", 0.8).split(",")[1]; });
  page.on("filechooser", fc => fc.setFiles({ name: "selfie.jpg", mimeType: "image/jpeg", buffer: Buffer.from(selfie, "base64") }).catch(() => {}));

  // Start
  ok(await da('[data-act="start-join"]'), "Startbildschirm zeigt Schnellstart");
  await tippe('[data-act="go"][data-v="modes"]');
  ok((await zustand()).view === "modes", "Spielmodi öffnen sich");
  await tippe('[data-act="mode"][data-k="classic"]');
  ok(await da(".sheet [data-act=start-join]"), "Classic öffnet das Bereit-Fenster mit Karten und Add-ons");
  await page.evaluate(() => { __tw.state.settings.cards = true; Object.assign(__tw.state.settings.addons, { joker: true, full: true }); });
  await tippe(".sheet [data-act=start-join]", 400);
  ok((await zustand()).phase === "join", "Eintragen beginnt");

  // Drei Leute eintragen, jeder würfelt einmal
  for (const [i, name] of ["Anna", "Ben", "Cem"].entries()){
    await tippe('[data-act="selfie"]', 600);
    const foto = await page.$eval('[data-act="selfie"]', el => !!el.querySelector("img")).catch(() => false);
    if (i === 0) ok(foto, "Selfie wird übernommen");
    await page.fill("#join-name", name);
    await tippe("#join-submit", 400);
    let z = await zustand();
    if (z.phase === "peek"){
      const h = await page.$(".app .hold"); const bb = await h.boundingBox();
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(350);
      if (i === 0) ok(await page.$eval(".app .hold", el => el.classList.contains("show")), "Geheime Karte: beim Gedrückthalten sichtbar");
      await page.mouse.up();
      await tippe('[data-act="peek-done"]', 300);
    }
    // ein Wurf und bestätigen
    for (let k = 0; k < 6 && (await zustand()).phase === "game"; k++){
      await H.ueberspringeFx(page);
      if (!(await zustand()).steps.length){ await wuerfle(); continue; }
      await H.ueberspringeFx(page);
      if (!(await tippe('.app [data-act="confirm"]', 400))) break;
    }
    z = await zustand();
    ok(z.n === i + 1, `${name} ist eingetragen`);
  }
  await H.ueberspringeFx(page);
  ok(await da('[data-act="all-in"]'), "„Alle sind drin“ erscheint ab 2 Leuten");
  await bild(page, "eintragen-3-leute");
  await tippe('[data-act="all-in"]', 400);
  ok((await zustand()).phase === "game", "Spiel läuft");

  // Spielen: alles durch Antippen
  const gesehen = new Set(); let undoOk = false;
  for (let k = 0; k < 140; k++){
    await H.ueberspringeFx(page);
    if (await da("#sheet-root .sheet")){ await page.evaluate(() => document.getElementById("sheet-root").innerHTML = ""); }
    const z = await zustand(); if (z.phase !== "game") break;
    const s = z.steps[0] || "";
    if (!s){
      if (k === 6 && await da('[data-act="undo"]')){
        const vor = await page.evaluate(() => JSON.stringify(__tw.state.full));
        await wuerfle(); await H.ueberspringeFx(page);
        await tippe('[data-act="undo"]', 300); undoOk = vor === await page.evaluate(() => JSON.stringify(__tw.state.full)) && !(await zustand()).steps.length;
        continue;
      }
      if (!gesehen.has("karte") && await da('[data-act="card"]')){
        await page.evaluate(() => { const S = __tw.state; const p = S.players[S.turn]; p.card = "umleitung"; p.cardUsed = false; });
        await tippe('[data-act="card"]'); await tippe('[data-act="card-play"]', 300); gesehen.add("karte"); continue;
      }
      await wuerfle(); gesehen.add("wurf"); continue;
    }
    if (s.startsWith("pick")){
      if (await tippe('[data-act="pick"]', 300)) { gesehen.add("auswahl"); continue; }
      if (await tippe(".g.pickable", 300)) { gesehen.add("becher-auswahl"); continue; }
    }
    if (s === "drink" && !gesehen.has("joker") && await da('[data-act="joker"]')){ await tippe('[data-act="joker"]', 300); gesehen.add("joker"); continue; }
    if (s === "drink" && !gesehen.has("konter") && await da('[data-act="konter"]')){
      await page.evaluate(() => { const S = __tw.state; const w = S.steps[0].who; const q = S.players.find(p => p.id !== w && p.active); q.card = "schutzengel"; q.cardUsed = false; });
      await tippe('[data-act="konter"]');
      const id = await page.evaluate(() => { const S = __tw.state; const w = S.steps[0].who; return S.players.find(p => p.id !== w && p.card === "schutzengel").id; });
      await tippe(`[data-act="konter-who"][data-id="${id}"]`); await tippe('.sheet [data-act="konter-by"]', 300); gesehen.add("konter"); continue;
    }
    if (s === "drink") gesehen.add("trinken");
    if (s === "fill") gesehen.add("auffuellen");
    if (!(await tippe('.app [data-act="confirm"]', 350))){ await H.ueberspringeFx(page); }
    if (gesehen.size >= 9 && k > 60) break;
  }
  for (const x of ["wurf", "auffuellen", "trinken", "karte", "auswahl", "joker", "konter"]) ok(gesehen.has(x), `Im Spiel per Antippen erlebt: ${x}`);
  ok(undoOk, "Rückgängig-Knopf nimmt den letzten Wurf zurück");
  await bild(page, "spiel-laeuft");

  // Rangliste, Menü, Verlauf
  await H.ueberspringeFx(page);
  await tippe('[data-act="board"]'); ok(await da("#sheet-root .sheet"), "Rangliste öffnet sich");
  await tippe('.sheet-head [data-act="close-sheet"]');
  await tippe('[data-act="menu"]'); ok(await da('.sheet [data-act="history"]'), "Menü öffnet sich");
  await tippe('.sheet [data-act="history"]'); ok(await page.$eval("#sheet-root", el => /trinkt|füllt/.test(el.innerText)).catch(() => false), "Verlauf zeigt die Züge");
  await tippe('.sheet-head [data-act="close-sheet"]');

  // Abend beenden
  await tippe('[data-act="menu"]'); await tippe('.sheet [data-act="end"]', 600);
  await H.ueberspringeFx(page, 12);
  ok((await zustand()).phase === "end", "„Abend beenden“ führt zum Endbildschirm");
  await bild(page, "ende");
  const gespeichert = await page.waitForFunction(() => __tw.recaps && __tw.recaps.length > 0, null, { timeout: 5000 }).then(() => true).catch(() => false);
  ok(gespeichert, "Rückblick wird gespeichert");
  await tippe('[data-act="rematch"]', 500); await H.ueberspringeFx(page);
  let z = await zustand();
  if (z.phase === "peek"){ for (let i = 0; i < 5 && (await zustand()).phase === "peek"; i++) await tippe('[data-act="peek-done"]', 250); z = await zustand(); }
  ok(z.phase === "game" && await page.evaluate(() => __tw.state.players.every(p => p.drinks === 0)), "Revanche startet ein neues Spiel mit denselben Leuten");

  // Zurück zum Start und Rückblicke ansehen
  await page.evaluate(() => { __tw.go("home"); }); await page.waitForTimeout(300);
  await tippe('[data-act="go"][data-v="recaps"]', 400);
  ok(await page.$eval(".app", el => el.innerText.includes("Anna")), "Rückblicke zeigen das gespielte Spiel");
  ok(page._fehler.length === 0, "Keine Skriptfehler " + page._fehler.slice(0, 3).join(" | "));
};

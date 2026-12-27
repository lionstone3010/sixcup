#!/usr/bin/env node
/* SixCup-Tests starten.
   node lauf.js                 alle Prüfungen, mit WebKit (Safari-Technik) und Chromium, falls installiert
   node lauf.js design sound    nur bestimmte Prüfungen (Teil des Dateinamens)
   node lauf.js --nur-chromium  nur Chromium
   node lauf.js --live          zusätzlich die Live-Seite auf GitHub Pages prüfen (braucht Internet)
   Ergebnis: Ausgabe hier + Bericht in tests/bericht/index.html (mit Bildern) */
const fs = require("fs");
const path = require("path");
const H = require("./lib/hilfe");

const args = process.argv.slice(2);
const filter = args.filter(a => !a.startsWith("--"));
const flags = new Set(args.filter(a => a.startsWith("--")));
const BERICHT = path.join(__dirname, "bericht");
const BILDER = path.join(BERICHT, "bilder");
const VORHER = path.join(BERICHT, "letzter-lauf");

(async () => {
  // Bilder vom letzten Lauf als Vergleich aufheben
  if (fs.existsSync(BILDER)){ fs.rmSync(VORHER, { recursive: true, force: true }); fs.renameSync(BILDER, VORHER); }
  fs.mkdirSync(BILDER, { recursive: true });

  const pruefungen = fs.readdirSync(path.join(__dirname, "pruefungen")).filter(f => f.endsWith(".js")).sort()
    .filter(f => !filter.length || filter.some(x => f.includes(x)));

  // Welche Browser gibt es?
  const engines = [];
  for (const e of flags.has("--nur-chromium") ? ["chromium"] : ["webkit", "chromium"]){
    try { const b = await H.startBrowser(e); await b.close(); engines.push(e); }
    catch(err){ console.log(`Hinweis: ${e} ist nicht installiert (npx playwright install ${e}) und wird übersprungen.`); }
  }
  if (!engines.length){ console.log("Kein Browser gefunden. Bitte erst: npx playwright install webkit chromium"); process.exit(2); }

  const erg = []; // { pruefung, engine, stufe: ok|hinweis|fehler, text, bild }
  const start = Date.now();
  for (const datei of pruefungen){
    const mod = require(path.join(__dirname, "pruefungen", datei));
    const titel = mod.titel || datei;
    for (const engine of (mod.nurEinBrowser ? engines.slice(-1) : engines)){
      const browser = await H.startBrowser(engine);
      const t0 = Date.now(); let n = 0;
      const ctx = {
        H, engine, browser, flags,
        ok(bed, text){ n++; erg.push({ pruefung: titel, engine, stufe: bed ? "ok" : "fehler", text }); if (!bed) console.log(`  FEHLER  [${engine}] ${text}`); return bed; },
        hinweis(text){ erg.push({ pruefung: titel, engine, stufe: "hinweis", text }); console.log(`  Hinweis [${engine}] ${text}`); },
        async bild(page, name){
          const datei = `${engine}-${name}`.replace(/[^a-zA-Z0-9äöüÄÖÜß_.-]+/g, "_") + ".jpg";
          const buf = await page.screenshot({ type: "jpeg", quality: 80 });
          fs.writeFileSync(path.join(BILDER, datei), buf);
          let abw = null; const alt = path.join(VORHER, datei);
          if (fs.existsSync(alt)) abw = await H.vergleicheBilder(page, buf, fs.readFileSync(alt));
          erg.push({ pruefung: titel, engine, stufe: "bild", text: name, bild: datei, abw });
          if (abw !== null && abw > 2) ctx.hinweis(`${name}: ${abw} % anders als beim letzten Lauf – bitte im Bericht ansehen`);
          return buf;
        }
      };
      console.log(`▶ ${titel} (${engine})`);
      try { await mod.lauf(ctx); }
      catch(err){ ctx.ok(false, `Prüfung abgebrochen: ${err.message.split("\n")[0]}`); console.log(err.stack); }
      console.log(`  ${n} Prüfpunkte, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      await browser.close();
    }
  }

  const z = s => erg.filter(e => e.stufe === s).length;
  const zeit = ((Date.now() - start) / 1000).toFixed(0);
  schreibeBericht(erg, engines, zeit);
  console.log(`\nErgebnis: ${z("ok")} OK, ${z("fehler")} Fehler, ${z("hinweis")} Hinweise · ${zeit} s · Bericht: tests/bericht/index.html`);
  process.exit(z("fehler") ? 1 : 0);
})();

function schreibeBericht(erg, engines, zeit){
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const gruppen = [...new Set(erg.map(e => e.pruefung))];
  const z = s => erg.filter(e => e.stufe === s).length;
  const teile = gruppen.map(g => {
    const es = erg.filter(e => e.pruefung === g);
    const f = es.filter(e => e.stufe === "fehler"), h = es.filter(e => e.stufe === "hinweis"), o = es.filter(e => e.stufe === "ok"), b = es.filter(e => e.stufe === "bild");
    return `<section><h2>${f.length ? "[FEHLER]" : "[OK]"} ${esc(g)} <small>${o.length} OK · ${f.length} Fehler · ${h.length} Hinweise</small></h2>
      ${f.map(e => `<p class="f">[${e.engine}] ${esc(e.text)}</p>`).join("")}
      ${h.map(e => `<p class="h">[${e.engine}] ${esc(e.text)}</p>`).join("")}
      <details><summary>Alle Prüfpunkte</summary>${o.map(e => `<p class="o">[${e.engine}] ${esc(e.text)}</p>`).join("")}</details>
      ${b.length ? `<div class="bilder">${b.map(e => `<figure><a href="bilder/${e.bild}"><img loading="lazy" src="bilder/${e.bild}"></a><figcaption>${esc(e.engine)} · ${esc(e.text)}${e.abw !== null ? ` · ${e.abw} % anders` : ""}</figcaption></figure>`).join("")}</div>` : ""}
    </section>`;
  }).join("");
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SixCup Testbericht</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:24px auto;max-width:1100px;padding:0 16px;color:#16181d}h1{margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}h2 small{font-weight:400;color:#666;font-size:13px}
p{margin:3px 0;padding:4px 8px;border-radius:6px}.f{background:#fde2e1}.h{background:#fff4d6}.o{color:#555}.bilder{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}
figure{margin:0}img{width:100%;border:1px solid #ddd;border-radius:8px}figcaption{font-size:12px;color:#555}.sum{font-size:17px;padding:10px 14px;border-radius:10px;background:${z("fehler") ? "#fde2e1" : "#dff5e3"}}</style>
<h1>SixCup Testbericht</h1><p>${new Date().toLocaleString("de-DE")} · Browser: ${engines.join(", ")} · ${zeit} s</p>
<p class="sum"><b>${z("fehler") ? z("fehler") + " Fehler" : "Alles in Ordnung"}</b> · ${z("ok")} Prüfpunkte OK · ${z("hinweis")} Hinweise</p>${teile}`;
  fs.writeFileSync(path.join(BERICHT, "index.html"), html);
}

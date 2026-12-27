/* Vor dem Hochladen: Versionsnummern passen zusammen, Archive zählen keine Besucher, alles verlinkt, alte Versionen laufen noch.
   Mit --live zusätzlich: Live-Seite entspricht dem Stand hier, alter Trinkwürfel-Link leitet weiter. */
module.exports.titel = "Veröffentlichung";
module.exports.nurEinBrowser = true;
const fs = require("fs");
const path = require("path");

module.exports.lauf = async ({ H, browser, ok, hinweis, flags }) => {
  const lies = f => fs.readFileSync(path.join(H.REPO, f), "utf8");
  const index = lies("index.html"), sw = lies("sw.js"), readme = lies("README.md");

  const cache = (sw.match(/const CACHE = "sixcup-([\d.]+)"/) || [])[1];
  const neu = (readme.match(/## Neu in Version ([\d.]+)/) || [])[1];
  ok(!!cache && cache === neu, `Cache-Version (${cache}) passt zur README (${neu})`);

  ok(/const counting = !inSandbox/.test(index), "Aktuelle Version zählt Besucher (GoatCounter an)");
  const archive = H.versionen();
  for (const v of archive){
    const a = lies(path.join(v, "index.html"));
    ok(/const counting = false/.test(a) || !/const counting/.test(a), `Archiv ${v}: zählt keine Besucher`);
    ok(readme.includes(`/sixcup/${v}/`), `Archiv ${v}: in der README verlinkt`);
  }
  if (neu){
    const vorige = (readme.match(/## Version ([\d.]+)/) || [])[1];
    if (vorige) ok(archive.includes("v" + vorige), `Vorgänger ${vorige} liegt als Archiv unter v${vorige}/`);
  }
  ok(!index.includes("vblur") && !/debugger;/.test(index), "Keine Testreste in der Seite");

  let man = null; try { man = JSON.parse(lies("manifest.webmanifest")); } catch(e){}
  ok(!!man && !!man.name, "Manifest ist gültig");
  if (man) for (const ic of man.icons || []) ok(fs.existsSync(path.join(H.REPO, ic.src)), `Symbol vorhanden: ${ic.src}`);
  ok(/manifest\.webmanifest/.test(index) && /serviceWorker\.register/.test(index), "Seite meldet Manifest und Offline-Modus an");

  // Alte Versionen starten weiterhin ohne Fehler
  for (const v of archive){
    const page = await H.neueSeite(browser);
    await page.goto("file://" + path.join(H.REPO, v, "index.html")).catch(() => {});
    await page.waitForTimeout(400);
    const laeuft = await page.evaluate(() => document.querySelector(".app, #app") && document.querySelector(".app, #app").children.length > 0).catch(() => false);
    ok(laeuft && page._fehler.length === 0, `Archiv ${v} startet ohne Fehler ${page._fehler.slice(0, 2).join(" | ")}`);
    await page.context().close();
  }

  if (!flags.has("--live")){ hinweis("Live-Seite nicht geprüft (mit --live starten, braucht Internet)"); return; }
  const page = await H.neueSeite(browser);
  const live = await page.request.get("https://lionstone3010.github.io/sixcup/index.html?t=" + Date.now()).then(r => r.text()).catch(() => "");
  ok(live === index, "Live-Seite entspricht dem Stand hier");
  const liveSw = await page.request.get("https://lionstone3010.github.io/sixcup/sw.js?t=" + Date.now()).then(r => r.text()).catch(() => "");
  ok(liveSw.includes(`sixcup-${cache}`), `Live-Cache ist sixcup-${cache}`);
  for (const v of archive){
    const st = await page.request.get(`https://lionstone3010.github.io/sixcup/${v}/`).then(r => r.status()).catch(() => 0);
    ok(st === 200, `Live-Archiv ${v} erreichbar`);
  }
  await page.goto("https://lionstone3010.github.io/trinkwuerfel/").catch(() => {});
  await page.waitForTimeout(2500);
  ok(/\/sixcup\//.test(page.url()), `Alter Link /trinkwuerfel/ leitet weiter (${page.url()})`);
  await page.context().close();
};

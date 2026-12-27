/* Gemeinsame Helfer für alle Prüfungen: Browser, Geräte, App öffnen, Spiel aufbauen, Layout prüfen */
const path = require("path");
const fs = require("fs");
const { chromium, webkit } = require("playwright");

const REPO = path.resolve(__dirname, "..", "..");
const APP = "file://" + path.join(REPO, "index.html");

/* Geräte, auf denen das Design geprüft wird (Größen in CSS-Pixeln wie auf dem Gerät) */
const GERAETE = [
  { name: "iPhone SE",          width: 375,  height: 667,  dpr: 2, handy: true },
  { name: "iPhone 13 mini",     width: 375,  height: 812,  dpr: 3, handy: true },
  { name: "iPhone 16",          width: 393,  height: 852,  dpr: 3, handy: true },
  { name: "iPhone 16 Pro Max",  width: 440,  height: 956,  dpr: 3, handy: true },
  { name: "iPad",               width: 820,  height: 1180, dpr: 2, handy: true },
  { name: "iPad quer",          width: 1180, height: 820,  dpr: 2, handy: true }
];
const IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

/* Fester Zufall: gleiche Würfe und Karten bei jedem Lauf, damit Bilder vergleichbar bleiben */
const ZUFALL_FEST = seed => `(() => {
  let s = ${seed} >>> 0;
  const next = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Math.random = next;
  const gv = crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues = a => { if (a && a.length !== undefined && a.BYTES_PER_ELEMENT){ const m = 2 ** (8 * a.BYTES_PER_ELEMENT); for (let i = 0; i < a.length; i++) a[i] = Math.floor(next() * m); return a; } return gv(a); };
})();`;

async function startBrowser(engine){
  const typ = engine === "webkit" ? webkit : chromium;
  return typ.launch(engine === "chromium" ? { args: ["--autoplay-policy=no-user-gesture-required"] } : {});
}

async function neueSeite(browser, geraet, opts = {}){
  const g = geraet || GERAETE[2];
  const ctx = await browser.newContext({
    viewport: { width: g.width, height: g.height }, deviceScaleFactor: opts.dpr || g.dpr,
    isMobile: browser.browserType().name() !== "firefox" ? !!g.handy : undefined, hasTouch: !!g.handy,
    userAgent: g.handy ? IOS_UA : undefined, reducedMotion: opts.bewegung ? "no-preference" : "reduce", ...(opts.ctx || {})
  });
  if (opts.rechte) await ctx.grantPermissions(opts.rechte).catch(() => {});
  const page = await ctx.newPage();
  page._fehler = [];
  page.on("pageerror", e => page._fehler.push(e.message));
  await page.addInitScript(ZUFALL_FEST(opts.seed || 42));
  if (opts.init) await page.addInitScript(opts.init);
  return page;
}

/* App frisch öffnen: leerer Speicher, Einführung und Umzugshinweis schon gesehen */
async function oeffneApp(page, url = APP, extra = {}){
  await page.goto(url);
  await page.evaluate(x => { localStorage.clear(); localStorage.setItem("tw_tour", "1"); localStorage.setItem("tw_moved", "1"); for (const k in x) localStorage.setItem(k, x[k]); }, extra);
  await page.reload();
  await page.waitForFunction(() => window.__tw && document.querySelector("#app, .app"));
  await page.waitForTimeout(250);
}

/* Spiel ohne Klicks aufbauen: Spieler eintragen (ohne Wurf), Einstellungen setzen, ins Spiel */
async function baueSpiel(page, namen, einst = {}){
  await page.evaluate(([namen, einst]) => {
    const T = __tw, E = T.E; T.setHeadless(true);
    E.startJoin();
    const S = T.state.settings;
    for (const k of Object.keys(einst)) if (k !== "addons") S[k] = einst[k];
    if (einst.addons) Object.assign(S.addons, einst.addons);
    for (const n of namen){
      E.join(n, null); while (T.state.phase === "peek") E.peekDone();
      // einmal leer würfeln und weitergeben, wie beim echten Eintragen
      let g = 0; while (T.state.phase === "game" && g++ < 20){ if (!T.state.steps.length){ const i = T.state.full.findIndex(f => !f); E.roll(i >= 0 ? i + 1 : 1); } else E.confirm(); }
    }
    E.allIn(); while (T.state.phase === "peek") E.peekDone();
    T.state.steps = []; T.state.after = null; T.state.full = [false, false, false, false, false, false];
    T.state.players.forEach(p => { p.drinks = 0; p.shots = 0; p.extras = 0; p.streak = 0; p.best = 0; if (S.ko) p.hearts = S.hearts; });
    T.state.history = []; T.state.chain = null; T.state.redirect = null;
  }, [namen, einst]);
}

/* Anzeige einschalten und Effekte überspringen */
async function zeige(page){
  await page.evaluate(() => { const T = __tw; T.fxQ.length = 0; T.setHeadless(false); T.render(); });
  await page.waitForTimeout(150);
  await ueberspringeFx(page);
}
async function ueberspringeFx(page, max = 8){
  for (let i = 0; i < max; i++){
    const fx = await page.$("#fx-root .fx");
    if (!fx) return;
    await page.evaluate(() => { const f = document.querySelector("#fx-root .fx"); if (f) f.click(); });
    await page.waitForTimeout(120);
  }
}

/* ---------- Layout-Prüfungen im Browser ---------- */
async function pruefeLayout(page, regeln = {}){
  return page.evaluate(regeln => {
    const W = innerWidth, H = innerHeight;
    const sheet = document.querySelector("#sheet-root .sheet, .sheet");
    const wurzel = sheet || document.querySelector(".app");
    const sichtbar = el => { const zu = el.closest("details:not([open])"); if (zu && !el.closest("summary")) return false; const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const name = el => (el.getAttribute("aria-label") || el.innerText || el.placeholder || el.className || el.tagName).toString().replace(/\s+/g, " ").trim().slice(0, 40);
    const out = { scroll: null, ausserhalb: [], abgeschnitten: [], ueberlappt: [], klein: [], wischen: [] };
    // Elemente in einer seitlich wischbaren Leiste (z. B. Spielerleiste) dürfen rechts aus dem Bild laufen
    const wischLeiste = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement){ const cs = getComputedStyle(a); if (/(auto|scroll)/.test(cs.overflowX) && a.scrollWidth > a.clientWidth + 1) return a; } return null; };
    const schwebt = el => { for (let a = el; a && a !== document.body; a = a.parentElement){ const p = getComputedStyle(a).position; if (p === "fixed" || p === "sticky") return true; } return false; };
    const inline = el => getComputedStyle(el).display === "inline";
    // 1) Scrollen
    const se = document.scrollingElement, app = document.querySelector(".app");
    const docOver = se.scrollHeight - H, appOver = app ? app.scrollHeight - app.clientHeight : 0;
    out.scroll = { seite: Math.max(0, docOver), app: Math.max(0, appOver), notfall: app && app.classList.contains("jscroll") };
    // 2) Bedienelemente
    const bed = [...wurzel.querySelectorAll("button, input, select, textarea, [data-act], a[href]")].filter(sichtbar);
    for (const el of bed){
      const r = el.getBoundingClientRect();
      const leiste = wischLeiste(el);
      if (leiste && (r.left < -1 || r.right > W + 1)){ if (!out.wischen.includes(leiste)) out.wischen.push(leiste); continue; }
      if (r.left < -1 || r.right > W + 1 || (regeln.ohneScroll && (r.top < -1 || r.bottom > H + 1))) out.ausserhalb.push(name(el) + ` (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`);
      if (el.matches("button, [data-act]") && !el.closest(".fx") && (r.width < 30 || r.height < 30)) out.klein.push(name(el) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    // 3) Abgeschnittener Text (nur echte Textelemente ohne gewolltes "…")
    const textEl = [...wurzel.querySelectorAll("*")].filter(el => sichtbar(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    for (const el of textEl){
      const cs = getComputedStyle(el);
      if (cs.textOverflow === "ellipsis") continue;
      const clipX = el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== "visible";
      const clipY = el.scrollHeight > el.clientHeight + 2 && cs.overflowY === "hidden";
      if (clipX || clipY) out.abgeschnitten.push(name(el));
      const r = el.getBoundingClientRect();
      if (wischLeiste(el)) continue;
      if (r.right > W + 1 || r.left < -1) out.abgeschnitten.push(name(el) + " (ragt aus dem Bild)");
    }
    // 4) Überlappungen zwischen Text und Bedienelementen, die nicht ineinander stecken
    const kand = [...new Set([...bed, ...textEl])].filter(el => !el.closest(".fx") && !el.closest("[aria-hidden=true]") && !inline(el) && !wischLeiste(el) && (regeln.ohneScroll || !schwebt(el) || el.closest(".sheet")));
    const R = kand.map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++){
      const [a, ra] = R[i], [b, rb] = R[j];
      if (a.contains(b) || b.contains(a)) continue;
      const dx = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), dy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (dx > 3 && dy > 3){
        // gewollte Ebenen (Stempel, Abzeichen, Herzen auf Bildern) auslassen
        if ([a, b].some(e => e.closest(".stamp, .badge, .tag, .hearts, .ini, .skip, .cnt, .dot"))) continue;
        if (sheet && (!a.closest(".sheet") || !b.closest(".sheet"))) continue;
        // Vorder- und Rückseite einer Karte liegen absichtlich übereinander
        const ha = a.closest(".hold"), hb = b.closest(".hold"); if (ha && ha === hb) continue;
        out.ueberlappt.push(`„${name(a)}“ ↔ „${name(b)}“ (${Math.round(dx)}x${Math.round(dy)})`);
      }
    }
    out.ueberlappt = out.ueberlappt.slice(0, 8);
    out.wischen = out.wischen.map(l => { const kids = [...l.children]; const sicht = kids.filter(k => { const r = k.getBoundingClientRect(); return r.left >= -1 && r.right <= W + 1; }).length; return `${sicht} von ${kids.length} sichtbar`; });
    return out;
  }, regeln);
}

/* Zwei Bilder (PNG/JPEG als Buffer) im Browser vergleichen: Anteil abweichender Pixel in % */
async function vergleicheBilder(page, a, b){
  return page.evaluate(async ([a, b]) => {
    const lade = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
    const [ia, ib] = await Promise.all([lade(a), lade(b)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return 100;
    const c = document.createElement("canvas"); c.width = ia.width; c.height = ia.height; const x = c.getContext("2d");
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data;
    x.clearRect(0, 0, c.width, c.height); x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 40) n++;
    return Math.round(n / (da.length / 4) * 1000) / 10;
  }, ["data:image/jpeg;base64," + a.toString("base64"), "data:image/jpeg;base64," + b.toString("base64")]);
}

function versionen(){
  return fs.readdirSync(REPO).filter(d => /^v\d/.test(d) && fs.existsSync(path.join(REPO, d, "index.html")));
}

module.exports = { REPO, APP, GERAETE, startBrowser, neueSeite, oeffneApp, baueSpiel, zeige, ueberspringeFx, pruefeLayout, vergleicheBilder, versionen };

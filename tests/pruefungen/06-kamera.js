/* Beweisfoto: Frontkamera gespiegelt wie beim iPhone-Selfie, Rückkamera nicht, Boomerang wird gespeichert */
module.exports.titel = "Kamera und Beweisfoto";
const fs = require("fs");
const path = require("path");
const os = require("os");

module.exports.lauf = async ({ H, engine, ok, hinweis }) => {
  if (engine !== "chromium"){ hinweis("Kamera-Prüfung braucht die Test-Kamera von Chromium und läuft nur dort"); return; }
  // Test-Kamera: weißes Bild mit rotem Streifen links (Y4M-Datei, die Chromium als Kamera abspielt)
  const video = path.join(os.tmpdir(), "sixcup-testkamera.y4m");
  const W = 480, Hh = 640, Y = Buffer.alloc(W * Hh), U = Buffer.alloc(W * Hh / 4), V = Buffer.alloc(W * Hh / 4);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) Y[y * W + x] = x < 160 ? 81 : 235;
  for (let y = 0; y < Hh / 2; y++) for (let x = 0; x < W / 2; x++){ const rot = x < 80; U[y * W / 2 + x] = rot ? 90 : 128; V[y * W / 2 + x] = rot ? 240 : 128; }
  const frame = Buffer.concat([Buffer.from("FRAME\n"), Y, U, V]);
  fs.writeFileSync(video, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${Hh} F30:1 Ip A1:1 C420jpeg\n`), ...Array(10).fill(frame)]));
  const browser = await require("playwright").chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=" + video] });
  const page = await H.neueSeite(browser, H.GERAETE[2], { rechte: ["camera"], init: () => {
    const td = HTMLCanvasElement.prototype.toDataURL; window.__bilder = [];
    HTMLCanvasElement.prototype.toDataURL = function(...a){ const r = td.apply(this, a); if (a[0] === "image/jpeg") window.__bilder.push(r); return r; };
    // Die Test-Kamera meldet ihre Richtung nicht, also aus der Anfrage übernehmen
    const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async c => { const s = await g(c); const fm = c && c.video && c.video.facingMode; const t = s.getVideoTracks()[0]; const gs = t.getSettings.bind(t); t.getSettings = () => Object.assign(gs(), { facingMode: fm }); return s; };
  } });
  await H.oeffneApp(page);
  await H.baueSpiel(page, ["Anna", "Ben"], { cards: false });
  await page.evaluate(() => { const S = __tw.state; S.full = S.full.map(() => true); __tw.E.roll(2); });
  await H.zeige(page);
  ok(await page.$('[data-act="proof"]').then(Boolean), "Beim Trinken gibt es den Foto-Knopf");
  await page.click('[data-act="proof"]'); await page.waitForTimeout(1500);
  const hinten = await page.$eval("#cam-root video", v => getComputedStyle(v).transform);
  ok(hinten === "none", "Rückkamera: Vorschau nicht gespiegelt");
  await page.click('[data-cam="flip"]'); await page.waitForTimeout(1500);
  const vorne = await page.$eval("#cam-root video", v => getComputedStyle(v).transform);
  ok(/^matrix\(-1/.test(vorne), "Frontkamera: Vorschau gespiegelt wie beim iPhone");
  await page.evaluate(() => window.__bilder.length = 0);
  await page.click('[data-cam="shoot"]'); await page.waitForTimeout(2500);
  const px = await page.evaluate(async () => { const src = window.__bilder[0]; if (!src) return null; const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const L = [...x.getImageData(5, im.height / 2, 1, 1).data], R = [...x.getImageData(im.width - 5, im.height / 2, 1, 1).data]; return { L, R, n: window.__bilder.length }; });
  ok(px && px.n >= 4, `Boomerang nimmt mehrere Bilder auf (${px ? px.n : 0})`);
  ok(px && px.R[0] > 200 && px.R[1] < 90 && px.L[1] > 200, "Frontkamera: gespeichertes Bild gespiegelt (roter Streifen jetzt rechts)");
  await page.waitForTimeout(800);
  const gespeichert = await page.evaluate(() => Object.keys(__tw.photos).some(k => k.startsWith("pr_")) || (__tw.state.proofs && Object.keys(__tw.state.proofs).length > 0));
  ok(gespeichert, "Beweisfoto wird im Spiel gespeichert");
  ok(page._fehler.length === 0, "Keine Skriptfehler " + page._fehler.slice(0, 3).join(" | "));
  await browser.close();
};

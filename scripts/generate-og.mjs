/**
 * Renders a crisp 1200x630 Open Graph social preview PNG (public/og-image.png)
 * matching Book a la Carte's warm walnut, brass, and sunlit parchment aesthetic.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_PATH = path.resolve(__dirname, '..', 'public', 'og-image.png')

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean)

  for (const c of candidates) {
    if (existsSync(c)) return c
  }
  throw new Error('No local Chrome or Edge binary found.')
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    display: flex;
    align-items: center;
    justify-content: center;
    background:
      radial-gradient(ellipse 60% 55% at 50% 42%, rgba(255, 214, 140, 0.45), transparent 72%),
      linear-gradient(#6b4526, #2d1b0e);
    font-family: Georgia, serif;
    color: #fff3d9;
    position: relative;
    overflow: hidden;
  }
  .frame {
    width: 1110px;
    height: 540px;
    border: 8px solid #9a6532;
    border-radius: 24px;
    background: linear-gradient(rgba(58, 36, 18, 0.86), rgba(36, 21, 10, 0.92));
    box-shadow: 0 24px 60px rgba(0,0,0,0.55), inset 0 0 0 2px #e8b84a;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 56px 70px;
    gap: 50px;
  }
  .copy { max-width: 640px; }
  .badge {
    display: inline-block;
    padding: 8px 20px;
    border-radius: 999px;
    background: linear-gradient(#e8b84a, #a87a1c);
    color: #2c1b06;
    font-family: system-ui, -apple-system, sans-serif;
    font-weight: 800;
    font-size: 16px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-bottom: 22px;
  }
  h1 {
    font-size: 74px;
    line-height: 1.06;
    color: #fff3d9;
    text-shadow: 0 4px 16px rgba(0,0,0,0.5);
    margin-bottom: 20px;
  }
  p {
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 25px;
    line-height: 1.48;
    color: #e6cfa3;
    margin-bottom: 30px;
  }
  .pills {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 16px;
    font-weight: 700;
  }
  .pill {
    padding: 9px 18px;
    border-radius: 999px;
    background: #f7e8c4;
    color: #3a2412;
  }
  .pill.gold {
    background: #ffc23d;
    color: #3a2a00;
  }
  .arch-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
  }
  .arch {
    position: relative;
    width: 240px;
    height: 310px;
    border: 10px solid #9a6532;
    border-radius: 120px 120px 8px 8px;
    background: linear-gradient(#fff6d6, #f3cf85 60%, #d9a95a);
    box-shadow: 0 0 70px 18px rgba(255, 214, 140, 0.45), inset 0 0 24px rgba(120, 70, 10, 0.4);
    overflow: hidden;
  }
  .arch::before {
    content: "";
    position: absolute;
    inset: 0;
    background: rgba(130, 95, 60, 0.38);
    clip-path: polygon(0 100%, 0 55%, 22% 22%, 42% 58%, 64% 12%, 100% 52%, 100% 100%);
  }
  .arch::after {
    content: "";
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, transparent 48%, #5f3b1a 48%, #5f3b1a 52%, transparent 52%),
      linear-gradient(transparent 31%, #5f3b1a 31%, #5f3b1a 34.5%, transparent 34.5%, transparent 64%, #5f3b1a 64%, #5f3b1a 67.5%, transparent 67.5%);
  }
  .spines {
    display: flex;
    gap: 6px;
    align-items: flex-end;
  }
  .sp {
    border-radius: 4px;
    border: 2px solid #e8b84a;
    box-shadow: 0 4px 10px rgba(0,0,0,0.45);
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="copy">
      <div class="badge">Free Digital Classic Library</div>
      <h1>Book a la Carte</h1>
      <p>Browse 15 timeless public-domain classics across six cozy shelves and download any book directly as a clean PDF.</p>
      <div class="pills">
        <span class="pill gold">15 Direct PDFs</span>
        <span class="pill">Classics &amp; Plays</span>
        <span class="pill">Sci-Fi &amp; Gothic</span>
        <span class="pill">Nonfiction</span>
      </div>
    </div>
    <div class="arch-wrap">
      <div class="arch"></div>
      <div class="spines">
        <div class="sp" style="width:30px;height:66px;background:#2f6f9f;"></div>
        <div class="sp" style="width:34px;height:78px;background:#b0451a;"></div>
        <div class="sp" style="width:28px;height:62px;background:#2a7f62;"></div>
        <div class="sp" style="width:36px;height:82px;background:#6a4c93;"></div>
        <div class="sp" style="width:30px;height:70px;background:#a06a00;"></div>
        <div class="sp" style="width:32px;height:74px;background:#9a3b3b;"></div>
      </div>
    </div>
  </div>
</body>
</html>`

const browser = await puppeteer.launch({
  executablePath: findBrowserExecutable(),
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
})

try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.screenshot({ path: OUT_PATH, type: 'png' })
  console.log(`Generated OG image at ${OUT_PATH}`)
} finally {
  await browser.close()
}

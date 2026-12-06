/**
 * Fetches every book defined in app/data/books.json, formats it into a clean,
 * print-typeset PDF using local headless Chrome/Edge via puppeteer-core,
 * verifies & tags each PDF with pdf-lib, writes it to public/books/<slug>.pdf,
 * and updates app/data/books.json with exact file sizes and page counts.
 */

import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import { PDFDocument } from 'pdf-lib'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const CATALOG_PATH = path.join(ROOT_DIR, 'app', 'data', 'books.json')
const BOOKS_OUT_DIR = path.join(ROOT_DIR, 'public', 'books')

const USER_AGENT =
  'BookALaCarte-LibraryBuilder/1.0 (+https://bookalacarte.web.app; static public-domain archive)'

/**
 * Official Project Gutenberg documented mirror hosts (per MIRRORS.ALL)
 * used politely with delays so we respect Project Gutenberg's Robot Access Policy.
 */
const FOLGER_PDF_URL =
  'https://folger-main-site-assets.s3.amazonaws.com/uploads/2022/11/henry-iv-part-1_PDF_FolgerShakespeare.pdf'
const HENRY_IV_GUTENBERG_ID = '1516'

function extractGutenbergId(url) {
  const match = String(url).match(/gutenberg\.org\/ebooks\/(\d+)/i)
  return match ? match[1] : null
}

/**
 * Project Gutenberg classic mirror directory tree:
 * e.g. 514 -> "5/1/514", 1342 -> "1/3/4/1342", 35 -> "3/35"
 */
function gutenbergDigitPath(ebookId) {
  const idStr = String(ebookId)
  if (idStr.length <= 1) {
    return `0/${idStr}`
  }
  const prefix = idStr.slice(0, -1).split('').join('/')
  return `${prefix}/${idStr}`
}

function plainTextToHtml(rawText) {
  let text = rawText.replace(/\r\n/g, '\n')
  const startMatch = text.match(/\*\*\*\s*START OF TH(?:E|IS) PROJECT GUTENBERG[^\n]*\n/i)
  if (startMatch && startMatch.index !== undefined) {
    text = text.slice(startMatch.index + startMatch[0].length)
  }
  const endIdx = text.search(/\*\*\*\s*END OF TH(?:E|IS) PROJECT GUTENBERG/i)
  if (endIdx !== -1) {
    text = text.slice(0, endIdx)
  }

  const blocks = text.trim().split(/\n{2,}/)
  const htmlBlocks = blocks.map((block) => {
    const trimmed = block.trim()
    if (!trimmed) return ''
    if (/^(CHAPTER|BOOK|ACT|SCENE|PART|PREFACE|INTRODUCTION|EPILOGUE)\b/i.test(trimmed) && trimmed.length < 120) {
      return `<h2>${escapeHtml(trimmed.replace(/\n+/g, ' '))}</h2>`
    }
    // Preserve line breaks for verse/play dialogue when lines are short
    const lines = trimmed.split('\n')
    const avgLen = lines.reduce((sum, l) => sum + l.length, 0) / lines.length
    if (lines.length > 2 && avgLen < 56) {
      return `<p>${lines.map((l) => escapeHtml(l)).join('<br>')}</p>`
    }
    return `<p>${escapeHtml(trimmed.replace(/\n+/g, ' '))}</p>`
  })
  return `<body>${htmlBlocks.join('\n')}</body>`
}

async function fetchGutenbergHtml(ebookId) {
  const dp = gutenbergDigitPath(ebookId)
  const candidates = [
    { url: `https://mirror.csclub.uwaterloo.ca/gutenberg/${dp}/${ebookId}-h/${ebookId}-h.htm`, type: 'html' },
    { url: `https://gutenberg.pglaf.org/${dp}/${ebookId}-h/${ebookId}-h.htm`, type: 'html' },
    { url: `https://gutenberg.pglaf.org/cache/epub/${ebookId}/pg${ebookId}-images.html`, type: 'html' },
    { url: `https://mirror.csclub.uwaterloo.ca/gutenberg/${dp}/${ebookId}-0.txt`, type: 'txt' },
    { url: `https://mirror.csclub.uwaterloo.ca/gutenberg/${dp}/${ebookId}.txt`, type: 'txt' },
    { url: `https://gutenberg.pglaf.org/cache/epub/${ebookId}/pg${ebookId}.txt`, type: 'txt' },
  ]

  const errors = []
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate.url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
        signal: AbortSignal.timeout(120_000),
      })
      if (res.ok) {
        const raw = await res.text()
        if (raw.length > 5_000) {
          const html = candidate.type === 'txt' ? plainTextToHtml(raw) : raw
          return { html, baseUrl: res.url }
        }
      } else {
        errors.push(`${candidate.url} -> HTTP ${res.status}`)
      }
    } catch (err) {
      errors.push(`${candidate.url} -> ${err.message}`)
    }
  }
  throw new Error(
    `Could not fetch Gutenberg #${ebookId} from official mirrors:\n  ${errors.join('\n  ')}`,
  )
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  throw new Error(
    'No local Chrome or Edge binary found. Set CHROME_PATH environment variable to your Chromium executable.',
  )
}

function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function fetchWithRetry(url, retries = 3) {
  let lastError
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`)
      }
      return response
    } catch (err) {
      lastError = err
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1200 * attempt))
      }
    }
  }
  throw lastError
}

/**
 * Strips Gutenberg boilerplate headers/footers and extracts clean body HTML,
 * preserving chapters, verse/play formatting, and illustrations.
 */
function buildEditorialDocument(book, rawHtml, baseUrl) {
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  let bodyContent = bodyMatch ? bodyMatch[1] : rawHtml

  // Remove script tags and Gutenberg boilerplate sections
  bodyContent = bodyContent
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<section[^>]*class="[^"]*pg-boilerplate[^"]*"[^>]*>[\s\S]*?<\/section>/gi, '')
    .replace(/<div[^>]*id="pg-header"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<div[^>]*id="pg-footer"[^>]*>[\s\S]*?<\/div>/gi, '')

  // Also trim legacy Gutenberg pre/post markers if boilerplate tags weren't used
  const startMarker = bodyContent.search(/\*\*\*\s*START OF TH(E|IS) PROJECT GUTENBERG/i)
  if (startMarker !== -1) {
    const afterStart = bodyContent.indexOf('</', startMarker)
    const nextTagClose = afterStart !== -1 ? bodyContent.indexOf('>', afterStart) : -1
    if (nextTagClose !== -1 && startMarker < 6000) {
      bodyContent = bodyContent.slice(nextTagClose + 1)
    }
  }
  const endMarker = bodyContent.search(/\*\*\*\s*END OF TH(E|IS) PROJECT GUTENBERG/i)
  if (endMarker !== -1) {
    bodyContent = bodyContent.slice(0, endMarker)
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="${escapeHtml(baseUrl)}">
  <title>${escapeHtml(book.title)} — ${escapeHtml(book.author)}</title>
  <style>
    @page {
      size: A4;
      margin: 22mm 20mm 22mm 20mm;
    }
    @page :first {
      margin: 0;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      color: #23180e;
      background: #ffffff;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 11pt;
      line-height: 1.58;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Book a la Carte Editorial Title Cover Page */
    .balc-cover {
      page-break-after: always;
      height: 297mm;
      width: 210mm;
      padding: 28mm 24mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      text-align: center;
      background: linear-gradient(180deg, #fcf6e8 0%, #f5e6c4 100%);
      border: 14px solid #6b4526;
      outline: 3px solid #c99a32;
      outline-offset: -22px;
    }
    .balc-cover-top {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 9pt;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #7c5223;
      font-weight: 700;
      margin-top: 8mm;
    }
    .balc-cover-main {
      max-width: 145mm;
    }
    .balc-genre {
      display: inline-block;
      padding: 4pt 14pt;
      border-radius: 999px;
      background: #e8b84a;
      color: #2c1b06;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 9pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 16pt;
    }
    .balc-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 30pt;
      line-height: 1.15;
      color: #2d1b0e;
      margin: 0 0 12pt 0;
      font-weight: 700;
    }
    .balc-rule {
      width: 68mm;
      height: 2px;
      background: linear-gradient(90deg, transparent, #a87a1c, transparent);
      margin: 14pt auto;
    }
    .balc-author {
      font-size: 16pt;
      font-style: italic;
      color: #5a3818;
      margin: 0 0 6pt 0;
    }
    .balc-year {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10pt;
      color: #7a5733;
      margin: 0 0 22pt 0;
    }
    .balc-desc {
      font-size: 11pt;
      line-height: 1.6;
      color: #3a2412;
      margin: 0 auto;
      max-width: 125mm;
    }
    .balc-cover-footer {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 8.5pt;
      color: #6b4c2a;
      margin-bottom: 6mm;
      line-height: 1.5;
    }

    /* Main Book Body */
    .balc-body {
      max-width: 100%;
    }
    .balc-body h1,
    .balc-body h2,
    .balc-body h3,
    .balc-body h4 {
      color: #2d1b0e;
      font-family: Georgia, "Times New Roman", serif;
      break-after: avoid;
      page-break-after: avoid;
      text-align: center;
      margin-top: 20pt;
      margin-bottom: 10pt;
    }
    .balc-body h1 { font-size: 20pt; }
    .balc-body h2 { font-size: 15pt; }
    .balc-body h3 { font-size: 12.5pt; }
    .balc-body p {
      margin: 0 0 8pt 0;
      text-align: justify;
      orphans: 3;
      widows: 3;
    }
    .balc-body blockquote {
      margin: 10pt 18pt;
      font-style: italic;
    }
    .balc-body pre {
      font-family: Georgia, "Times New Roman", serif;
      white-space: pre-wrap;
      font-size: 10.5pt;
      line-height: 1.5;
    }
    .balc-body img {
      max-width: 92% !important;
      max-height: 155mm !important;
      width: auto !important;
      height: auto !important;
      display: block;
      margin: 12pt auto;
      object-fit: contain;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .balc-body table {
      width: 100%;
      border-collapse: collapse;
      margin: 10pt 0;
      font-size: 10pt;
    }
    .balc-body td, .balc-body th {
      padding: 3pt 6pt;
      vertical-align: top;
    }
    .balc-body a {
      color: #4a2e14;
      text-decoration: none;
    }
    .balc-body hr {
      border: 0;
      height: 1px;
      background: #d9c39e;
      margin: 16pt auto;
      width: 50%;
    }
    .balc-body .chapter,
    .balc-body div.chapter {
      page-break-before: auto;
    }
    .balc-colophon {
      margin-top: 28pt;
      padding-top: 12pt;
      border-top: 1px solid #d9c39e;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 8.5pt;
      color: #6b4c2a;
      text-align: center;
    }
  </style>
</head>
<body>
  <section class="balc-cover">
    <div class="balc-cover-top">Book a la Carte &middot; Digital Classic Edition</div>
    <div class="balc-cover-main">
      <div class="balc-genre">${escapeHtml(book.genreLabel)}</div>
      <h1 class="balc-title">${escapeHtml(book.title)}</h1>
      <div class="balc-rule"></div>
      <p class="balc-author">by ${escapeHtml(book.author)}</p>
      <p class="balc-year">First published ${escapeHtml(book.year)}</p>
      <p class="balc-desc">${escapeHtml(book.description)}</p>
    </div>
    <div class="balc-cover-footer">
      Public-domain literary edition prepared for direct PDF reading.<br>
      Source: ${escapeHtml(book.sourceName)}
    </div>
  </section>

  <main class="balc-body">
    ${bodyContent}
    <footer class="balc-colophon">
      End of <strong>${escapeHtml(book.title)}</strong> by ${escapeHtml(book.author)}.<br>
      Prepared by Book a la Carte &middot; Source: ${escapeHtml(book.sourceUrl)}
    </footer>
  </main>
</body>
</html>`
}

async function renderHtmlToPdf(browser, book, htmlContent) {
  const page = await browser.newPage()
  try {
    // Cap loaded illustrations per book to keep PDF sizes fast and web-friendly (~0.5-3 MB)
    let imgCount = 0
    await page.setRequestInterception(true)
    page.on('request', (req) => {
      const type = req.resourceType()
      if (type === 'media' || type === 'font' || type === 'websocket') {
        req.abort()
      } else if (type === 'image') {
        imgCount += 1
        if (imgCount > 6) {
          req.abort()
        } else {
          req.continue()
        }
      } else {
        req.continue()
      }
    })

    await page.setContent(htmlContent, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    })

    // Wait up to 12 seconds for any inline illustrations to finish loading
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'))
      if (imgs.length === 0) return
      await Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((resolve) => {
                    img.addEventListener('load', resolve, { once: true })
                    img.addEventListener('error', resolve, { once: true })
                  }),
          ),
        ),
        new Promise((resolve) => setTimeout(resolve, 12_000)),
      ])
    })

    // Remove any broken or oversized placeholder images so PDFs stay crisp and clean
    await page.evaluate(() => {
      for (const img of Array.from(document.querySelectorAll('img'))) {
        if (!img.complete || img.naturalWidth === 0) {
          img.remove()
        }
      }
      // Remove empty Gutenberg anchor-only tables of boilerplate if any remain
      for (const el of Array.from(document.querySelectorAll('#pg-header, #pg-footer, .pg-boilerplate'))) {
        el.remove()
      }
    })

    const headerTemplate = `<div style="width:100%;font-size:8px;font-family:Georgia,serif;color:#7a5b3b;padding:0 20mm;display:flex;justify-content:space-between;">
      <span>${escapeHtml(book.title)}</span>
      <span>${escapeHtml(book.author)}</span>
    </div>`

    const footerTemplate = `<div style="width:100%;font-size:8px;font-family:system-ui,sans-serif;color:#7a5b3b;padding:0 20mm;display:flex;justify-content:space-between;">
      <span>Book a la Carte</span>
      <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
    </div>`

    const pdfBytes = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      margin: {
        top: '22mm',
        bottom: '22mm',
        left: '20mm',
        right: '20mm',
      },
      timeout: 180_000,
    })

    return Buffer.from(pdfBytes)
  } finally {
    await page.close()
  }
}

async function tryFetchFolgerPdf() {
  try {
    const res = await fetchWithRetry(FOLGER_PDF_URL, 2)
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.subarray(0, 5).toString('ascii') === '%PDF-' && buf.length > 50_000) {
      return buf
    }
  } catch (err) {
    console.warn(`  Folger direct PDF fetch unavailable (${err.message}); falling back to typeset HTML edition.`)
  }
  return null
}

async function finalizeAndVerifyPdf(rawBytes, book, outputPath) {
  const pdfDoc = await PDFDocument.load(rawBytes, { ignoreEncryption: true })
  pdfDoc.setTitle(`${book.title} — ${book.author}`)
  pdfDoc.setAuthor(book.author)
  pdfDoc.setSubject(`${book.genreLabel} (${book.year})`)
  pdfDoc.setCreator('Book a la Carte')
  pdfDoc.setProducer('Book a la Carte Digital Library')

  const savedBytes = await pdfDoc.save({ useObjectStreams: true })
  const buffer = Buffer.from(savedBytes)

  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error(`Invalid PDF header generated for ${book.slug}`)
  }

  await fs.writeFile(outputPath, buffer)

  return {
    fileSizeBytes: buffer.length,
    fileSizeLabel: formatFileSize(buffer.length),
    pageCount: pdfDoc.getPageCount(),
  }
}

async function main() {
  const onlyArg = process.argv.find((arg) => arg.startsWith('--only='))
  const onlySlug = onlyArg ? onlyArg.slice('--only='.length) : null
  const skipExisting = process.argv.includes('--skip-existing')

  const catalogRaw = await fs.readFile(CATALOG_PATH, 'utf-8')
  const catalog = JSON.parse(catalogRaw)

  await fs.mkdir(BOOKS_OUT_DIR, { recursive: true })

  const executablePath = findBrowserExecutable()
  console.log(`Using browser executable: ${executablePath}`)

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  })

  try {
    for (let i = 0; i < catalog.books.length; i++) {
      const book = catalog.books[i]
      if (onlySlug && book.slug !== onlySlug) {
        continue
      }

      if (book.pdfPath && /^https?:\/\//i.test(book.pdfPath)) {
        console.log(`[${i + 1}/${catalog.books.length}] Skipped external PDF: ${book.title}`)
        continue
      }

      const outPath = path.join(BOOKS_OUT_DIR, `${book.slug}.pdf`)

      if (skipExisting && existsSync(outPath)) {
        const existingBytes = await fs.readFile(outPath)
        const doc = await PDFDocument.load(existingBytes, { ignoreEncryption: true })
        book.fileSizeBytes = existingBytes.length
        book.fileSizeLabel = formatFileSize(existingBytes.length)
        book.pageCount = doc.getPageCount()
        console.log(
          `[${i + 1}/${catalog.books.length}] Skipped existing: ${book.title} (${book.pageCount} pages, ${book.fileSizeLabel})`,
        )
        continue
      }

      console.log(`[${i + 1}/${catalog.books.length}] Processing: ${book.title} (${book.author})...`)

      let rawPdfBytes = null

      if (book.slug === 'henry-iv-part-1') {
        // First try Folger Shakespeare Library's official downloadable PDF (matching Free_Online_Books.docx)
        rawPdfBytes = await tryFetchFolgerPdf()
        if (rawPdfBytes) {
          console.log('  Downloaded official Folger Shakespeare Library PDF.')
        } else {
          // Clean public-domain HTML fallback from Project Gutenberg official mirror
          const { html, baseUrl } = await fetchGutenbergHtml(HENRY_IV_GUTENBERG_ID)
          const docHtml = buildEditorialDocument(book, html, baseUrl)
          rawPdfBytes = await renderHtmlToPdf(browser, book, docHtml)
        }
      } else {
        const ebookId = extractGutenbergId(book.sourceUrl)
        if (!ebookId) {
          throw new Error(`Unsupported book source URL: ${book.sourceUrl}`)
        }
        const { html, baseUrl } = await fetchGutenbergHtml(ebookId)
        console.log(`  Fetched clean HTML from ${new URL(baseUrl).hostname}`)
        const docHtml = buildEditorialDocument(book, html, baseUrl)
        rawPdfBytes = await renderHtmlToPdf(browser, book, docHtml)
      }

      const stats = await finalizeAndVerifyPdf(rawPdfBytes, book, outPath)
      book.fileSizeBytes = stats.fileSizeBytes
      book.fileSizeLabel = stats.fileSizeLabel
      book.pageCount = stats.pageCount

      console.log(
        `  Saved public/books/${book.slug}.pdf -> ${stats.pageCount} pages (${stats.fileSizeLabel})`,
      )

      // Persist progress incrementally so partial runs are never lost
      await fs.writeFile(CATALOG_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf-8')

      // Polite pause between books per Project Gutenberg mirror etiquette
      if (i < catalog.books.length - 1) {
        await new Promise((r) => setTimeout(r, 2000))
      }
    }
  } finally {
    await browser.close()
  }

  const totalBytes = catalog.books.reduce((sum, b) => sum + (b.fileSizeBytes || 0), 0)
  console.log(`\nAll books complete! Total PDF archive size: ${formatFileSize(totalBytes)}`)
}

main().catch((err) => {
  console.error('Book PDF generation failed:', err)
  process.exit(1)
})

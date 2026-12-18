/**
 * Build print-ready A4 PDFs for the Meligo Web portfolio and verify:
 * - exact 2 pages per PDF
 * - zero vertical or horizontal .page overflow
 * - zero clipped .flow-strip or .card-head overlap on overview
 * - all expected URIs embedded in PDFs
 * - ZERO github.com links, forbidden terms, or internal IP leaks
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'

async function loadChromium() {
  const custom = process.env.PLAYWRIGHT_MODULE
  if (custom) {
    const mod = await import(pathToFileURL(custom).href)
    return mod.chromium
  }
  const mod = await import('playwright')
  return mod.chromium
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '../..')
const SRC_DIR = __dirname
const WEB_DIR = path.join(ROOT_DIR, 'docs', 'meligo')
const PDF_DIR = path.join(WEB_DIR, 'pdfs')

const BASE_URL = 'https://jeonking80.github.io/portfolio/meligo/'

const TARGETS = [
  {
    html: path.join(SRC_DIR, '01-auth-security-pii.html'),
    pdf: path.join(PDF_DIR, '01-auth-security-pii.pdf'),
    requiredUris: [BASE_URL],
    strictLayout: false,
  },
  {
    html: path.join(SRC_DIR, '02-commerce-payment-entitlement.html'),
    pdf: path.join(PDF_DIR, '02-commerce-payment-entitlement.pdf'),
    requiredUris: [BASE_URL],
    strictLayout: false,
  },
  {
    html: path.join(SRC_DIR, '03-connect-async-workflows.html'),
    pdf: path.join(PDF_DIR, '03-connect-async-workflows.pdf'),
    requiredUris: [BASE_URL],
    strictLayout: false,
  },
  {
    html: path.join(SRC_DIR, '04-admin-i18n-media.html'),
    pdf: path.join(PDF_DIR, '04-admin-i18n-media.pdf'),
    requiredUris: [BASE_URL],
    strictLayout: false,
  },
  {
    html: path.join(SRC_DIR, '05-dr-backup-legacy-migration.html'),
    pdf: path.join(PDF_DIR, '05-dr-backup-legacy-migration.pdf'),
    requiredUris: [BASE_URL],
    strictLayout: false,
  },
  {
    html: path.join(SRC_DIR, 'portfolio-overview.html'),
    pdf: path.join(PDF_DIR, 'meligo-web-portfolio-overview.pdf'),
    requiredUris: [
      BASE_URL,
      `${BASE_URL}pdfs/01-auth-security-pii.pdf`,
      `${BASE_URL}pdfs/02-commerce-payment-entitlement.pdf`,
      `${BASE_URL}pdfs/03-connect-async-workflows.pdf`,
      `${BASE_URL}pdfs/04-admin-i18n-media.pdf`,
      `${BASE_URL}pdfs/05-dr-backup-legacy-migration.pdf`,
    ],
    strictLayout: true,
  },
]

const FORBIDDEN_RE =
  /github\.com|사람인|saramin|2쪽|2page|-2p|5대|종합\s*PDF|종합\s*요약|종합\s*안내|PDF\s*바로\s*열기|10\.104\.|134\.209\.|192\.168\.|meligo_secrets|feelthesame19/i

function countPdfPages(pdfPath) {
  const data = fs.readFileSync(pdfPath)
  const matches = data.toString('latin1').match(/\/Type\s*\/Page\b/g)
  return matches ? matches.length : 0
}

function extractUris(pdfPath) {
  const raw = fs.readFileSync(pdfPath)
  const chunks = [raw]
  const rawStr = raw.toString('latin1')
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g
  let m
  while ((m = streamRe.exec(rawStr)) !== null) {
    try {
      const buf = Buffer.from(m[1], 'latin1')
      chunks.push(zlib.inflateSync(buf))
    } catch {
      // non-flate stream
    }
  }
  const uris = new Set()
  for (const chunk of chunks) {
    const str = chunk.toString('latin1')
    const uriRe = /\/URI\s*\(([^)]+)\)/g
    let um
    while ((um = uriRe.exec(str)) !== null) {
      uris.add(um[1])
    }
  }
  return uris
}

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
  ]
  return candidates.find((p) => fs.existsSync(p))
}

async function main() {
  fs.mkdirSync(PDF_DIR, { recursive: true })
  const executablePath = findChrome()
  const launchOpts = { headless: true }
  if (executablePath) launchOpts.executablePath = executablePath

  const chromium = await loadChromium()
  const browser = await chromium.launch(launchOpts)
  try {
    for (const item of TARGETS) {
      if (!fs.existsSync(item.html)) {
        throw new Error(`Missing HTML input: ${item.html}`)
      }
      const page = await browser.newPage()
      const consoleErrors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      })
      await page.goto(pathToFileURL(item.html).href, { waitUntil: 'networkidle' })
      await page.waitForTimeout(300)

      if (consoleErrors.length > 0) {
        throw new Error(`Console errors in ${path.basename(item.html)}: ${consoleErrors.join('; ')}`)
      }

      const layoutAudit = await page.evaluate(() => {
        const pages = Array.from(document.querySelectorAll('.page')).map((el, idx) => ({
          page: idx + 1,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          overflow: el.scrollHeight > el.clientHeight + 1,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          xOverflow: el.scrollWidth > el.clientWidth + 1,
        }))
        const flows = Array.from(document.querySelectorAll('.flow-strip')).map((el, idx) => ({
          card: idx + 1,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          clipped: el.scrollWidth > el.clientWidth + 1,
        }))
        const headers = Array.from(document.querySelectorAll('.card-head')).map((el, idx) => {
          const title = el.querySelector('.card-title')?.getBoundingClientRect()
          const btns = el.querySelector('.card-btns')?.getBoundingClientRect()
          return {
            card: idx + 1,
            overlap: Boolean(title && btns && title.right > btns.left - 2),
          }
        })
        return { pages, flows, headers }
      })

      const pageOverflows = layoutAudit.pages.filter((x) => x.overflow || x.xOverflow)
      console.log(`[LAYOUT] ${path.basename(item.html)}: ${JSON.stringify(layoutAudit.pages)}`)
      if (pageOverflows.length > 0) {
        throw new Error(`Page overflow in ${path.basename(item.html)}: ${JSON.stringify(pageOverflows)}`)
      }
      if (item.strictLayout) {
        const badFlows = layoutAudit.flows.filter((f) => f.clipped)
        const badHeads = layoutAudit.headers.filter((h) => h.overlap)
        if (badFlows.length > 0) {
          throw new Error(`Clipped flow strips in ${path.basename(item.html)}: ${JSON.stringify(badFlows)}`)
        }
        if (badHeads.length > 0) {
          throw new Error(`Header overlap in ${path.basename(item.html)}: ${JSON.stringify(badHeads)}`)
        }
      }

      await page.pdf({
        path: item.pdf,
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
      })
      await page.close()

      const pages = countPdfPages(item.pdf)
      const foundUris = extractUris(item.pdf)
      const missing = item.requiredUris.filter((u) => !foundUris.has(u))
      const githubUris = [...foundUris].filter((u) => /github\.com/i.test(u))
      const sizeKb = (fs.statSync(item.pdf).size / 1024).toFixed(1)
      console.log(
        `[OK] ${path.basename(item.pdf)}: pages=${pages} uris=${foundUris.size} missing=${missing.length} githubUris=${githubUris.length} size=${sizeKb}KB`,
      )
      if (pages !== 2) {
        throw new Error(`Expected 2 pages for ${path.basename(item.pdf)}, got ${pages}`)
      }
      if (missing.length > 0) {
        throw new Error(`Missing URIs in ${path.basename(item.pdf)}: ${missing.join(', ')}`)
      }
      if (githubUris.length > 0) {
        throw new Error(`Forbidden github.com URIs in ${path.basename(item.pdf)}: ${githubUris.join(', ')}`)
      }
    }
  } finally {
    await browser.close()
  }

  // Scan all Meligo HTML source and web landing files for forbidden strings / secrets / GitHub links
  const filesToScan = [
    path.join(WEB_DIR, 'index.html'),
    ...TARGETS.map((t) => t.html),
  ]
  for (const f of filesToScan) {
    const text = fs.readFileSync(f, 'utf8')
    const m = text.match(FORBIDDEN_RE)
    if (m) {
      throw new Error(`Forbidden term "${m[0]}" found in ${path.relative(ROOT_DIR, f)}`)
    }
  }
  console.log('[OK] Forbidden term / GitHub link / internal IP scan passed across all 7 HTML files')
}

main().catch((err) => {
  console.error('[FAIL]', err.message)
  process.exit(1)
})

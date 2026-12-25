import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {createPortal} from '../server.js'

const candidates=[
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
].filter(Boolean)
const executablePath=candidates.find(p=>existsSync(p))
if(!executablePath) {
  console.log('Yerel Chromium/Edge bulunamadı; UI01 tarayıcı testi atlandı.')
  process.exit(0)
}

const server=await createPortal({demo:true})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const {port}=server.address()
const base=`http://127.0.0.1:${port}`

const browser=await chromium.launch({executablePath,headless:true})
try {
  const page=await browser.newPage({viewport:{width:390,height:844}})
  await page.goto(base)
  await page.waitForSelector('.student-nav')
  // İlk prova ziyaretinde takım kaptanı açık gelir; yönetim menüsü görünmez
  assert.equal(await page.locator('.side-nav').count(),0)

  // Hesap menüsünden temsilciye geç ve oylamayı başlat
  await page.click('button.profile')
  await page.click('text=Prova hesabını değiştir')
  await page.locator('.demo-block').first().locator('text=Sınıf temsilcisi').click()
  await page.waitForSelector('.side-nav')
  await page.click('button[aria-label="Menüyü aç"]')
  await page.locator('.side-nav button:has-text("Oylama")').click()
  await page.locator('button:has-text("180 sn turu başlat")').first().click()

  // Öğrenciye dön ve telefon görünümünde 2 sıra (1-5, 6-10) + tek onay düğmesini doğrula
  await page.click('button.profile')
  await page.click('text=Prova hesabını değiştir')
  await page.locator('.demo-block').first().locator('text=Takım üyesi').click()
  await page.click('text=Oylamaya git')
  assert.equal(await page.locator('.score-row').count(),2)
  assert.equal(await page.locator('.score-btn').count(),10)
  await page.click('.score-btn:has-text("8")')
  await page.waitForSelector('button.vote-submit:has-text("8 puan gönder")')
  await page.click('button.vote-submit')
  await page.waitForSelector('text=Bu tur için oyun kaydedildi')
  console.log('UI01 tarayıcı testi geçti.')
} finally {
  await browser.close()
  server.close()
}

/** Diseña la tarjeta con la ilustración y las tipografías del propio juego. */
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const chrome = process.env.BLACKOUT_CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome'].find(existsSync)
const browser=await chromium.launch({headless:true,...(chrome?{executablePath:chrome}:{})})
try {
  const page=await browser.newPage({viewport:{width:1200,height:630},offline:true})
  await page.goto(pathToFileURL(resolve('Jugar.html')).href)
  await page.locator('.choose-story').click()
  await page.locator('.cp-list > button').last().click()
  await page.locator('.cp-content .blackout-postcard').waitFor()
  await page.evaluate(async()=>{
    const sky=document.querySelector('.cp-content .blackout-postcard').cloneNode(true)
    sky.setAttribute('viewBox','133 0 274 144')
    document.querySelector('.campaign').close()
    const layout=document.createElement('main')
    layout.id='cover'
    layout.innerHTML=`<div class="cloud"></div>
      <article><div class="meta"><i></i> TUCUMÁN <span> / </span> ARGENTINA</div>
      <h1>BLACK<span>OUT</span></h1>
      <p>¿A vos ya te volvió?</p>
      <div class="strip"><b>20:00</b> <span>EL BRACHO</span> <strong>SIN ENLACE</strong></div></article>`
    layout.prepend(sky)
    document.body.append(layout)
    const css=document.createElement('style')
    css.textContent=`
      #cover{position:fixed;inset:0;z-index:999999;background:#030921;overflow:hidden;color:#fdfcf4}
      #cover svg{position:absolute;width:100%;height:100%;inset:0}
      #cover .cloud{position:absolute;inset:0;background:linear-gradient(90deg,#02091aee,#030e21ad 43%,transparent 80%),linear-gradient(0deg,#041025 0%,transparent 36%)}
      #cover article{position:relative;margin:92px 0 0 76px;text-align:left}
      #cover .meta,#cover .strip{display:flex;align-items:center;font:500 23px var(--mono);letter-spacing:4px;gap:20px;color:#b8e1f5}
      #cover i{width:22px;height:35px;background:#ffcb38;clip-path:polygon(50% 0,100% 0,59% 43%,98% 43%,13% 100%,36% 59%,0 59%)}
      #cover .meta span{opacity:.5}
      #cover h1{margin:28px 0 0 -5px;font:900 202px/.91 var(--display);letter-spacing:-5px}
      #cover h1 span{color:#ffca36}
      #cover p{margin:19px 0 0;font:700 52px/1.1 Inter,sans-serif;letter-spacing:-2px}
      #cover .strip{margin-top:83px;letter-spacing:1px;font-size:20px;gap:18px}
      #cover .strip b{color:white}
      #cover .strip strong{font-weight:500;color:#ff987d;border:2px solid #ff896c75;padding:5px 13px;border-radius:6px}
    `
    document.head.append(css)
    await Promise.all([document.fonts.load('900 202px "Barlow Condensed"'),document.fonts.load('700 52px Inter'),document.fonts.ready])
  })
  await page.locator('#cover').screenshot({path:'public/compartir.png',animations:'disabled'})
} finally { await browser.close() }

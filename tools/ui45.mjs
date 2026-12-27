import assert from 'node:assert/strict'
import { scenario, key, newRun } from '../src/campaign.ts'

// Solo contextos efímeros de Playwright, sin tocar perfiles ni partidas del autor.
export async function check45(start,shot){
  let p=await start(1366)
  p.setDefaultTimeout(25000)
  const visible=async selector=>{
    const buttons=p.locator(selector)
    await buttons.first().waitFor()
    const rects=await buttons.evaluateAll(list=>list.map(el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      const hit=document.elementFromPoint(x+width/2,y+height/2)
      return {x,y,width,height,canTap:el.contains(hit)}
    }))
    for(const r of rects){
      const v=p.viewportSize()
      assert.ok(r.canTap&&r.height>=44&&r.y>=0&&r.y+r.height<=v.height&&r.x>=0&&r.x+r.width<=v.width,
        selector+' · '+JSON.stringify({v,r}))
    }
  }
  await p.evaluate(()=>localStorage.setItem('blackout.vero.tour.1','done'))
  await p.locator('.choose-story').click()
  const sizes=[[1366,650],[1024,768],[375,812],[320,480]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await visible('.cp-actions button')
  }
  await p.setViewportSize({width:1366,height:650})
  await p.locator('.cp-options button').filter({hasText:'Brava'}).click()
  await p.locator('.cp-list > button').last().click()
  await shot(p,'v45-campana')
  await p.locator('.cp-actions button.gold').click()
  await p.locator('[data-answer="later"]').waitFor()
  assert.equal(await p.locator('[data-answer]').count(),3)
  await visible('[data-answer]')
  await shot(p,'v45-movil')
  await p.locator('[data-answer="water"]').click()
  await p.locator('[data-mission]').click()
  await p.locator('.criteria').filter({hasText:'83 puntos'}).waitFor()
  await p.keyboard.press('Escape')
  await p.locator('[data-generation]').click()
  await p.locator('.source').getByText('Grupo móvil').waitFor()
  await p.keyboard.press('Escape')
  await p.reload()
  await p.locator('.choose-story').click()
  await p.locator('.cp-list > button').last().click()
  await p.locator('.cp-actions button').filter({hasText:'Empezar de cero'}).click()
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await visible('.cp-confirm button')
  }
  await p.locator('.cp-confirm button').first().click()
  await p.keyboard.press('Escape')
  await p.setViewportSize({width:375,height:812})
  await p.locator('.begin:enabled').click()
  for(const ctl of ['.compact-head','.overview .small-metrics','[data-mission]','[data-generation]','.notice.pause']){
    await visible(ctl)
  }
  if(await p.locator('.family-note').isVisible())await visible('.family-note')
  await shot(p,'v45-movil-pausa')
  await p.context().close()

  // Evitar que pagehide vuelva a guardar el episodio anterior sobre la prueba.
  p=await start(1366)
  p.setDefaultTimeout(20000)
  const run=newRun(0,'normal',true,42)
  const s=scenario(run)
  let g=s.fresh()
  for(let n=0;n<4;n++)g=s.engine.step(g)
  await p.setViewportSize({width:1366,height:768})
  await p.evaluate(([slot,run,raw])=>{
    localStorage.setItem('blackout.recent',JSON.stringify(run))
    localStorage.setItem('blackout.vero.tour.1','done')
    localStorage.setItem('blackout.'+slot,JSON.stringify({run,raw,readId:0}))
    localStorage.removeItem('blackout.vero.unifilar.v1')
  },[key(0),run,s.engine.save(g)])
  await p.reload()
  await p.locator('.begin:enabled').click()
  await p.locator('.wiring').waitFor()
  await p.locator('[data-vero-clock]').click()
  await p.locator('[data-coach-action]').filter({hasText:'Practicar ahora'}).click()
  await p.getByRole('heading',{name:'Práctica de red'}).waitFor()
  const raw=()=>p.evaluate(slot=>JSON.parse(localStorage.getItem('blackout.'+slot)).raw,key(0))
  const before=await raw()
  await p.locator('[data-grid-exit]').click()
  await p.locator('[aria-label="Cerrar unifilar"]').click()
  assert.equal(await raw(),before)
  assert.equal(await p.locator('[data-vero-clock]').getAttribute('aria-label'),'Reanudar')
  await p.context().close()
}

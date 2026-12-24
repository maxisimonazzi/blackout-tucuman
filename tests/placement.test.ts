import {test} from 'node:test'
import assert from 'node:assert/strict'
import {leader,place,type Box} from '../src/coach/placement'

test('La tarjeta de Vero respeta el control y los bordes en retrato y apaisado',()=>{
  for(const [width,height] of [[1440,940],[1024,768],[390,844],[320,600],[600,320],[320,360],[375,667]]){
    const card={width:Math.min(width-18,338),height:191}
    for(const x of [0,.25,.5,.75,1])for(const y of [0,.25,.5,.75,1]){
      const w=Math.min(width-20,238)
      const button={left:x*(width-w),top:y*(height-46),width:w,height:46}
      const p=place({width,height},card,button)
      assert.ok(p.left>=0&&p.top>=0&&p.left+p.width<=width&&p.top+p.height<=height)
      assert.ok(p.left+p.width<=button.left-10||p.left>=button.left+w+10||
        p.top+p.height<=button.top-10||p.top>=button.top+button.height+10)
      const arrow=leader(p,button)
      assert(!arrow.path.includes('NaN'))
      assert(!arrow.head.includes('NaN'))
    }
  }
})

test('En escritorio la tarjeta deja visible la barra de operaciones si hay espacio a la derecha',()=>{
  const panel:Box={left:22,top:92,width:324,height:508}
  const target={left:22,top:367,width:169,height:55}
  const card={width:338,height:167}
  const p=place({width:1440,height:940},card,target,[panel],panel)
  assert.equal(p.side,'right')
  assert.ok(p.left>panel.left+panel.width)
})

test('La guía queda dentro de la pantalla al perder el sector de vista',()=>{
  const p=place({width:320,height:600},{width:302,height:215})
  assert.equal(p.left,9)
  assert.ok(p.top>0&&p.top+p.height<600)
})

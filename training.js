import {fish} from './fish.js'
import {chains} from './chains.js'
import {als} from './als.js'
import {nets} from './nets.js'
import {bit,coord,digits} from './game.js'
import {solve} from './engine.js'

const $=id=>document.getElementById(id)
const display=(id,yes)=>$(id).hidden=!yes
const text=(id,s)=>$(id).textContent=s
const press=(b,on)=>b.setAttribute('aria-pressed',String(on))
const listen=(id,fn)=>$(id).onclick=fn
const all=[fish,chains,als,nets]
const categories=['鱼形','推理链','ALS','强制网']
const lessons=all.flat()
const ids=lessons.flatMap(t=>t.puzzles.map((_,i)=>t.id+'-'+(i+1)))
let historyMap={}
try {historyMap=JSON.parse(localStorage.getItem('jiuge:drills1'))||{}} catch {}
let group=0,isReview=false,mode='',key='',topic,p,at=-1,answer=0,light=0,stage=0,step=-1,assisted=false,correct=false
const countDone=items=>items.filter(id=>historyMap[id]===2).length
const mistakes=()=>ids.filter(id=>historyMap[id]===1)
function record(score){
  if(score===2 || historyMap[key]!==2 || !correct) historyMap[key]=score
  try{localStorage.setItem('jiuge:drills1',JSON.stringify(historyMap))}catch{}
}
function button(parent,s,fn) {
  const el=document.createElement('button')
  el.textContent=s
  el.onclick=fn
  parent.append(el)
  return el
}
function renderMenu(){
  display('courses',true)
  display('room',false)
  text('backText','数独')
  $('return').href='./'
  $('return').setAttribute('aria-label','返回数独')
  const done=countDone(ids)
  text('earned',done)
  text('total','/ '+ids.length+' 独立完成')
  text('assisted',lessons.length+' 项技巧')
  $('progress').max=ids.length
  $('progress').value=done
  text('review',isReview?'全部专项':'待复习 '+mistakes().length)
  $('groups').replaceChildren()
  categories.forEach((s,i)=>{
    const b=button($('groups'),s,()=>{isReview=false;group=i;renderMenu()})
    press(b,!isReview&&i===group)
  })
  $('catalog').replaceChildren()
  if(isReview&&!mistakes().length){
    text('catalog','暂无待复习题。答错、借助提示或查看解析的题目会收在这里。')
  }
  for(const t of isReview?lessons:all[group]){
    const items=t.puzzles.map((_,i)=>t.id+'-'+(i+1))
    const visible=items.filter(id=>!isReview||historyMap[id]===1)
    if(!visible.length)continue
    const card=document.createElement('section')
    card.className='topic'
    card.innerHTML='<div class="start"><h2>'+t.cn+'<span>'+t.name+'</span></h2><b>'+countDone(items)+' / '+items.length+'</b></div><p>'+t.intro+'</p><div class="numbers"></div>'
    for(const id of visible){
      const n=items.indexOf(id)+1
      const b=button(card.lastElementChild,n,()=>go(id,isReview?'review':''))
      b.className=['','again','got'][historyMap[id]||0]
      b.setAttribute('aria-label',t.cn+'第'+n+'题'+(['','，待复习','，独立完成'][historyMap[id]||0]||''))
    }
    $('catalog').append(card)
  }
}
function go(id,kind=''){
  const hash='#'+(kind?kind+'/':'')+id
  if(location.hash) {
    history.replaceState(null,'',hash)
    route()
  }else location.hash=hash
}
function route(){
  const [a,b]=location.hash.slice(1).split('/')
  key=b||a
  mode=b?a:''
  if(!ids.includes(key)){
    key=''
    renderMenu()
    window.scrollTo(0,0)
    return
  }
  topic=lessons.find(t=>key.startsWith(t.id+'-'))
  group=all.findIndex(list=>list.includes(topic))
  p=topic.puzzles[Number(key.split('-').at(-1))-1]
  at=-1; answer=light=stage=0;step=-1;assisted=correct=false
  text('feedback','')
  text('help','')
  text('why','技巧原理')
  text('clue','提示')
  text('principle',topic.intro)
  display('courses',false)
  display('room',true)
  display('principle',false)
  display('help',false)
  text('backText','训练目录')
  $('return').href='#'
  $('return').setAttribute('aria-label','返回训练目录')
  render()
  window.scrollTo(0,0)
}
function random(items){
  const others=items.filter(id=>id!==key)
  const open=others.filter(id=>historyMap[id]!==2)
  const list=open.length?open:others
  return list[Math.floor(Math.random()*list.length)]
}
function next(){
  if(mode==='blind')return go(random(ids),'blind')
  if(mode==='review'){
    const id=random(mistakes())
    if(id)return go(id,'review')
    location.hash=''
    return
  }
  const i=ids.indexOf(key)
  if(i+1<ids.length)go(ids[i+1])
  else location.hash=''
}
listen('review',()=>{isReview=!isReview;renderMenu()})
listen('mix',()=>go(random(ids),'blind'))
listen('another',next)
listen('nextDrill',next)
listen('retry',()=>route())
listen('why',()=>{
  const open=$('principle').hidden
  if(open){assisted=true;record(1)}
  display('principle',open)
  text('why',open?'收起原理':'技巧原理')
  render()
})
listen('clue',()=>{
  assisted=true
  stage=Math.min(stage+1,2)
  record(1)
  text('clue',stage===1?'标出结构':'隐藏标记')
  if(stage===2&&$('help').dataset.shown==='yes'){
    stage=1
    text('clue','标出结构')
  }
  $('help').dataset.shown=stage===2?'yes':'no'
  display('help',true)
  text('help',p.lead)
  if(group===0)light=p.marks[0][1]
  render()
})
listen('check',()=>{
  if(at<0||!answer)return
  if(p.targets.some(([i,d])=>i===at&&d===answer)){
    correct=true
    record(assisted?1:2)
    explain()
  }else{
    assisted=true
    record(1)
    const actual=solve(p.grid).solution[at]
    text('feedback',actual===answer?'这个候选不能删。重新检查推理中的每一种可能。':'这个候选可用其他推理排除，但不在本题指定结构的删数点中。试试「提示」。')
    render()
  }
})
function explain(){
  step=0
  light=0
  at=-1
  render()
}
listen('show',()=>{assisted=true;record(1);explain()})
listen('previous',()=>{if(step>0)step--;render()})
listen('forward',()=>{if(step<p.detail.length-1)step++;render()})
function select(i){
  if(step!==-1||!p.masks[i])return
  at=i
  const available=digits.filter(d=>p.masks[i]&bit(d))
  answer=available.includes(light)?light:available.length===1?available[0]:0
  text('feedback','')
  render()
}
function pick(d){
  if(at<0||step>=0||!(p.masks[at]&bit(d)))return
  answer=d
  text('feedback','')
  render()
}
function filter(d){
  light=light===d?0:d
  render()
}
const cells=Array.from({length:81},(_,i)=>{
  const b=button($('exercise'),'',()=>select(i))
  b.className='cell'
  return b
})
const focus=digits.map(d=>{
  const b=button($('filter'),d,()=>filter(d))
  b.setAttribute('aria-label','高亮数字 '+d)
  return b
})
for(const id of ['rows','cols'])$(id).innerHTML=digits.map(d=>'<span>'+d+'</span>').join('')
function drawLinks(links){
  const point=(i,d)=>[i%9*100+18+((d-1)%3)*32,Math.floor(i/9)*100+18+Math.floor((d-1)/3)*32]
  $('links').innerHTML=links.map(([i,d,j,e,strong])=>{
    const [x,y]=point(i,d),[a,b]=point(j,e)
    const len=Math.hypot(a-x,b-y)||1
    const tx=(a-x)*15/len,ty=(b-y)*15/len
    return '<line x1="'+(x+tx)+'" y1="'+(y+ty)+'" x2="'+(a-tx)+'" y2="'+(b-ty)+'" stroke="'+(strong?'var(--blue)':'var(--warm)')+'" opacity=".78" stroke-width="3.6" stroke-linecap="round" '+(strong?'':'stroke-dasharray="8 7"')+'/>'
  }).join('')
}
function render(){
  const proof=step>=0, showPattern=proof||stage===2, hidden=mode==='blind'&&!assisted&&!proof
  const marks=proof&&p.frames?p.frames[step]:p.marks
  const groups=new Map((showPattern?marks:[]).map(([i,d,g])=>[10*i+d,g]))
  const targets=new Set(proof?p.targets.map(([i,d])=>10*i+d):[])
  const head=hidden?'混合盲练':topic.cn
  text('tech',head+(hidden?'':' · '+key.split('-').at(-1)))
  text('english',hidden?'识别技巧，找出一个删数点':topic.name)
  display('task',!proof)
  display('solution',proof)
  $('help').dataset.shown=stage===2?'yes':'no'
  if(proof){
    text('message',correct?(assisted?'答对了 · 可再练习':'独立完成'):'推理图解')
    text('stepIndex',(step+1)+' / '+p.detail.length)
    text('words',p.detail[step])
    $('previous').disabled=step===0
    $('forward').disabled=step===p.detail.length-1
    const result=p.targets.map(([i,d])=>coord(i)+' 的 '+d).join('、')
    $('legend').innerHTML='<b class="g0">可删</b>　'+result
  }else{
    $('legend').replaceChildren()
    text('prompt',at<0?'点空格，选出一个可用目标技巧删除的候选数。':'在 '+coord(at)+' 中，哪个候选数可以删？')
    $('choices').replaceChildren()
    const keys=digits.filter(d=>at===-1||p.masks[at]&bit(d))
    for(const d of keys){
      const b=button($('choices'),d,()=>pick(d))
      b.disabled=at===-1
      press(b,answer===d)
      b.setAttribute('aria-label','选择候选 '+d)
    }
    $('check').disabled=!answer
    text('check',answer?'检查 · 删 '+answer:'检查')
  }
  const rows=[
    '<b class="g1">蓝色</b> 鱼身　<b class="g2">橙色</b> 鳍　<b class="g3">绿色</b> 宫内候选',
    '<b class="g1">实线</b> 强关系，至少一端成立　<b class="g2">虚线</b> 弱关系，至多一端成立',
    '<b class="g1">蓝色 A</b>　<b class="g2">橙色 B</b>　<b class="g3">绿色 C</b>　<b class="g4">紫色</b> 花心',
    '彩色数字对应当前分支的假设和推论。'
  ]
  if(showPattern){
    let extra=rows[group]
    if(group===0)extra=extra.split('　').filter((_,i)=>marks.some(x=>x[2]===i+1)).join('　')
    if(group===2)extra=extra.split('　').filter((_,i)=>marks.some(x=>x[2]===i+1)).join('　')
    if(group===3&&!proof)extra=topic.id==='cellforce'?'比较三种假设的共同后果。':'从标出的格子逐个检验候选数。'
    $('legend').insertAdjacentHTML('beforeend',(proof?'<br>':'')+extra)
  }
  for(const [k,b] of focus.entries())press(b,light===k+1)
  cells.forEach((b,i)=>{
    const m=p.masks[i],value=+p.grid[i]
    b.className='cell'+(i===at?' selected':'')+(showPattern&&group===3&&p.origin===i&&topic.id!=='cellforce'?' spot':'')
    b.disabled=proof||!!value
    b.setAttribute('aria-label',coord(i)+'，'+(value||'候选 '+digits.filter(d=>m&bit(d)).join('、')))
    if(value){b.textContent=value;return}
    b.innerHTML='<span class="notes">'+digits.map(d=>{
      if(!(m&bit(d)))return '<i></i>'
      const k=i*10+d
      let c=light?(light===d?'shine':'dull'):''
      if(groups.has(k))c='n'+groups.get(k)
      if(!proof&&at===i&&answer===d)c='picked'
      if(targets.has(k))c='out'
      return '<i class="'+c+'">'+d+'</i>'
    }).join('')+'</span>'
  })
  drawLinks(showPattern?p.links||[]:[])
}
document.addEventListener('keydown',e=>{
  if(!key||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Escape')location.hash=''
  if(step>=0){
    if(e.key==='ArrowRight')$('forward').click()
    if(e.key==='ArrowLeft')$('previous').click()
    return
  }
  if(/^[1-9]$/.test(e.key)){
    if(at<0||e.shiftKey)filter(+e.key)
    else pick(+e.key)
  }
  if(e.key==='Enter'&&answer){e.preventDefault();$('check').click()}
})
window.addEventListener('hashchange',route)
route()
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})
}

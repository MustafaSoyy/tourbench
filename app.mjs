import {parseStops,solve,length} from './engine.mjs'
import {$,save} from './ui.mjs'
const map=$('map'), names=['Nearest neighbor','2-opt refinement','Held–Karp · exact']
const colors=['#ffad73','#bdf477','#73d9ff']
const samples=[
  [[12,36],[94,16],[68,16],[24,8],[8,9],[13,46],[20,23],[54,7],[37,41],[85,22],[68,35],[30,23]],
  Array.from({length:9},(_,i)=>[15+35*(i%3),8+22*Math.floor(i/3)]),
  Array.from({length:30},(_,i)=>[6+17*(i%6)+i%4,5+12*Math.floor(i/6)+i%5])
]
let points, solution, mode=1, index, timer, drag
const undo=[], label=i=>i||'D'
const current=()=>mode===1?solution.history[index]:solution.routes[mode]
const num=v=>v.toFixed(2)
function routeRows(){
  let total=0
  return [...current(),0].map((i,k,ids)=>{
    const p=points[i],prev=points[ids[Math.max(0,k-1)]]
    const leg=Math.hypot(p.x-prev.x,p.y-prev.y)
    total+=leg
    return [k,label(i),p.x,p.y,leg.toFixed(6),total.toFixed(6)].join(',')
  }).join('\n')
}
function draw(){
  const route=current(),xy=i=>points[i].x+','+points[i].y
  const path=(r,color,extra='')=>'<polyline points="'+[...r,r[0]].map(xy).join(' ')+'" fill="none" stroke="'+color+'" stroke-width=".54" stroke-linejoin="round" '+extra+'/>'
  let svg='<defs><pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5V0H5" fill="none" stroke="#31564b" stroke-width=".14"/></pattern></defs><rect x="-5" y="-5" width="110" height="70" fill="#102f28"/><rect width="100" height="60" fill="url(#grid)" stroke="#467368" stroke-width=".13"/>'
  if(mode!==0)svg+=path(solution.routes[0],'#688e83','stroke-dasharray="1 1"')
  svg+=path(route,colors[mode])
  points.forEach(({x,y},i)=>{
    svg+='<g data-id="'+i+'" transform="translate('+x+' '+y+')"><circle r="2.17" stroke="#102f28" stroke-width=".42" fill="'+(i?'#f1fbf6':'#ffb476')+'"/><text text-anchor="middle" y=".75" font-family="monospace" font-weight="bold" font-size="2.15" fill="#103229">'+label(i)+'</text></g>'
  })
  map.innerHTML=svg
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='Replay'}
function render(){
  draw()
  $('count').textContent=points.length+' stops'
  const last=solution.history.length-1,route=current(),cost=length(points,route)
  $('choices').innerHTML=names.map((name,i)=>{
    const value=solution.totals[i]
    return '<button data-mode="'+i+'" aria-pressed="'+(mode===i)+'" '+(value==null?'disabled':'')+'><span class="row">'+name+'<b>'+(value==null?'≤14 stops':num(value))+'</b></span><span class="track"><i style="background:'+colors[i]+';width:'+(100*(value||0)/(solution.totals[0]||1))+'%"></i></span></button>'
  }).join('')
  $('total').textContent=num(cost)
  $('saved').textContent=(solution.totals[0]?100*(1-cost/solution.totals[0]):0).toFixed(1)+'%'
  $('verdict').textContent=solution.routes[2]?num(Math.max(0,cost-solution.totals[2]))+' units above the minimum.':'Exact comparison stops at 14 points to keep the page responsive.'
  const legs=route.map((from,k)=>{
    const to=route[(k+1)%route.length]
    return {from,to,distance:Math.hypot(points[from].x-points[to].x,points[from].y-points[to].y)}
  })
  const longest=legs.reduce((a,b)=>b.distance>a.distance?b:a)
  $('verdict').textContent+=' Longest leg: '+label(longest.from)+' → '+label(longest.to)+' · '+num(longest.distance)+' units.'
  $('caption').textContent=mode===1?'2-opt · '+index+' of '+last+' reversals':names[mode]
  $('order').innerHTML=[...route,0].map(i=>'<span>'+label(i)+'</span>').join('')
  $('step').max=last
  $('step').value=index
  $('step').disabled=!last
  $('play').disabled=!last
  $('next').disabled=index>=last
  $('back').disabled=index===0
  $('undo').disabled=!undo.length
}
function update(data,record=true){
  stop()
  if(record&&points){undo.push(points);if(undo.length>40)undo.shift()}
  points=data
  solution=solve(points)
  if(!solution.routes[mode])mode=1
  index=solution.history.length-1
  render()
}
function load(i){$('preset').selectedIndex=i;update(samples[i].map(([x,y])=>({x,y})))}
function custom(data,record=true){$('preset').selectedIndex=3;update(data,record)}
$('choices').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  stop();mode=Number(btn.dataset.mode);index=solution.history.length-1;render()
}
$('undo').onclick=()=>{if(undo.length)custom(undo.pop(),false)}
$('preset').onchange=e=>load(e.target.selectedIndex)
$('reset').onclick=()=>{mode=1;load(0)}
function seek(i){stop();mode=1;index=i;render()}
$('back').onclick=()=>seek(index-1)
$('next').onclick=()=>seek(index+1)
$('step').oninput=e=>seek(+e.target.value)
$('play').onclick=()=>{
  if(timer)return stop()
  seek(0);$('play').textContent='Pause'
  timer=setInterval(()=>{index++;if(index===solution.history.length-1)stop();render()},700)
}
function locationOf(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())
  const clamp=(v,max)=>Math.min(max,Math.max(0,Math.round(v*10)/10))
  return {x:clamp(p.x,100),y:clamp(p.y,60)}
}
map.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const g=e.target.closest('g')
  if(!g){if(points.length<60)custom([...points,locationOf(e)]);return}
  const id=+g.dataset.id
  if(e.shiftKey){if(points.length>3)custom(points.filter((_,i)=>i!==id));return}
  stop();drag={id,old:points};map.setPointerCapture(e.pointerId)
}
map.onpointermove=e=>{
  if(!drag)return
  points=drag.old.map((p,i)=>i===drag.id?locationOf(e):p)
  draw()
}
map.onpointerup=map.onpointercancel=()=>{
  if(!drag)return
  const next=points
  points=drag.old;drag=null
  if(next!==points)custom(next)
}
$('edit').onclick=()=>{
  $('coords').value=points.map(p=>[p.x,p.y].join(',')).join('\n')
  $('error').textContent='';$('editor').showModal()
}
$('close').onclick=()=>$('editor').close()
$('apply').onclick=()=>{
  try{custom(parseStops($('coords').value));$('editor').close()}
  catch(e){$('error').textContent=e.message}
}
$('csv').onclick=()=>save('tour.csv','text/csv','visit,stop,x,y,leg_distance,cumulative_distance\n'+routeRows())
$('image').onclick=()=>save('tour.svg','image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="700" viewBox="-5 -5 110 70">'+map.innerHTML+'</svg>')
load(0)

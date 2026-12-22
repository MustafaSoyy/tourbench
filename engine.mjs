const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function validatePoints(points,min=1,max=60){
  if(!Array.isArray(points)||points.length<min||points.length>max||Array.from(points).some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||p.x<0||p.x>100||p.y<0||p.y>60))
    throw RangeError(`Expected ${min}–${max} points within the map.`)
}
function validateOrder(points,order){
  if(!Array.isArray(order)||order.length!==points.length||Array.from(order).some(i=>!Number.isInteger(i)||i<0||i>=points.length)||new Set(order).size!==points.length||order[0]!==0)
    throw RangeError('Expected a complete route starting at depot 0.')
}
export function parseStops(text){
  if(typeof text!=='string')throw TypeError('Expected coordinate text.')
  const lines=text.trim().split(/\r?\n/)
  if(lines.length<3||lines.length>60)throw Error('Use 3–60 stops.')
  return lines.map((line,i)=>{
    const fields=line.split(',').map(v=>v.trim())
    const [x,y]=fields.map(Number)
    if(fields.length!==2||fields.includes('')||!(x>=0&&x<=100&&y>=0&&y<=60))
      throw Error('Row '+(i+1)+' needs x from 0–100 and y from 0–60.')
    return {x,y}
  })
}
export function length(points,order){
  return order.reduce((sum,id,i)=>sum+distance(points[id],points[order[(i+1)%order.length]]),0)
}
export function nearest(points){
  validatePoints(points)
  const todo=new Set(points.keys()), order=[0]
  todo.delete(0)
  while(todo.size){
    let cost=Infinity,best
    for(const i of todo){
      const d=distance(points[order.at(-1)],points[i])
      if(d<cost){best=i;cost=d}
    }
    order.push(best)
    todo.delete(best)
  }
  return order
}
// Only the two boundary edges change when a segment reverses.
export function improve(points,order){
  validatePoints(points)
  validateOrder(points,order)
  const path=[...order],history=[path.slice()],n=path.length
  const d=(i,j)=>distance(points[path[i]],points[path[j%n]])
  let changed
  do{
    changed=false
    for(let i=1;i<n-1;i++)for(let j=i+1;j<n;j++){
      if(d(i-1,i)+d(j,j+1)>d(i-1,j)+d(i,j+1)+1e-9){
        path.splice(i,j-i+1,...path.slice(i,j+1).reverse())
        history.push(path.slice())
        changed=true
      }
    }
  }while(changed)
  return history
}
// Bit k represents stop k+1. Each state stores the cheapest cost and previous endpoint.
export function exact(points){
  validatePoints(points,2,14)
  const n=points.length-1
  const size=1<<n
  const dp=new Float64Array(size*n).fill(Infinity)
  const prev=new Int8Array(size*n).fill(-1)
  const costs=points.map(a=>points.map(b=>distance(a,b)))
  for(let j=0;j<n;j++) dp[(1<<j)*n+j]=costs[0][j+1]
  for(let mask=1;mask<size;mask++)for(let j=0;j<n;j++){
    if(!(mask&(1<<j)))continue
    const rest=mask^(1<<j),key=mask*n+j
    for(let k=0;k<n;k++){
      if(!(rest&(1<<k)))continue
      const candidate=dp[rest*n+k]+costs[k+1][j+1]
      if(candidate<dp[key]){dp[key]=candidate;prev[key]=k}
    }
  }
  let mask=size-1,last=0
  const total=j=>dp[mask*n+j]+costs[j+1][0]
  for(let j=1;j<n;j++)if(total(j)<total(last))last=j
  const path=[]
  while(last!==-1){
    path.push(last+1)
    const parent=prev[mask*n+last]
    mask^=1<<last
    last=parent
  }
  return [0,...path.reverse()]
}
export function solve(points){
  const greedy=nearest(points),history=improve(points,greedy)
  const routes=[greedy,history.at(-1)]
  if(points.length<=14)routes.push(exact(points))
  return {history,routes,totals:routes.map(r=>length(points,r))}
}

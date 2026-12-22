import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,length,parseStops,exact,improve} from './engine.mjs'
const box=parseStops('0,0\n1,0\n1,1\n0,1')
test('square perimeter',()=>assert.equal(length(box,exact(box)),4))
test('uncross a bow tie',()=>assert.equal(length(box,improve(box,[0,2,1,3]).at(-1)),4))
test('repeated stops',()=>assert.deepEqual(solve(box.map(()=>box[0])).totals,[0,0,0]))
test('large tours skip exact',()=>assert.equal(solve(Array(15).fill(box[0])).totals.length,2))
test('invalid input',()=>{
  for(const s of ['1,1','0,0\n1,2\n3,','0,0\n1,2\n110,0'])assert.throws(()=>parseStops(s))
})
function brute(points,order,remaining){
  if(!remaining.length)return length(points,order)
  return Math.min(...remaining.map(i=>brute(points,[...order,i],remaining.filter(x=>x!==i))))
}
test('compare exact solver with exhaustive permutation search',()=>{
  for(let n=3;n<=8;n++){
    const p=Array.from({length:n},(_,i)=>({x:(i*17)%23,y:(i*i*13)%37}))
    const s=solve(p)
    assert.ok(Math.abs(brute(p,[0],Array.from(p.keys()).slice(1))-s.totals[2])<1e-7)
    for(const r of s.routes)assert.equal(new Set(r).size,n)
    for(let i=1;i<s.history.length;i++)assert.ok(length(p,s.history[i])<length(p,s.history[i-1]))
  }
})

test('reject invalid coordinates supplied directly', () => {
  assert.throws(() => solve([...box,{x:NaN,y:0}]), RangeError)
})

test('direct solvers reject invalid coordinates and routes', () => {
  assert.throws(() => exact([{x:0,y:0},{x:NaN,y:1}]), RangeError)
  assert.throws(() => solve(Array(3)), RangeError)
  for (const route of [[0,1,1,3],[1,0,2,3],[0,1,2,4],[0,1,2]])
    assert.throws(() => improve(box,route), /complete route/)
  assert.throws(() => parseStops(null), /coordinate text/)
})

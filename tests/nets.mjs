import assert from 'node:assert/strict'
import {netRecords} from '../nets.js'
import {bit,digits,related,row,col,box} from '../game.js'
import {candidates,nextStep,solve} from '../engine.js'
const cell=a=>Math.floor(a/10), num=a=>a%10
for(const [kind,records] of netRecords.entries()) for(const [raw,grid,masks,t,paths,ends,split] of records){
  const {count,solution}=solve(raw)
  assert.equal(count,1)
  const b=Array.from(raw,Number)
  let m=candidates(b)
  for(let step;(step=nextStep(b,m));){
    if(step.place) {
      b[step.place[0]]=step.place[1]
      m=candidates(b).map((x,i)=>x&m[i])
    }else for(const [i,d] of step.remove)m[i]&=~bit(d)
  }
  assert.deepEqual(m,masks)
  assert.equal(b.join(''),grid)
  const nodes=m.flatMap((v,i)=>digits.filter(d=>bit(d)&v).map(d=>10*i+d))
  const fits=(a,u)=>u<81 ? cell(a)===u :
    [row,col,box][Math.floor((u-81)/90)](cell(a))===Math.floor((u-81)%90/10) && (u-81)%10===num(a)
  const rem=(pool,a)=>pool.filter(x=>x===a||!(cell(x)===cell(a)||num(x)===num(a)&&related(cell(x),cell(a))))
  const options=(pool,u)=>pool.filter(a=>fits(a,u))
  function follow(roots,steps) {
    let pool=nodes
    for(const a of roots){assert(pool.includes(a));pool=rem(pool,a)}
    for(const [a,u] of steps){
      assert.deepEqual(options(pool,u),[a])
      pool=rem(pool,a)
    }
    return pool
  }
  assert(nodes.includes(t)&&solution[cell(t)]!==num(t))
  if(kind===0)assert.deepEqual(paths.map(p=>p[0][0]),options(nodes,cell(paths[0][0][0])))
  if(kind===1)assert(paths[0].some(([a,u])=>u>=0&&options(nodes,u).length>=3))
  if(kind===2){
    const [i,...setup]=split
    const opts=options(follow([t],setup),i)
    assert.equal(opts.length,2)
    assert.deepEqual(paths.map(p=>p.find(([a,u])=>u===-1&&a!==t)[0]),opts)
  }
  for(const [k,p] of paths.entries()){
    const roots=p.filter(([,u])=>u===-1).map(([a])=>a)
    if(kind && !roots.includes(t))roots.unshift(t)
    assert.equal(roots.length,kind===2?2:1)
    const pool=follow(roots,p.filter(([,u])=>u>=0))
    if(!kind)assert(!pool.includes(t))
    else assert(!options(pool,ends[k]).length)
  }
}
console.log('Forcing proofs and all nested branches verified')

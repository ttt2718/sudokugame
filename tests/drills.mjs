import assert from 'node:assert/strict'
import {fish} from '../fish.js'
import {chains} from '../chains.js'
import {als} from '../als.js'
import {nets} from '../nets.js'
import {solve,candidates,nextStep} from '../engine.js'
import {bit} from '../game.js'

const topics=[...fish,...chains,...als,...nets]
assert.equal(new Set(topics.map(t=>t.id)).size,18)
const boards=new Set()
for(const t of topics){
  assert.equal(t.puzzles.length,10)
  for(const p of t.puzzles){
    const {count,solution}=solve(p.grid)
    assert.equal(count,1)
    boards.add(p.grid)
    assert.equal(p.masks.length,81)
    const grid=Array.from(p.grid,Number), legal=candidates(grid)
    assert(!nextStep(grid,p.masks))
    p.masks.forEach((m,i)=>{
      assert.equal(m&~legal[i],0)
      if(!grid[i])assert(m&bit(solution[i]))
    })
    assert(p.lead && p.detail.length && p.detail.every(Boolean) && p.targets.length)
    if(p.frames)assert.equal(p.frames.length,p.detail.length)
    for(const [i,d] of [...p.targets,...p.marks,...(p.frames||[]).flat()])assert(p.masks[i]&bit(d))
    for(const [i,d] of p.targets)assert.notEqual(solution[i],d)
  }
}
assert.equal(boards.size,180)
console.log('180 different stalled positions verified across 18 techniques')

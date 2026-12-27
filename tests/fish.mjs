import assert from 'node:assert/strict'
import { solve, candidates, nextStep } from '../engine.js'
import { fish } from '../fish.js'

const row = i => Math.floor(i / 9)
const col = i => i % 9
const box = i => Math.floor(i / 27) * 3 + Math.floor(col(i) / 3)
const sees = (i,j) => i !== j && [row,col,box].some(axis=>axis(i)===axis(j))
const sorted = values => [...values].sort((a,b)=>a-b)
const indices = Array.from({length:81}, (_,i)=>i)
const used = new Set()
let eliminations = 0

function verify(id, p) {
  const {grid, masks, byColumn, marks, targets} = p
  assert.match(grid,/^[0-9]{81}$/)
  assert(!used.has(grid))
  used.add(grid)
  const {count, solution}=solve(grid)
  assert.equal(count,1)
  const board=Array.from(grid,Number)

  // Rebuild each candidate sheet solely from the 81-digit grid.
  // The basic techniques must reach a standstill before this exercise.
  const replay=candidates(board)
  for (let n=0; n<729; ++n) {
    const step=nextStep(board,replay)
    if(!step) break
    assert(!step.place && step.remove.length)
    for (const [i,d] of step.remove) {
      assert.notEqual(solution[i],d)
      replay[i]&=~(1<<(d-1))
    }
  }
  assert.equal(nextStep(board,replay),null)
  assert.deepEqual(masks,replay)
  assert(targets.length && p.lead && p.detail.length>=3)
  const digit=targets[0][1]
  const cand=indices.filter(i=>masks[i] & (1<<(digit-1)))
  assert.equal(new Set(marks.map(m=>m[0])).size,marks.length)
  for (const [i,d] of [...marks,...targets]) {
    assert.equal(d,digit)
    assert(cand.includes(i))
  }
  for(const [i,d] of targets) {
    assert.notEqual(solution[i],d)
    assert.equal(solve(board.with(i,d)).count,0)
    ++eliminations
  }

  // Reconstruct the entire base set and cover from the marks, checking
  // every candidate against the pattern, not just the solution.
  const base=byColumn ? col : row
  const cover=byColumn ? row : col
  const size=id==='jelly'||id==='fin4'?4:3
  const group=k=>marks.filter(m=>m[2]===k).map(m=>m[0])
  const body=group(1), fins=group(2), extra=group(3)
  const lines=new Set(body.map(base))
  const covers=new Set(body.concat(extra).map(cover))
  assert.equal(covers.size,size)
  assert.equal(lines.size,size-(id==='franken3'?1:0))
  assert.equal(!!extra.length,id==='franken3')
  assert.equal(!!fins.length,['fin3','fin4','sash3'].includes(id))
  const blocks=[]
  for(const line of lines) blocks.push(indices.filter(i=>base(i)===line))
  if(extra.length) {
    const square=indices.filter(i=>box(i)===box(extra[0]))
    assert(square.every(i=>!lines.has(base(i))))
    assert.deepEqual(sorted(extra),square.filter(i=>cand.includes(i)))
    blocks.push(square)
  }
  if(fins.length) {
    assert.equal(new Set(fins.map(box)).size,1)
    assert.equal(new Set(fins.map(base)).size,1)
    assert(fins.every(i=>!covers.has(cover(i))))
    assert.equal(body.some(i=>box(i)===box(fins[0])), id!=='sash3')
  }
  const allowed=blocks.map(block=>block.filter(i=>cand.includes(i)))
  assert.deepEqual(sorted(allowed.flat()),sorted(body.concat(fins,extra)))
  const core=allowed.map(set=>set.filter(i=>!fins.includes(i)))
  assert.equal(core.filter(s=>s.length===1).length,id==='sash3'?1:0)
  if(id==='sash3') {
    assert.equal(core.find(s=>s.some(i=>base(i)===base(fins[0]))).length,1)
  } else {
    // Every proper subset needs more cover lines than its number of bases.
    // This excludes any embedded lower-order fish in the body.
    for(let mask=1;mask<(1<<size)-1;mask++) {
      const part=core.filter((s,i)=>mask&(1<<i))
      assert(new Set(part.flat().map(cover)).size>part.length)
    }
  }
  const possible=cand.filter(i=>covers.has(cover(i)) && !blocks.some(s=>s.includes(i)) && fins.every(f=>sees(i,f)))
  assert.deepEqual(sorted(targets.map(t=>t[0])),possible)

  // Enumerate assignments of this one digit to the bases, independently
  // of the grid solution. Both fin cases must be locally possible.
  const branches=new Set()
  function place(chosen) {
    if(chosen.length===size) {
      branches.add(chosen.some(i=>fins.includes(i)))
      assert(possible.every(i=>chosen.some(j=>sees(i,j))))
      return
    }
    for(const i of allowed[chosen.length]) {
      if(chosen.every(j=>!sees(i,j))) place([...chosen,i])
    }
  }
  place([])
  assert(branches.has(false))
  assert.equal(branches.has(true),!!fins.length)
}

for (const {id,puzzles} of fish) {
  assert.equal(puzzles.length,10)
  for(const p of puzzles) verify(id,p)
}
assert.equal(used.size,50)
console.log('Fish proofs validated:',used.size,'distinct stalled positions,',eliminations,'eliminations.')

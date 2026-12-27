import assert from 'node:assert/strict'
import { candidates, nextStep, solve } from '../engine.js'
import { chains } from '../chains.js'
const units=i=>[Math.floor(i/9),9+i%9,18+Math.floor(i/27)*3+Math.floor(i%9/3)]
const peer=(i,j)=>i!==j && units(i).some(k=>units(j).includes(k))
const cell=v=>Math.floor(v/10)
const digit=v=>v%10
const sees=(v,w)=>v!==w && (cell(v)===cell(w) || digit(v)===digit(w)&&peer(cell(v),cell(w)))
const code=([i,d])=>i*10+d
const digits=[1,2,3,4,5,6,7,8,9]
const set=values=>new Set(values)
const starts=set([]), boards=set([])
// Verify progress from the raw givens and every logical link, including
// branching group edges. No assumptions are made from the final solution.
for(const {id,puzzles} of chains){
  assert.equal(puzzles.length,10)
  for(const {origin,grid,masks,marks,links,targets} of puzzles){
    assert(!starts.has(origin)&&!boards.has(grid));starts.add(origin);boards.add(grid)
    const {solution,count}=solve(origin)
    assert.equal(count,1)
    const brd=Array.from(origin,Number)
    let m=candidates(brd)
    while(true){
      const step=nextStep(brd,m)
      if(!step)break
      if(step.place){
        const [i,d]=step.place
        assert.equal(solution[i],d)
        brd[i]=d
        m=candidates(brd).map((v,j)=>v&m[j])
      }else for(const [i,d] of step.remove){
        assert.notEqual(solution[i],d)
        m[i]&=~(1<<(d-1))
      }
    }
    assert.equal(brd.join(''),grid);assert.deepEqual(m,masks)
    const all=m.flatMap((v,i)=>digits.filter(d=>v&(1<<(d-1))).map(d=>i*10+d))
    // Each adjacent group of equal line styles represents one pair of nodes.
    const path=[]
    for(let k=0;k<links.length;){
      const strong=links[k][4]
      assert.equal(strong,!path.length||path.length%2?1:0)
      const left=new Set(),right=new Set()
      let pairs=0
      while(k<links.length && links[k][4]===strong){
        const [i,d,j,e]=links[k++]
        left.add(10*i+d);right.add(10*j+e);pairs++
      }
      assert.equal(pairs,left.size*right.size)
      if(path.length)assert.deepEqual(left,path.at(-1))
      else path.push(left)
      path.push(right)
      for(const x of left)for(const y of right)assert(sees(x,y))
      if(strong){
        const joint=[...left,...right]
        const sameCell=joint.every(v=>cell(v)===cell(joint[0]))
        if(sameCell){
          assert.deepEqual(set(joint),set(all.filter(v=>cell(v)===cell(joint[0]))))
        }else{
          const d=digit(joint[0])
          assert(joint.every(v=>digit(v)===d))
          assert(units(cell(joint[0])).some(u=>{
            const inUnit=all.filter(v=>digit(v)===d&&units(cell(v)).includes(u))
            return inUnit.length===joint.length&&joint.every(v=>inUnit.includes(v))
          }))
        }
      }
    }
    assert(!(path.length%2))
    const vs=path.flatMap(n=>[...n])
    assert.deepEqual(set(vs),set(marks.map(code)))
    assert(vs.every(v=>all.includes(v)))
    assert.equal(vs.length-set(vs).size,id==='dnl'?1:0)
    const a=vs[0],b=vs.at(-1)
    assert.equal(path[0].size,1)
    assert.equal(path.at(-1).size,1)
    assert.equal(path.filter(n=>n.size>1).length,id==='gaic'?1:0)
    const expected=id==='dnl'?all.filter(t=>cell(t)===cell(a)&&t!==a):
      all.filter(t=>sees(t,a)&&sees(t,b))
    assert.deepEqual(set(targets.map(code)),set(expected))
    assert(expected.length>0)
    for(const n of expected)assert(!vs.includes(n)&&solution[cell(n)]!==digit(n))
    if(id==='dnl'){
      assert.equal(a,b)
      assert.equal(solution[cell(a)],digit(a))
    }else if(id==='aic2'){
      assert.notEqual(digit(a),digit(b))
      assert(peer(cell(a),cell(b)))
    }else{
      assert.equal(digit(a),digit(b))
      assert(!peer(cell(a),cell(b)))
    }
    if(id==='xchain')assert(set(vs.map(digit)).size===1 && path.length>=6)
    if(id==='xychain'){
      assert(path.length>=8)
      assert(vs.every((v,i)=>i%2===1||cell(v)===cell(vs[i+1])))
    }
    if(id==='aic1'||id==='aic2'){
      assert(set(vs.map(digit)).size>=3)
      assert(vs.some((v,i)=>i%2===0&&cell(v)!==cell(vs[i+1])))
    }
  }
}
console.log('Verified',boards.size,'chain positions, original deductions, alternating links and targets')

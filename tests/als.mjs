import assert from 'node:assert/strict'
import {candidates, solve, nextStep} from '../engine.js'
import {als} from '../als.js'

// The original givens and the proof witnesses. X,Z for ALS-XZ, X,Y,Z for a
// wing, row/column and box for Sue de Coq, stem choices and Z for a blossom.
const originals={
  sdc:[
    ["600001500070000002403060000000047000002000010000900000940000025000308670000020100",[13,22]],
    ["000709000700036900390005000003040000910052074004000261000800010020000090800000002",[8,26]],
    ["500000003492007000070006000060003100000010470000800305001000890003090000000002000",[3,22]],
    ["006080000300010509090040070000800904040070062000000000600007010700200000025001300",[6,25]],
    ["600000405050200308803007000000540003078000090000092000700000100010620040006000000",[1,18]],
    ["000060010870005009004000007500300008000000050041700320459000100700000000003029000",[14,22]],
    ["002030000000004500780000900000700050000000201035100008000000004300001000910240007",[0,20]],
    ["080005001069000800000000057010300745000000002000014000700503006006008000000070300",[15,20]],
    ["000000050000850160406003002003000005910002008000001400100790083705000000030000000",[14,19]],
    ["500740000000000060003050700030400000009003800005028004406010080002000090090600400",[14,25]]
  ],
  blossom:[
    ["000800000008106000002005080070039020840000000001000030000050014064008003010000007",[2,6,9,7]],
    ["000400005130007000900020600700840000059600000000000200006300000470210360000000070",[3,6,8,1]],
    ["000083090030009400004060200000705000021000507080004010003000120760090000000000700",[4,6,8,5]],
    ["060043700400205009000000000001300000000801420906000000000010030107064000050000000",[1,6,9,4]],
    ["800300940701006000004090600600000090000002700000000425000010000567030000000024030",[4,5,8,3]],
    ["500200004026070300000006000073000000400060000082004563001002000004500000000000291",[3,7,8,9]],
    ["000000005000003169602000070300000052000501600000700800003096700080050030407000000",[2,4,9,8]],
    ["000070000000103400901000000003080000054007030706009800000054700000090052000002680",[3,4,5,6]],
    ["006800000080040000450000360000600901001503000000007080000205000600070040730000200",[1,5,7,2]],
    ["020340000030050004010000057000035420050000010400080900000003500800004000000690002",[1,8,9,6]]
  ],
  alsxy:[
    ["910008000004000000000000304050001002800302000009800070700200800000046009006000041",[7,1,6]],
    ["027503001000000060001000305000905000340060020106000009000307900005200000200000080",[7,9,8]],
    ["008000090400000070003016000010004500000000630004508010100002067065090003000080000",[1,4,2]],
    ["007000009480007000000000000900000015005040020040080000000103070270004300009020006",[8,5,1]],
    ["904000000000200061000701050000600207003800000000074000800000000025400600300090075",[6,1,3]],
    ["070004306010900080400800000960000073000000000700008290000006030004080100005309400",[5,6,9]],
    ["070000412000400000000067000620000900000080201050001070000170000900038000008009507",[9,2,4]],
    ["080050001720000508000000000030010049104000000000800702906405000040080090000009000",[6,4,7]],
    ["001030000000900300040008012003000020079085006080000000500002040000007608000400009",[9,1,5]],
    ["100006000000790000080020040900002060006000038840900001030800209070000000000000370",[3,7,2]]
  ],
  alsxz:[
    ["000600009930470020070002040040000001005030090020800007080007000003100400000000612",[3,6]],
    ["080001204002000010670000000703500000900400000000000860300900050000008043000004102",[2,5]],
    ["030000001006090800027000000405100609600008000010000050008040020500200064000016000",[7,3]],
    ["198040050040805710005000400800400001000030000009006000200900003010000020300200045",[3,7]],
    ["000300000610000000000009070305070000160200080002040005000000052000063004503004100",[1,4]],
    ["900300000070000045050000001009000030000020500060504070090000200308071000007006000",[4,8]],
    ["050006000000000004702380000007000090001009607900200310000400050270010000080530000",[4,9]],
    ["900280067008000309040950000400060200000405600005000000000000001500020904790800000",[7,2]],
    ["000000830000004190904050000300000920005900000000603080009280007672000000500000000",[5,1]],
    ["400090020000002700000060080352000800070600045000000003190030000030050070000001006",[1,9]]
  ]
}
const cells=Array.from({length:81},(_,i)=>i)
const houses=i=>[Math.floor(i/9),i%9+9,18+3*Math.floor(i/27)+Math.floor(i%9/3)]
const contains=(i,u)=>houses(i).includes(u)
const sees=(i,j)=>i!==j && houses(i).some(u=>contains(j,u))
const digits=mask=>[1,2,3,4,5,6,7,8,9].filter(d=>mask&(1<<(d-1)))
const unique=a=>[...new Set(a)]
const seen=new Set()

function replay(source,p) {
  const {solution,count}=solve(source)
  assert.equal(count,1)
  const board=Array.from(source,Number)
  let m=candidates(board), step
  while((step=nextStep(board,m))){
    if(step.place){
      const [i,d]=step.place
      assert.equal(d,solution[i])
      board[i]=d
      m=candidates(board).map((x,i)=>x&m[i])
    }else for(const [i,d] of step.remove){
      assert.notEqual(d,solution[i])
      m[i]&=~(1<<(d-1))
    }
  }
  assert.equal(board.join(''),p.grid)
  assert.deepEqual(m,p.masks)
  assert.equal(solve(p.grid).count,1)
  for(const [i,d] of p.targets){
    assert.ok(digits(m[i]).includes(d))
    assert.notEqual(d,solution[i])
  }
}

function verify(id,p,keys){
  const n=id==='alsxz'?2:id==='blossom'?4:3
  const g=Array.from({length:n},(_,k)=>unique(p.marks.filter(t=>t[2]===k+1).map(t=>t[0])))
  const used=g.flat()
  const m=p.masks
  assert.equal(unique(used).length,used.length)
  assert.deepEqual(p.marks,g.flatMap((set,k)=>set.flatMap(i=>digits(m[i]).map(d=>[i,d,k+1]))))
  const colors=g.map(s=>s.reduce((a,i)=>a|m[i],0))
  for(let k=0;k<(id==='sdc'?2:Math.min(n,3));k++){
    assert.ok(g[k].length>=2)
    assert.ok(houses(g[k][0]).some(u=>g[k].every(i=>contains(i,u))))
    assert.equal(digits(colors[k]).length,g[k].length+1)
  }
  const has=(i,d)=>digits(m[i]).includes(d)
  const spots=(k,d)=>g[k].filter(i=>has(i,d))
  const requireCross=(a,b,d)=>{
    const left=spots(a,d), right=spots(b,d)
    assert.ok(left.length&&right.length)
    assert.ok(left.every(i=>right.every(j=>sees(i,j))))
  }
  assert.equal(unique(keys).length,keys.length)
  let targets=[]
  if(id==='sdc'){
    const [line,box]=keys
    assert.ok(line<18&&box>=18&&box<27)
    assert.deepEqual(g[2],cells.filter(i=>m[i]&&contains(i,line)&&contains(i,box)))
    assert.equal(g[2].length,2)
    assert.equal(digits(colors[2]).length,4)
    assert.equal(colors[0]&colors[1],0)
    for(const k of [0,1]){
      assert.ok(g[k].every(i=>contains(i,keys[k])))
      assert.equal(digits(colors[k]&colors[2]).length,2)
      const side=cells.filter(i=>contains(i,keys[k])&&!used.includes(i))
        .flatMap(i=>digits(m[i]&colors[k]).map(d=>[i,d]))
      assert.ok(side.length)
      targets.push(...side)
    }
  }else{
    const z=keys.at(-1)
    if(id==='alsxz')requireCross(0,1,keys[0])
    else if(id==='alsxy'){
      requireCross(0,1,keys[0])
      requireCross(1,2,keys[1])
      assert.equal(spots(1,z).length,0)
    }else{
      assert.equal(id,'blossom')
      assert.equal(g[3].length,1)
      assert.deepEqual(digits(colors[3]),keys.slice(0,3))
      for(let k=0;k<3;k++)requireCross(k,3,keys[k])
    }
    const endpoints=id==='alsxz'?[0,1]:id==='alsxy'?[0,2]:[0,1,2]
    assert.ok(endpoints.every(k=>spots(k,z).length>0))
    const allZ=endpoints.flatMap(k=>spots(k,z))
    targets=cells.filter(i=>!used.includes(i)&&has(i,z)&&allZ.every(j=>sees(i,j))).map(i=>[i,z])
  }
  assert.ok(targets.length)
  assert.deepEqual(p.targets,targets)
}

for(const {id,puzzles} of als){
  assert.equal(puzzles.length,10)
  puzzles.forEach((p,k)=>{
    assert.ok(!seen.has(p.grid))
    seen.add(p.grid)
    const [source,keys]=originals[id][k]
    replay(source,p)
    verify(id,p,keys)
  })
}
assert.equal(seen.size,40)
console.log('Verified all 40 ALS positions, solving paths, groups, restricted links and targets.')

// Rule out a shortcut for the exact targets using ordinary bivalue and
// bilocation strong links with all cell and unit weak links.
function checkSimpleChains({masks,targets}){
  const edges = new Map()
  const family = nodes=>{
    for(const x of nodes){
      edges.set(x,(edges.get(x)||[]).concat(nodes.filter(y=>x!==y).map(y=>-y)))
      if(nodes.length===2) edges.set(-x,(edges.get(-x)||[]).concat(nodes.filter(y=>x!==y)))
    }
  }
  const nodes=cells.map(i=>digits(masks[i]).map(d=>10*i+d))
  for(const choices of nodes)family(choices)
  for(let u=0;u<27;u++){
    const unit=cells.filter(i=>contains(i,u)).flatMap(i=>nodes[i])
    for(let d=1;d<=9;d++)family(unit.filter(n=>n%10===d))
  }
  for(const [i,d] of targets){
    const todo=[10*i+d], visited=new Set()
    while(todo.length){
      const node=todo.pop()
      if(visited.has(node))continue
      assert.ok(!visited.has(-node))
      visited.add(node)
      todo.push(...(edges.get(node)||[]))
    }
  }
}
for(const {puzzles} of als) puzzles.forEach(checkSimpleChains)

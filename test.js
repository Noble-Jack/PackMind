const P=require('./engine'),assert=require('node:assert/strict')
const sample=[6,5,6,13,11]
for(const f of ['mass','collision','bounds','list']){
 const {rows,base}=P.run(sample,f)
 assert.equal(base.cost,316)
 assert.equal(rows[0].cost,228)
 assert(rows.at(-1).bad.includes(f))
 assert.equal(rows.at(-1).share,0)
}
let seed=12013,n=0,baseline=0,best=0,previous=0,strong=0,better=0,wins=0
for(let j=0;j<100;j++){
 const c=Array.from({length:5},()=>1+(seed=seed*16807%2147483647)%15)
 const {items,rows,base}=P.run(c)
 for(const r of [base,...rows.slice(0,4)])assert.deepEqual(P.check(items,r.boxes).bad,[])
 const top=Math.min(rows[0].cost,base.cost)
 const alt=Math.min(base.cost,...rows.filter(r=>['FirstFit','BestFit'].includes(r.name)).map(r=>r.cost))
 previous+=Math.min(base.cost,...rows.filter(r=>!r.bad.length&&r.name!=='NeuralPack').map(r=>r.cost))
 baseline+=base.cost;best+=top;strong+=alt
 if(top<alt)wins++
 if(top<base.cost)better++
 assert(Math.abs(rows.reduce((s,r)=>s+r.share,0)-Number(top<base.cost))<1e-8)
 n++
}
assert(P.run([4,3,3,2,2]).rows.every(r=>r.share===0))
console.log({n,baseline,best,strong,better,wins,previous})

const M=require('./market')
for(let i=0;i<24;i++){
 const cfg={...M.defaults,multi:true,solo:i%2===1,pad:i%3===1,fragile:i%4===0,fixed:i%5===0,cap:3+i,rate:i+1,divisor:1000+i*650}
 const r=P.run(sample,['collision','list','bounds','mass'][i%4],2,cfg)
 assert.equal(r.rows.at(-1).name,'Probe')
 assert(r.rows.at(-1).bad.length>0)
 assert.equal(r.rows.at(-1).share,0)
 assert(r.groups[0].names.length>=3)
 for(const v of [r.base,...r.rows.slice(0,-1)]){
  assert.deepEqual(v.bad,[])
  assert.equal(M.grid(r.items,v.boxes,cfg),v.cost)
 }
 const normal=P.run(sample,'collision',0,cfg)
 assert.equal(normal.groups[0].share,r.groups[0].share)
}
console.log('24 mixed packaging, voxel and copy checks passed')

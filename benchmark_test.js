'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
const b=require('./benchmark'),cases=require('./cases')
assert.equal(cases.length,12)
assert.equal(cases.reduce((n,c)=>n+b.manifest(c).length,0),578)
const data=cases.map(t=>({task:t,results:b.names.map((_,i)=>b.run(t,i))}))
const report=b.report(data),summary=report.summary
assert.deepEqual(summary.map(s=>[s.pass,s.supported]),[[9,0],[12,0],[12,0],[7,7]])
assert.equal(b.audit(cases[0],[]).fill,null)
// Two adjacent cartons can jointly provide complete support.
const stack={specs:[[0,2,2,2,1,1],[1,1,4,2,1,1]],size:[5,2,2],max_bins:1,target:[],apart:[],together:[],below:[]}
const layout=b.manifest(stack).map((p,i)=>({...p,x:i===1?2:0,y:0,z:p.k}))
assert.deepEqual(b.audit(stack,[layout]).unsupported,[])
layout[1].x++
assert.deepEqual(b.audit(stack,[layout]).unsupported,['1-0'])
for(const {task,results} of data){
 assert(results.some(r=>!r.errors.length))
 for(const r of results){
   const report=b.audit(task,r.boxes)
   assert.deepEqual(r.errors,report.errors)
   assert.deepEqual(r.unsupported,report.unsupported)
   if(!r.errors.length){
     assert.equal(r.offset.length,task.target.length?r.boxes.length:0)
     assert(r.fill<=1)
   }
 }
}
const grouped=data[0].results[1].boxes
function fails(t,boxes,rule){assert(b.audit(t,boxes).errors.includes(rule),rule)}
const task=cases[0]
const changed=structuredClone(grouped)
changed[0].pop()
fails(task,changed,'manifest')
changed[0][0].x=-1
fails(task,changed,'bounds')
changed[0][0].h++
fails(task,changed,'rotation')
const bad=structuredClone(grouped)
for(const p of bad[0])p.x=p.y=p.z=0
fails(task,bad,'collision')
fails({...task,cap:1},grouped,'weight')
fails({...task,apart:[[0,1]]},grouped,'incompatible')
fails({...task,below:[[0,1],[1,0]]},grouped,'position')
const split=structuredClone(grouped)
split.push([split[0].pop()])
fails({...task,together:[[split[1][0].k,split[0][0].k]]},split,'affinity')
fails(task,split,'bins')
console.table(summary)
if(process.argv.includes('--export'))fs.writeFileSync('Benchmark-results.json',JSON.stringify(report))

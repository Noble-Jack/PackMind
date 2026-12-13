'use strict'
const P=require('./engine'),M=require('./market'),fs=require('node:fs')
let seed=4713
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function sample(){
 const counts=Array.from({length:5},()=>1+Math.floor(20*random()))
 const items=P.order(counts)
 const costs=M.patterns.map(p=>P.check(items,P.neural(items,p,M.defaults)).cost)
 const avg=costs.reduce((a,b)=>a+b)/costs.length
 return {x:counts.map(n=>n/10-1),costs,y:costs.map(v=>(v-avg)/72)}
}
const arr=n=>Array.from({length:n},()=>random()*.5-.25)
const m={w:Array.from({length:12},()=>arr(5)),b:arr(12),v:Array.from({length:8},()=>arr(12)),c:arr(8)}
const data=Array.from({length:1800},sample),holdout=Array.from({length:300},sample)
const seen=new Set(data.map(r=>r.x.join()));console.log('overlap',holdout.filter(r=>seen.has(r.x.join())).length);for(let e=0;e<65;e++)for(const {x,y} of data){
 const f=M.forward(x,m),alpha=.017/(1+e*.06)
 const delta=f.y.map((v,j)=>v-y[j])
 f.a.forEach((a,j)=>{
   const d=alpha*(1-a*a)*delta.reduce((s,v,k)=>s+v*m.v[k][j],0)
   m.b[j]-=d
   for(let i=0;i<5;i++)m.w[j][i]-=d*x[i]
 })
 delta.forEach((d,k)=>{
   m.c[k]-=alpha*d
   for(let j=0;j<12;j++)m.v[k][j]-=alpha*d*f.a[j]
 })
}
const baseline=M.patterns.indexOf(P.volumeOrder(P.order([1,1,1,1,1])).map(i=>i.id[0]).join(''))
if(baseline<0||holdout.some(r=>seen.has(r.x.join())))throw Error('Invalid benchmark split or reference')
let neural=0,reference=0,wins=0
for(const {x,costs} of holdout){
 const {y}=M.forward(x,m),v=costs[y.indexOf(Math.min(...y))]
 neural+=v
 reference+=costs[baseline]
 if(v<costs[baseline])wins++
}
m.report={neural,reference,wins,train:data.length,test:holdout.length}
console.log(m.report)
fs.writeFileSync(__dirname+'/model.js','const NeuralModel='+JSON.stringify(m)+'\nif(typeof module!=="undefined")module.exports=NeuralModel\n')



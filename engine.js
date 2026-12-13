'use strict'
const Pack=(()=>{
 const M=typeof module==='undefined'?Market:require('./market')
 const model=typeof module==='undefined'?NeuralModel:require('./model')
 const kinds=[[30,20,10,1100],[40,15,10,1600],[20,15,10,600],[20,20,20,2100],[30,10,10,450]]
 const volume=a=>a[0]*a[1]*a[2]
 function order(counts,c=M.defaults){
   return counts.flatMap((n,k)=>Array.from({length:n},(_,j)=>({id:'ABCDE'[k]+(j+1),k,size:kinds[k].slice(0,3).map(v=>v+(c.pad?5:0)),g:kinds[k][3]})))
 }
 const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.d&&b.y<a.y+a.d
 function check(items,boxes,c=M.defaults){
   const rest=new Map(items.map(i=>[i.id,i])),bad=new Set()
   let cost=0,capacity=0
   for(const box of boxes){
     const type=box[0]?.type||'L'
     if(!Object.hasOwn(M.sizes,type)||(!c.multi&&type!=='L')){bad.add('shape');continue}
     const [L,W,H,limit]=M.sizes[type]
     capacity+=L*W*H
     let mass=0
     if(!box.length)bad.add('empty')
     for(const p of box){
       const i=rest.get(p.id)
       if(!i){bad.add('list');continue}
       rest.delete(p.id)
       mass+=i.g
       if(p.k!==i.k||(p.type||'L')!==type||p.x%5||p.y%5||p.z%5)bad.add('shape')
       if(c.fixed&&i.k===1&&p.w!==i.size[0])bad.add('shape')
       if(c.solo&&i.k===3&&box.length!==1)bad.add('solo')
       if(![p.x,p.y,p.z,p.w,p.d,p.h].every(Number.isSafeInteger)||p.z<0||p.x<0||p.y<0||p.x+p.w>L||p.y+p.d>W||p.z+p.h>H)bad.add('bounds')
       if(p.h!==i.size[2]||![i.size.slice(0,2).join(),[i.size[1],i.size[0]].join()].includes([p.w,p.d].join()))bad.add('shape')
       let support=0
       for(const q of box)if(q!==p&&overlap(p,q)){
         if(p.z<q.z+q.h&&q.z<p.z+p.h)bad.add('collision')
         if(p.z===q.z+q.h&&q.k===4&&c.fragile)bad.add('fragile')
         if(p.z===q.z+q.h)support+=(Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x))*(Math.min(p.y+p.d,q.y+q.d)-Math.max(p.y,q.y))
       }
       if(p.z&&support!==p.w*p.d)bad.add('support')
     }
     if(mass>Math.min(limit,c.cap*1000))bad.add('mass')
     cost+=M.quote(type,mass,c)
   }
   if(rest.size)bad.add('list')
   return {bad:[...bad],cost,fill:items.reduce((s,i)=>s+volume(i.size),0)/Math.max(1,capacity)}
 }
 // Guillotine partitions: each elevated free space rests on a single parcel.
 function solve(seq,mode,c=M.defaults,type='L'){
   const [L,W,H,max]=M.sizes[type],limit=Math.min(max,c.cap*1000)
   const bins=[]
   for(const i of seq){
     let best
     for(const b of bins){
       if(b.g+i.g>limit||c.solo&&(i.k===3||b.out[0].k===3))continue
       for(const s of b.free)for(const turn of mode&&!(c.fixed&&i.k===1)?[false,true]:[false]){
         const [a,c,h]=i.size,w=turn?c:a,d=turn?a:c
         if(w>s.w||d>s.d||h>s.h)continue
         const rank=mode===2?s.w*s.d*s.h:0
         if(!best||rank<best.rank)best={b,s,w,d,h,rank}
       }
     }
     if(!best){
       if(i.size[0]>L||i.size[1]>W||i.size[2]>H||i.g>limit)return null
       const b={g:0,out:[],free:[]}
       bins.push(b)
       const [w,d,h]=i.size
       best={b,s:{x:0,y:0,z:0,w:L,d:W,h:H},w,d,h}
     }
     const {b,s,w,d,h}=best,{x,y,z}=s
     b.g+=i.g
     b.out.push({x,y,z,w,d,h,id:i.id,k:i.k,g:i.g})
     b.free=b.free.filter(v=>v!==s)
     b.free.push(...[{...s,x:x+w,w:s.w-w},{...s,w,y:y+d,d:s.d-d},{x,y,z:z+h,w,d,h:c.fragile&&i.k===4?0:s.h-h}].filter(t=>t.w*t.d*t.h))
   }
   return bins.map(b=>{
     const carton=c.multi?M.fit(b.out,c):'L'
     for(const p of b.out){p.type=carton;delete p.g}
     return b.out
   })
 }
 // Identity comes from the manifest. Only permutations of cartons, equivalent
 // serial numbers and ordering within a carton are immaterial.
 function signature(items,boxes){
   const sku=new Map(items.map(i=>[i.id,i.k]))
   return JSON.stringify(boxes.map(box=>JSON.stringify(box.map(p=>
     JSON.stringify([p.type||'L',sku.get(p.id),p.x,p.y,p.z,p.w,p.d,p.h])
   ).sort())).sort())
 }
 function settle(base,items,rows,c=M.defaults){
   const unique=new Map()
   let total=0,raw=0
   for(const r of rows){
     Object.assign(r,check(items,r.boxes,c),{group:null,share:0,score:0})
     const audit=M.grid(items,r.boxes,c)
     r.review={pairwise:r.bad.length?null:r.cost,grid:audit}
     if(r.review.pairwise!==audit)r.bad.push('review')
     r.gain=r.bad.length?0:Math.max(0,base.cost-r.cost)
     if(r.bad.length)continue
     const key=signature(items,r.boxes)
     if(!unique.has(key)){
       unique.set(key,{id:'G'+(unique.size+1),names:[],score:r.gain**2,gain:r.gain})
       total+=r.gain**2
     }
     const g=unique.get(key)
     g.names.push(r.name)
     raw+=g.score
     r.group=g.id
   }
   const groups=[...unique.values()]
   for(const g of groups){
     g.share=total?g.score/total:0
     g.unmerged=raw?g.score*g.names.length/raw:0
     for(const r of rows.filter(v=>v.group===g.id)){
       r.score=g.score/g.names.length
       r.share=g.share/g.names.length
     }
   }
   return {groups,total}
 }
 function volumeOrder(items){return items.slice().sort((a,b)=>volume(b.size)-volume(a.size))}
 function neural(items,pattern,c){
   const seq=items.slice().sort((a,b)=>pattern.indexOf(a.id[0])-pattern.indexOf(b.id[0]))
   return solve(seq,2,c)
 }
 function* steps(counts,fault='collision',copies=0,c=M.defaults){
   const items=order(counts,c),sorted=volumeOrder(items)
   const evaluate=(name,boxes)=>({name,boxes,...check(items,boxes,c)})
   const base=evaluate('Baseline',solve(items,0,c))
   yield {name:base.name,cost:base.cost}
   const rows=[]
   for(const [i,name] of ['FirstFit','BestFit'].entries()){
     const r=evaluate(name,solve(sorted,i+1,c))
     rows.push(r)
     yield {name,cost:r.cost}
   }
   let seed=99
   function rand(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
   let seq=sorted,champ=rows[1]
   for(let t=0;t<160;t++){
     const next=seq.slice()
     for(let j=0;j<=t%7;j++){let a=rand(next.length),b=rand(next.length);[next[a],next[b]]=[next[b],next[a]]}
     const r=evaluate('EvoPack',solve(next,2,c,c.multi&&t%3===1?'XL':'L'))
     const improved=!r.bad.length&&r.cost<champ.cost
     if(!r.bad.length&&r.cost<=champ.cost){seq=next;champ=r}
     if(improved||t===0||t%40===39)yield {name:'EvoPack',cost:champ.cost,iteration:t+1}
   }
   rows.push({...champ,name:'EvoPack'})
   const pattern=M.priority(counts,model)
   const ai=evaluate('NeuralPack',neural(items,pattern,c))
   rows.push(ai)
   yield {name:ai.name,cost:ai.cost,pattern}
   const fake=structuredClone(base.boxes),box=fake.find(b=>b.length>1)||fake[0]
   if(fault==='collision'){
     if(!box[1])box.push(fake.pop()[0])
     Object.assign(box[1],{x:5*Math.floor(box[0].w/10),y:0,z:0,type:box[0].type})
   }
   if(fault==='list')box.pop()
   if(fault==='bounds')box[0].x=80
   if(fault==='mass'){while(fake.length>1)fake[0].push(...fake.pop());for(const p of fake[0])p.type='L'}
   rows.push(evaluate('Probe',fake))
   yield {name:'Probe',bad:rows.at(-1).bad}
   rows.sort((a,b)=>!!a.bad.length-!!b.bad.length||a.cost-b.cost)
   for(let i=1;i<=copies;i++){
     const boxes=structuredClone(rows[0].boxes).reverse()
     // Reassign same-SKU serials without changing the order of placements.
     for(const k of kinds.keys()){
       const ps=boxes.flat().filter(p=>p.k===k),ids=ps.map(p=>p.id)
       ps.forEach((p,j)=>p.id=ids[(j+i)%ids.length])
     }
     const r=evaluate('Echo '+i,boxes)
     rows.splice(rows.length-1,0,r)
     yield {name:r.name,cost:r.cost}
   }
   rows.sort((a,b)=>!!a.bad.length-!!b.bad.length||a.cost-b.cost)
   yield {name:'Validator'}
   return {base,rows,items,config:{...c},pattern,rule:'square',...settle(base,items,rows,c)}
 }
 function run(...args){
   const gen=steps(...args),events=[]
   while(true){
     const start=performance.now(),{value,done}=gen.next(),ms=performance.now()-start
     if(done)return {...value,events:[...events,{name:'Rewards',ms}]}
     events.push({...value,ms})
   }
 }
 return {run,steps,check,order,kinds,signature,settle,neural,volumeOrder}
})()
if(typeof module!=='undefined')module.exports=Pack

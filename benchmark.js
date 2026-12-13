'use strict'
// Operate in the original dataset units, without rescaling to the demo grid.
const Benchmark=(()=>{
 const names=['InputFit','VolumeFit','SpaceFit','SupportFit']
 const sum=(a,f)=>a.reduce((v,p)=>v+f(p),0)
 const volume=p=>p.w*p.d*p.h
 function manifest(t){
   return t.specs.flatMap(([k,n,w,d,h,g])=>Array.from({length:n},(_,i)=>({id:k+'-'+i,k,w,d,h,g})))
 }
 function solve(t,method,variant=0){
   const low=new Set(t.below.map(pair=>pair[1]))
   const tied=new Set(t.together.flat())
   const reserved=new Set()
   for(const [a,b] of t.apart){
     if(tied.has(a))reserved.add(b)
     if(tied.has(b))reserved.add(a)
   }
   const order=manifest(t)
   if(method===3)order.sort((a,b)=>variant%2?b.w*b.d-a.w*a.d:volume(b)-volume(a))
   else if(method)order.sort((a,b)=>volume(b)-volume(a))
   order.sort((a,b)=>Number(low.has(b.k))-Number(low.has(a.k))||Number(tied.has(b.k))-Number(tied.has(a.k)))
   const bins=[]
   for(const item of order){
     const {k,id,g,w:A,d:B,h:C}=item
     const turns=[[A,B,C],[A,C,B],[B,A,C],[B,C,A],[C,A,B],[C,B,A]]
     let best,bin
     const maxIndex=bins.length+1;for(let i=0;i<=maxIndex;i++){
       if(!bins[i])bins.push({slots:[[0,0,0,...t.size]],box:[],mass:0,top:0})
       bin=bins[i]
       if((t.cap&&bin.mass+g>t.cap)||(!i&&reserved.has(k))||(i&&tied.has(k)))continue
       if(t.apart.some(([a,b])=>bin.box.some(q=>(a===k&&b===q.k)||(b===k&&a===q.k))))continue
       for(const [x,y,z0,X,Y,Z] of bin.slots){
         const z=low.has(k)?z0:Math.max(z0,bin.top)
         for(const [w,d,h] of method?turns:[turns[0]]){
           if(x+w>X||y+d>Y||z+h>Z)continue
           if(method===3&&z&&!bin.box.some(q=>q.z+q.h===z&&q.x<=x&&q.y<=y&&q.x+q.w>=x+w&&q.y+q.d>=y+d))continue
           const rank=method===1?[z+h,y,x]:method===2?[z,x,y,h]:method===3?[[z?0:1,w*d,z,y,x],[z?0:1,-w*d,z,y,x],[z,y,x,h],[z+h,y,x],[z?0:1,z,y,x,h]][Math.floor(variant/2)]:[z,y,x,h]
           const diff=best?rank.findIndex((v,j)=>v!==best.rank[j]):-1
           if(!best||(diff>=0&&rank[diff]<best.rank[diff]))best={rank,p:{x,y,z,w,d,h,k,id}}
         }
       }
       if(best)break
     }
     if(!best)return []
     const {x,y,z,w,d,h}=best.p
     bin.box.push(best.p)
     bin.mass+=g
     if(low.has(k))bin.top=Math.max(bin.top,z+h)
     // Split every intersected free space, then prune contained cuboids.
     const next=[]
     for(const s of bin.slots){
       const [a,b,c,U,V,R]=s
       if(x>=U||x+w<=a||y>=V||y+d<=b||z>=R||z+h<=c){next.push(s);continue}
       if(x>a)next.push([a,b,c,x,V,R])
       if(y>b)next.push([a,b,c,U,y,R])
       if(z>c)next.push([a,b,c,U,V,z])
       if(x+w<U)next.push([x+w,b,c,U,V,R])
       if(y+d<V)next.push([a,y+d,c,U,V,R])
       if(z+h<R)next.push([a,b,z+h,U,V,R])
     }
     const length=s=>s[3]+s[4]+s[5]-s[0]-s[1]-s[2]
     bin.slots=[]
     for(const s of next.sort((a,b)=>length(b)-length(a))){
       if(!bin.slots.some(([a,b,c,U,V,R])=>a<=s[0]&&b<=s[1]&&c<=s[2]&&U>=s[3]&&V>=s[4]&&R>=s[5]))bin.slots.push(s)
     }
   }
   const boxes=bins.map(b=>b.box).filter(b=>b.length)
   if(t.target.length)for(const box of boxes){
     for(const [i,[x,w]] of [['x','w'],['y','d']].entries()){
       const weight=p=>t.specs[p.k][5]
       const center=sum(box,p=>(p[x]+p[w]/2)*weight(p))/sum(box,weight)
       const edge=Math.max(...box.map(p=>p[x]+p[w]))
       const options=[center,edge-center].map((v,flip)=>{
         const delta=Math.min(t.size[i]-edge,Math.max(0,Math.round(t.target[i]-v)))
         return {delta,flip,dist:Math.abs(t.target[i]-v-delta)}
       })
       const {delta,flip}=options.sort((a,b)=>a.dist-b.dist)[0]
       for(const p of box)p[x]=delta+(flip?edge-p[x]-p[w]:p[x])
     }
   }
   return boxes
 }
 function audit(t,boxes){
   const items=manifest(t),rest=new Map(items.map(p=>[p.id,p])),errors=new Set(),loc=new Map(),offset=[],unsupported=[]
   const [L,W,H]=t.size
   if(!boxes.length||boxes.length>t.max_bins)errors.add('bins')
   const shape=p=>[p.w,p.d,p.h].sort((a,b)=>a-b).join()
   boxes.forEach((box,index)=>{
     let mass=0,mx=0,my=0
     if(!box.length)errors.add('empty')
     for(const p of box){
       const item=rest.get(p.id)
       if(!item||item.k!==p.k){errors.add('manifest');continue}
       rest.delete(p.id)
       if(shape(item)!==shape(p))errors.add('rotation')
       if(![p.x,p.y,p.z,p.w,p.d,p.h].every(Number.isInteger)||Math.min(p.x,p.y,p.z)<0||p.x+p.w>L||p.y+p.d>W||p.z+p.h>H)errors.add('bounds')
       if(!loc.has(p.k))loc.set(p.k,new Set())
       loc.get(p.k).add(index)
       mass+=item.g;mx+=(p.x+p.w/2)*item.g;my+=(p.y+p.d/2)*item.g
       let area=0
       for(const q of box)if(q!==p){
         const dx=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x)
         const dy=Math.min(p.y+p.d,q.y+q.d)-Math.max(p.y,q.y)
         if(dx>0&&dy>0){
           if(p.z<q.z+q.h&&q.z<p.z+p.h)errors.add('collision')
           if(p.z===q.z+q.h)area+=dx*dy
         }
       }
       if(p.z>0&&area!==p.w*p.d)unsupported.push(p.id)
     }
     if(t.cap&&mass>t.cap)errors.add('weight')
     for(const [a,b] of t.below){
       const high=box.filter(p=>p.k===a),low=box.filter(p=>p.k===b)
       if(high.length&&low.length&&Math.min(...high.map(p=>p.z))<Math.max(...low.map(p=>p.z+p.h)))errors.add('position')
     }
     if(t.target.length&&mass)offset.push(+Math.hypot(mx/mass-t.target[0],my/mass-t.target[1]).toFixed(2))
   })
   if(rest.size)errors.add('manifest')
   for(const [a,b] of t.apart)if([...(loc.get(a)||[])].some(v=>loc.get(b)?.has(v)))errors.add('incompatible')
   for(const [a,b] of t.together)if(new Set([...(loc.get(a)||[]),...(loc.get(b)||[])]).size!==1)errors.add('affinity')
   const fill=boxes.length?sum(boxes,box=>sum(box,volume))/(L*W*H*boxes.length):null
   return {errors:[...errors],offset,unsupported,fill}
 }
 function run(task,i){
   const start=performance.now()
   let boxes=solve(task,i),review=audit(task,boxes)
   for(let v=1;i===3&&v<10&&review.errors.length;v++){
     const alt=solve(task,i,v),tested=audit(task,alt)
     if(!tested.errors.length||(!tested.errors.includes('manifest')&&(!boxes.length||alt.length<boxes.length))){boxes=alt;review=tested}
   }
   return {miner:names[i],boxes,...review,ms:+(performance.now()-start).toFixed(2)}
 }
 const source='https://doi.org/10.17632/y258s6d939.3'
 function report(data){
   const summary=names.map((name,i)=>({
     name,pass:data.filter(d=>!d.results[i].errors.length).length,
     supported:data.filter(d=>!d.results[i].errors.length&&!d.results[i].unsupported.length).length
   }))
   return {source,notes:'Real-World 3dBPP v3. Target COM is a distance metric. Support audited separately. Local elapsed time in ms.',summary,data}
 }
 return {names,manifest,audit,run,source,report}
})()
if(typeof module!=='undefined')module.exports=Benchmark



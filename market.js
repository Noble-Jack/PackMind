'use strict'
const Market=(()=>{
 // inner dimensions (cm), payload (g), carton cost (CNY)
 const sizes={XS:[20,15,10,2000,1],S:[25,20,15,5000,2],M:[40,30,25,10000,4],L:[60,40,40,20000,8],XL:[80,60,50,35000,15]}
 const defaults={multi:false,divisor:6000,rate:4,fragile:false,solo:false,fixed:false,pad:false,cap:35}
 const patterns=['DABCE','ABCDE','BDAEC','DBACE','EDCBA','CBEDA','ADECB','BDCAE']
 function spec(box){return sizes[box[0]?.type||'L']||sizes.L}
 function quote(type,g,c){
   const [x,y,z,,price]=sizes[type]
   return price+c.rate*Math.ceil(Math.max(x*y*z/c.divisor,g/1000))
 }
 function fit(box,c){
   const g=box.reduce((s,p)=>s+p.g,0)
   const valid=Object.keys(sizes).filter(k=>{
     const [x,y,z,m]=sizes[k]
     return g<=m&&box.every(p=>p.x+p.w<=x&&p.y+p.d<=y&&p.z+p.h<=z)
   })
   return valid.sort((a,b)=>quote(a,g,c)-quote(b,g,c))[0]
 }
 function forward(x,m){
   const a=m.w.map((w,j)=>Math.tanh(w.reduce((v,k,i)=>v+k*x[i],m.b[j])))
   const y=m.v.map((v,j)=>v.reduce((s,k,i)=>s+k*a[i],m.c[j]))
   return {a,y}
 }
 function priority(counts,m){
   const {y}=forward(counts.map(x=>x/10-1),m)
   return patterns[y.indexOf(Math.min(...y))]
 }
 // Integer grid in 5 cm units, independent of the primary intersection test.
 function grid(items,boxes,c){
   const lookup=new Map(items.map(i=>[i.id,i]))
   let cost=0
   for(const box of boxes){
     const type=box[0]?.type||'L'
     if(!box.length||!Object.hasOwn(sizes,type)||(!c.multi&&type!=='L'))return null
     const [w,d,h,m,fee]=sizes[type],cells=new Int8Array(w*d*h/125)
     let g=0
     for(const p of box){
       const i=lookup.get(p.id)
       if(!i||(p.type||'L')!==type||p.k!==i.k)return null
       lookup.delete(p.id)
       if(c.solo&&i.k===3&&box.length>1)return null
       if(p.h!==i.size[2]||!((p.w===i.size[0]&&p.d===i.size[1])||(!(c.fixed&&i.k===1)&&p.d===i.size[0]&&p.w===i.size[1])))return null
       if([p.x,p.y,p.z].some(n=>!Number.isInteger(n)||n<0||n%5)||p.x+p.w>w||p.y+p.d>d||p.z+p.h>h)return null
       g+=i.g
       for(let z=p.z;z<p.z+p.h;z+=5)for(let y=p.y;y<p.y+p.d;y+=5)for(let x=p.x;x<p.x+p.w;x+=5){
         const idx=(z*d*w+y*w*5+x*25)/125
         if(cells[idx])return null
         cells[idx]=1+i.k
       }
     }
     if(g>Math.min(m,c.cap*1000))return null
     for(let n=w*d/25;n<cells.length;n++){
       const under=cells[n-w*d/25]
       if(cells[n]&&(!under||(c.fragile&&under===5&&cells[n]!==5)))return null
     }
     if(c.fragile&&box.some(p=>p.k===4&&box.some(q=>q.z===p.z+p.h&&q.x<p.x+p.w&&q.y<p.y+p.d&&p.x<q.x+q.w&&p.y<q.y+q.d)))return null
     cost+=fee+c.rate*Math.max(Math.ceil(g/1000),Math.ceil(w*d*h/c.divisor))
   }
   return lookup.size?null:cost
 }
 return {sizes,defaults,patterns,spec,quote,fit,forward,priority,grid}
})()
if(typeof module!=='undefined')module.exports=Market

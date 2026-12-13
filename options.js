let theme=0,isolatePair=true,pair=0,hits=[]
try{theme=Number(localStorage.getItem('pm.theme'))||0}catch{}
let layout=0,spread=0,target=0,frame=0,basePage=0
function expand(to,instant=false){
 cancelAnimationFrame(frame)
 target=to
 const start=spread,begin=performance.now()
 const duration=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:420
 function tick(now){
   const u=duration?Math.min(1,(now-begin)/duration):1
   spread=start+(to-start)*u*u*(3-2*u)
   const slider=$('spread')
   slider.value=Math.round(spread*100)
   $('amount').textContent=slider.value+'%'
   $('explode').classList.toggle('on',target>0)
   $('explode').textContent=target?t('收拢','Assemble'):t('爆炸视图','Explode')
   draw()
   if(u<1)frame=requestAnimationFrame(tick)
 }
 tick(begin)
}
function changeLayout(i){
 clearView()
 layout=i
 if(i===2&&pick<0)pick=0
 page=basePage=pair=0
 render()
}
function cartonInfo(r,index){
 const box=r.boxes[index]
 const mass=box.reduce((v,p)=>v+Pack.kinds[p.k][3],0)/1000
 const type=box[0]?.type||'L'
 return type+' · '+box.length+t(' 件',' pcs')+' · '+mass.toFixed(2)+' kg'+(r.bad.length?'':' · ¥'+Market.quote(type,Math.round(mass*1000),result.config))
}
function intersections(box){
 const out=[]
 box.forEach((p,i)=>box.slice(i+1).forEach(q=>{
   const x=Math.max(p.x,q.x),y=Math.max(p.y,q.y),z=Math.max(p.z,q.z)
   const w=Math.min(p.x+p.w,q.x+q.w)-x,d=Math.min(p.y+p.d,q.y+q.d)-y,h=Math.min(p.z+p.h,q.z+q.h)-z
   if(w>0&&d>0&&h>0)out.push({p,q,x,y,z,w,d,h})
 }))
 return out
}
function warning(){
 const m=hits[pair]
 if(!m)return ''
 return '<div class="alert"><strong>'+m.p.id+' ∩ '+m.q.id+'</strong>'+m.w+' × '+m.d+' × '+m.h+' cm = '+(m.w*m.d*m.h).toLocaleString()+' cm³'+
 (hits.length>1?'<button class="mini" onclick="pair=(pair+1)%hits.length;render()">'+(pair+1)+' / '+hits.length+' →</button>':'')+
 '<button class="mini push" onclick="isolatePair=!isolatePair;render()">'+(isolatePair?t('查看整箱','Full box'):t('聚焦冲突','Isolate'))+'</button></div>'
}
function setTheme(i){
 theme=i
 try{localStorage.setItem("pm.theme",i)}catch{}
 document.body.dataset.mode=i
 colors.splice(0,5,...[['#659bff','#62cfc8','#ffc365','#8c82ee','#ec96bf'],['#3eb49c','#8abddc','#efb752','#a6cf70','#ad95de'],['#eaa15e','#84b3bf','#e7c25e','#6bb19f','#b799cd']][i])
 $('themes').innerHTML=[t('冰川蓝','Glacier'),t('薄荷绿','Mint'),t('暖砂橙','Sand')].map((n,j)=>'<button class="'+(j===i?'on':'')+'" onclick="setTheme('+j+');draw()"><i style="background:'+['#2867dc','#00876e','#c06327'][j]+'"></i>'+n+'</button>').join('')
 if(typeof drawCase==='function')drawCase()
 document.querySelectorAll('.dot').forEach((el,j)=>el.style.background=colors[j])
}


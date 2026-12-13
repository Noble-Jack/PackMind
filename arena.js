const $=id=>document.getElementById(id),colors=['#9bd84f','#6399ff','#fba55b','#42ccbc','#b592fa']
const presets=[[6,5,6,13,11],[7,5,8,8,8],[4,3,3,2,2],[1,1,1,1,1]]
let en=false,scenario=0,counts=presets[0].slice(),fault='collision',result=Pack.run(counts),pick=0,page=0,angle=-.68,lift=.56,gap=false
const t=(a,b)=>en?b:a,pct=x=>(100*x).toFixed(1)+'%',money=x=>'¥'+x
function render(){
 const {base,rows,items}=result,r=pick<0?base:rows[pick],delta=base.cost-r.cost
 tabs()
 document.body.dataset.layout=layout
 const draft=Array.from(document.querySelectorAll('.line input'),el=>el.value)
 hits=intersections(r.boxes[page])
 if(!hits[pair])pair=0
 if(r.bad.length){gap=false;cancelAnimationFrame(frame);spread=target=0}
 const blocked=r.bad.length?'disabled':''
 const split=layout===2
 const errors={collision:t('商品重叠','Overlap'),list:t('遗漏商品','Missing item'),bounds:t('越界','Out of bounds'),mass:t('超重','Overweight'),support:t('缺少支撑','Unsupported')}
 $('sim').textContent=t('● 本地模拟','● LOCAL SIM')
 $('lang').textContent=en?'中文':'EN'
 $('app').innerHTML=`
 <nav><div><div class="tag">01　/　PROOF OF SAVINGS</div><h1>${t('装箱算法竞技场','Packing arena')}</h1></div>
 <div class="layouts">${[t('工作台','Studio'),t('路演','Stage'),t('双屏对比','Compare')].map((name,i)=>`<button class="${layout===i?'on':''}" onclick="changeLayout(${i})">${name}</button>`).join('')}</div>
 <select class="push" id="scenario">${[t('跨境混装','Mixed export'),t('数码配件','Accessories'),t('小批量','Small batch'),t('迷你订单','Mini order')].map((a,i)=>'<option '+(i===scenario?'selected':'')+'>'+a+'</option>').join('')}</select>
 <button id="settings" onclick="$('setup').showModal()">${t('箱型与运价','Cartons & rates')}</button>
 <button ${split?"hidden":""} onclick="choose(-1)" class="${pick<0?'on':''}">${t('查看基准','Baseline')}</button><button class="primary" onclick="startRound()">${t("开始竞赛","Race")}</button><button onclick="download()">↓ JSON</button></nav>
 <section class="grid"><div class="panel"><h3>${t('订单清单','Manifest')}　<em>${items.length}</em></h3>
 <small>${t('尺寸 cm　/　数量可修改','Size cm / edit quantities')}</small>
 ${counts.map((n,i)=>`<div class="line"><span class="dot" style="background:${colors[i]}"></span>${'ABCDE'[i]} <small>${Pack.kinds[i].slice(0,3).map(d=>d+(policy.pad?5:0)).join('×')}</small><input class="push" type="number" min="1" max="20" id="q${i}" value="${draft[i]??n}" aria-label="SKU ${i+1}"></div>`).join('')}
 <p>RT · ${policyLabel(policy)}<br>${t('载重上限','Payload limit')}　${Math.min(policy.multi?35:20,policy.cap)} kg</p>
 <button class="go" id="run">${t('运行矿工竞赛','Run competition')}　→</button></div>
 ${split?`<div class="panel view reference"><div class="flex"><strong>${t('原序基准','Baseline')}</strong><b class="push">${money(base.cost)}</b></div><canvas id="reference"></canvas><div class="flex"><small>${cartonInfo(base,basePage)}</small><button class="push mini" onclick="baseStep(-1)">‹</button>BOX ${basePage+1} / ${base.boxes.length}<button class="mini" onclick="baseStep(1)">›</button></div></div>`:''}
 <div class="panel view"><div class="flex"><strong>${r.name}</strong><small>${r.bad.length?'× '+r.bad.map(errorName).join(' · '):'✓ '+t('验证通过','Verified')}</small><button class="push mini ${gap?'on':''}" ${blocked} onclick="pauseFilm();expand(0,true);gap=!gap;render()">${t('分层','Layers')}</button><button class="mini" onclick="cadReset();gap=false;expand(0,true);render()">↺</button></div>
 ${cadPanel()}${warning()}<div id="info" hidden></div><canvas id="scene"></canvas>
 <div class="flex"><button class="mini ${target?'on':''}" id="explode" ${blocked} onclick="pauseFilm();gap=false;this.closest('.view').querySelector('.push.mini').classList.remove('on');expand(target?0:0.75)">${target?t('收拢','Assemble'):t('爆炸视图','Explode')}</button>
 <input aria-label="${t('爆炸距离','Spread')}" type="range" id="spread" min="0" max="100" value="${Math.round(spread*100)}" ${blocked} oninput="pauseFilm();gap=false;this.closest('.view').querySelector('.push.mini').classList.remove('on');expand(+this.value/100,true)">
 <small id="amount">${Math.round(spread*100)}%</small><button class="push mini" onclick="step(-1)">‹</button>BOX　${page+1} / ${r.boxes.length}<button class="mini" onclick="step(1)">›</button></div><small class="caption">${cartonInfo(r,page)}　·　${r.bad.length?t('异常定位保留原坐标','Fault view uses original positions'):t('拖动旋转','Drag to orbit')}</small>${toolsFor(r)}</div>
 <div class="panel last"><h3>${t('矿工排名','Miner ranking')} <small> / ${t('模拟权重','Sim. weights')}</small></h3>
 <div class="hint">${t('平方竞争 · 等价方案合并计分','Squared savings · grouped plans')}</div>
 ${rows.map((v,i)=>`<button class="rank ${i===pick?'on':''}" onclick="choose(${i})"><div class="flex">0${i+1}　${v.name}<strong class="push ${v.bad.length?'red':''}">${v.bad.length?t('无效','Invalid'):money(v.cost)}</strong></div><div class="bar"><div style="width:${pct(v.share)}"></div></div><small>${v.boxes.length} ${t('箱','boxes')}　·　${pct(v.share)}　${v.group||''}</small></button>`).join('')}
 <p style="margin:10px 0 6px">Probe / ${t('注入异常','Inject fault')}</p>
 <select id="fault">${Object.keys(errors).slice(0,4).map(k=>`<option value="${k}" ${k===fault?'selected':''}>${errors[k]}</option>`).join('')}</select> <button id="inspect" onclick="choose(result.rows.length-1)">${t('定位异常','Inspect')}</button>
 <div class="red" style="margin-top:10px">× ${rows.at(-1).bad.map(errorName).join(' · ')}</div></div></section>
 <section class="metrics">${[[t('基准总成本','Baseline cost'),money(base.cost)],[t('所选方案','Selected cost'),money(r.cost)],[t('相对基准节约','Savings vs baseline'),money(delta)+' / '+pct(delta/base.cost)],[t('整单空间利用率','Total volume used'),pct(r.fill)]].map(([label,n],i)=>`<div class="panel"><small>${label}</small><div class="num" style="color:${i===2?'var(--g)':'inherit'}">${i&&r.bad.length?'—':n}</div></div>`).join('')}</section>
 <details><summary>${t('查看验证规则与模拟费率','Validation and simulated rates')}</summary>
 ${t('运费及约束见「箱型与运价」。仅允许水平旋转，要求底面完全支撑。基准按原顺序装箱且不旋转。FirstFit 和 BestFit 按体积降序，EvoPack 从 BestFit 出发做 160 轮顺序变异。权重按当前规则归一化，无效方案为零。没有改善时不分配。数量修改后点击运行，导出内容为上次运行结果。','See Cartons & rates for assumptions. Full support and horizontal rotations only. Baseline uses input order without rotation. FirstFit and BestFit sort by volume. EvoPack tests 160 mutations. Weights follow the selected rule, zero for invalid entries. Run after editing. JSON reflects the latest run.')}
 </details>${setupPanel()}`
 $('formSetup').onsubmit=e=>{e.preventDefault();applyPolicy()}
 setTheme(theme)

 $('fault').options[3].disabled=items.reduce((s,p)=>s+p.g,0)<=20000
 $('scenario').onchange=e=>{scenario=e.target.selectedIndex;counts=presets[scenario].slice();document.querySelectorAll('.line input').forEach((el,i)=>el.value=counts[i]);run(0)}
 $('fault').onchange=e=>{fault=e.target.value;run(result.rows.length-1)}
 $('run').onclick=startRound
 for(const c of document.querySelectorAll('#app canvas'))pointer(c)
 draw()
}
function run(i){award=basePage=0;if(fault==='mass'&&Pack.order(counts).reduce((s,p)=>s+p.g,0)<=20000)fault='collision';result=Pack.run(counts,fault,copies,policy);choose(i)}
function choose(i){clearView();pick=i;pair=0;isolatePair=true;page=0;if(i===result.rows.length-1&&fault!=='mass')page=result.rows[i].boxes.findIndex(b=>b.length>1);if(page<0)page=0;render()}
function step(d){clearView();const n=(pick<0?result.base:result.rows[pick]).boxes.length;page=(page+n+d)%n;pair=0;render()}
function download(){const a=document.createElement('a');a.download='packmind.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function baseStep(d){basePage=(basePage+result.base.boxes.length+d)%result.base.boxes.length;render()}
function draw(){
 if(section!==0)return
 if($('reference'))drawBox($('reference'),result.base.boxes[basePage],null)
 drawBox($('scene'),visibleBox(),hits[pair]);detail()
}
function windowView(){return {angle,lift,spread,gap}}
function drawBox(c,source,hit,preview=null){
 const angle=preview?.angle??windowView().angle,lift=preview?.lift??windowView().lift
 const spread=preview?0:windowView().spread,gap=preview?false:windowView().gap
 const w=c.clientWidth,h=c.clientHeight
 c.width=w*2;c.height=h*2
 c.targets=[]
 const inspect=c.id==='scene'&&!activePlan().bad.length
 let painting=null
 const plan=c.id==='reference'?result.base:activePlan()
 const [L,W,H]=preview?.size||Market.spec(plan.boxes[c.id==='reference'?basePage:page])
 const zoom=hit&&isolatePair
 const ctx=c.getContext('2d'),s=(preview?1:cad.scale)*Math.min(w,h)/Math.hypot(L,W,H*(gap?1.7:1))*.93/(1+spread*1.14)*(zoom?1.13:1),a=Math.cos(angle),b=Math.sin(angle)
 ctx.scale(2,2);ctx.translate(w/2,h/2)
 function point(x,y,z){x-=zoom?(Math.min(hit.p.x,hit.q.x)+Math.max(hit.p.x+hit.p.w,hit.q.x+hit.q.w))/2:L/2;y-=zoom?(Math.min(hit.p.y,hit.q.y)+Math.max(hit.p.y+hit.p.d,hit.q.y+hit.q.d))/2:W/2;return [s*(a*x-b*y),s*((b*x+a*y)*Math.sin(lift)-(z-(zoom?hit.z+hit.h/2:gap?H*.75:H/2))*Math.cos(lift))]}
 function poly(P,fill,alpha=0){
   const path=new Path2D()
   P.forEach(p=>path.lineTo(...point(...p)))
   path.closePath()
   if(inspect&&painting&&painting.id.startsWith(filterSku))c.targets.push({id:painting.id,path})
   ctx.beginPath();P.forEach(p=>ctx.lineTo(...point(...p)));ctx.closePath()
   if(fill&&(!painting||preview||!cad.wire)){ctx.fillStyle=fill;ctx.fill();ctx.fillStyle='rgba(0,12,35,'+alpha+')';ctx.fill()}
   ctx.strokeStyle=fill?(painting&&!preview&&cad.wire?'#174887':'#ffffffbd'):'#54759499';ctx.lineWidth=fill?1.35:1;ctx.stroke()
 }
 function cube(x,y,z,X,Y,Z,color){
   const u=b>0?X:x,v=a>0?Y:y
   poly([[u,y,z],[u,Y,z],[u,Y,Z],[u,y,Z]],color,.32)
   poly([[x,v,z],[X,v,z],[X,v,Z],[x,v,Z]],color,.16)
   poly([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],color)
 }
 if(!zoom)poly([[0,0,0],[L,0,0],[L,W,0],[0,W,0]])
 // Move each rigid parcel along its own vector from the carton center.
 const box=source.map(p=>({...p,x:p.x+spread*1.3*(p.x+p.w/2-L/2),y:p.y+spread*1.3*(p.y+p.d/2-W/2),z:p.z+spread*1.48*(p.z+p.h/2-H/2)}))
 if(spread){
   ctx.save();ctx.setLineDash([3,5]);ctx.strokeStyle='#70879aaa'
   box.forEach((p,i)=>{
     const q=source[i]
     ctx.beginPath()
     for(const v of [q,p])ctx.lineTo(...point(v.x+v.w/2,v.y+v.d/2,v.z+v.h/2))
     ctx.stroke()
   })
   ctx.restore()
 }
 // Draw in depth order using the separating axes of the partitioned cuboids.
 const left=new Set(box)
 function paint(p){
   if(!left.delete(p))return
   for(const q of left){
     if(!(q.z>=p.z+p.h||(a>0?q.y>=p.y+p.d:q.y+q.d<=p.y)||(b>0?q.x>=p.x+p.w:q.x+q.w<=p.x)))paint(q)
   }
   const z=p.z*(gap?1.65:1)
   painting=p
   const lit=inspect&&[hover,selected].includes(p.id)
   ctx.save()
   if(inspect&&!lit)ctx.globalAlpha=p.id.startsWith(filterSku)?(selected?.16:1):.055
   if(!preview&&!lit&&!hit)ctx.globalAlpha*=cad.opacity
   cube(p.x,p.y,z,p.x+p.w,p.y+p.d,z+p.h,preview?.unsupported.includes(p.id)?'#ee5656':colors[p.k%colors.length])
   if(inspect&&(lit||numbers)&&p.id.startsWith(filterSku)){
     const [x,y]=point(p.x+p.w/2,p.y+p.d/2,z+p.h)
     ctx.fillStyle=lit?'#092340':'#132b49bd'
     ctx.fillRect(x-15,y-9,30,18)
     ctx.font='bold 11px Arial';ctx.fillStyle='#fff';ctx.textAlign='center'
     ctx.fillText(p.id,x,y+4)
   }
   ctx.restore()
   painting=null
 }
 if(!zoom){
   ctx.globalAlpha=hit?.23:1
   for(const p of box)paint(p)
   ctx.globalAlpha=1
   if(!gap&&!spread)cube(0,0,0,L,W,H)
 }
 if(!hit&&!preview)cadOverlay(ctx,point,w,h,L,W,H)
 if(hit){
   const {p,q,x,y,z,w:dx,d,h:dz}=hit
   function solid(v,col){cube(v.x,v.y,v.z,v.x+v.w,v.y+v.d,v.z+v.h,col)}
   ctx.globalAlpha=.64
   solid(p,'#3b89ff');solid(q,'#ffc13d')
   ctx.globalAlpha=1
   solid(hit,'#ff173f')
   function label(v,name,color,tx,ty){
     const [u,vv]=point(v.x+v.w/2,v.y+v.d/2,v.z+v.h)
     ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(u,vv);ctx.lineTo(tx,ty);ctx.stroke()
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(u,vv,4,0,7);ctx.fill()
     ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
     const l=ctx.measureText(name).width+22
     ctx.beginPath();ctx.roundRect(tx-l/2,ty-14,l,28,7);ctx.fill()
     ctx.fillStyle='white';ctx.fillText(name,tx,ty)
   }
   label(p.x<x?{...p,w:x-p.x}:p,p.id,'#1453b5',-w*.32,-h*.37)
   label(q.x+q.w>x+dx?{...q,x:x+dx,w:q.x+q.w-x-dx}:q,q.id,'#9d5300',w*.32,-h*.37)
   label(hit,t('重叠 ','Overlap ')+dx*d*dz+' cm³','#bb0028',0,h*.39)
 }
}
$('lang').onclick=()=>{en=!en;render();if(section)showPage(section)}
window.onresize=draw
render()




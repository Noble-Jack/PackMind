'use strict'
const funds={compute:1.2,verification:.3,fee:10,orders:1000}
const csvHeader='order_id,baseline_cny,packed_cny,extra_handling_cny'
let dataMode=0,pilot=[],strongRef=false,report=null
function parsePilot(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
 if(lines.shift()?.trim()!==csvHeader||!lines.length||lines.length>10000)throw Error('format')
 const seen=new Set()
 return lines.map((line,i)=>{
   const cells=line.split(',').map(v=>v.trim()),[id,b,p,h]=cells
   if(cells.length!==4||!id||seen.has(id)||![b,p,h].every(v=>/^\d{1,8}(\.\d{1,2})?$/.test(v))||+b<=0)throw Error(String(i+2))
   seen.add(id)
   return {base:+b,best:+p,handling:+h}
 })
}
function downloadTemplate(){
 const a=document.createElement('a')
 a.download='PackMind-pilot.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+csvHeader+'\r\n'],{type:'text/csv;charset=utf-8'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function uploadPilot(input){
 const file=input.files[0]
 if(!file)return
 try{
   if(file.size>2000000)throw Error('format')
   pilot=parsePilot(await file.text())
   dataMode=2
   if(section===5)economics()
 }catch(e){
   if($('importError'))$('importError').textContent=e.message==='format'?t('请用模板列名，导入 1–10,000 行 UTF-8 CSV，最大 2 MB。','Use template headers and 1–10,000 rows, UTF-8, max 2 MB.'):t('请核对金额和重复编号，行 ','Check costs and duplicate IDs, row ')+e.message
 }finally{input.value=''}
}
function sourceData(){
 if(dataMode===2)return pilot
 if(dataMode===1)return study.series.map(r=>({base:strongRef?r.local:r.base,best:r.best,handling:0}))
 const base=strongRef?Math.min(result.base.cost,...result.rows.filter(r=>['BestFit','FirstFit'].includes(r.name)&&!r.bad.length).map(v=>v.cost)):result.base.cost
 return [{base,best:Math.min(base,result.rows[0].cost),handling:0}]
}
function analyze(rows,f){
 const fixed=f.compute+f.verification,fee=f.fee/100,n=rows.length
 const orders=rows.map(r=>{
   const gross=r.base-r.best,service=Math.max(0,gross)*fee
   const net=gross-fixed-r.handling-service
   return {...r,gross,service,net:Math.abs(net)<1e-8?0:net}
 })
 const mean=k=>orders.reduce((a,r)=>a+r[k],0)/n
 const base=mean('base'),gross=mean('gross'),service=mean('service'),handling=mean('handling'),net=mean('net')
 const threshold=fee<1?(fixed+handling)/(1-fee):null
 return {base,best:mean('best'),gross,net,handling,service,threshold,fixed,positive:orders.filter(r=>r.net>0).length,orders}
}
function economics(){
 if((dataMode===1&&!study?.series.length)||(dataMode===2&&!pilot.length))dataMode=0
 const names=[t('当前订单','Current order'),t('多轮样本','Trials'),t('仓库对照','Warehouse')]
 $('desk').innerHTML=topbar('04 / ECONOMICS',t('商业价值仪表盘','Value dashboard'),`
 <div class="layouts">${names.map((s,i)=>`<button id="source${i}" class="${i===dataMode?'on':''}" onclick="switchData(${i})">${s}</button>`).join('')}</div>
 <button id="downloadReport" onclick="if(report)saveData(report,'economics')">↓ JSON</button>`)
 +`<div class="dboard"><section class="dashMain">
 <div class="flex switchline"><strong>${dataMode===2?t('导入对照数据 · 来源未核验','Imported pairs · unverified'):t('合成订单 · 模拟费率','Synthetic orders · model rates')}</strong>
 <small>${dataMode===2?t('仅在本机处理','Local only'):policyLabel(dataMode===1?study.cfg:result.config)}</small>
 ${dataMode!==2?`<select id="referenceMode" class="push mini" onchange="strongRef=!!this.selectedIndex;balance()"><option>${t('对照 · 原序装箱','Input order')}</option><option ${strongRef?'selected':''}>${t('对照 · 本地最佳启发式','Best local heuristic')}</option></select>`:''}
 ${dataMode===1?`<button class="mini push" onclick="publicView=false;showPage(4)">${t('重新实验','Trials')} →</button>`:''}
 ${dataMode===2?`<button class="mini push" onclick="pilot=[];switchData(0)">${t('清除本次导入','Clear import')}</button>`:''}</div>
 <div id="balance"></div></section>
 <aside class="panel inputs"><div class="flex"><h3>${t('费用假设','Assumptions')}</h3><button class="mini push" onclick="Object.assign(funds,{compute:1.2,verification:.3,fee:10,orders:1000});economics()">↺ ${t('重置','Reset')}</button></div>
 <form id="funds">${[['compute',t('计算成本 / 单','Compute / order'),100000,.01,'¥'],['verification',t('验证成本 / 单','Validation / order'),100000,.01,'¥'],['fee',t('服务分成','Fee rate'),100,.1,'%'],['orders',t('每日订单量','Orders / day'),10000000,1,'']].map(([k,label,max,step,u])=>field(k,label+' '+u,funds[k],k==='orders'?1:0,max,step)).join('')}</form>
 <div class="hint">${t('客户另付计算与验证费用。服务费只对正毛节约收取。月度预测按样本均值 × 日单量 × 30 天。','Customer pays compute and verification separately. Fees apply only to positive savings. Monthly projections use 30 days.')}</div>
 <div class="pilot" id="pilot"><h3>${t('仓库试点','Warehouse pilot')}</h3>
 <p>${t('上传同一订单的两套运费与包材合计，并记录新增操作成本。使用匿名编号。','Compare paired freight plus packaging and added labor using anonymous IDs.')}</p>
 <input hidden type="file" id="csv" accept=".csv" onchange="uploadPilot(this)">
 <button class="primary mini" onclick="$('csv').click()">${t('导入 CSV','Import CSV')}</button>
 <button class="mini" onclick="downloadTemplate()">↓ ${t('模板','Template')}</button>
 <p id="importError" class="red" role="alert"></p></div>
 </aside></div>`
 $('funds').oninput=balance
 $('funds').onsubmit=e=>e.preventDefault()
 balance()
}
function switchData(i){
 if(i===1&&!study?.series.length){publicView=false;showPage(4);return}
 if(i===2&&!pilot.length){$('csv').click();return}
 dataMode=i;economics()
}
function netPlot(a){
 const g=a.gross,cost=a.fixed+a.handling,rate=1-funds.fee/100
 const cap=Math.max(1,Math.abs(g)*1.25,Math.min(a.threshold||0,Math.max(10,cost*3,Math.abs(g)*2)))
 const lo=Math.min(g*1.2,0),bot=lo-cost,top=Math.max(cap*rate-cost,0)
 const X=x=>64+474*(x-lo)/(cap-lo),Y=y=>155-126*(y-bot)/Math.max(.01,top-bot)
 const at=x=>x-Math.max(0,x)*(1-rate)-cost
 const tick=n=>Math.abs(n)>999?+(n/1000).toFixed(1)+'k':+n.toFixed(2)
 const x=X(g),y=Y(a.net),q=a.threshold
 return `<svg viewBox="0 0 568 193" class="plot" role="img" aria-label="${t('毛节约与净节约的关系','Gross versus net savings')}">
 <rect x="64" y="${Y(0)}" width="474" height="${155-Y(0)}" fill="#fa7471" opacity=".10"/>
 ${[top,0,bot].filter((v,i,ar)=>ar.indexOf(v)===i&&(!v||Math.abs(Y(v)-Y(0))>14)).map(v=>`<path d="M64 ${Y(v)}H538" stroke="var(--b)"/><text x="55" y="${Y(v)+4}" text-anchor="end">${tick(v)}</text>`).join('')}
 <path d="M64 ${Y(at(lo))}L${X(0)} ${Y(-cost)}L538 ${Y(at(cap))}" stroke="var(--g)" stroke-width="3" fill="none"/>
 ${q!==null&&q<=cap?`<path stroke="#bc7819" stroke-dasharray="5 4" d="M${X(q)} 24V155"/><circle cx="${X(q)}" cy="${Y(0)}" r="4" fill="#bc7819"/>`:''}
 <circle cx="${x}" cy="${y}" r="6" fill="var(--g)" stroke="white" stroke-width="2"/>
 <text x="${x>320?x-8:x+8}" y="${y-10}" style="fill:var(--g);font-weight:700" text-anchor="${x>320?'end':'start'}">${fixedY(at(g))}</text>
 ${[0,.25,.5,.75,1].map(v=>`<text x="${64+v*474}" y="178" text-anchor="middle">${tick(lo+v*(cap-lo))}</text>`).join('')}</svg>`
}
function balance(){
 report=null
 $('downloadReport').disabled=true
 if(!$('funds').checkValidity()){$('balance').textContent=t('请修正超出范围或空白的参数','Check input values');return}
 for(const k of Object.keys(funds))funds[k]=+$(k).value
 const a=analyze(sourceData(),funds),n=a.orders.length,total=a.fixed+a.service+a.handling
 report={policy:dataMode===2?null:(dataMode===1?study.cfg:result.config),source:['synthetic','trial','import'][dataMode],reference:dataMode!==2&&strongRef?'best heuristic':dataMode===2?'paired':'baseline',assumptions:{...funds},summary:a}
 $('downloadReport').disabled=false
 const bars=[[t('对照成本','Reference'),a.base,'#8296aa'],[t('装箱成本','Packed'),a.best,'#609be1'],[t('含费总成本','All-in'),a.best+total,'var(--g)']]
 const max=Math.max(a.base,a.best+total)
 const parts=[[t('计算','Compute'),funds.compute,'#3982ce'],[t('验证','Review'),funds.verification,'#9572d1'],[t('服务费','Fee'),a.service,'#eda946'],[t('操作','Handling'),a.handling,'#d96454']]
 const grossRate=a.gross/a.base
 const gain=a.net>0
 const headline=(label,v,note,key=false)=>`<div class="panel kpi ${key?'lead':''}"><small>${label}</small><div class="big ${key&&!gain?'red':''}">${v}</div><small>${note}</small></div>`
 const summary=n>1?`<section class="panel wide"><div class="flex"><h3>${t('订单净节约分布','Net savings distribution')}</h3><small class="push">${a.positive} / ${n} ${t('笔有净收益','profitable orders')}</small></div>
 ${histogram(a.orders)}</section>`:''
 $('balance').innerHTML=`<div class="kpis">
 ${headline(t('客户平均净节约 / 单','Customer net / order'),fixedY(a.net),gain?t('可覆盖费用','Costs covered'):t('建议回退基准','Review fallback'),true)}
 ${headline(t('平均毛节约 / 单','Gross / order'),fixedY(a.gross),ratio(grossRate)+t(' · 相对对照',' vs reference'))}
 ${headline(t('净节约率','Net saving rate'),ratio(a.net/a.base),n+t(' 笔订单',' orders'))}
 </div>
 <div class="charts"><section class="panel"><h3>${t('单均成本对比','Mean cost per order')}</h3>
 ${bars.map(([k,v,col])=>`<div class="costrow"><div class="flex">${k}<strong class="push">${fixedY(v)}</strong></div><div class="rail"><i style="background:${col};width:${100*v/max}%"></i></div></div>`).join('')}
 <small>${t('含费成本 = 装箱成本 + 右侧全部增量成本','All-in includes all incremental costs.')}</small></section>
 <section class="panel"><h3>${t('单均增量成本','Additional costs per order')}</h3>
 <div class="donutFlex"><div class="donut" style="background:${total?'conic-gradient('+parts.map((p,i)=>p[2]+' '+100*parts.slice(0,i).reduce((s,r)=>s+r[1],0)/total+'% '+100*parts.slice(0,i+1).reduce((s,r)=>s+r[1],0)/total+'%').join(',')+')':'var(--b)'}"><strong>${fixedY(total)}</strong></div>
 <div class="legend">${parts.map(([k,v,col])=>`<div class="flex"><i class="dot" style="background:${col}"></i>${k}<strong class="push">${fixedY(v)}</strong></div>`).join('')}</div></div></section>
 ${summary}
 <section class="panel"><h3>${t('盈亏平衡点','Break-even')}</h3>
 <p>${a.threshold===null?t('服务费占 100%，无法产生正净节约。','A 100% fee leaves no positive net.'):t('单笔毛节约需超过 ','Gross savings must exceed ')+'<strong>'+fixedY(a.threshold)+'</strong>'}</p>
 ${netPlot(a)}<small>${t('横轴毛节约，纵轴净节约（¥）。绿蓝点为平均毛节约对应情景，按平均操作成本测算。','Gross (x) vs net (y) in CNY at mean handling cost. Marker uses mean gross savings.')}</small></section>
 <section class="panel"><h3>${t('规模测算','Projected impact')}</h3>
 ${[[t('客户 / 日','Customer / day'),a.net],[t('客户 / 30 天','Customer / 30 days'),a.net*30],[t('客户 / 年','Customer / year'),a.net*365],[t('平台服务收入 / 日','Service fees / day'),a.service],[t('网络净价值 / 日','Network value / day'),a.gross-a.fixed-a.handling]].map(([k,v])=>`<div class="bid">${k}<strong class="push">${fixedY(v*funds.orders)}</strong></div>`).join('')}
 <small>${t('网络净价值不扣内部服务费，负值保留。','Network value excludes internal fee transfers. Losses retained.')}</small></section></div>`
}
function histogram(rows){
 const cuts=[-Infinity,0,.00000001,10,30,60,100,Infinity]
 const counts=cuts.slice(1).map((v,i)=>rows.filter(r=>r.net>=cuts[i]&&r.net<v).length)
 const labels=['< 0','= 0','0–10','10–30','30–60','60–100','≥ 100']
 return '<div class="hist">'+counts.map((v,i)=>`<div><strong>${v}</strong><i style="height:${96*v/Math.max(...counts)}px;background:${i===0?'#dc6862':i===1?'#9aaabc':'var(--g)'}"></i><small>${labels[i]}</small></div>`).join('')+'</div>'
}

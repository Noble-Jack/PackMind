'use strict'
let policy={...Market.defaults}
const labNames=['FirstFit','BestFit','EvoPack','NeuralPack']
const topbar=(tag,name,extra='')=>`<nav><div><span class="tag">${tag}</span><h1>${name}</h1></div><div class="flex push controls">${extra}</div></nav>`
const field=(key,label,value,min,max,step=1)=>`<label>${label}<input type="number" id="${key}" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`
const card=(a,b)=>`<div class="panel"><small>${a}</small><div class="num">${b}</div></div>`
const fixedY=n=>'¥'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
function policyLabel(c){
 return (c.multi?'XS–XL':'L')+' · ¥'+c.rate+'/kg · ÷'+c.divisor
}
function setupPanel(){
 const c=policy
 return `<dialog id="setup"><form id="formSetup"><div class="flex"><h3>${t('订单约束与模拟运价','Task rules & illustrative rates')}</h3><button class="push" type="button" onclick="$('setup').close()">×</button></div>
 <div class="settings"><label>${t('运输模板','Rate preset')}<select onchange="presetRate(this.value)"><option value="">${t('自定义','Custom')}</option><option value="5000,8">${t('跨境空运','Export air')}</option><option value="6000,4">${t('快递','Parcel')}</option><option value="8000,3">${t('海外仓','Local fulfillment')}</option><option value="10000,2">${t('海运','Sea freight')}</option></select></label>
 ${field('rate',t('运费 ¥ / kg','CNY / kg'),c.rate,1,100)}
 ${field('divisor',t('体积系数 cm³/kg','Volume divisor'),c.divisor,1000,30000)}
 ${field('cap',t('每箱载重上限 kg','Payload ceiling kg'),c.cap,3,35)}</div>
 <p>${t('每箱费用 = 包材费 + 单价 × 向上取整的计费重。计费重取实重与体积重中较大值。以下箱规均为演示内尺寸，忽略箱体自重。','Fee = carton + rate × rounded-up maximum of actual and volumetric kg. Illustrative internal sizes, excluding tare.')}</p>
 <table><thead><tr><th>BOX</th><th>cm</th><th>kg</th><th>${t('包材','Carton')}</th></tr></thead>
 <tbody>${Object.entries(Market.sizes).map(([k,[x,y,z,g,f]])=>`<tr><td>${k}</td><td>${x} × ${y} × ${z}</td><td>${g/1000}</td><td>¥${f}</td></tr>`).join('')}</tbody></table>
 <div class="checks">${[['multi',t('自动选箱 XS–XL（关闭时仅 L）','Multi-size XS–XL (otherwise L)')],['fragile',t('E 易碎，顶面禁止承重','E cannot support loads')],['fixed',t('B 禁止水平旋转','B fixed orientation')],['solo',t('D 必须单独装箱','D ships alone')],['pad',t('每件长宽高各增加 5 cm 缓冲','Add 5 cm to each dimension')]].map(([k,n])=>`<label><input type="checkbox" id="c_${k}" ${c[k]?'checked':''}> ${n}</label>`).join('')}</div>
 <button class="primary">${t('应用并重新求解','Apply and solve')}</button> <button type="button" onclick="applyPolicy(true)">${t('恢复默认','Reset')}</button></form></dialog>`
}
function presetRate(v){if(v)[$('divisor').value,$('rate').value]=v.split(',')}
function applyPolicy(reset=false){
 policy={...Market.defaults}
 if(!reset){
   for(const k of ['rate','cap','divisor'])policy[k]=+$(k).value
   for(const k of ['multi','solo','fixed','pad','fragile'])policy[k]=$('c_'+k).checked
 }
 $('setup').close()
 counts=readCounts()
 run(0)
}
function readCounts(){
 return counts.map((n,i)=>{
   const el=$('q'+i)
   return + (el.value=Math.min(20,Math.max(1,Math.round(+el.value)||1)))
 })
}
let study=null,studyId=0
function beginStudy(){
 const id=++studyId,rounds=+$('rounds').value,alpha=+$('alpha').value
 let seed=5321
 const stats=labNames.map(name=>({name,wins:0,valid:0,ema:0,ms:0}))
 const phases=$('phases').checked
 const s=study={rounds,phases,alpha,stats,series:[],cfg:{...policy},live:true}
 function next(){
   if(id!==studyId)return
   const quantities=Array.from({length:5},()=>1+(seed=seed*16807%2147483647)%15)
   const r=Pack.run(quantities,'collision',0,s.cfg)
   const stage=phases?Math.floor(3*s.series.length/rounds):1
   const eligible=r.rows.filter(v=>!v.bad.length&&!(stage===0&&v.name==='NeuralPack')&&!(stage===2&&v.name==='FirstFit'))
   const {groups}=Pack.settle(r.base,r.items,eligible,s.cfg)
   const best=Math.min(r.base.cost,eligible[0].cost)
   const rate=1-best/r.base.cost
   for(const v of stats){
     const row=eligible.find(x=>x.name===v.name)
     if(!row){v.ema=0;continue}
     v.active=(v.active||0)+1
     if(!row.bad.length)v.valid++
     if(row.cost===best&&row.gain>0)v.wins++
     v.ema=s.series.length?(1-alpha)*v.ema+alpha*row.share:row.share
     v.ms+=r.events.filter(e=>e.name===v.name).reduce((a,b)=>a+b.ms,0)
   }
   s.series.push({round:s.series.length+1,quantities,rate,base:r.base.cost,local:Math.min(r.base.cost,...eligible.filter(v=>v.name==="BestFit"||v.name==="FirstFit").map(v=>v.cost)),best,stage,groups:groups.length,hhi:eligible.reduce((a,v)=>a+v.share**2,0),weights:stats.map(v=>v.ema)})
   s.live=s.series.length<rounds
   if(section===4&&(!s.live||s.series.length%5===0||s.series.length===1))evolution()
   if(s.live)setTimeout(next,0)
 }
 next()
}
function evolution(){
 if(publicView){publicScreen();return}
 const s=study,n=s?.series.length||0,rep=NeuralModel.report
 const avg=k=>s.series.reduce((v,r)=>v+r[k],0)/n
 const line=(points,color)=>`<polyline points="${points.map((v,i)=>[10+660*i/Math.max(1,points.length-1),178-v*167].join(',')).join(' ')}" stroke="${color}" stroke-width="2" fill="none"/>`
 $('desk').innerHTML=topbar('03 / EVOLUTION',t('多轮实验','Multi-round study'),`
 <button id="publicEntry" class="on" onclick="goPublic(true)">${t('公开数据基准','Public benchmark')} ↗</button>
 <label><input id="phases"  type="checkbox" style="width:auto" ${s?.phases?'checked':''} ${s?.live?'disabled':''}> ${t('模拟加入与退出','Simulate churn')}</label>
 <select id="rounds"  ${s?.live?'disabled':''}>${[10,50,100,500].map(v=>`<option value="${v}" ${v===(s?.rounds||50)?'selected':''}>${v} ${t('轮','rounds')}</option>`).join('')}</select>
 <select id="alpha" ${s?.live?'disabled':''}>${[.1,.2,.5].map(v=>`<option value="${v}" ${v===(s?.alpha||.2)?'selected':''}>α = ${v}</option>`).join('')}</select>
 <button id="study" class="primary" onclick="${s?.live?'studyId++;study.live=false;evolution()':'beginStudy()'}">${s?.live?t('停止','Stop'):t('开始实验','Run study')}</button>
 ${n?`<button onclick="saveData(study,'study')">↓ JSON</button>`:''}`)
 +`<div class="columns"><section class="panel"><div class="flex"><h3>${t('矿工滚动权重','Miner EMA')}</h3><small class="push">${n} / ${s?.rounds||50} · ${policyLabel(s?.cfg||policy)}</small></div>
 ${n?`<svg class="series" viewBox="0 0 690 200">${[0,.5,1].map(x=>`<path d="M10 ${178-167*x}h660" stroke="var(--b)"/><text x="10" y="${190-167*x}" fill="var(--m)" font-size="11">${x*100}%</text>`).join('')}${s.stats.map((v,i)=>line(s.series.map(r=>r.weights[i]),colors[i])).join('')}</svg>
  ${s.phases?`<small>${t('前 1/3 轮 NeuralPack 不计入竞争，中段加入，末段 FirstFit 退出。退出权重置零，胜率和耗时仅统计参赛轮。','NeuralPack joins after one third. FirstFit exits in the final third. Rates use active rounds.')}</small>`:''}
 <div class="scroll"><table><thead><tr><th>Miner</th><th>EMA</th><th>${t('胜率','Wins')}</th><th>${t('有效率','Valid')}</th><th>ms</th></tr></thead>
 <tbody>${s.stats.map((v,i)=>`<tr><td><span class="dot" style="background:${colors[i]}"></span> ${v.name}</td><td>${pct(v.ema)}</td><td>${v.active?pct(v.wins/v.active):'—'}</td><td>${v.active?pct(v.valid/v.active):'—'}</td><td>${v.active?(v.ms/v.active).toFixed(2):'—'}</td></tr>`).join('')}</tbody></table></div>
 <p>${t('平均节约率','Mean savings')} <strong>${ratio(avg('rate'))}</strong>　 ·　${t('平均有效方案组','Mean groups')} ${avg('groups').toFixed(2)}　 ·　HHI ${avg('hhi').toFixed(3)}</p>`:
 `<div class="emptylab"><b>4 ${t('种算法','algorithms')} × 10–500 ${t('轮','rounds')}</b><p>${t('用相同随机种子重复实验，比较不同矿工在新订单上的表现。','Run seeded trials on unseen combinations.')}</p><button class="primary" onclick="beginStudy()">▶ ${t('生成订单并运行','Generate and run')}</button></div>`}
 <p class="hint">${t('每轮固定种子生成新订单，使用启动时的运价与约束，不含复制矿工。首轮用实际权重初始化，之后 EMA = (1−α) × 上轮 + α × 本轮；无收益轮衰减。并列最优且有节约均计胜。HHI 为单轮权重平方和。ms 为本机平均计算时间。','Seeded orders use settings at launch without clones. EMA starts at round one and decays on zero-gain rounds. Tied positive winners count. HHI sums squared shares. Timings are local averages.')}</p></section>
 <aside class="panel"><h3>NeuralPack</h3><div class="big">5 → 12 → 8</div>
 <p>${t('输入五类商品数量，隐层用 tanh，输出八个候选排列的相对成本预测。取预测最低者交给 BestFit 放置。','A tanh network predicts relative costs for eight SKU orders, then BestFit places items.')}</p>
 <div class="proof">${t('当前订单排序','Current order')}<p><strong>${result.pattern.split('').join(' → ')}</strong></p></div>
 <p>${rep.train} ${t('笔合成训练订单','training samples')} · ${rep.test} ${t('笔独立测试','held out')}<br>BestFit　¥${rep.reference.toLocaleString()}<br>NeuralPack　¥${rep.neural.toLocaleString()}<br>${t('测试集合计节约','Test savings')} ${ratio(1-rep.neural/rep.reference)}<br>${t('低于 BestFit 的订单','Cheaper than BestFit')}　${rep.wins} / ${rep.test}</p>
 <small>${t('固定 L 箱和默认费率的离线测试。多轮实验使用冻结模型，仅更新表现权重。','Offline holdout, L only, default rates. Trials update scores, not model parameters.')}</small></aside></div>`
}
function saveData(data,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download='packmind-'+name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

'use strict'
let publicView=false,publicRows=[],inProgress=false,caseIndex=0,methodIndex=2,caseBox=0
const sourceDOI=Benchmark.source
const eligibleCase=r=>r.errors.length===0
const fullySupported=r=>eligibleCase(r)&&!r.unsupported.length
function goPublic(open){
 publicView=open
 evolution()
}
function exportBenchmark(){
 saveData(Benchmark.report(publicRows),'3dBPP')
}
async function runPublic(){
 if(inProgress)return
 publicRows=[]
 caseIndex=caseBox=0
 inProgress=true
 try{
   for(const task of publicCases){
     if(!inProgress)break
     const results=Benchmark.names.map((_,i)=>Benchmark.run(task,i))
     publicRows.push({task,results})
     if(section===4&&publicView)publicScreen()
     await new Promise(resolve=>setTimeout(resolve,25))
   }
 }finally{
   inProgress=false
   if(section===4&&publicView)publicScreen()
 }
}
function pickCase(i,j){
 caseIndex=i;methodIndex=j;caseBox=0;publicScreen()
}
function publicScreen(){
 const n=publicRows.length,ok=publicRows.filter(v=>v.results.some(eligibleCase)).length
 const ready=publicRows.filter(v=>v.results.some(fullySupported)).length
 const count=publicCases.reduce((s,c)=>s+Benchmark.manifest(c).length,0)
 const labels=[t('输入顺序','Input order'),t('体积降序','Volume first'),t('空间优先','Space first'),t('完整支撑','Full support')]
 const title=t('公开装箱基准','Public benchmark')
 $('desk').innerHTML=topbar('03 / REAL-WORLD 3DBPP · V3',title,`
 <button onclick="goPublic(false)">← ${t('合成实验','Synthetic trials')}</button>
 <button class="primary" id="benchmark" onclick="runPublic()" ${inProgress?'disabled':''}>${inProgress?n+' / 12':n?t('重新运行','Rerun'):t('运行公开基准','Run benchmark')}</button>
 <button id="exportBench" onclick="exportBenchmark()" ${!n||inProgress?'disabled':''}>↓ JSON</button>`)
 +`<section class="benchCards">${card(t('公开实例','Instances'),n+' / 12')}${card(t('输入总件数','Total items'),count)}${card(t('至少一解通过题目约束','At least one feasible'),n?ok+' / '+n:'—')}${card(t('同时满足完整支撑','Also fully supported'),n?ready+' / '+n:'—')}</section>
 <div class="benchLayout"><section class="panel">
 <div class="flex"><h3>${t('逐题对比','Results by case')}</h3><small class="push">${t('点击单元格查看方案','Select a cell to inspect')}</small></div>
 <p class="key"><span>● ${t('通过且支撑完整','Pass + support')}</span><span>◐ ${t('通过但支撑不足','Pass, partial support')}</span><span>× ${t('未通过','Failed')}</span></p>
 <div class="scroll"><table class="btable"><thead><tr><th>${t('题号','Case')}</th><th>${t('件数','Items')}</th><th>${t('箱限','Limit')}</th>
 ${Benchmark.names.map((k,j)=>`<th>${k}<br><small>${labels[j]}</small></th>`).join('')}</tr></thead><tbody>
 ${publicCases.map((task,i)=>`<tr><td>${task.name}</td><td>${Benchmark.manifest(task).length}</td><td>${task.max_bins}</td>${Benchmark.names.map((k,j)=>{
   const r=publicRows[i]?.results[j]
   return '<td>'+(r?`<button class="caseCell ${fullySupported(r)?'pass':eligibleCase(r)?'partial':'fail'} ${caseIndex===i&&methodIndex===j?'on':''}" onclick="pickCase(${i},${j})">${fullySupported(r)?'●':eligibleCase(r)?'◐':'×'}　${r.boxes.length||'—'}</button>`:'—')+'</td>'
 }).join('')}</tr>`).join('')}</tbody>
 <tfoot><tr><td colspan="3">${t('通过 / 已运行','Passed / run')}</td>${Benchmark.names.map((_,j)=>`<td>${publicRows.filter(v=>eligibleCase(v.results[j])).length} / ${n}</td>`).join('')}</tr></tfoot></table></div>
 <p class="hint">${t('格内数字为用箱数，横线表示未找到完整解。各策略独立使用原始尺寸，不使用竞技场的运价或 5 cm 网格。','Cells show bin counts. A dash means no full solution. Native input units, no carrier rates or grid rounding.')}</p>
 </section><aside class="panel" id="caseInfo"></aside></div>
 <details><summary>${t('来源、约束和解读','Source, constraints and interpretation')}</summary>
 <p>Eneko Osaba, Esther Villar & Sebastian V. Romero · Mendeley Data · <a href="${sourceDOI}" target="_blank" rel="noopener">10.17632/y258s6d939.3</a> · GPLv3</p>
 <p>${t('数量取自 Input 下 12 个原始文件。验证每件商品、正交旋转、边界、无重叠、箱数、载重、互斥、同箱和指定上下关系。重心按每箱横向偏移距离展示，不设任意及格线。底面完整支撑是附加工程检查。','Counts follow the 12 input files. Tests cover IDs, rotations, bounds, overlaps, bin limits, weight, exclusions, affinity and vertical order. Horizontal center of mass error is a metric, not a threshold. Full support is an additional test.')}</p>
 <p>${t('前三种策略分别按输入顺序、体积降序最低顶面、体积降序优先填低位空隙放置。SupportFit 另要求完整支撑，最多尝试 10 种排序组合。各策略优先处理重件和同箱组。结果仅反映本地可行性，不代表最优解、实单节约或可直接发货。','Three strategies use input order, lowest top or lowest free space. SupportFit tries up to ten orderings with full support. Heavy and affinity groups take priority. These are local feasibility results, not proven optima or shipping savings.')}</p></details>`
 if(!n){
   $('caseInfo').innerHTML=`<span class="tag">Mendeley Data · 2024</span><h2>Real-World 3dBPP</h2><p>${t('4 种策略 × 12 组公开实例。单次运行比较用箱数、重量约束、空间位置与底面支撑。','Four strategies on twelve public cases. Compare bin counts, weight, position and support.')}</p><button class="primary" onclick="runPublic()">▶ ${t('开始 48 项测试','Run 48 tests')}</button>`
   return
 }
 const {task,results}=publicRows[caseIndex],r=results[methodIndex]
 const reason={bins:t('箱数不合规','Bin limit'),manifest:t('清单未完成','Incomplete'),affinity:t('未满足同箱','Affinity'),position:t('位置错误','Position'),incompatible:t('互斥','Conflict'),weight:t('超重','Overweight'),bounds:t('越界','Bounds'),rotation:t('方向','Rotation'),collision:t('重叠','Overlap')}
 $('caseInfo').innerHTML=`<div class="flex"><h3>${task.name}</h3><em class="push">${r.miner}</em></div>
 <p>${eligibleCase(r)?t('题目约束通过','Feasible'):!r.boxes.length?t('未找到完整解','No complete solution'):r.errors.map(k=>reason[k]||k).join(' · ')} · ${r.ms.toFixed(1)} ms</p>
 ${r.boxes.length?`<canvas id="caseCanvas"></canvas>
 <div class="flex"><button class="mini" onclick="changeCaseBox(-1)">‹</button>BOX ${caseBox+1} / ${r.boxes.length}<button class="mini" onclick="changeCaseBox(1)">›</button><small class="push">${t('拖动旋转','Drag to rotate')}</small></div>`:''}
 ${[[t('箱体规格','Bin'),task.size.join(' × ')],[t('整题利用率','Utilization'),r.boxes.length?pct(r.fill):'—'],[t('底面支撑不足','Missing support'),r.boxes.length?r.unsupported.length:'—'],[t('重量限制','Weight limit'),task.cap||'—'],[t('目标重心','Target center'),task.target.join(', ')||'—'],[t('各箱重心偏移','Center error'),r.offset.join(' / ')||'—']].map(([k,v])=>`<div class="bid">${k}<strong class="push">${v}</strong></div>`).join('')}
 ${r.boxes.length?`<p class="hint">${t('红色表示底面未被完全支撑。','Red indicates incomplete support.')}</p>`:''}
 <small class="digest">SHA-256 · ${task.sha256}</small>`
 const canvas=$('caseCanvas')
 if(canvas){
   canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
   canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){
     benchAngle+=e.movementX*.012
     benchLift=Math.max(.05,Math.min(1.53,benchLift+e.movementY*.01))
     drawCase()
   }}
   drawCase()
 }
}
let benchAngle=-.68,benchLift=.55
function changeCaseBox(d){
 const n=publicRows[caseIndex].results[methodIndex].boxes.length
 caseBox=(caseBox+n+d)%n;publicScreen()
}
function drawCase(){
 const c=$('caseCanvas')
 if(!c)return
 const {task,results}=publicRows[caseIndex],r=results[methodIndex]
 drawBox(c,r.boxes[caseBox],null,{size:task.size,angle:benchAngle,lift:benchLift,unsupported:r.unsupported})
}
window.addEventListener('resize',drawCase)

let section=0,copies=0,award=0,race=null,historyLog=[],clock=0,paused=false
const ratio=n=>(100*n).toFixed(2)+'%'
const errorName=k=>({
 collision:t('商品重叠','Overlap'),list:t('遗漏商品','Missing item'),bounds:t('越界','Out of bounds'),
 mass:t('超重','Overweight'),support:t('缺少支撑','Unsupported'),solo:t('需要独立包装','Requires own carton'),fragile:t('易碎品受压','Fragile load'),review:t('算法分歧','Check disputed'),empty:t('空箱','Empty carton'),shape:t('尺寸错误','Invalid size')
})[k]
function tabs(){
 $('tabs').innerHTML=[[0,t('装箱竞技场','Arena')],[1,t('子网竞赛','Network')],[4,t('多轮实验','Trials')],[5,t('商业价值','Economics')]].map(([i,s])=>
  `<button class="${section===i?'on':''}" onclick="showPage(${i})">${s}</button>`).join('')
}
function showPage(i){
 if(race&&i!==1)finishRound()
 pauseFilm()
 section=i
 $('app').hidden=i!==0
 $('desk').hidden=i===0
 tabs()
 if(i===1)network()
 if(i===4)evolution()
 if(i===5)economics()
 if(i===0)draw()
}
function activePlan(){return pick<0?result.base:result.rows[pick]}
function startRound(){
 if(race)return
 counts=readCounts()
 counts.forEach((v,i)=>$('q'+i).value=v)
 if(fault==='mass'&&Pack.order(counts).reduce((s,p)=>s+p.g,0)<=20000)fault='collision'
 race=Pack.steps(counts,fault,copies,policy)
 historyLog=[]
 paused=false
 showPage(1)
 tickRound()
}
function tickRound(fast=false){
 clearTimeout(clock)
 if(!race)return
 const now=performance.now(),{value,done}=race.next(),ms=performance.now()-now
 historyLog.push({...done?{name:'Rewards'}:value,ms})
 if(done){
   result={...value,events:historyLog}
   race=null
   award=basePage=0
   choose(0)
 }else if(!fast)clock=setTimeout(tickRound,460)
 if(!fast)network()
}
function finishRound(){
 while(race)tickRound(true)
 if(section===1)network()
}
function pauseRound(){
 paused=!paused
 if(paused){clearTimeout(clock);network()}else tickRound()
}
function describe(e){
 if(e.bad?.length)return e.bad.map(errorName).join(' · ')
 if(e.name==='Validator')return t('复核并合并等价方案','Verify and group')
 if(e.name==='Rewards')return t('完成平方计分','Weights assigned')
 return (e.iteration?'#'+e.iteration+' · ':'')+money(e.cost)
}
function network(){
 const log=race?historyLog:result.events,last=log.at(-1)
 const miners=[...labNames,'Probe',...Array.from({length:copies},(_,i)=>'Echo '+(i+1))]
 const done=!race
 const times=log.map(e=>e.ms)
 const node=(x,y,name,sub,state='',idx=-1)=>`<g class="node ${state}" ${idx>=0?'tabindex="0" role="button" onclick="nodeDetail('+idx+')" onkeydown="if(event.key===&quot;Enter&quot;)nodeDetail('+idx+')"':''} transform="translate(${x} ${y})">
 ${idx>=0?progressRing(name,log):''}<rect x="-70" y="-26" width="140" height="52" rx="10"/>
 <text y="-4">${name}</text><text y="14" class="secondary">${sub}</text></g>`
 const H=miners.length*69,Y=H/2
 const positions=miners.map((n,i)=>34+i*69)
 const wires=positions.map((y,i)=>`<path class="${last?.name===miners[i]?'pulse':''}" d="M150 ${Y} C205 ${Y} 192 ${y} 245 ${y} M385 ${y} C440 ${y} 430 ${Y} 473 ${Y}"/>`).join('')
 const entries=miners.map((n,i)=>{
   const event=log.findLast(e=>e.name===n)
   return node(315,positions[i],n,event?(event.bad?.length?t('无效','Rejected'):describe(event)):t('等待','Pending'),event?.bad?.length?'failed':last?.name===n?'current':event?'passed':'',i)
 }).join('')
 const curves=log.filter(e=>e.cost).map(e=>e.cost)
 const floor=Math.min(...curves),span=(curves[0]-floor)||1
 let best=Infinity
 const points=curves.map((v,i)=>{best=Math.min(best,v);return [8+564*i/Math.max(1,curves.length-1),12+64*(curves[0]-best)/span]})
 const board=miners.map(n=>log.findLast(e=>e.name===n)).filter(e=>e&&!e.bad?.length).sort((a,b)=>a.cost-b.cost)
 $('desk').innerHTML=`<nav><div><span class="tag">02 / NETWORK</span><h1>${t('子网竞赛','Subnet competition')}</h1></div>
 <span class="push">${counts.reduce((a,b)=>a+b)} ${t('件商品','items')} · ${miners.length} ${t('个节点参赛','miner nodes')}</span>
 ${done?`<button onclick="showPage(0)">${t('查看装箱','Packing')}</button><button id="copies" onclick="demoCopies()">${copies?t('移除副本','Remove copies'):t('模拟两个副本','Add two copies')}</button><button class="primary" onclick="startRound()">${t('重新竞赛','Run again')}</button>`:`<button onclick="pauseRound()">${paused?t('继续','Resume'):t('暂停','Pause')}</button><button onclick="finishRound()">${t('直接结算','Finish now')}</button>`}</nav>
 <div class="columns"><section class="panel">
 <div class="flex"><h3>${t('任务流转','Task flow')}</h3><small class="push">${t('本地串行模拟','Local sequential simulation')}</small></div>
 <div class="mapscroll"><svg class="map" viewBox="0 0 815 ${H}">
 ${flowPaths(positions,miners,last,Y,done)}
 <g class="links">${wires}<path class="${done?'pulse':''}" d="M613 ${Y} H667"/></g>
 ${node(80,Y,t('订单','Order'),t('基准 ','Base ')+(log[0]?money(log[0].cost):'—'),'passed')}${entries}
 ${node(543,Y,'Validator',done?t('已验证','Verified'):t('几何与费用','Geometry & cost'),last?.name==='Validator'?'current':done?'passed':'')}
 ${node(737,Y,t('激励','Rewards'),done?result.groups.length+t(' 组有效方案',' groups'):t('等待结算','Pending'),done?'current':'')}
 </svg></div>
 <div class="toolrow status"><small>${t('点击矿工节点查看计算详情','Select a miner node for details')}</small></div>
 <div class="toolrow status"><button class="mini" id="readChain" onclick="readTestnet()"></button><small id="proofBlock"></small><small>${t('仅查询已确认区块，矿工与权重仍为本地模拟。','Finalized head only. Miners and weights are local.')}</small></div>
 <div id="nodeDetail"></div>
 <div class="flex"><h3>${t('当前最低有效成本','Best valid cost')}</h3><b class="push"><em>${curves.length?money(best):'—'}</em></b></div>
 <svg class="curve" viewBox="0 0 580 90"><polyline fill="none" stroke-width="2.5" points="${points.map(p=>p.join(',')).join(' ')}"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</svg>
 <small>${t('按候选提交及搜索检查点排列，包含基准回退。','Candidate and search checkpoints, including baseline fallback.')}</small>
 </section><aside class="panel"><div class="flex"><h3>${t('有效报价','Valid bids')}</h3><small class="push">${done?t('已结算','Settled'):paused?t('已暂停','Paused'):t('实时计算','Running')}</small></div>
 ${board.map((e,i)=>`<div class="bid"><em>0${i+1}</em>${e.name}<strong class="push">${money(e.cost)}</strong></div>`).join('')}
 <div class="flex loghead"><strong>${t('事件记录','Event log')}</strong><small class="push">${times.reduce((a,b)=>a+b,0).toFixed(2)} ms</small></div>
 <div class="events">${log.slice().reverse().map(e=>`<div class="${e.bad?.length?'red':''}"><strong>${e.name}</strong> ${describe(e)}<small class="push">${e.ms.toFixed(2)} ms</small></div>`).join('')}</div>
 <p class="hint">${t('每步耗时为本机实测，精度受浏览器限制。展示间隔与暂停不计时。','Local timings exclude display delays and pauses. Browser precision applies.')}</p>
 </aside></div>`
 chainStatus()
 if(nodeIndex>=0&&miners[nodeIndex])nodeDetail(nodeIndex)
}
function demoCopies(){
 copies=copies?0:2
 run(0)
 network()
}

'use strict'
// No wallet, order data or extrinsics. Request a single finalized block.
const testEndpoint='wss://test.finney.opentensor.ai:443'
function finalizedBlock(){
 return new Promise((resolve,reject)=>{
  const ws=new WebSocket(testEndpoint)
  const timer=setTimeout(()=>finish(new Error('RPC timeout')),9000)
  function finish(error,value){
   clearTimeout(timer)
   ws.onclose=ws.onerror=ws.onmessage=null
   ws.close()
   if(error)reject(error)
   else resolve(value)
  }
  const ask=(id,method,params=[])=>ws.send(JSON.stringify({jsonrpc:'2.0',id,method,params}))
  ws.onerror=e=>finish(new Error(e.message||'RPC unavailable'))
  ws.onclose=()=>finish(new Error('Disconnected'))
  let hash
  ws.onopen=()=>ask(1,'chain_getFinalizedHead')
  ws.onmessage=e=>{
   try{
    const {id,result:r}=JSON.parse(e.data)
    if(id===1&&/^0x[0-9a-f]{64}$/i.test(r)){
     hash=r
     ask(2,'chain_getHeader',[hash])
    }else if(id===2&&hash&&/^0x[0-9a-f]+$/i.test(r?.number)){
     finish(null,{url:testEndpoint,block:parseInt(r.number,16),hash,time:new Date().toISOString()})
    }else finish(new Error('Invalid RPC result'))
   }catch(ex){finish(ex)}
  }
 })
}
let chainState=null
function chainStatus(){
 const el=document.getElementById('readChain')
 if(!el)return
 el.disabled=chainState==='loading'
 el.textContent=chainState==='loading'?t('查询中…','Checking…'):chainState==='failed'?t('连接失败 · 重试','Failed · Retry'):chainState?t('刷新测试网','Refresh testnet'):t('只读查询测试网','Read testnet')
 const status=document.getElementById('proofBlock')
 status.textContent=chainState?.hash?'#'+chainState.block+' · '+new Date(chainState.time).toLocaleTimeString():''
 status.title=chainState?.hash||testEndpoint
}
async function readTestnet(){
 chainState='loading';chainStatus()
 try{chainState=await finalizedBlock()}catch{chainState='failed'}
 chainStatus()
}
if(typeof module!=='undefined'&&require.main===module)finalizedBlock().then(console.log,e=>{console.error(e.message);process.exitCode=1})

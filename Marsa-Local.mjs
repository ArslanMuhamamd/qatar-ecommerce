// Run with Node from the qatar-ecommerce project root. No installation needed.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {connect} from 'node:net';
import {setTimeout as pause} from 'node:timers/promises';
const socialTest = process.argv.includes('--social-test');
const managerTest = socialTest || process.argv.includes('--manager-test');
const festivalTest = managerTest || process.argv.includes('--festival-test');
const occasionTest = festivalTest || process.argv.includes('--occasion-test');
const settingsTest = occasionTest || process.argv.includes('--settings-test');
const scheduleTest = settingsTest || process.argv.includes('--schedule-test');
const transferTest = scheduleTest || process.argv.includes('--transfer-test');
const giftTest = transferTest || process.argv.includes('--gift-test');
const testOrders = giftTest || process.argv.includes('--order-test');
const serverPort = socialTest ? 5008 : managerTest ? 5007 : festivalTest ? 5006 : occasionTest ? 5005 : settingsTest ? 5004 : scheduleTest ? 5003 : transferTest ? 5002 : giftTest ? 5001 : 5000;
const clientPort = socialTest ? 5181 : managerTest ? 5180 : festivalTest ? 5179 : occasionTest ? 5178 : settingsTest ? 5177 : scheduleTest ? 5176 : transferTest ? 5175 : giftTest ? 5174 : 5173;
const api='http://127.0.0.1:'+serverPort;
const vite='node_modules/vite/bin/vite.js';
const children=new Set();
let stopping=false;
function finish(code) {
  if(stopping) return;
  stopping=true;
  for(const child of children) if(child.exitCode===null) child.kill();
  process.exitCode=code;
}
process.on('SIGINT',()=>finish(0));
process.on('SIGTERM',()=>finish(0));
function launch(cwd,args,env,onReady,onIsolated) {
  const proc=spawn(process.execPath,args,{cwd,env:{...process.env,...env},stdio:cwd==='server'?['inherit','pipe','inherit']:'inherit'});
  children.add(proc);
  if(onReady){
    let tail='';
    proc.stdout.on('data', chunk=>{
      process.stdout.write(chunk);
      tail=(tail+chunk.toString()).slice(-1024);
      if(tail.includes('MARSA ORDER TEST ACTIVE'))onIsolated();
      if(tail.includes('LOCAL TEST ADMIN READY'))onReady();
    });
  }
  proc.once('error',e=>{console.error(e.message);finish(1)});
  proc.once('exit',code=>{
    children.delete(proc);
    if(!stopping){console.log(cwd+' stopped.');finish(code??1)}
  });
}
function listening(host,port){
  return new Promise(resolve=>{
    const socket=connect({host,port});
    function end(ok){socket.destroy();resolve(ok)}
    socket.once('connect',()=>end(true)).once('error',()=>end(false)).setTimeout(900,()=>end(false));
  });
}
async function products(){
  const r=await fetch(api+'/api/products',{redirect:'error',signal:AbortSignal.timeout(2500)});
  if(!r.ok) throw Error('API HTTP '+r.status);
  const data=await r.json();
  if(!Array.isArray(data)) throw Error('Unexpected product response');
  const featured=data.filter(p=>p.isFeatured===true);
  return {active:data.length,featured:featured.length};
}
async function start(){
  const occupied=[];
  for(const port of [serverPort,clientPort]){
    if(await listening('127.0.0.1',port)||await listening('::1',port)) occupied.push(port);
  }
  if(occupied.length){
    console.log('Already running on port(s): '+occupied.join(', '));
    if(!giftTest && occupied.includes(serverPort))console.log('Local API',await products());
    console.log('Existing services left untouched.');
    return;
  }
  for(const file of ['server/server.js','server/config/localCatalog.mjs','client/'+vite]){
    if(!existsSync(file)) throw Error('Missing '+file+' — run from the project root with dependencies installed.');
  }
  if(process.platform!=='win32')throw Error('Local demo requires Windows.');
  if(stopping)return;
  let ready=false;
  let isolated = !testOrders;
  launch('server',['server.js'],{
    MARSA_OCCASIONS:occasionTest?'1':'0',
    MARSA_DELIVERY_SETTINGS:settingsTest?'1':'0',
    MARSA_SCHEDULE:scheduleTest?'1':'0',
    PORT:String(serverPort), MARSA_GIFT_TRANSFER:transferTest?'1':'0',
    ...(giftTest ? {CLIENT_URL:'http://localhost:'+clientPort} : {}), NODE_ENV:'development', MARSA_CATALOG:'1', MARSA_DEMO:'0',
    LOCAL_TEST_DB:'true', RENDER:'false', MARSA_ORDER_TEST:testOrders?'1':'0',
    ...(testOrders ? {RESEND_API_KEY:''} : {})
  },()=>{ready=true},()=>{isolated=true});
  let last='Waiting for database';
  for(let i=0;i<120&&!stopping;i++){
    await pause(500);
    if(stopping)return;
    let counts;
    try{counts=await products()}catch(e){last=e.message;continue}
    last=JSON.stringify(counts);
    if(!ready)continue;
    if(!isolated)throw Error('Order test mode not confirmed. Check the local catalog patch.');
    console.log('Local API',counts);
    if(!stopping)launch('client',[vite,'--host','localhost','--port',String(clientPort),'--strictPort'],{VITE_API_URL:api,NODE_ENV:'development'});
    return;
  }
  if(!stopping)throw Error('Catalog was not ready. Last response: '+last);
}
start().catch(e=>{console.error(e.message);finish(1)});

// Only this fixed, same-origin API uses the Worker. Credentials stay in request scope.
// There are no logs, token storage, user-supplied URLs or forwarding of client headers.
const apiRoot="https://tmproxy.com/api/proxy/";
const actions={regions:"location",current:"get-current-proxy",rotate:"get-new-proxy"};
const ip=value=>{
  if(typeof value!=="string")return "";
  if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)&&value.split(".").every(v=>Number(v)<=255))return value;
  if(/^[a-f\d:.]{2,45}$/i.test(value)&&value.includes(":")){
    try{return new URL("https://["+value+"]/").hostname.slice(1,-1)}catch{}
  }
  return "";
};
function address(value){
  if(typeof value!=="string")return "";
  const match=/^(?:[a-z0-9][a-z0-9.-]{0,252}|\[[a-f\d:.]+\]):(\d{1,5})$/i.exec(value);
  return match&&Number(match[1])>0&&Number(match[1])<=65535?value:"";
}
function waitTime(seconds){
  return Number.isSafeInteger(seconds)&&seconds>0&&seconds<=86400?seconds:0;
}
async function callTMProxy(action,key,region,signal){
  if(!Object.hasOwn(actions,action))throw Error("Invalid action");
  const body={};
  if(action!=="regions"){
    if(!key||key.length>512||/\s/.test(key))throw Error("Missing or invalid key");
    body.api_key=key;
  }
  if(action==="rotate"){
    if(!Number.isSafeInteger(region)||region<0)throw Error("Invalid region");
    body.id_location=region;
    body.id_isp=0;
  }
  const response=await fetch(apiRoot+actions[action],{
    method:"POST",redirect:"error",signal,
    headers:{Accept:"application/json","Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
  if(response.status===429)return {error:"limit",wait:waitTime(Number(response.headers.get("Retry-After")))};
  if(response.status===401||response.status===403)return {error:"denied"};
  if(!response.ok)return {error:"service"};
  const {code,data}=await readJSON(response,131072);
  // Do not propagate raw responses, usernames, passwords or provider error strings.
  const wait=waitTime(Number(data?.next_request));
  if(code!==0&&code!=="0")return {error:wait?"limit":"rejected",wait};
  if(action==="regions"){
    const regions=Array.isArray(data?.locations)?data.locations.filter(r=>
      Number.isSafeInteger(r?.id_location)&&r.id_location>0&&typeof r.name==="string"&&r.name.trim()
    ).map(r=>({id:r.id_location,name:r.name.trim().slice(0,90)})):[];
    return regions.length?{regions}:{error:"regions"};
  }
  const result={publicIP:ip(data?.public_ip),http:address(data?.https),socks:address(data?.socks5),wait};
  return result.publicIP||result.http||result.socks?result:{error:"empty",wait};
}

async function readJSON(message,limit){
  if(!message.body)throw Error("Missing body");
  const reader=message.body.getReader();
  const decoder=new TextDecoder();
  let text="",bytes=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>limit){
        await reader.cancel();
        throw Error("Too large");
      }
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  }finally{reader.releaseLock()}
}
function send(value,status=200){
  return new Response(JSON.stringify(value),{status,headers:{
    "Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store",
    "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"
  }});
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(!url.pathname.startsWith("/api/tmproxy/"))return env.ASSETS.fetch(request);
    const action=url.pathname.slice("/api/tmproxy/".length);
    if((action!=="status"&&!Object.hasOwn(actions,action))||url.search)return send({error:"invalid"},404);
    if(request.method!=="POST"||request.headers.get("Origin")!==url.origin||
      request.headers.get("X-Eri-Request")!=="1"||
      request.headers.get("Content-Type")!=="application/json")return send({error:"invalid"},403);

    let data;
    try{data=await readJSON(request,2048)}catch{return send({error:"invalid"},400)}
    if(!data||typeof data!=="object"||Array.isArray(data))return send({error:"invalid"},400);
    // No API credentials or additional parameters may come from a browser.
    const fields=action==="rotate"?["region","confirmed"]:[];
    if(Object.keys(data).some(field=>!fields.includes(field)))return send({error:"invalid"},400);
    if(action==="rotate"&&(data.confirmed!==true||!Number.isSafeInteger(data.region)||data.region<0))return send({error:"invalid"},400);
    const key=action!=="regions"&&typeof env.TMPROXY_API_KEY==="string"?env.TMPROXY_API_KEY.trim():"";
    const configured=Boolean(key&&key.length<=512&&!/\s/.test(key));
    if(action==="status")return send({configured});
    if(action!=="regions"&&!configured)return send({error:"unavailable"});
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),11000);
    try{
      return send(await callTMProxy(action,key,data.region,controller.signal));
    }catch{
      return send({error:controller.signal.aborted?"timeout":"service"});
    }finally{clearTimeout(timer)}
  }
};

import {modes,viaKinds,viaLabels,stateOf,stateNames,fold,match,uniqueKey,localProfile,cleanRecord,columns,parseInput,addRecords,fieldValue,filterExport,serialize} from "./records.js";
import {createTools} from "./tools.js?v=9";
import {initTMProxy} from "./tmproxy.js?v=12";
import {startStorage,persist} from "./storage.js?v=10";

const all=(query,parent=document)=>Array.from(parent.querySelectorAll(query));
const qs=(query,parent=document)=>parent.querySelector(query);
const on=(id,fn,event="click")=>$(id).addEventListener(event,fn);
const show=(id,visible)=>$(id).classList.toggle("hide",!visible);
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const count=(rows,fn)=>rows.reduce((s,r)=>s+Number(Boolean(fn(r))),0);
const num=v=>v.toLocaleString("vi-VN");
const day=new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric"});
const when=iso=>iso?day.format(new Date(iso)):"—";
const val=id=>$(id).value;
const asText=(id,v)=>setTxt(id,typeof v==="number"?num(v):v);
const stamp=()=>new Date().toLocaleTimeString("vi-VN",{hour12:false});
const gap=()=>new Promise(done=>setTimeout(done,0));
const badge=(label,cl="")=>'<span class="badge '+cl+'">'+esc(label)+'</span>';
const icon=n=>'<i data-ico="'+n+'"></i>';
const problem=e=>{const m=e?.message||"Không hoàn thành được thao tác.";toast(m);writeLog("ERROR",m)};
const setHTML=(id,s)=>{$(id).innerHTML=s;veIco($(id))};
const pages={
 "tu-dong":["Tự động","Hẹn giờ và theo dõi mục tiêu"],"tien-ich":["Tiện ích","Công cụ trên thiết bị này"],
 tongquan:["Tổng quan","Dữ liệu trên thiết bị này"],chay:["Chạy","Tiến trình đã lưu"],farm:["Farm nhân sâm","Thông tin vật phẩm"],
 "px-xoay":["Proxy xoay","Quản lý nguồn"],"px-rieng":["Proxy riêng","Quản lý nguồn"],"px-free":["Proxy free","Quản lý nguồn"],
 "px-device":["Proxy mạng máy","Quản lý nguồn"],"px-tor":["Mạng Tor","Quản lý nguồn"],
 acc:["Tài khoản","Danh sách và nhóm"],nhap:["Nhập acc","Nạp acc có sẵn vào kho"],
 kiemtra:["Kiểm tra máy","Khả năng của trình duyệt"],gioithieu:["Giới thiệu","Tác giả và cách dùng"]
};
let records=[],storeMode,where="tongquan",currentRoute="tongquan",groupNames=[],popup=null,returnFocus;
let filtered=[],scheduleMode="",stateSearch="",modeSearch="",selected=new Set();
let stopImport=false,busy=false,editing=null;
let currentLog=[],deletion=null;
const compactHeader=matchMedia("(max-width: 1130px)");
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function keepTabVisible(strip,tab,animate=false){
  if(!tab||strip.hidden||$("sideNav").hidden)return;
  const box=strip.getBoundingClientRect(),current=tab.getBoundingClientRect();
  const margin=12;
  if(current.left<box.left+margin||current.right>box.right-margin){
    const left=strip.scrollLeft+current.left-box.left+(current.width-box.width)/2;
    strip.scrollTo({left,behavior:animate&&!reducedMotion.matches?"smooth":"instant"});
  }
}
function alignTabs(animate=false){
  for(const id of ["mainTabs","sourceTabs"])keepTabVisible($(id),qs(".on",$(id)),animate);
}
function setNav(open){
  $("sideNav").hidden=!open;
  $("btnToggle").setAttribute("aria-expanded",String(open));
  $("btnToggle").title=open?"Thu gọn menu":"Mở menu";
  $("btnToggle").setAttribute("aria-label",$("btnToggle").title);
  if(open)alignTabs();
}
function initNav(){setNav(readPref("eriTabsCollapsed")!=="1")}
on("btnToggle",()=>{
  const open=$("sideNav").hidden;
  setNav(open);writePref("eriTabsCollapsed",open?"0":"1");
});
function setSupport(open){
  $("support").classList.toggle("open",open);
  $("helpToggle").setAttribute("aria-expanded",String(open));
}
on("helpToggle",()=>setSupport(!$("support").classList.contains("open")));
compactHeader.addEventListener("change",()=>setSupport(false));
document.addEventListener("pointerdown",e=>{if(!e.target.closest("#support"))setSupport(false)});
document.addEventListener("focusin",e=>{if(!e.target.closest("#support"))setSupport(false)});
window.addEventListener("resize",()=>alignTabs());
for(const strip of all(".tabstrip")){
  strip.addEventListener("keydown",e=>{
    if(!["Home","End","ArrowLeft","ArrowRight"].includes(e.key))return;
    const buttons=all("button",strip),i=buttons.indexOf(e.target);
    if(i===-1)return;
    e.preventDefault();
    const dest=e.key==="Home"?0:e.key==="End"?buttons.length-1:
      (i+(e.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
    buttons[dest].focus({preventScroll:true});
    keepTabVisible(strip,buttons[dest],true);
  });
}
function theme(dark){
  document.documentElement.classList.toggle("dark",dark);
  $("btnTheme").setAttribute("aria-pressed",String(dark));
  $("btnTheme").title=dark?"Chuyển sang giao diện sáng":"Chuyển sang giao diện tối";
  setHTML("btnTheme",icon(dark?"sun":"moon"));
  qs('meta[name="theme-color"]').content=dark?"#17132e":"#302653";
}
on("btnTheme",()=>{const d=!document.documentElement.classList.contains("dark");theme(d);writePref("ptgTheme",d?"dark":"light")});
const tmProxy=initTMProxy();
function go(key,remember=true){
  const route=key;
  if(/^(tu-dong|tien-ich)\//.test(key))key=key.split("/")[0];
  if(!Object.hasOwn(pages,key))key="tongquan";
  currentRoute=key==="tu-dong"||key==="tien-ich"?route:key;
  if(where==="px-xoay"&&key!==where)tmProxy.leave();
  if(key==="px-xoay"&&where!==key)tmProxy.enter();
  where=key;
  const section=key.startsWith("px-")?"sources":key;
  for(const sec of all(".page"))sec.classList.toggle("hide",sec.dataset.page!==section);
  for(const el of all("nav [data-go]")){
    const active=el.dataset.go===key||el.classList.contains("nitem")&&el.dataset.go==="px-xoay"&&key.startsWith("px-");
    el.classList.toggle("on",active);
    if(active)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");
  }
  setTxt("pgTitle",pages[key][0]);setTxt("pgCrumb",pages[key][1]);
  const showSources=key.startsWith("px-");
  $("sourceTabs").hidden=!showSources;
  const proxyTab=qs('[aria-controls="sourceTabs"]');
  proxyTab.setAttribute("aria-expanded",String(showSources));
  if(showSources)proxyTab.removeAttribute("aria-current");
  alignTabs(remember);
  if(remember){
    if(location.hash.slice(1)!==currentRoute)history.pushState(null,"","#"+currentRoute);
    $("pgTitle").focus({preventScroll:true});
  }
  writePref("ptgTrang",key);
  $("content").scrollTop=0;
  renderPage();
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("button[data-go]");
  if(btn)go(btn.dataset.go);
});
const methodButtons=all("#guestDialog [data-method]");
const gameMethods=new Set(methodButtons.map(button=>button.dataset.method));
function openMethod(method){
  if(!gameMethods.has(method))return;
  show("guideURL",false);
  for(const b of methodButtons){
    const selected=b.dataset.method===method;
    b.setAttribute("aria-pressed",String(selected));
    $(b.getAttribute("aria-controls")).hidden=!selected;
  }
  if(popup!=="guestDialog")modal("guestDialog","guestClose");
  qs(".mbody",$("guestDialog")).scrollTop=0;
  if(location.hash!=="#"+method)history.replaceState(null,"","#"+method);
}
function showRoute(fallback){
  const key=location.hash.slice(1);
  if(key==="ho-so"){
    if(popup!=="profileDialog"){go("tongquan",false);openLocalProfile()}
    return;
  }
  if(gameMethods.has(key)){
    if(popup!=="guestDialog")go("tongquan",false);
    openMethod(key);
  }else{
    closePanel();
    go(key||fallback,false);
  }
}
window.addEventListener("popstate",()=>showRoute("tongquan"));
for(const btn of methodButtons)btn.addEventListener("click",()=>openMethod(btn.dataset.method));
for(const btn of all(".jsGuest"))btn.addEventListener("click",()=>openMethod("guest"));
on("goVng",()=>{
  openMethod("guest-vng");
  qs('#guestDialog [data-method="guest-vng"]').focus({preventScroll:true});
});
on("shareMethod",()=>{
  const method=methodButtons.find(b=>b.getAttribute("aria-pressed")==="true").dataset.method;
  const url=new URL(location.pathname,location.origin);
  url.hash=method;
  const field=$("guideURL");
  field.value=url.href;
  show("guideURL",true);
  field.focus({preventScroll:true});
  field.select();
  field.scrollIntoView({block:"nearest"});
  return copyText(url.href);
});
on("guideURL",()=>$("guideURL").select());

function modal(id,first){
  if(popup)closePanel();
  popup=id;returnFocus=document.activeElement;
  show(id,true);show("mask",true);$("app").inert=true;
  qs(".mbody",$(id)).scrollTop=0;
  $(first).focus({preventScroll:true});
}
function closePanel(){
  if(!popup)return;
  if((popup==="guestDialog"&&gameMethods.has(location.hash.slice(1)))||
     (popup==="profileDialog"&&location.hash==="#ho-so")){
    history.replaceState(null,"","#"+currentRoute);
  }
  if(popup==="profileDialog"){
    $("profileNick").value="";
    $("pickProfile").replaceChildren();
  }
  if(popup==="sourceDialog")pendingVia=[];
  if(popup==="confirmBox")deletion=null;
  show(popup,false);show("mask",false);$("app").inert=false;
  popup=null;returnFocus?.focus({preventScroll:true});
}
on("mask",closePanel);
on("guestClose",closePanel);
for(const b of ["closeEdit","eCancel","xDong","cancelDelete"])on(b,closePanel);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    if(popup)closePanel();
    else if($("support").classList.contains("open")){setSupport(false);$("helpToggle").focus()}
    else if(notifyRinging)stopDoneRing(true);
  }
  if(e.key!=="Tab"||!popup)return;
  const focusable=all("button,input,select,textarea,a[href]",$(popup)).filter(el=>!el.disabled&&el.getClientRects().length);
  const first=focusable[0],last=focusable.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
on("notifyBtn",()=>toggleNotify().catch(problem));on("notifyTestBtn",()=>testNotify().catch(problem));on("notifyStopBtn",()=>stopDoneRing(true));
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener("message",e=>{if(e.data?.type==="PTG_STOP_RING")stopDoneRing()});
function sound(summary){
  if(notifyEnabled)notifyJobDone({running:false,id:Date.now(),...summary}).catch(()=>toast("Không thể phát âm báo."));
}
async function copyText(s){
  if(!s){toast("Chưa có nội dung để sao chép.");return}
  try{await navigator.clipboard.writeText(s);toast("Đã sao chép.")}
  catch{
    const box=document.createElement("textarea");box.value=s;box.className="clip";
    document.body.append(box);box.select();
    try{toast(document.execCommand("copy")?"Đã sao chép.":"Trình duyệt chặn sao chép.")}catch{toast("Không thể sao chép trên trình duyệt này.")}
    box.remove();
  }
}
function download(name,txt,ext="txt"){
  if(!txt){toast("Chưa có dữ liệu để tải.");return}
  const type=({txt:"text/plain",csv:"text/csv",ics:"text/calendar",json:"application/json",jsonl:"application/x-ndjson"})[ext];
  const url=URL.createObjectURL(new Blob([ext==="csv"?"\ufeff":"",txt],{type:type+";charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function visibleLogs(){
  return $("onlyErr").checked?currentLog.filter(l=>["WARN","ERROR"].includes(l.type)):currentLog;
}
function drawLogs(){
  const rows=visibleLogs();
  $("log").innerHTML=rows.map(l=>'<div class="ll t-'+l.type+'"><span class="dim">'+esc(l.time)+'</span> <span class="tg">'+l.type+'</span><span class="ink">'+esc(l.msg)+'</span></div>').join("")||
    '<div class="dim">'+($("onlyErr").checked?"Chưa ghi nhận lỗi.":"Nhật ký trống.")+'</div>';
  if($("autoScroll").checked)$("log").scrollTop=$("log").scrollHeight;
  $("copyLog").disabled=$("taiLog").disabled=!rows.length;
  $("clearLog").disabled=!currentLog.length;
}
function writeLog(type,msg){
  currentLog.push({time:stamp(),type,msg});
  if(currentLog.length>500)currentLog.shift();
  drawLogs();
}
function logText(){return visibleLogs().map(l=>l.time+" ["+l.type+"] "+l.msg).join("\n")}
on("onlyErr",drawLogs,"change");on("autoScroll",drawLogs,"change");
on("copyLog",()=>copyText(logText()));on("taiLog",()=>download("eri_nguyen_log.txt",logText()));
on("clearLog",()=>{currentLog=[];drawLogs()});
// This is a local list selection. Visiting VNG never creates a record or verifies a login.
let activeProfile=readPref("eriActiveProfile")||"";
function selectProfile(name){
  activeProfile=name;
  return storeMode!=="memory"&&writePref("eriActiveProfile",name);
}
function paintProfile(){
  const row=activeProfile&&records.find(r=>r.name===activeProfile);
  if(activeProfile&&!row)selectProfile("");
  for(const card of all(".profileLine")){
    qs(".profileName",card).textContent=row?(row.nick||row.name):"Chưa chọn";
    qs(".profileAction",card).textContent=row?"Đổi hồ sơ":records.length?"Chọn hồ sơ":"Thêm hồ sơ";
    card.classList.toggle("hasProfile",Boolean(row));
  }
}
function profileError(msg=""){
  setTxt("profileError",msg);
  $("profileNick").setAttribute("aria-invalid",String(Boolean(msg)&&!val("pickProfile")));
}
function updateProfileFields(){
  const adding=!val("pickProfile");
  show("newProfileFields",adding);
  setTxt("profileLabel",adding?"Lưu vào danh sách":"Chọn hồ sơ");
  profileError();
}
function openLocalProfile(){
  if(popup==="profileDialog")return;
  if(!storeMode){
    history.replaceState(null,"","#ho-so");
    return;
  }
  if(busy){toast("Đang lưu dữ liệu, vui lòng thử lại sau.");return}
  const select=$("pickProfile");
  const options=document.createDocumentFragment();
  options.append(new Option("＋ Thêm hồ sơ mới",""));
  for(const r of records){
    const label=r.nick&&r.nick!==r.name?r.nick+" · "+r.name:r.name;
    options.append(new Option(label,r.name));
  }
  select.replaceChildren(options);
  select.value=activeProfile;
  $("profileVia").value=where.startsWith("px-")?where.slice(3):"";
  $("profileNick").value="";
  show("savedChoices",records.length>0);
  show("unpick",Boolean(activeProfile));
  show("profileMemory",storeMode==="memory");
  updateProfileFields();
  modal("profileDialog","profileClose");
  history.replaceState(null,"","#ho-so");
}
async function saveProfile(){
  if(busy||!storeMode||popup!=="profileDialog")return;
  const picked=val("pickProfile");
  let row;
  try{
    row=picked?records.find(r=>r.name===picked):localProfile(val("profileNick"),records);
    if(!row)throw Error("Hồ sơ đã thay đổi. Hãy tải lại trang.");
  }catch(e){
    profileError(e.message);
    $(picked?"pickProfile":"profileNick").focus();
    return;
  }
  busy=true;
  $("saveProfile").disabled=true;
  try{
    if(!picked){
      row.via=val("profileVia");
      await saveRows([row,...records]);
    }
    const remembered=selectProfile(row.name);
    if(where==="acc"){
      selected.clear();
      stateSearch=modeSearch=$("accTim").value=$("grpSel").value="";
      offsets.accPages=Math.floor(records.indexOf(row)/100);
      $("accBody").closest(".tblwrap").scrollTop=0;
    }
    paintProfile();
    renderPage();
    if(popup==="profileDialog")closePanel();
    if(where==="acc")qs("#accBody .activeMark")?.scrollIntoView({block:"nearest"});
    const result=picked?"Đã chọn hồ sơ trên máy.":"Đã lưu hồ sơ vào danh sách trên máy.";
    toast(remembered?result:storeMode==="memory"?"Hồ sơ chỉ dùng trong thẻ này.":"Lựa chọn này chỉ có hiệu lực trong thẻ hiện tại.");
  }catch(e){
    if(popup==="profileDialog")profileError(e.message);
    else problem(e);
  }finally{
    busy=false;
    $("saveProfile").disabled=false;
  }
}
for(const button of all(".jsProfile"))button.addEventListener("click",openLocalProfile);
// Prepare the original tab for the visitor's return. Leave the external link and its navigation alone.
for(const link of all("a[data-portal]"))link.addEventListener("click",openLocalProfile);
on("profileClose",closePanel);
on("pickProfile",updateProfileFields,"change");
on("profileNick",()=>profileError(),"input");
on("profileNick",e=>{
  if(e.key==="Enter"&&!e.isComposing){e.preventDefault();saveProfile()}
},"keydown");
on("saveProfile",saveProfile);
on("unpick",()=>{
  if(busy)return;
  selectProfile("");
  paintProfile();renderPage();closePanel();
  toast("Đã bỏ chọn. Hồ sơ vẫn còn trong danh sách.");
});

function refresh(){
  paintProfile();
  groupNames=[...new Set(records.map(r=>r.group))].sort((a,b)=>a.localeCompare(b,"vi"));
  for(const id of ["grpSel","runGroup","farmGroup","groupList"]){
    const prior=val(id);
    $(id).replaceChildren(...(id==="groupList"?[]:[new Option("Tất cả nhóm","")]),...groupNames.map(name=>new Option(name,name)));
    if(groupNames.includes(prior))$(id).value=prior;
  }
  const counts={quest:0,role:0,start:0,none:0};
  const proxyCounts=Object.fromEntries(viaKinds.map(k=>[k,0]));
  let full=0,fast=0;
  for(const r of records){
    counts[stateOf(r)]++;
    if(r.mode==="mode3")full++;
    if(r.mode==="mode1")fast++;
    if(Object.hasOwn(proxyCounts,r.via))proxyCounts[r.via]++;
  }
  const size=records.length;
  const summary={nAcc:size,sTotal:size,sM2:full,sM1:fast,sGroups:groupNames.length,jMade:counts.quest,jStart:counts.start,jRole:counts.role,jLeft:counts.none,
    cntRot:proxyCounts.xoay,cntPri:proxyCounts.rieng,pxLive:proxyCounts.free,pxDevice:proxyCounts.device,pxTor:proxyCounts.tor,
    nProxy:Object.values(proxyCounts).reduce((a,b)=>a+b,0)};
  for(const [id,v] of Object.entries(summary))asText(id,v);
  const pct=size?Math.round(counts.quest*100/size):0;
  $("barFill").style.width=pct+"%";$("barFill").parentElement.setAttribute("aria-valuenow",String(pct));
  setTxt("jobHead",size?num(counts.quest)+"/"+num(size)+" acc đã cày tân thủ · "+pct+"%":"Chưa có dữ liệu");
  qs('[data-page="tongquan"] .hint').textContent=size?"Tiến trình dựa trên dữ liệu đã lưu. Chọn Chạy để xem theo nhóm.":"Nhập danh sách để xem tiến trình của từng nhóm.";
  renderPage();
}
const toolbox=createTools({openLocalProfile,go,download,copyText,toast,
  alertUser:msg=>{
    if(!notifyEnabled)return;
    playDoneTone(false).catch(()=>{});
    if("Notification" in window&&Notification.permission==="granted"){
      ensureNotifySw().then(reg=>reg?.showNotification("Đến giờ kiểm tra",{
        body:msg,tag:"eri-local-reminder",icon:"./logo/meo-192.png"
      })).catch(()=>{});
    }
  }
});
function renderPage(){
  toolbox.display(currentRoute,activeProfile?records.find(r=>r.name===activeProfile):null,records.length);
  if(where==="tongquan")drawLogs();
  if(where==="acc")drawList();
  if(where==="chay")drawRun();
  if(where==="farm")drawFarm();
  if(where.startsWith("px-"))drawSource(where.slice(3));
}
const offsets={};
function paginate(data,id,body,paint,columnsCount,emptyText,again){
  const size=100,nPages=Math.max(1,Math.ceil(data.length/size));
  const index=offsets[id]=Math.max(0,Math.min(nPages-1,offsets[id]||0));
  const sample=data.slice(index*size,(index+1)*size);
  setHTML(body,sample.length?sample.map((r,i)=>paint(r,i+size*index)).join(""):'<tr><td colspan="'+columnsCount+'"><div class="empty">'+emptyText+'</div></td></tr>');
  const panel=$(id);show(id,nPages>1);
  if(nPages>1){
    panel.innerHTML='<button class="btn line sm" '+(index?"":"disabled")+'><span class="ink">Trang trước</span></button><span>Trang '+(index+1)+' / '+nPages+'</span><button class="btn line sm" '+(index+1<nPages?"":"disabled")+'><span class="ink">Trang sau</span></button>';
    all("button",panel).forEach((btn,i)=>btn.onclick=()=>{offsets[id]=index+(i?1:-1);again();$(body).closest(".tblwrap").scrollTop=0});
  }
}

function groupFilter(rows,group){
  return group?rows.filter(r=>r.group===group):rows;
}
function drawRun(){
  let subset=groupFilter(records,val("runGroup"));
  if(scheduleMode)subset=subset.filter(r=>r.mode===scheduleMode);
  if(val("runState"))subset=subset.filter(r=>stateOf(r)===val("runState"));
  const total=k=>subset.some(r=>r[k]!==null)?subset.reduce((s,r)=>s+(r[k]||0),0):"—";
  for(const [id,v] of Object.entries({runTotal:subset.length,runRole:count(subset,r=>r.roleId),runDone:count(subset,r=>r.quests),runTTA:count(subset,r=>r.ttaVerified),
    runSkate:count(subset,r=>r.vanTruot),runGems:total("daQuy"),runGold:total("vang"),runSam:count(subset,r=>r.coSam)}))asText(id,v);
}
all("#modes button").forEach(b=>b.onclick=()=>{
  scheduleMode=b.dataset.m;
  for(const el of all("#modes button")){el.classList.toggle("on",el===b);el.setAttribute("aria-pressed",String(el===b))}
  drawRun();
});
on("runGroup",drawRun,"change");on("runState",drawRun,"change");
on("showRun",()=>{
  $("grpSel").value=val("runGroup");$("accTim").value="";
  stateSearch=val("runState");modeSearch=scheduleMode;
  selected.clear();offsets.accPages=0;go("acc");
});
const noRecords='Chưa có tài khoản. <button class="text-btn" data-go="nhap">Nhập acc có sẵn</button>';
function drawFarm(){
  const rows=groupFilter(records,val("farmGroup"));
  const yes=count(rows,r=>r.coSam===true),no=count(rows,r=>r.coSam===false);
  for(const [id,v] of Object.entries({fCount:rows.length,fYes:yes,fNo:no,fUnknown:rows.length-yes-no}))asText(id,v);
  const view=rows.filter(r=>!val("farmState")||(r.coSam===true?"yes":r.coSam===false?"no":"unknown")===val("farmState"));
  asText("farmCount",num(view.length)+" acc");
  paginate(view,"farmPages","farmBody",r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.group)+'</td><td>'+esc(r.nick||"—")+'</td><td>'+
   (r.coSam===true?badge("Có sâm","ok"):r.coSam===false?badge("Chưa có","warn"):badge("Chưa rõ"))+'</td><td>'+esc(r.samItem??"—")+'</td><td>'+esc(r.daQuy??"—")+'</td></tr>',
   6,records.length?"Không có tài khoản phù hợp.":noRecords,drawFarm);
}
for(const id of ["farmGroup","farmState"])on(id,()=>{offsets.farmPages=0;drawFarm()},"change");
// Source assignments are local to the account list. No proxy keys or network settings.
const sourceName=k=>pages["px-"+k]?.[0]||viaLabels[k]||"Chưa gán";
function sourceOptions(id,emptyLabel){
  $(id).replaceChildren(new Option(emptyLabel,""),
    ...[...viaKinds,"direct"].map(k=>new Option(sourceName(k),k)));
}
sourceOptions("eVia","Chưa gán");
sourceOptions("profileVia","Chưa gán");
sourceOptions("impVia","Giữ nguồn trong tệp");
sourceOptions("viaChoice","Gỡ nguồn");
let byGroup=false,sourceRows=[],pendingVia=[],activeSource="";
function sourceTargets(){
  const key=val("sourcePick");
  return key?records.filter(r=>(byGroup?r.group:r.name)===key):[];
}
function sourceHint(){
  const rows=sourceTargets(),changed=count(rows,r=>r.via!==activeSource);
  $("assignVia").disabled=!rows.length;
  setTxt("assignText",rows.length&&!changed?"Đổi nguồn":"Gán nguồn");
  let note="";
  if(rows.length){
    if(byGroup)note=changed?"Sẽ đổi nguồn cho "+num(changed)+" trong "+num(rows.length)+" tài khoản.":"Cả nhóm đã được gán nguồn này.";
    else note=rows[0].via?"Nguồn hiện tại · "+sourceName(rows[0].via):"Chưa gán nguồn";
  }
  setTxt("sourceHint",note);
}
function sourceChoices(reset=false){
  const pick=$("sourcePick"),prior=reset?"":pick.value;
  $("byAccount").setAttribute("aria-pressed",String(!byGroup));
  $("byGroup").setAttribute("aria-pressed",String(byGroup));
  const placeholder=byGroup?"Chọn nhóm":"Chọn tài khoản";
  pick.setAttribute("aria-label",placeholder);
  const fragment=document.createDocumentFragment();
  fragment.append(new Option(placeholder,""));
  if(byGroup){
    const sizes=new Map();
    for(const row of records)sizes.set(row.group,(sizes.get(row.group)||0)+1);
    for(const group of groupNames)fragment.append(new Option(group+" · "+num(sizes.get(group))+" acc",group));
  }else{
    for(const row of records){
      const name=row.nick&&row.nick!==row.name?row.name+" · "+row.nick:row.name;
      fragment.append(new Option(name,row.name));
    }
  }
  pick.replaceChildren(fragment);
  pick.value=prior||(!byGroup&&activeProfile)||"";
  if(pick.selectedIndex<=0)pick.selectedIndex=pick.length===2?1:0;
  sourceHint();
}
function drawSourceList(){
  const query=fold(val("sourceSearch"));
  sourceRows=records.filter(r=>r.via===activeSource&&match(r,query));
  setTxt("sourceCount",num(sourceRows.length)+" acc");
  const empty=query?"Không tìm thấy tài khoản.":records.length?"Chọn tài khoản hoặc nhóm ở trên để gán nguồn.":"Thêm hồ sơ hoặc nhập danh sách để bắt đầu.";
  paginate(sourceRows,"sourcePages","sourceList",(r,i)=>
    '<tr data-index="'+i+'"><td><button class="text-btn editRow">'+esc(r.name)+'</button></td>'+
    '<td>'+esc(r.nick||"—")+'</td><td>'+esc(r.group)+'</td><td>'+when(r.at)+'</td>'+
    '<td><button class="btn ghost sm moveSource" aria-label="Đổi nguồn cho '+esc(r.name)+'">'+icon("tag")+'Đổi nguồn</button></td></tr>',
    5,empty,drawSourceList);
}
function drawSource(k){
  const switched=activeSource!==k;
  activeSource=k;
  if(switched){
    $("sourceSearch").value="";
    offsets.sourcePages=0;
    $("sourceList").closest(".tblwrap").scrollTop=0;
  }
  setTxt("sourceTitle",sourceName(k));
  $("tmPanel").hidden=k!=="xoay";
  show("sourceLocal",k==="xoay");
  setTxt("sourceIntro",k==="xoay"?"Proxy dùng chung cho website. IP của điện thoại và kết nối game vẫn giữ nguyên.":"Gán nguồn cho hồ sơ trên máy. IP và cài đặt mạng vẫn giữ nguyên.");
  show("sourcePicker",records.length>0);show("sourceStart",!records.length);
  show("providerLogos",k==="xoay");show("deviceCheck",k==="device");
  sourceChoices();
  drawSourceList();
}
for(const id of ["byAccount","byGroup"])on(id,()=>{
  if((id==="byGroup")===byGroup)return;
  byGroup=id==="byGroup";sourceChoices(true);
});
on("sourcePick",sourceHint,"change");
on("sourceSearch",()=>{offsets.sourcePages=0;drawSourceList()},"input");
on("sourceAdd",()=>openLocalProfile());
on("sourceImport",()=>{
  if(busy)return;
  $("impVia").value=activeSource;go("nhap");
});
function previewVia(){
  const k=val("viaChoice"),changed=count(pendingVia,r=>r.via!==k);
  const enabled=k!=="choose"&&changed>0;
  $("saveVia").disabled=!enabled;
  setTxt("saveViaLabel",k?"Lưu thay đổi":"Gỡ nguồn");
  setTxt("viaPreview",k==="choose"?"Chọn nguồn mới hoặc gỡ nguồn đã gán.":!changed?"Không có thay đổi.":
    k?"Cập nhật "+num(changed)+" tài khoản trên máy. IP vẫn giữ nguyên.":
      "Gỡ nguồn khỏi "+num(changed)+" tài khoản. Hồ sơ và dữ liệu vẫn được giữ lại.");
}
function editSource(rows,target,group){
  if(busy||!rows.length)return;
  pendingVia=rows;
  const current=rows[0].via,same=rows.every(r=>r.via===current);
  const choice=$("viaChoice");
  sourceOptions("viaChoice","Gỡ nguồn");
  if(!same)choice.prepend(new Option("Chọn nguồn…","choose"));
  choice.value=target??(same?current:"choose");
  const label=group?"Nhóm “"+group+"” · "+num(rows.length)+" tài khoản":rows.length===1?rows[0].name:num(rows.length)+" tài khoản đã chọn";
  setTxt("viaTitle",target?"Gán nguồn cho nhóm":"Đổi nguồn proxy");
  setTxt("viaSummary",label+" · "+(same?sourceName(current):"Nhiều nguồn"));
  previewVia();
  modal("sourceDialog","viaChoice");
}
async function applySource(rows,k){
  if(busy||!storeMode||!rows.length||(k!==""&&!Object.hasOwn(viaLabels,k)))return;
  const changes=new Set(rows.filter(r=>r.via!==k));
  if(!changes.size)return;
  busy=true;
  $("assignVia").disabled=$("saveVia").disabled=true;
  try{
    const next=records.map(r=>changes.has(r)?{...r,via:k}:r);
    const inPanel=where.startsWith("px-");
    if(inPanel&&activeSource===k){
      $("sourceSearch").value="";offsets.sourcePages=0;
    }
    await saveRows(next);
    if(popup==="sourceDialog"){
      closePanel();
      if(where.startsWith("px-"))$("sourcePick").focus({preventScroll:true});
    }
    if(where==="acc"){selected.clear();drawList()}
    const msg=k?"Đã gán "+sourceName(k)+" cho "+num(changes.size)+" tài khoản.":"Đã gỡ nguồn khỏi "+num(changes.size)+" tài khoản.";
    writeLog("SUCCESS",msg);toast(msg);
  }catch(e){
    if(popup==="sourceDialog")setTxt("viaPreview",e.message);
    problem(e);
  }finally{
    busy=false;
    if(where.startsWith("px-"))sourceHint();
    if(popup==="sourceDialog")$("saveVia").disabled=false;
  }
}
on("assignVia",()=>{
  const rows=sourceTargets();
  if(!rows.length||busy)return;
  const same=rows.every(r=>r.via===activeSource);
  if(same||byGroup)editSource(rows,same?undefined:activeSource,byGroup?val("sourcePick"):"");
  else applySource(rows,activeSource);
});
on("sourceList",e=>{
  const tr=e.target.closest("tr[data-index]");
  if(!tr||busy)return;
  const row=sourceRows[Number(tr.dataset.index)];
  if(e.target.closest(".moveSource"))editSource([row]);
  if(e.target.closest(".editRow"))editRow(row);
});
on("bulkVia",()=>editSource(filtered.filter(r=>selected.has(r.name))));
on("viaChoice",previewVia,"change");
on("saveVia",()=>applySource(pendingVia,val("viaChoice")));
on("cancelVia",closePanel);
on("closeVia",closePanel);

// Only time a fresh request to this website, never to an entered address.
function deviceStatus(){
  setTxt("deviceState",navigator.onLine?"Máy đang có mạng":"Máy đang ngoại tuyến");
}
window.addEventListener("online",deviceStatus);
window.addEventListener("offline",deviceStatus);
deviceStatus();
on("testDevice",async()=>{
  $("testDevice").disabled=true;
  setTxt("deviceState","Đang kết nối đến web…");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
    const start=performance.now();
    const res=await fetch("./manifest.webmanifest",{cache:"no-store",credentials:"omit",signal:controller.signal});
    if(!res.ok||!(await res.json()).short_name)throw Error();
    const elapsed=Math.round(performance.now()-start);
    setTxt("deviceState","Đã kết nối web · "+num(elapsed)+" ms");
  }catch{
    setTxt("deviceState",navigator.onLine?"Không kết nối được web":"Máy đang ngoại tuyến");
  }finally{
    clearTimeout(timer);$("testDevice").disabled=false;
  }
});

function paintRow(row,i){
  const kind=stateOf(row),label=stateNames[kind];
  const active=row.name===activeProfile?" "+badge("Đang chọn","info activeMark"):"";
  let marks=badge(label,({quest:"ok",start:"info",role:"warn",none:""})[kind]);
  if(row.vanTruot)marks+=" "+badge("Đủ quà","ok");
  if(row.coSam)marks+=" "+badge("Có sâm","ok");
  if(row.ttaVerified)marks+=" "+badge("Đã xác thực TTA","ok");
  return '<tr data-idx="'+i+'"><td><input class="cka" type="checkbox" aria-label="Chọn '+esc(row.name)+'" '+(selected.has(row.name)?"checked":"")+'></td>'+
  '<td>'+esc(modes[row.mode])+active+'</td><td><button class="text-btn editRow" title="Xem và sửa">'+esc(row.name)+'</button></td><td>'+esc(row.group)+'</td><td>'+esc(row.nick||"—")+'</td><td>'+esc(row.friendCode||"—")+'</td>'+
  '<td>'+esc(row.quests)+'</td><td>'+marks+'</td><td>'+esc(viaLabels[row.via]||"—")+'</td><td>'+when(row.at)+'</td><td><button class="iact cp" title="Copy tài khoản" aria-label="Copy tài khoản">'+icon("copy")+"</button></td></tr>";
}
function updateSelection(){
  $("ckAll").checked=filtered.length>0&&selected.size===filtered.length;
  $("ckAll").indeterminate=selected.size>0&&selected.size<filtered.length;
  $("ckAll").disabled=$("copyBtn").disabled=filtered.length===0;
  $("bulkVia").disabled=$("delSel").disabled=!selected.size;
  $("delGrp").disabled=!val("grpSel");
  $("delAllAcc").disabled=!records.length;
  setTxt("accCount",num(filtered.length)+" acc"+(selected.size?" · Đã chọn "+num(selected.size):""));
}
function drawList(){
  const q=fold(val("accTim"));
  filtered=groupFilter(records,val("grpSel")).filter(r=>match(r,q)&&(!stateSearch||stateOf(r)===stateSearch)&&(!modeSearch||r.mode===modeSearch));
  if(selected.size)selected=new Set(filtered.filter(r=>selected.has(r.name)).map(r=>r.name));
  for(const [id,v] of Object.entries({aTotal:filtered.length,aQuest:count(filtered,r=>r.quests),aRole:count(filtered,r=>!r.quests&&r.roleId),aNone:count(filtered,r=>!r.quests&&!r.roleId)}))asText(id,v);
  show("clearMode",Boolean(stateSearch||modeSearch));
  setTxt("clearMode",[modes[modeSearch],stateNames[stateSearch]].filter(Boolean).join(" · ")+" ×");
  paginate(filtered,"accPages","accBody",paintRow,11,records.length?"Không tìm thấy tài khoản phù hợp.":noRecords,drawList);
  updateSelection();
}
function restartList(){selected.clear();offsets.accPages=0;drawList();$("accBody").closest(".tblwrap").scrollTop=0}
on("grpSel",restartList,"change");on("accTim",restartList,"input");
on("clearMode",()=>{stateSearch=modeSearch="";restartList()});
on("ckAll",()=>{selected=new Set($("ckAll").checked?filtered.map(r=>r.name):[]);drawList()},"change");
const copyRow=r=>[r.name,r.nick,r.friendCode].filter(Boolean).join("|");
on("copyBtn",()=>copyText(filtered.map(copyRow).join("\n")));
on("accBody",e=>{
  const tr=e.target.closest("tr[data-idx]");if(!tr)return;
  const row=filtered[Number(tr.dataset.idx)];
  if(e.target.closest(".cp"))copyText(copyRow(row));
  if(e.target.closest(".editRow"))editRow(row);
  if(e.target.matches(".cka")){
    if(e.target.checked)selected.add(row.name);else selected.delete(row.name);
    updateSelection();
  }
});
const inputKeys={eGroup:"group",eVia:"via",eNick:"nick",eFriend:"friendCode",eRole:"roleId",eQuest:"quests",eStart:"khoiDau",eGems:"daQuy",eGold:"vang",eBoard:"vanTruot",eSam:"coSam"};
function editRow(row){
  editing=row;
  setTxt("editTitle",row.name);
  for(const [id,key] of Object.entries(inputKeys)){
    const v=row[key];
    $(id).value=typeof v==="boolean"?(v?"1":"0"):v??"";
  }
  setTxt("eDetails",[modes[row.mode],when(row.at),row.ttaVerified?"Đã xác thực TTA":"",when(row.ttaFilledAt)==="—"?"":when(row.ttaFilledAt)].filter(Boolean).join(" · "));
  modal("edit","eGroup");
}
async function saveRows(rows){
  await persist(rows);records=rows;refresh();
}
on("eSave",async()=>{
  if(busy)return;
  const edited={...editing};
  for(const [id,key] of Object.entries(inputKeys)){
    if(!$(id).reportValidity())return;
    edited[key]=val(id).trim();
  }
  if(!edited.group){toast("Hãy nhập tên nhóm.");$("eGroup").focus();return}
  if(edited.coSam==="0")edited.samItem=null;
  const cleaned=cleanRecord(edited);
  if(!cleaned){toast("Thông tin không hợp lệ.");return}
  busy=true;
  try{
    await saveRows(records.map(r=>r===editing?cleaned:r));closePanel();
    writeLog("SUCCESS","Đã cập nhật thông tin một tài khoản.");toast("Đã lưu thay đổi.");
  }catch(e){problem(e)}finally{busy=false}
});
function confirmRemove(message,excluded){
  if(busy||!excluded.size)return;
  deletion=excluded;
  setTxt("confirmText",message+" Dữ liệu tiện ích riêng của hồ sơ cũng sẽ bị xóa. Bạn sẽ không thể hoàn tác.");
  modal("confirmBox","cancelDelete");
}
on("delGrp",()=>{
  const group=val("grpSel");if(!group)return;
  const keys=new Set(groupFilter(records,group).map(r=>r.name));
  confirmRemove("Xóa cả nhóm “"+group+"” gồm "+num(keys.size)+" tài khoản, kể cả các dòng đang ẩn?",keys);
});
on("delSel",()=>confirmRemove("Xóa "+num(selected.size)+" tài khoản đã chọn?",new Set(selected)));
on("delAllAcc",()=>confirmRemove("Xóa toàn bộ "+num(records.length)+" tài khoản trong mọi nhóm?",new Set(records.map(r=>r.name))));
on("confirmDelete",async()=>{
  if(busy||!deletion)return;
  busy=true;
  try{
    const size=deletion.size;
    const removed=records.filter(r=>deletion.has(r.name));
    await saveRows(records.filter(r=>!deletion.has(r.name)));
    toolbox.removeScopes(removed);closePanel();
    const msg="Đã xóa "+num(size)+" tài khoản.";writeLog("STATUS",msg);toast(msg);
  }catch(e){problem(e)}finally{busy=false}
});

function resetFile(){
  $("impFile").value="";setTxt("impFileName","Chọn tệp TXT, CSV, JSON hoặc JSONL…");
}
function clearReceipt(){show("importActions",false);setTxt("impStatus","")}
on("impText",()=>{resetFile();clearReceipt()},"input");
on("impFile",()=>{
  const file=$("impFile").files[0];if(!file){resetFile();return}
  clearReceipt();setTxt("impFileName",file.name);$("impText").value="";
},"change");
on("stopImp",()=>{stopImport=true});
on("again",()=>{clearReceipt();$("impText").focus()});
on("afterImport",()=>go("acc"));
on("importBtn",async()=>{
  if(busy)return;
  const file=$("impFile").files[0],group=val("impGroup").trim(),via=val("impVia");
  if(!file&&!val("impText").trim()){toast("Chọn tệp hoặc dán danh sách trước.");$("impText").focus();return}
  busy=true;stopImport=false;
  clearReceipt();show("stopImp",true);
  for(const id of ["impText","impFile","impGroup","impVia","importBtn"])$(id).disabled=true;
  show("jobChip",true);setTxt("jobChipTxt","Đang nhập");setTxt("impStatus","Đang đọc dữ liệu…");
  try{
    await gap();
    const input=parseInput(file?await file.text():val("impText"),file?.name);
    const seen=new Set(records.map(uniqueKey)),added=[];
    let bad=0,duplicate=0;
    for(let i=0;i<input.length&&!stopImport;i+=500){
      const batch=addRecords(input.slice(i,i+500),records,group,seen);
      if(via)for(const r of batch.records)r.via=via;
      added.push(...batch.records);duplicate+=batch.duplicate;bad+=batch.bad;
      setTxt("impStatus","Đã đọc "+num(Math.min(input.length,i+500))+"/"+num(input.length)+" dòng…");
      await gap();
    }
    if(stopImport){setTxt("impStatus","Đã dừng. Danh sách chưa thay đổi.");writeLog("STATUS","Đã dừng nhập tệp.");return}
    show("stopImp",false);
    if(added.length)await saveRows(added.concat(records));
    if(!added.length&&!duplicate)throw Error("Không có dòng hợp lệ. Hãy kiểm tra tên tài khoản và định dạng tệp.");
    selected.clear();offsets.accPages=0;stateSearch=modeSearch="";$("accTim").value="";$("grpSel").value=groupNames.includes(group)?group:"";
    if(where==="acc")drawList();
    resetFile();$("impText").value="";$("impVia").value="";
    const text="Đã nhập "+num(added.length)+" acc. Bỏ qua "+num(duplicate)+" tên trùng và "+num(bad)+" dòng lỗi.";
    setTxt("impStatus",text);show("importActions",true);
    writeLog(bad?"WARN":"SUCCESS",text);
    if(added.length){
      if(where==="nhap")go("acc");
      toast(text);sound({made:added.length,target:input.length,failed:bad});
    }
  }catch(e){setTxt("impStatus",e.message);problem(e)}
  finally{
    busy=false;show("jobChip",false);show("stopImp",false);
    for(const id of ["impText","impFile","impGroup","impVia","importBtn"])$(id).disabled=false;
  }
});
on("jobChip",()=>go("nhap"));

const defaults={cot:["name","nick","friendCode"],kieu:"txt",ngan:"|",tieuDe:false,boTrong:true,pham:"xem",trang:"all"};
let exportOptions,exportRows;
function exportScope(){
  switch(val("xPham")){
    case "tick":return filtered.filter(r=>selected.has(r.name));
    case "nhom":return groupFilter(records,val("grpSel"));
    case "all":return records;
    default:return filtered;
  }
}
function updatePreview(){
  const txt=val("xKieu")==="txt",csv=val("xKieu")==="csv";
  $("xNgan").disabled=!txt;
  $("xTieuDe").disabled=!(txt||csv);
  $("xBoTrong").disabled=!txt||$("xTieuDe").checked;
  exportOptions={
    cot:all("#xCot input:checked").map(el=>el.dataset.col),kieu:val("xKieu"),ngan:val("xNgan"),
    tieuDe:$("xTieuDe").checked,boTrong:$("xBoTrong").checked,pham:val("xPham"),trang:val("xTrang")
  };
  exportRows=filterExport(exportScope(),val("xTrang"));
  setTxt("selectAllFields",exportOptions.cot.length===columns.length?"Bỏ chọn tất cả":"Chọn tất cả");
  setTxt("xDem",num(exportRows.length)+" acc · "+exportOptions.cot.length+" cột");
  const sample=exportRows.slice(0,5);
  const text=serialize(sample,exportOptions);
  setTxt("xXem",text?text:exportRows.length?"Hãy chọn ít nhất một cột.":"Không có tài khoản phù hợp.");
  $("xTai").disabled=$("xCopy").disabled=!exportOptions.cot.length||!exportRows.length;
  for(const el of all("#xCot input"))el.closest("label").querySelector("i").textContent=sample[0]?String(fieldValue(sample[0],el.dataset.col,true)).slice(0,22):"";
  writePref("ptgXuatWeb",JSON.stringify(exportOptions));
}
function initExport(opts){
  for(const [id,key] of Object.entries({xPham:"pham",xTrang:"trang",xKieu:"kieu",xNgan:"ngan"})){
    $(id).value=opts[key];if($(id).selectedIndex===-1)$(id).value=defaults[key];
  }
  $("xTieuDe").checked=!!opts.tieuDe;$("xBoTrong").checked=!!opts.boTrong;
  $("xCot").innerHTML=columns.map(([k,t])=>'<label class="tgl"><input type="checkbox" data-col="'+k+'" '+(opts.cot.includes(k)?"checked":"")+'><span class="tr"></span><b>'+t+'</b><i></i></label>').join("");
  updatePreview();
}
all(".js-xuat").forEach(btn=>btn.onclick=()=>{
  let opts={...defaults};
  try{const saved=JSON.parse(readPref("ptgXuatWeb"));if(Array.isArray(saved?.cot)&&saved.cot.length)Object.assign(opts,saved)}catch{}
  opts.pham=selected.size?"tick":"xem";
  initExport(opts);modal("mdXuat","xPham");
});
on("mdXuat",e=>{
  if(e.target.id==="xKieu"&&val("xKieu")==="csv")$("xTieuDe").checked=true;
  updatePreview();
},"change");
on("selectAllFields",()=>{
  const enabled=exportOptions.cot.length!==columns.length;
  all("#xCot input").forEach(el=>el.checked=enabled);updatePreview();
});
on("xMacDinh",()=>initExport(defaults));
on("xCopy",()=>copyText(serialize(exportRows,exportOptions)));
on("xTai",()=>{
  const ext=exportOptions.kieu;
  const group=exportOptions.pham==="all"?"tatca":val("grpSel")||"tatca";
  const name="acc_"+group.replace(/[^\p{L}\p{N}_-]+/gu,"_")+"."+ext;
  download(name,serialize(exportRows,exportOptions),ext);
  writeLog("STATUS","Đã xuất "+num(exportRows.length)+" tài khoản dạng "+ext.toUpperCase()+".");
  closePanel();toast("Đã tạo tệp "+ext.toUpperCase()+".");
});
let diagnosticsText="";
on("ktChay",async()=>{
  $("ktChay").disabled=true;
  try{
    const tests=[];
    function test(title,ok,detail){tests.push({title,ok,detail})}
    test("Kho dữ liệu",Boolean(storeMode)&&storeMode!=="memory",storeMode?({database:"IndexedDB",local:"Bộ nhớ cục bộ",memory:"Chỉ giữ dữ liệu trong tab này"})[storeMode]+" · "+num(records.length)+" acc":"Chưa mở được kho dữ liệu");
    test("Đọc tệp",typeof File!=="undefined"&&typeof File.prototype.text==="function","TXT, CSV, JSON, JSONL");
    test("Tải tệp",typeof URL.createObjectURL==="function"&&"download" in document.createElement("a"),"Xuất danh sách và nhật ký");
    test("Sao chép",Boolean(navigator.clipboard?.writeText),navigator.clipboard?.writeText?"Có hỗ trợ bộ nhớ tạm":"Trình duyệt có thể chặn thao tác sao chép.");
    const wav=Boolean(new Audio().canPlayType("audio/wav"));
    test("Âm báo",wav,wav?"Hỗ trợ WAV · "+(notifyEnabled?"Đang bật":"Đang tắt"):"Trình duyệt không nhận định dạng WAV.");
    const permission=window.Notification?.permission;
    test("Thông báo",!!permission&&permission!=="denied",({granted:"Đã cấp quyền",denied:"Đã chặn",default:"Chưa cấp quyền"})[permission]||"Trình duyệt chưa hỗ trợ.");
    test("Kết nối",navigator.onLine,navigator.onLine?"Thiết bị báo có mạng.":"Thiết bị đang ngoại tuyến.");
    test("Giờ máy",true,new Date().toLocaleString("vi-VN"));
    const report=count(tests,t=>t.ok)+"/"+tests.length+" mục khả dụng";
    diagnosticsText=[report,...tests.map(t=>(t.ok?"✓ ":"! ")+t.title+" · "+t.detail)].join("\n");
    setTxt("ktTom",report);
    setHTML("ktDs",tests.map(t=>'<div class="ktr '+(t.ok?"":"canh")+'">'+icon(t.ok?"check":"alert")+'<div><b>'+esc(t.title)+'</b><span class="gh">'+esc(t.detail)+'</span></div></div>').join(""));
    $("ktCopy").disabled=false;
    writeLog("STATUS","Kiểm tra máy · "+report+".");
  }catch(e){problem(e)}finally{$("ktChay").disabled=false}
});
on("ktCopy",()=>copyText(diagnosticsText));
async function loadRecords(){
  $("importBtn").disabled=true;
  $("retryStorage").disabled=true;
  show("retryStorage",false);
  setTxt("storeMessage","Đang mở danh sách trên thiết bị…");
  const waiting=setTimeout(()=>show("storeNotice",true),500);
  let storage;
  try{
    storage=await startStorage();
  }catch(e){
    setTxt("storeMessage",e.message);
    show("storeNotice",true);show("retryStorage",true);
    $("retryStorage").disabled=false;
    writeLog("WARN",e.message);
    return;
  }finally{clearTimeout(waiting)}
  storeMode=storage.mode;
  records=storage.records.map(r=>cleanRecord(r)).filter(Boolean);
  show("retryStorage",false);
  show("storeNotice",storeMode!=="database");
  if(storeMode==="memory"){
    setTxt("storeMessage","Trình duyệt đã chặn lưu trữ. Hãy xuất tệp trước khi đóng hoặc tải lại tab này.");
  }else if(storeMode==="local"){
    setTxt("storeMessage","Trình duyệt đã chặn IndexedDB. Danh sách này dùng kho cục bộ riêng. Hãy xuất tệp trước khi đổi cài đặt trình duyệt.");
  }
  refresh();
  showRoute(readPref("ptgTrang")||"tongquan");
  writeLog("STATUS","Eri Nguyễn Tools · Play Together");
  writeLog(storeMode==="memory"?"WARN":"INFO",storeMode==="memory"?"Chỉ lưu trong phiên này.":"Đã mở kho dữ liệu trên thiết bị · "+num(records.length)+" tài khoản.");
  if(!records.length)writeLog("INFO","Chọn Thêm hồ sơ để lưu biệt danh hoặc Nhập acc để nhập danh sách.");
  $("importBtn").disabled=false;
}
function loadList(){
  loadRecords().catch(e=>{
    show("storeNotice",true);
    setTxt("storeMessage","Không hiển thị được danh sách. Vui lòng tải lại trang.");
    problem(e);
  });
}
veIco();theme(readPref("ptgTheme")==="dark");initNav();notifyBtnState();
$("importBtn").title="Nhập vào trình duyệt này";
on("retryStorage",loadList);
loadList();

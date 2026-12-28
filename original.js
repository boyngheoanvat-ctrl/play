// Original interface and notification assets by GwenDev.
"use strict";
const $ = (id) => document.getElementById(id);
const ICO = {
  gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  play:'<polygon points="6 3 20 12 6 21 6 3"/>',
  stop:'<rect width="14" height="14" x="5" y="5" rx="2"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  users:'<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
  user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  import:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  terminal:'<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  rotate:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  key:'<path d="m15.5 7.5 3 3L22 7l-3-3"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  layers:'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m6.08 11-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83L17.9 11"/>',
  tag:'<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  store:'<path d="m2 7 1.5-4h17L22 7"/><path d="M2 7h20v3a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M4 12v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8"/>',
  phone:'<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  send:'<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  back:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  monitor:'<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>'
};
function veIco(root){ (root||document).querySelectorAll("i[data-ico]").forEach((el)=>{ const p=ICO[el.dataset.ico]; if(!p)return; el.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`; el.classList.add("ic"); el.removeAttribute("data-ico"); }); }


let toastT;
const setTxt=(i,t)=>{$(i).textContent=t};
function toast(m){ const t=$("toast"); t.textContent=m; t.classList.add("on"); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove("on"),2400); }

// Âm báo/notification trình duyệt cho trạng thái hoàn tất của một tác vụ.
// Âm thanh phải được mở khóa bằng thao tác người dùng. Notification hệ thống cần secure context.
let notifyEnabled=readPref("ptgNotify")==="1", notifyAudio=null, notifySound=null, notifySwReg=null, notifiedJob="", notifyRingTimer=null, notifyRinging=false;
function notifyBtnState(){
  if(!$("notifyBtn"))return;
  setTxt("notifyBtnTxt",notifyEnabled?"Âm báo: bật":"Bật âm báo");
  $("notifyBtn").classList.toggle("ghost",notifyEnabled);
  $("notifyBtn").title=notifyEnabled?"Bấm để tắt âm báo":"Bật âm báo khi tác vụ hoàn tất";
  if($("notifyTestBtn"))$("notifyTestBtn").disabled=!notifyEnabled;
  if($("notifyStopBtn"))$("notifyStopBtn").classList.toggle("hide",!notifyRinging);
}
function audioContext(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return null;
  if(!notifyAudio)notifyAudio=new C();
  return notifyAudio;
}
function soundEl(){
  if(!notifySound){
    notifySound=new Audio("./notify.wav");
    notifySound.preload="auto";
    notifySound.volume=1;
  }
  return notifySound;
}
async function unlockNotifyAudio(){
  let ok=false;
  try{
    const a=soundEl();
    a.muted=true; a.currentTime=0;
    await a.play();
    a.pause(); a.currentTime=0; a.muted=false;
    ok=true;
  }catch{}
  try{ const c=audioContext(); if(c&&c.state==="suspended")await c.resume(); ok=ok||!!c; }catch{}
  return ok;
}
async function playDoneTone(test=false){
  if(!notifyEnabled&&!test)return false;
  try{
    const a=soundEl();
    a.muted=false; a.currentTime=0;
    await a.play();
    return true;
  }catch{}
  try{
    const c=audioContext();
    if(c&&c.state==="suspended")await c.resume();
    if(!c||c.state!=="running")return false;
    const start=c.currentTime+.02, notes=test?[880]:[659.25,783.99,1046.5];
    notes.forEach((hz,i)=>{
      const o=c.createOscillator(), g=c.createGain(), t=start+i*.16;
      o.type="sine"; o.frequency.setValueAtTime(hz,t);
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.22,t+.018);
      g.gain.exponentialRampToValueAtTime(.0001,t+.13);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+.15);
    });
    return true;
  }catch{return false;}
}
function stopDoneRing(showToast=false){
  notifyRinging=false;
  if(notifyRingTimer){ clearInterval(notifyRingTimer); notifyRingTimer=null; }
  try{
    const a=notifySound;
    if(a){ a.pause(); a.loop=false; a.currentTime=0; }
  }catch{}
  notifyBtnState();
  if(showToast)toast("Đã dừng chuông");
}
async function startDoneRing(){
  if(!notifyEnabled)return false;
  stopDoneRing(false);
  notifyRinging=true; notifyBtnState();
  try{
    const a=soundEl();
    a.muted=false; a.currentTime=0; a.loop=true;
    await a.play();
    return true;
  }catch{
    try{ if(notifySound)notifySound.loop=false; }catch{}
  }
  const first=await playDoneTone(false);
  notifyRingTimer=setInterval(()=>{ if(notifyRinging)playDoneTone(false); },1800);
  return first;
}

async function ensureNotifySw(){
  if(notifySwReg)return notifySwReg;
  if(!window.isSecureContext||!("serviceWorker" in navigator))return null;
  try{
    notifySwReg=await navigator.serviceWorker.register("./sw.js",{scope:"./"});
    await navigator.serviceWorker.ready;
    return notifySwReg;
  }catch{return null;}
}
async function browserDoneNotification(j,test=false){
  if(!notifyEnabled&&!test)return false;
  if(!("Notification" in window)||Notification.permission!=="granted")return false;
  const title=test?"Thông báo thử":"Tác vụ đã hoàn tất";
  const body=test?"Âm báo và thông báo đang hoạt động.":`Hoàn thành ${j?.made||0}/${j?.target||0} · lỗi ${j?.failed||0}`;
  const opts={body,tag:test?"ptg-notify-test":`ptg-done-${j?.id||"job"}`,renotify:true,icon:"./logo/meo-192.png",badge:"./logo/meo-192.png",requireInteraction:!test,silent:false,vibrate:test?[180]:[300,160,300,160,500]};
  try{
    const reg=await ensureNotifySw();
    if(reg){ await reg.showNotification(title,opts); return true; }
  }catch{}
  try{ new Notification(title,opts); return true; }catch{return false;}
}
async function notifyJobDone(j){
  if(!notifyEnabled||!j||j.running||!j.id||notifiedJob===j.id)return;
  notifiedJob=j.id;
  const a=await startDoneRing();
  const n=await browserDoneNotification(j,false);
  if(a)toast("Tác vụ xong · chuông sẽ kêu liên tục tới khi bấm Dừng chuông");
  else if(!n)toast("Tác vụ xong · trình duyệt đang chặn âm/thông báo");
}
function notifyEnvironmentMessage(perm,audioOk){
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone=window.matchMedia?.("(display-mode: standalone)")?.matches||navigator.standalone===true;
  if(!window.isSecureContext) return "Âm báo đã bật · thông báo hệ thống cần HTTPS/localhost";
  if(ios&&!standalone) return "Âm báo đã bật · iPhone cần Add to Home Screen để nhận notification hệ thống";
  if(perm==="granted") return audioOk?"Đã bật chuông + notification":"Notification đã bật · âm thanh có thể bị trình duyệt chặn";
  if(perm==="denied") return "Âm báo đã bật · quyền Notification đang bị chặn";
  return "Đã bật âm báo trong trang";
}
async function toggleNotify(){
  if(notifyEnabled){
    stopDoneRing(false);
    notifyEnabled=false; writePref("ptgNotify","0"); notifyBtnState(); toast("Đã tắt âm báo"); return;
  }
  notifyEnabled=true; writePref("ptgNotify","1");
  const audioReady=unlockNotifyAudio();
  ensureNotifySw();
  let perm="unsupported";
  if("Notification" in window){
    perm=Notification.permission;
    if(perm==="default"){ try{ perm=await Notification.requestPermission(); }catch{} }
  }
  const audioOk=await audioReady;
  notifyBtnState();
  await playDoneTone(true);
  toast(notifyEnvironmentMessage(perm,audioOk));
}
async function testNotify(){
  if(!notifyEnabled){toast("Bật âm báo trước");return;}
  const a=await startDoneRing();
  const n=await browserDoneNotification(null,true);
  if(a&&n)toast("Test OK · chuông đang kêu liên tục, bấm Dừng chuông để tắt");
  else if(a)toast("Chuông đang kêu liên tục · notification chưa khả dụng/cấp quyền");
  else if(n)toast("Notification OK · âm thanh đang bị chặn");
  else toast(window.isSecureContext?"Trình duyệt đang chặn chuông/notification":"Trang HTTP thường: notification hệ thống không khả dụng");
}

function readPref(key){try{return localStorage.getItem(key)}catch{return null}}
function writePref(key,val){try{localStorage.setItem(key,val);return true}catch{return false}}

import {menu} from "./menu.js";
export const actions=Object.keys(menu).slice(0,8);
export const utilities=Object.keys(menu).slice(8);
export const section=key=>actions.includes(key)?"tu-dong":"tien-ich";
export const tabURL=key=>section(key)+"/"+key;
export const title=key=>menu[key]?.[0]||"Hoạt động";
export function fresh(){
  return {v:1,jobs:[],bag:[],cart:[],album:{},weather:[],pins:[],places:[],journal:[],plan:null};
}
export function scopeKey(row){
  return "eri:tools:1:"+JSON.stringify(row?[row.name,row.at]:[]);
}
export function integer(val,min=1,max=999999){
  const n=Number(val);
  if(!/^\d+$/.test(String(val))||!Number.isSafeInteger(n)||n<min||n>max)
    throw Error("Nhập số nguyên từ "+min.toLocaleString("vi-VN")+" đến "+max.toLocaleString("vi-VN")+".");
  return n;
}
export function note(s,key,txt,at=Date.now()){
  s.journal.unshift({key,txt,at});
  s.journal.length=Math.min(s.journal.length,1000);
}
export function addBag(s,name,quantity,group){
  const key=name.normalize("NFC").toLowerCase();
  const row=s.bag.find(x=>x.name.normalize("NFC").toLowerCase()===key);
  if(!name.trim())throw Error("Hãy nhập tên vật phẩm.");
  if(row)row.n=integer(row.n+quantity,1,99999999);
  else s.bag.unshift({name,n:integer(quantity),group,equip:false});
}
export function addJob(s,opts,now=Date.now()){
  const {key,label,item,seconds,goal,amount,repeat}=opts;
  if(!actions.includes(key)||!label.trim())throw Error("Hãy chọn một hoạt động.");
  if(s.jobs.length>=120)throw Error("Đã có 120 mục tiêu. Hãy dọn mục đã xong trước khi thêm.");
  const interval=integer(seconds,0,31536000)*1000;
  const j={key,label,item,interval,goal:integer(goal),amount:integer(amount),repeat:Boolean(repeat),done:0,due:interval?now+interval:0,left:0,ready:false};
  s.jobs.unshift(j);note(s,key,(interval?"Đặt lịch · ":"Đặt mục tiêu · ")+label,now);
  return j;
}
export function changeJob(s,i,op,now=Date.now()){
  const j=s.jobs[i];
  if(!j)throw Error("Lịch đã thay đổi. Hãy chọn lại.");
  if(op==="remove"){s.jobs.splice(i,1);note(s,j.key,"Dọn mục tiêu · "+j.label,now);return}
  if(j.done>=j.goal)return;
  if(op==="pause"&&j.due>now){j.left=j.due-now;j.due=0;return}
  if(op==="start"&&j.interval){j.due=now+(j.left||j.interval);j.left=0;j.ready=false;return}
  if(op!=="record")return;
  const delta=Math.min(j.amount,j.goal-j.done);
  if(j.item)addBag(s,j.item,delta,title(j.key));
  j.done+=delta;j.ready=false;j.left=0;
  j.due=j.repeat&&j.done<j.goal&&j.interval?now+j.interval:0;
  note(s,j.key,(j.item||j.label)+" +"+delta+" · "+j.done+"/"+j.goal,now);
}
export function checkDue(s,now=Date.now()){
  const signals=[];
  for(const j of s.jobs){
    if(!j.due||j.due>now||j.done>=j.goal)continue;
    j.due=0;j.ready=true;signals.push(j.label);
    note(s,j.key,"Đến giờ · "+j.label,now);
  }
  const p=s.plan;
  if(p&&!p.notified&&p.end<=now){
    p.notified=true;signals.push("Gói "+p.name+" đến hạn");
    note(s,"plan","Đến hạn đã ghi · "+p.name,now);
  }
  return signals;
}
export function clock(ms){
  const sec=Math.max(0,Math.ceil(ms/1000));
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,"0")).join(":");
}
export function tally(rows,album){
  let owned=0,duplicates=0;
  for(const [id] of rows){const n=album[id]||0;owned+=Number(n>0);duplicates+=Math.max(0,n-1)}
  return {owned,duplicates,missing:rows.length-owned};
}
export function amounts(rows){
  const byUnit={};
  for(const r of rows)byUnit[r.unit]=(byUnit[r.unit]||0)+r.price*r.n;
  return byUnit;
}
export function historyCSV(rows){
  const cell=v=>'"'+String(v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"';
  return [["Thời gian","Mục","Hoạt động"],...rows.map(r=>[new Date(r.at).toISOString(),title(r.key),r.txt])].map(r=>r.map(cell).join(",")).join("\r\n");
}

// This calendar event represents one local reminder.
export function reminderFile(job,now=Date.now()){
  if(!job?.due||job.due<=now)throw Error("Chọn một lịch đang đếm ngược.");
  const when=t=>new Date(t).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
  const clean=t=>t.replace(/\\/g,"\\\\").replace(/[\r\n]+/g," ").replace(/[,;]/g,c=>"\\"+c);
  const foldLine=line=>{
    const encoder=new TextEncoder();
    let out="",used=0;
    for(const ch of line){
      const bytes=encoder.encode(ch).length;
      if(used+bytes>74){out+="\r\n ";used=1}
      out+=ch;used+=bytes;
    }
    return out;
  };
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Eri Nguyen Tools//Lich//VI","BEGIN:VEVENT",
    "UID:"+now+"-"+job.due+"-"+job.key+"@eri.local","DTSTAMP:"+when(now),"DTSTART:"+when(job.due),
    "DURATION:PT1M","SUMMARY:"+clean(title(job.key)+" · "+job.label),
    "BEGIN:VALARM","TRIGGER:PT0S","ACTION:DISPLAY","DESCRIPTION:"+clean(job.label),"END:VALARM",
    "END:VEVENT","END:VCALENDAR",""].map(foldLine).join("\r\n");
}

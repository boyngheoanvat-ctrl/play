// Only public profile fields are persisted. No remote calls or account checks.
export const modes={mode3:"Đầy đủ",mode2:"Nhân vật",mode1:"Nhanh",imported:"Nhập",local:"Trên máy"};
export const viaLabels={xoay:"Proxy xoay",rieng:"Proxy riêng",free:"Proxy free",device:"Mạng máy",tor:"Tor",direct:"Trực tiếp"};
export const viaKinds=["xoay","rieng","free","device","tor"];
export const columns=[
  ["name","Tài khoản"],["nick","Tên nhân vật"],["friendCode","Mã kết bạn"],["roleId","Role ID"],
  ["group","Nhóm"],["mode","Kiểu tạo"],["trangThai","Trạng thái"],["quests","Số nhiệm vụ"],
  ["khoiDau","Quest khởi đầu"],["daQuy","Đá quý"],["vang","Vàng"],["vanTruot","Ván trượt"],
  ["coSam","Có sâm"],["samItem","Mã vật phẩm sâm"],["ttaVerified","Xác thực TTA"],
  ["ttaFilledAt","Thời gian TTA"],["via","Nguồn"],["at","Thời gian tạo"]
];
const text=(value,n=80)=>["number","string"].includes(typeof value)?String(value).trim().replace(/[\x00-\x1f\x7f]/g," ").slice(0,n):"";
export const fold=v=>String(v??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
export const uniqueKey=rec=>rec.name.normalize("NFC").toLowerCase();
export const stateOf=r=>r.quests>0?"quest":r.khoiDau>0?"start":r.roleId?"role":"none";
export const stateNames={quest:"Đã cày TT",start:"Đã khởi đầu",role:"Mới tạo NV",none:"Chưa làm"};
export const match=(row,q)=>!q||[row.name,row.nick,row.friendCode,row.group,row.roleId].some(v=>fold(v).includes(q));
const numeric=(v,otherwise=null)=>{
  if(typeof v!=="number"&&typeof v!=="string")return otherwise;
  const s=String(v).trim();
  return /^\d+$/.test(s)&&Number.isSafeInteger(Number(s))?Number(s):otherwise;
};
const count=v=>Array.isArray(v)?v.length:numeric(v,0);
function flag(v){
  if(v===true||typeof v==="number"&&v>0)return true;
  if(v===false||v===0)return false;
  const f=fold(v);
  if(["1","true","co","yes","da_xac_thuc","ok","already_done"].includes(f))return true;
  if(["0","false","chua","no","khong","chua_xac_thuc"].includes(f))return false;
  return null;
}
const iso=v=>{
  if(typeof v!=="number"&&(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}/.test(v)))return "";
  const d=new Date(v);return Number.isNaN(+d)?"":d.toISOString();
};
const reverse=map=>new Map(Object.entries(map).flatMap(([k,v])=>[[fold(v),k],[fold(k),k]]));
const modeMap=reverse(modes),sourceMap=reverse(viaLabels);
for(const [k,v] of Object.entries({rotating:"xoay",private:"rieng",share:"free",rieng:"rieng","ip thiet bi":"direct","proxy mang may":"device","mang tor":"tor","xoay":"xoay"}))sourceMap.set(k,v);
export function cleanRecord(obj, overrideGroup="", now=new Date().toISOString()){
  if(typeof obj==="string")obj={name:obj};
  if(!obj||typeof obj!=="object"||Array.isArray(obj))return null;
  const name=text(obj.name??obj.username??obj.account,130);
  if(!name||name.length>100||/[\s|,;:"<>{}\/\\]/u.test(name)||/^[=+\-@]/.test(name))return null;
  return {
    name,nick:text(obj.nick),group:text(overrideGroup,60)||text(obj.group,60)||"Có sẵn",
    friendCode:text(obj.friendCode,60),roleId:text(obj.roleId,60),
    mode:modeMap.get(fold(text(obj.mode)))||"imported",quests:count(obj.quests),khoiDau:count(obj.khoiDau),
    daQuy:numeric(obj.daQuy),vang:numeric(obj.vang),vanTruot:flag(obj.vanTruot),coSam:flag(obj.coSam),
    samItem:numeric(obj.samItem),ttaVerified:flag(obj.ttaVerified??obj.ttaInfo),ttaFilledAt:iso(obj.ttaFilledAt),
    via:sourceMap.get(fold(text(obj.proxyKind??obj.via)))||"",at:iso(obj.at)||now
  };
}
export function localProfile(value,rows=[]){
  const nick=typeof value==="string"?value.normalize("NFC").trim().replace(/\s+/gu," "):"";
  if(!nick)throw Error("Hãy nhập tên nhân vật hoặc biệt danh.");
  if(nick.length>40||!/\p{L}/u.test(nick)||!/^[\p{L}\p{M}\p{N} _.-]+$/u.test(nick)||nick.startsWith("-")){
    throw Error("Biệt danh cần có chữ cái và tối đa 40 ký tự. Bạn có thể dùng số, khoảng trắng, dấu chấm, gạch ngang và gạch dưới.");
  }
  const row=cleanRecord({name:nick.replaceAll(" ","_"),nick,group:"Hồ sơ trên máy",mode:"local"});
  const key=uniqueKey(row),label=nick.toLowerCase();
  if(rows.some(r=>uniqueKey(r)===key||r.nick?.normalize("NFC").toLowerCase()===label)){
    throw Error("Tên này đã có trong danh sách. Hãy chọn trong mục “Hồ sơ đã lưu” hoặc nhập biệt danh khác.");
  }
  return row;
}
const headings=new Map(columns.flatMap(([key,title])=>[[fold(key),key],[fold(title),key]]));
for(const key of ["account","username","user"])headings.set(key,"name");
for(const [k,v] of Object.entries({"ma id":"friendCode","proxykind":"via","nick":"nick","kieu":"mode","proxy da dung":"via","gio":"at"}))headings.set(k,v);
function csvRows(str,sep) {
  const rows=[]; let row=[],field="",quoted=false;
  for(let i=0;i<str.length;i++){
    const ch=str[i];
    if(ch==='"'&&(quoted||field==="")){
      if(quoted&&str[i+1]==='"'){field+='"';i++}else quoted=!quoted;
    }else if(ch===sep&&!quoted){row.push(field);field=""}
    else if((ch==="\r"||ch==="\n")&&!quoted){
      row.push(field);rows.push(row);field="";row=[];
      if(ch==="\r"&&str[i+1]==="\n")i++;
    }else field+=ch;
  }
  if(quoted)throw Error("Dòng CSV thiếu dấu ngoặc kép.");
  if(row.length||field!==""){row.push(field);rows.push(row)}
  return rows;
}
export function parseInput(raw,filename=""){
  const data=raw.replace(/^\ufeff/,"").trim();
  if(!data)throw Error("Chọn tệp hoặc dán danh sách trước khi nhập.");
  if(data[0]==="{"||data[0]==="["){
    try {
      const obj=JSON.parse(data);
      return Array.isArray(obj)?obj:Array.isArray(obj?.accounts)?obj.accounts:[obj];
    }catch{
      if(data[0]==="[")throw Error("Tệp JSON không hợp lệ. Hãy kiểm tra dấu ngoặc và dấu phẩy.");
      return data.split(/\r?\n/).filter(Boolean).map(line=>{try{return JSON.parse(line)}catch{return null}});
    }
  }
  if(/\.jsonl?$/i.test(filename))throw Error("Nội dung không phải JSON hoặc JSONL.");
  const topLine=data.split(/[\r\n]/,1)[0];
  for(const sep of [",",";","\t","|",":"]){
    if(!topLine.includes(sep))continue;
    const header=topLine.split(sep).map(s=>headings.get(fold(s.replaceAll('"',''))));
    if(!header.includes("name")||header.filter(Boolean).length<2)continue;
    const rows=csvRows(data,sep);
    return rows.slice(1).filter(r=>r.some(Boolean)).map(row=>{
      if(row.length!==header.length)return null;
      const obj={};
      header.forEach((col,i)=>{if(col)obj[col]=row[i]});
      return obj;
    });
  }
  if(/\.csv$/i.test(filename)&&/[,;\t]/.test(topLine))throw Error("CSV cần dòng tiêu đề có cột name hoặc Tài khoản.");
  const lines=data.split(/\r\n?|\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length>1&&headings.get(fold(lines[0]))==="name"&&!/[|:,\t]/.test(lines[1]))lines.shift();
  return lines.filter(l=>!l.startsWith("#")).map(line=>({name:line.split(/[|:,\t;]/,1)[0].trim()}));
}
export function addRecords(lines,existing,overrideGroup="",seen=new Set(existing.map(uniqueKey))){
  const records=[],now=new Date().toISOString();
  let duplicate=0,bad=0;
  for (const line of lines){
    const r=cleanRecord(line,overrideGroup,now);
    if(!r){bad++;continue}
    const key=uniqueKey(r);
    if(seen.has(key)){duplicate++;continue}
    records.push(r);seen.add(key);
  }
  return {records,duplicate,bad};
}
const rawState={quest:"da_cay_tan_thu",start:"da_khoi_dau",role:"da_tao_nv",none:"chua_lam"};
export function fieldValue(row,key,display=false) {
  if(key==="trangThai")return rawState[stateOf(row)];
  if(!columns.some(c=>c[0]===key))return "";
  const v=row[key];
  if(!display)return v??null;
  if(key==="mode")return modes[v]??"";
  if(key==="via")return viaLabels[v]??"";
  if(key==="ttaVerified"&&typeof v==="boolean")return v?"DA_XAC_THUC":"CHUA_XAC_THUC";
  if(typeof v==="boolean")return v?"co":"chua";
  return v??"";
}
function csvField(v){
  let s=String(v??"");
  if(/^\s*[=+@\-\t\r]/.test(s))s="'"+s;
  return /[",\n\r;]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
}
export function serialize(rows,config) {
  const fields=columns.filter(([key])=>config.cot.includes(key));
  if(!fields.length||!rows.length)return "";
  const fmt=config.kieu;
  if(fmt==="json"||fmt==="jsonl"){
    const output=rows.map(row=>Object.fromEntries(fields.map(([key])=>[key,fieldValue(row,key)])));
    return fmt==="json"?JSON.stringify(output,null,2):output.map(r=>JSON.stringify(r)).join("\n");
  }
  const csv=fmt==="csv";
  const encode=values=>csv?values.map(csvField).join(","):values.join(config.ngan);
  const lines=rows.map(r=>{
    const vals=fields.map(([key])=>fieldValue(r,key,true));
    return encode(!csv&&config.boTrong&&!config.tieuDe?vals.filter(v=>v!==""):vals);
  });
  if(config.tieuDe)lines.unshift(encode(fields.map(([_,title])=>title)));
  return lines.join("\r\n");
}
export function filterExport(records,mode) {
  return records.filter(row=>{
    switch(mode){
      case "quest":return row.quests>0;
      case "role":return Boolean(row.roleId);
      case "chua":return stateOf(row)==="none";
      default:return true;
    }
  });
}


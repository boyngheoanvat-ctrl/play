import {menu} from "./menu.js";
import {fold} from "./records.js";
import {actions,utilities,section,tabURL,title,fresh,scopeKey,integer,note,addBag,addJob,changeJob,checkDue,clock,tally,amounts,historyCSV,reminderFile} from "./tool-model.js";

const descriptions={
 garden:"Nhắc thu hoạch theo từng loại hạt",fishing:"Tra cỡ cá, ghi số lượng",collect:"Đếm vật liệu đã nhặt",
 treasure:"Ghi vật phẩm tìm được",excavation:"Theo dõi bộ sưu tập cổ vật",insects:"Tìm loài và đếm số lần bắt",
 cards:"Lọc thẻ thiếu, tính thẻ trùng",weather:"Tra hiệu ứng và nhắc xem lại",
 inventory:"Tìm đồ, quản lý số lượng",shops:"Xem 6 cửa hàng, tính chi phí",esp:"Đặt ghim trên bản đồ Plaza",
 maps:"Lên lộ trình và ghi số khu",activity:"Lọc nhật ký, tải tệp CSV",plan:"Theo dõi hạn dùng và giới hạn",help:"Cách dùng từng mục"
};
const H=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const n=v=>Number(v).toLocaleString("vi-VN");
const date=v=>new Date(v).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
const el=id=>document.getElementById(id);
const val=id=>el(id)?.value.trim()||"";
const input=(id,label,type="text",value="",extra="")=>`<label>${H(label)}<input id="${id}" type="${type}" value="${H(value)}" ${extra}></label>`;
const number=(id,label,value=1,min=1)=>input(id,label,"number",value,`min="${min}" step="1" inputmode="numeric"`);
const options=(items,current)=>items.map((v,i)=>`<option value="${i}" ${Number(current)===i?"selected":""}>${H(v)}</option>`).join("");
const pick=(id,label,items,current=0)=>`<label>${H(label)}<select id="${id}">${options(items,current)}</select></label>`;
const text=(id,label,hint,max=70)=>input(id,label,"text","",`maxlength="${max}" placeholder="${H(hint)}" autocomplete="off"`);
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${menu[k][1]}"/></svg>`;
const btn=(op,label,i="",cl="")=>`<button type="button" class="tkBtn ${cl}" data-tool="${op}" data-i="${i}">${H(label)}</button>`;
const hint=t=>`<p class="tkHint">${H(t)}</p>`;
const stack=(rows,none)=>rows.length?rows.join(""):hint(none);
const line=(a,b,buttons="",extra="")=>`<div class="tkLine">${extra}<div class="tkFlex"><b>${H(a)}</b><small>${H(b)}</small></div><div class="tkRow">${buttons}</div></div>`;
const check=(id,t,on=false)=>`<label class="tkCheck"><input id="${id}" type="checkbox" ${on?"checked":""}>${H(t)}</label>`;
const sectionTitle=s=>s==="tu-dong"?"Tự động":"Tiện ích";
const sub=(a,inside)=>`<section class="tkBox"><h3>${H(a)}</h3>${inside}</section>`;
const catalogue=new Map();
function data(name){
  if(!catalogue.has(name))catalogue.set(name,fetch("./catalog/"+name+".json",{credentials:"omit"}).then(resp=>{
    if(!resp.ok)throw Error("Chưa tải được danh mục.");
    return resp.json();
  }).catch(e=>{catalogue.delete(name);throw e}));
  return catalogue.get(name);
}
const units=["Tiền sao","Đá quý","Điểm"];
const kinds=["Câu cá","Thu thập","Đào kho báu","Đào cổ vật","Bọ / côn trùng","Khác"];
const boardNames=["Plaza","Camping","Resort","Khu khác"];
const keyList=Object.keys(menu);
const clone=o=>JSON.parse(JSON.stringify(o));
export function createTools({openLocalProfile,go,download,copyText,toast,alertUser}){
  let page="",key="",host,profile="",scope="",recordCount=0,s=fresh(),last=null,memory=false,backup=null;
  let activeRoute="",loadID=0,list=[],shown=[],books=[],shops=[],imgs={},bagItems=[],bagGroups={},currentPin=null;
  const scratch=new Map();
  const root=()=>el("tkMain");
  const message=msg=>{toast(msg);if(el("tkError"))el("tkError").textContent=msg};
  function read(){
    try{return localStorage.getItem(scope)}
    catch{memory=true;return scratch.get(scope)||null}
  }
  function load(){
    memory=false;backup=null;
    last=read();
    try{s=last?JSON.parse(last):fresh();if(s.v!==1||!Array.isArray(s.jobs))throw Error()}
    catch{s=fresh();memory=true;toast("Dữ liệu cũ không đọc được. Phiên này chỉ lưu tạm.")}
  }
  function save(next){
    const raw=JSON.stringify(next);
    if(!memory){
      if(read()!==last){load();draw();throw Error("Dữ liệu vừa đổi ở thẻ khác. Hãy thử lại.")}
      try{localStorage.setItem(scope,raw)}
      catch(e){
        if(e.name!=="SecurityError")throw Error("Không thể lưu. Kiểm tra dung lượng trình duyệt.");
        memory=true;
      }
    }
    if(memory)scratch.set(scope,raw);
    last=raw;s=next;
  }
  function commit(change,msg="Đã lưu trên máy."){
    const old=s,next=clone(s);
    change(next);save(next);
    backup=old;updateJobs();draw();
    toast(memory?"Trình duyệt chặn lưu. Thay đổi chỉ có trong thẻ này.":msg);
  }
  function removeScopes(rows){
    for(const row of rows){
      const k=scopeKey(row);scratch.delete(k);
      try{localStorage.removeItem(k)}catch{}
    }
  }
  function display(route,row,total){
    const id=scopeKey(row);
    const nextProfile=row?(row.nick||row.name):"Chưa chọn hồ sơ";
    if(id!==scope){
      scope=id;load();currentPin=null;albumSelect=["",0,0,0];maxCards=24;
      bagSearch="";bagGroup=shopIndex=shopItem=0;heldOnly=false;
    }
    profile=nextProfile;recordCount=total;
    [page,key=""]=route.split("/");
    if(!keyList.includes(key)||section(key)!==page)key="";
    host=page==="tu-dong"?el("autoTools"):page==="tien-ich"?el("extraTools"):null;
    if(activeRoute!==route){currentPin=null;list=[];shown=[]}
    activeRoute=route;
    for(const box of [el("autoTools"),el("extraTools")])if(box!==host)box.replaceChildren();
    tick();draw();
  }
  function tile(k){
    return `<button class="tkTile" data-tool="enter" data-i="${k}"><span class="tkIcon">${icon(k)}</span><b>${H(title(k))}</b><small>${H(descriptions[k])}</small></button>`;
  }
  function grid(which){
    const group=which==="tu-dong"?actions:utilities;
    return `<div class="tkGroup"><h2><span class="ink">${sectionTitle(which)}</span><small>${group.length} mục</small></h2><div class="tkGrid">${group.map(tile).join("")}</div></div>`;
  }
  function draw(){
    loadID++;
    if(!host)return;
    const top=key?`<div class="tkBread">${btn("back","‹ "+sectionTitle(page))}<h2 class="ink">${H(title(key))}</h2></div>`:`<h2 class="ink">Hoạt động của bạn</h2>`;
    host.innerHTML=`<div class="panel tkPanel">
      <div class="tkHead">${top}<div class="tkRow">${backup?btn("undo","Hoàn tác"):""}${btn("profile",profile,"","tkProfile")}</div></div>
      ${memory?hint("Trình duyệt chặn lưu trữ. Các thay đổi chỉ có trong thẻ này."):""}
      <p id="tkError" role="alert"></p>
      ${key?'<div id="tkMain" aria-live="polite"></div>':`<p class="tkBrief">Web tự nhắc giờ, đếm mục tiêu và cộng vật phẩm khi bạn xác nhận. Bạn thực hiện thao tác trong game. Dữ liệu lưu theo hồ sơ trong trình duyệt này.</p>
        <div id="tkJobs"></div>${grid(page)}${grid(page==="tu-dong"?"tien-ich":"tu-dong")}`}
      <div class="tkFoot">Danh mục 2.34.1 · Lưu trong trình duyệt${key&&key!=="help"?btn("enter","Hướng dẫn","help"):""}</div>
    </div>`;
    if(!key){updateJobs();return}
    const version=loadID;
    detail(version).catch(e=>{
      if(version!==loadID)return;
      root().innerHTML=hint("Chưa mở được danh mục. Hãy tải lại khi có mạng.")+btn("retry","Tải lại");
    });
  }
  function updateJobs(){
    const ready=s.jobs.filter(j=>j.ready).length;
    const running=s.jobs.filter(j=>j.done<j.goal).length;
    el("nJobs").classList.toggle("hide",running===0);
    el("nJobs").textContent=ready?ready+" đến giờ":running;
    el("nextJob").textContent=ready?ready+" đến giờ":running?running+" mục tiêu":"8 hoạt động";
    if(!host||!el("tkJobs"))return;
    const jobs=s.jobs.map((j,i)=>({j,i})).filter(({j})=>!key||j.key===key);
    jobs.sort((a,b)=>Number(b.j.ready)-Number(a.j.ready)||Number(a.j.done===a.j.goal)-Number(b.j.done===b.j.goal));
    el("tkJobs").innerHTML=jobs.length?sub("Lịch và mục tiêu",jobs.map(({j,i})=>{
      const complete=j.done===j.goal;
      const state=complete?"Đã đủ":j.ready?"Đến giờ":j.left?"Tạm dừng · "+clock(j.left):j.due?clock(j.due-Date.now()):"Đang theo dõi";
      const op=j.due?btn("calendar","Tải lịch",i)+btn("pause","Tạm dừng",i):j.interval?btn("start",j.left?"Tiếp tục":"Hẹn lại",i):"";
      const add=j.item?"Ghi +"+n(Math.min(j.amount,j.goal-j.done)):"Đã kiểm tra";
      return `<div class="tkJob ${j.ready?"isDue":""}">
        <div class="tkRow"><b class="tkFlex">${H(j.label)}</b><strong data-time="${i}">${H(state)}</strong></div>
        <progress value="${j.done}" max="${j.goal}"></progress>
        <div class="tkRow"><small class="tkFlex">${title(j.key)} · ${n(j.done)} / ${n(j.goal)}${j.item?" · "+H(j.item):""}</small>
        ${complete?"":op+btn("record",add,i,"accent")}${btn("remove",complete?"Dọn":"Hủy",i)}</div>
      </div>`;
    }).join("")):"";
  }
  function tick(){
    if(!scope)return;
    const now=Date.now();
    if(s.jobs.some(j=>j.due&&j.due<=now)||(s.plan&&!s.plan.notified&&s.plan.end<=now)){
      try{
        const next=clone(s),events=checkDue(next,now);
        if(events.length){
          save(next);backup=null;host?.querySelector('[data-tool="undo"]')?.remove();
          updateJobs();
          if(key==="plan"||key==="activity")draw();
          const msg="Đến giờ · "+events.join(", ");
          toast(msg);alertUser(msg);
        }
      }catch(e){message(e.message)}
    }
    if(host)for(const counter of host.querySelectorAll("[data-time]")){
      const job=s.jobs[Number(counter.dataset.time)];
      if(job?.due)counter.textContent=clock(job.due-now);
    }
  }
  setInterval(tick,1000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()});
  window.addEventListener("storage",e=>{if(e.key===scope&&e.newValue!==last){load();updateJobs();draw()}});

  function results(container,total,rows,none="Không có kết quả phù hợp."){
    el(container).innerHTML=`<p class="tkSummary">${n(total)} kết quả${total>rows.length?" · Hiện "+n(rows.length)+" mục đầu, gõ thêm để lọc":""}</p>${stack(rows,none)}`;
  }
  function chooseTarget(){
    const row=shown[Number(val("tkTarget"))];
    el("tkDetails").textContent=row?.desc||"";
    el("tkSeconds").value=row?.seconds||0;
    el("tkAdd").disabled=!row;
  }
  function filterTarget(){
    const q=fold(val("tkFind"));
    shown=list.filter(item=>fold(item.label).includes(q));
    el("tkTarget").innerHTML=shown.length?options(shown.map(t=>t.label),0):'<option value="">Không tìm thấy</option>';
    el("tkMatches").textContent=n(shown.length)+" lựa chọn";
    chooseTarget();
  }
  function jobEditor(raw){
    const weather=key==="weather";
    const toTarget=r=>{
      if(key==="garden")return {label:r[0],item:r[2]||r[0],seconds:r[1],desc:`Thời gian gốc ${clock(r[1]*1000)} · Thu hoạch ${r[2]||r[0]}. Bạn có thể điều chỉnh số giây còn lại.`};
      if(key==="fishing")return {label:r[0],item:r[0],desc:["Cấp "+r[1],r[2]&&r[3]?r[2]+"–"+r[3]+" cm":"",r[4]?"Bóng "+r[4]:""].filter(Boolean).join(" · ")};
      if(key==="insects")return {label:r[0],item:r[0],desc:"Cấp "+r[1]+" · "+(r[0].includes("vương miện")?"Vương miện":"Thường")};
      if(weather)return {label:r[0],item:"",desc:r[1]};
      return {label:r,item:r,desc:descriptions[key]};
    };
    list=raw.map(toTarget);
    const name={garden:"Hạt giống",fishing:"Loài cá",collect:"Vật liệu",treasure:"Vật phẩm",excavation:"Cổ vật",insects:"Loài côn trùng",weather:"Kiểu thời tiết"}[key];
    const guide=weather?"Chọn thời tiết bạn thấy trong game để tra hiệu ứng và ghi giờ quan sát.":"Chọn mục tiêu rồi bấm Ghi khi bạn đã nhận vật phẩm trong game. Web sẽ cộng vào ba lô và tính số còn thiếu.";
    root().innerHTML=`<div id="tkJobs"></div><div class="tkSplit"><div>${sub(name,hint(guide)+text("tkFind","Tìm nhanh","Nhập tên để lọc")+
      pick("tkTarget",name,[])+'<small class="tkSummary" id="tkMatches"></small><p class="tkDesc" id="tkDetails"></p>'+
      (weather?btn("observe","Ghi thời tiết hiện tại","","accent"):""))}</div>
      ${sub("Thiết lập tự động",`<div class="tkFields">${number("tkGoal",weather?"Số lần xem":"Mục tiêu",1)}${weather?"":number("tkAmount","Số lượng mỗi lần",1)}
        ${number("tkSeconds","Hẹn giờ (giây)",0,0)}</div>
        ${check("tkRepeat","Tự hẹn lại sau mỗi lần ghi đến khi đủ",true)}
        ${hint("Đặt 0 để chỉ đếm. Giữ web mở với hồ sơ này để nhận nhắc giờ. Bật âm báo ở đầu trang nếu cần.")}
        <button class="tkBtn accent" data-tool="addJob" id="tkAdd">Tạo mục tiêu</button>`)}
      </div>${weather&&s.weather.length?sub("Quan sát gần đây",s.weather.slice(0,6).map(w=>line(w.label,date(w.at))).join("")):""}`;
    filterTarget();updateJobs();
  }
  let albumSelect=["",0,0,0],bookSets=[],events=[],maxCards=24;
  const cardModes=["Tất cả","Còn thiếu","Đã có","Trùng","Thẻ vàng"];
  function cardFilter(keep=false){
    const q=fold(val("tkCardFind")),event=Number(val("tkEvent")),set=Number(val("tkSet")),type=Number(val("tkOwned"));
    albumSelect=[val("tkCardFind"),event,set,type];
    const subset=books.filter(c=>(!event||c[3]===events[event])&&(!set||c[2]===bookSets[set])&&fold(c[1]+" "+c[2]).includes(q));
    const t=tally(subset,s.album);
    const filtered=subset.filter(c=>{
      const copies=s.album[c[0]]||0;
      return [true,!copies,copies>0,copies>1,c[4]][type];
    });
    if(!keep)maxCards=24;
    el("tkStats").textContent=`Đã có ${n(t.owned)}/${n(subset.length)} · Thiếu ${n(t.missing)} · Dư ${n(t.duplicates)} bản`;
    results("tkBook",filtered.length,filtered.slice(0,maxCards).map(c=>line(c[1]+(c[4]?" ★":""),
      c[2]+" · #"+c[3],btn("lessCard","−",c[0])+`<b>${s.album[c[0]]||0}</b>`+btn("moreCard","+",c[0],"accent"))));
    if(filtered.length>maxCards)el("tkBook").insertAdjacentHTML("beforeend",btn("moreRows","Xem thêm"));
  }
  function cardsView(){
    events=["Tất cả",...new Set(books.map(c=>c[3]))];
    bookSets=["Tất cả",...new Set(books.map(c=>c[2]))];
    const [q,ev,album,mode]=albumSelect;
    root().innerHTML=sub("Bộ sưu tập",hint("Nhấn + khi nhận thẻ. Web tự tính số bản dư và những thẻ bạn còn thiếu. Dấu ★ chỉ thẻ vàng.")+
      `<div class="tkFields">${input("tkCardFind","Tìm thẻ hoặc bộ","search",q)}${pick("tkEvent","Sự kiện",events,ev)}${pick("tkSet","Bộ thẻ",bookSets,album)}${pick("tkOwned","Trạng thái",cardModes,mode)}</div>
      <p class="tkDesc" id="tkStats"></p><div id="tkBook"></div>`);
    cardFilter(true);
  }
  let groups=[],found=[],bagSearch="",bagGroup=0,heldOnly=false;
  function filterBag(){
    const q=fold(val("tkItemSearch"));
    bagSearch=val("tkItemSearch");bagGroup=Number(val("tkItemGroup"));heldOnly=el("tkEquip").checked;
    const group=v=>bagGroups[v[2]]||"Khác";
    const all=bagItems.filter(v=>(!bagGroup||group(v)===groups[bagGroup])&&(!q||fold(v[0]).includes(q)||String(v[1]).includes(q)));
    found=all.slice(0,60);
    el("tkItems").innerHTML=found.length?options(found.map(r=>r[0]+" · "+r[1]),0):"<option>Không tìm thấy</option>";
    el("tkItemCount").textContent=`${n(all.length)} kết quả · ${n(bagItems.length)} vật phẩm. Hiện tối đa 60 kết quả.`;
    const rows=s.bag.map((r,i)=>[r,i]).filter(([r])=>(!heldOnly||r.equip)&&(!q||fold(r.name).includes(q)));
    el("tkBag").innerHTML=stack(rows.map(([r,i])=>line(r.name,r.group+" · "+n(r.n)+" cái"+(r.equip?" · Đang dùng":""),
      btn("lessItem","−1",i)+btn("moreItem","+1",i)+btn("equip",r.equip?"Cất":"Trang bị",i,"accent")+btn("drop","Bỏ",i))),"Chưa có vật phẩm phù hợp.");
  }
  function inventoryView(){
    groups=["Tất cả",...new Set(Object.values(bagGroups)),"Khác"];
    root().innerHTML=sub("Danh mục vật phẩm",`<div class="tkFields">${input("tkItemSearch","Tìm theo tên hoặc mã","search",bagSearch)}
      ${pick("tkItemGroup","Nhóm trong danh mục",groups,bagGroup)}</div>
      ${pick("tkItems","Vật phẩm",[])}<small id="tkItemCount" class="tkSummary"></small>
      <div class="tkFields">${text("tkCustom","Hoặc nhập vật phẩm riêng","Để trống để dùng mục đã chọn")}${number("tkQty","Số lượng")}</div>
      ${btn("addItem","Thêm vào ba lô","","accent")}`)+sub("Ba lô trên máy · "+n(s.bag.length)+" loại",check("tkEquip","Chỉ hiện đồ đã đánh dấu trang bị",heldOnly)+'<div id="tkBag"></div>');
    filterBag();
  }
  let shopIndex=0,shopItem=0;
  function selectShop(){
    shopIndex=Number(val("tkShop"));shopItem=0;
    el("tkMerch").innerHTML=options(shops[shopIndex][1],0);
    previewItem();
  }
  function previewItem(){
    shopItem=Number(val("tkMerch"));
    const name=shops[shopIndex][1][shopItem],asset=imgs[name];
    el("tkPreview").innerHTML=line(name,"Đã ghi trong ba lô · "+n(s.bag.find(r=>r.name===name)?.n||0),"",
      asset?`<img width="55" height="55" alt="" src="data:image/webp;base64,${asset}">`:icon("shops"));
  }
  function shopView(){
    const totals=Object.entries(amounts(s.cart)).map(([u,v])=>n(v)+" "+u).join(" · ");
    root().innerHTML=sub("Dự tính chi phí",hint("Nhập giá hiển thị trong game. Danh sách này chỉ lập dự toán. Sau khi mua trong game, bấm Đã mua để cộng đồ vào ba lô.")+
      `<div class="tkFields">${pick("tkShop","Cửa hàng",shops.map(shop=>shop[0]),shopIndex)}${pick("tkMerch","Công cụ",shops[shopIndex][1],shopItem)}</div><div id="tkPreview"></div>
      <div class="tkFields">${number("tkPrice","Giá mỗi món",0,0)}${pick("tkUnit","Đơn vị",units)}${number("tkBuy","Số lượng")}</div>${btn("cart","Thêm vào dự toán","","accent")}`)+
      sub("Danh sách mua",stack(s.cart.map((r,i)=>line(r.name+" × "+r.n,r.source+" · "+n(r.price*r.n)+" "+r.unit,btn("bought","Đã mua",i,"accent")+btn("uncart","Bỏ",i))),"Danh sách còn trống.")+(totals?`<p class="tkDesc">Tổng · ${H(totals)}</p>`:""));
    previewItem();
  }

  function pinsView(){
    const pos=([x,y])=>`left:${Number(x)}%;top:${Number(y)}%`;
    const points=s.pins.map((p,i)=>`<span class="tkPin ${p.done?"visited":""}" style="${pos(p.xy)}" title="${H(p.label)}">${i+1}</span>`).join("");
    root().innerHTML=sub("Plaza · Bản đồ ghim",hint("Chạm bản đồ để chọn vị trí, đặt tên rồi lưu. Lớp ESP chỉ hiện ghim bạn đánh dấu. Web không đọc vị trí người chơi hay vật phẩm trong game.")+
      `<div class="tkSplit"><div><button type="button" class="tkMap" data-tool="mapPoint" aria-label="Chọn vị trí trên bản đồ Plaza"><img src="./catalog/plaza.png" alt="Bản đồ Plaza" draggable="false">${points}<span id="tkPending" class="tkPin pending" ${currentPin?'style="'+pos(currentPin)+'"':"hidden"}>+</span></button>
        ${check("tkLayer","Hiện ghim đã lưu",true)}</div><div>
        ${text("tkSpot","Tên điểm","Ví dụ Bãi biển")}${pick("tkType","Hoạt động",kinds)}
        <div class="tkFields">${number("tkX","Ngang (%)",currentPin?.[0]??50,0)}${number("tkY","Dọc (%)",currentPin?.[1]??50,0)}</div>
        ${btn("pin","Lưu ghim","","accent")}</div></div>`)+
      sub("Ghim của bạn",stack(s.pins.map((p,i)=>line((i+1)+". "+p.label,p.type+" · "+p.xy.join(" / ")+"%"+(p.done?" · Đã đến":""),btn("visitPin",p.done?"Đánh dấu lại":"Đã đến",i)+btn("pinToMap","Thêm vào lộ trình",i)+btn("unpin","Xóa",i))),"Bạn chưa lưu ghim nào."));
  }
  function positionPin(x,y){
    currentPin=[x,y].map(v=>Math.max(0,Math.min(100,Math.round(v))));
    const p=el("tkPending");
    p.hidden=false;p.style.left=currentPin[0]+"%";p.style.top=currentPin[1]+"%";
    el("tkX").value=currentPin[0];el("tkY").value=currentPin[1];
  }
  const placeTitle=p=>p.name+(p.zone?" · Khu "+p.zone:"")+(p.desc?" · "+p.desc:"");
  function routeView(){
    const next=s.places.findIndex(r=>!r.done);
    root().innerHTML=sub("Lộ trình chuyển map",hint("Xếp điểm đến theo thứ tự bạn muốn. Khi bạn xác nhận đã chuyển trong game, web tự chọn điểm tiếp theo.")+
      `<div class="tkFields">${pick("tkDest","Map",boardNames)}${text("tkOtherMap","Tên map khác","Tùy chọn",40)}${number("tkZone","Khu",1)}</div>
      ${text("tkMeeting","Điểm hẹn","Ví dụ Cửa hàng cần câu")}
      <div class="tkRow">${btn("route","Thêm điểm đến","","accent")}${btn("enter","Mở bản đồ","esp")}</div>`)+
      sub("Điểm đến · "+s.places.filter(p=>p.done).length+"/"+s.places.length,
        (next>=0?`<p class="tkDesc">Tiếp theo · ${H(placeTitle(s.places[next]))}</p>`:"")+
        stack(s.places.map((p,i)=>line(placeTitle(p),p.done?"Đã đến":i===next?"Đến tiếp theo":"Đang chờ",
          btn("visit",p.done?"Bỏ đánh dấu":"Đã đến",i,"accent")+(i?btn("up","Lên",i):"")+btn("unroute","Bỏ",i))),"Chưa có điểm đến.")+
        (s.places.length?btn("copyRoute","Sao chép lộ trình"):""));
  }
  function historyRows(){
    const group=keyList[Number(val("tkKind"))-1],q=fold(val("tkSearchHistory"));
    return s.journal.filter(r=>(!group||r.key===group)&&fold(r.txt).includes(q));
  }
  function filterHistory(){
    const rows=historyRows();
    results("tkHistory",rows.length,rows.slice(0,100).map(r=>line(r.txt,title(r.key)+" · "+date(r.at))),"Chưa có bản ghi.");
  }
  function historyView(){
    root().innerHTML=sub("Nhật ký trên máy",hint("Giữ 1.000 thao tác gần nhất của hồ sơ. Tệp CSV chứa toàn bộ kết quả đã lọc.")+
      `<div class="tkFields">${pick("tkKind","Chức năng",["Tất cả",...keyList.map(title)])}${input("tkSearchHistory","Tìm hoạt động","search")}</div>
      ${btn("csv","Tải CSV","","accent")}<div id="tkHistory"></div>`);
    filterHistory();
  }
  function planView(){
    const p=s.plan;
    const status=p?(p.end<=Date.now()?"Đã đến hạn":"Còn "+n(Math.ceil((p.end-Date.now())/86400000))+" ngày"):"";
    root().innerHTML=sub("Gói của tôi",hint("Ghi hạn sử dụng để web tự tính ngày còn lại và nhắc khi đến hạn. Thông tin do bạn nhập, không có giao dịch hay xác thực gói từ VNG.")+
      (p?line(p.name+" · "+status,"Hết hạn "+date(p.end)+" · "+recordCount+"/"+p.limit+" hồ sơ trên máy"+(p.limit<recordCount?" · Vượt hạn mức đã ghi":""),btn("unplan","Bỏ theo dõi")):"")+
      `<div class="tkFields">${input("tkPlan","Tên gói","text",p?.name||'','maxlength="48"')}${input("tkEnd","Hết ngày","date",p?.day||"")}
      ${number("tkLimit","Hạn mức hồ sơ",p?.limit||Math.max(1,recordCount))}</div>${btn("plan",p?"Cập nhật":"Theo dõi gói","","accent")}`);
  }
  function helpView(){
    root().innerHTML=sub("Bắt đầu",`<ol class="tkHelp"><li>Chọn hồ sơ ở đầu trang. Nếu chưa chọn, dữ liệu nằm trong danh sách chung của trình duyệt và tách riêng với từng hồ sơ.</li>
      <li>Ở Tự động, chọn mục tiêu và thời gian. Bộ đếm dùng giờ trên máy. Khi đến hạn, quay lại game để thực hiện rồi ghi số lượng. Web tự cộng vật phẩm và hẹn lại nếu bạn bật tùy chọn đó.</li>
      <li>Giữ trang mở với hồ sơ đang dùng. Khi trình duyệt tạm dừng, nhắc giờ có thể trễ đến khi mở lại. Bật âm báo ở thanh trên nếu muốn nghe chuông. Bạn cũng có thể bấm Tải lịch rồi mở tệp .ics trong ứng dụng lịch. Tệp chỉ chứa lần nhắc hiện tại. Nếu đổi hoặc hủy trên web, hãy cập nhật bản đã nhập trong ứng dụng lịch.</li>
      <li>Ở Tiện ích, xem ba lô, lập dự toán, ghim điểm và xuất lịch sử. Có thể hoàn tác thao tác gần nhất khi nút Hoàn tác hiện.</li>
      <li>Danh mục lấy từ bản 2.34.1, có thể khác phiên bản đang chơi. Web chưa kết nối tài khoản game. Tên hồ sơ, số lượng và tiến độ do bạn nhập. Xóa hồ sơ hoặc dữ liệu duyệt web sẽ xóa dữ liệu tương ứng.</li></ol>
      ${btn("profile","Chọn hồ sơ","","accent")}`)+sub("Mở nhanh",keyList.filter(k=>k!=="help").map(k=>line(title(k),descriptions[k],btn("enter","Mở",k))).join(""));
  }
  async function detail(version){
    const direct={esp:pinsView,maps:routeView,activity:historyView,plan:planView,help:helpView};
    if(direct[key]){direct[key]();return}
    root().innerHTML=hint("Đang mở danh mục…");
    if(key==="cards"){
      const book=await data("cards");if(loadID!==version)return;
      books=book;cardsView();
    }else if(key==="inventory"){
      if(!bagItems.length){
        const groups=await data("categories");
        const parts=await Promise.all(Array.from({length:groups.parts},(_,i)=>data("items-"+i)));
        bagItems=parts.flat();bagGroups=groups.groups;
      }
      if(loadID===version)inventoryView();
    }else if(key==="shops"){
      const [catalog,icons]=await Promise.all([data("activities"),data("shop-icons")]);
      if(loadID!==version)return;
      shops=catalog.shops;imgs=icons;shopView();
    }else{
      const raw=key==="fishing"?await data("fish"):(await data("activities"))[key];
      if(loadID===version)jobEditor(raw);
    }
  }

  function taskClick(op,index,button,e){
    const i=Number(index);
    if(op==="profile"){openLocalProfile();return}
    if(op==="enter"&&keyList.includes(index)){go(tabURL(index));return}
    if(op==="back"){go(page);return}
    if(op==="retry"){draw();return}
    if(op==="undo"&&backup){
      save(backup);backup=null;updateJobs();draw();toast("Đã hoàn tác.");return;
    }
    if(op==="calendar"){
      download("eri-"+s.jobs[i].key+".ics",reminderFile(s.jobs[i]),"ics");
      toast("Mở tệp trong ứng dụng lịch để lưu lần nhắc này.");return;
    }
    if(["record","start","pause","remove"].includes(op)){
      commit(next=>changeJob(next,i,op),op==="record"?"Đã cập nhật tiến độ.":"Đã cập nhật lịch.");return;
    }
    if(op==="addJob"||op==="observe"){
      const target=shown[Number(val("tkTarget"))];
      if(!target)throw Error("Hãy chọn mục trong danh sách.");
      if(op==="observe"){
        commit(next=>{
          next.weather.unshift({label:target.label,at:Date.now()});next.weather.length=Math.min(next.weather.length,60);
          note(next,key,"Quan sát · "+target.label);
        });return;
      }
      commit(next=>addJob(next,{...target,key,seconds:val("tkSeconds"),goal:val("tkGoal"),
        amount:key==="weather"?1:val("tkAmount"),repeat:el("tkRepeat").checked}),"Đã thêm vào lịch và mục tiêu.");
      el("content").scrollTop=0;
      return;
    }
    if(op==="moreRows"){maxCards+=24;cardFilter(true);return}
    if(op==="moreCard"||op==="lessCard"){
      const card=books.find(row=>row[0]===index);
      const count=(s.album[index]||0)+(op==="moreCard"?1:-1);
      if(!card||count<0)return;
      commit(next=>{
        if(count)next.album[index]=count;else delete next.album[index];
        note(next,"cards",card[1]+" · "+card[2]+" · "+count+" bản");
      });return;
    }
    if(op==="addItem"){
      const r=found[Number(val("tkItems"))],custom=val("tkCustom");
      if(!r&&!custom)throw Error("Chọn một vật phẩm hoặc nhập tên riêng.");
      const label=custom||r[0],qty=integer(val("tkQty"));
      commit(next=>{
        addBag(next,label,qty,custom?"Tự nhập":bagGroups[r[2]]||"Khác");
        note(next,key,label+" +"+qty);
      },"Đã thêm vào ba lô.");
      if(custom||heldOnly||/^\d+$/.test(bagSearch)){
        bagSearch="";heldOnly=false;draw();
      }
      return;
    }
    if(["moreItem","lessItem","drop","equip"].includes(op)){
      commit(next=>{
        const row=next.bag[i];
        if(op==="equip")row.equip=!row.equip;
        if(op==="moreItem")row.n=integer(row.n+1,1,99999999);
        if(op==="lessItem")row.n--;
        if(op==="drop"||row.n===0){next.bag.splice(i,1);row.n=0}
        note(next,key,row.name+" · "+(op==="equip"?(row.equip?"Đánh dấu trang bị":"Cất"):"Còn "+n(row.n)));
      });return;
    }
    if(op==="cart"){
      const [source,products]=shops[shopIndex];
      const row={source,name:products[shopItem],n:integer(val("tkBuy")),unit:units[Number(val("tkUnit"))],price:integer(val("tkPrice"),0,999999999)};
      if(row.price*row.n>1e12)throw Error("Hãy kiểm tra lại đơn giá và số lượng.");
      commit(next=>{next.cart.push(row);note(next,key,"Dự toán · "+row.name+" × "+row.n)});return;
    }
    if(op==="bought"||op==="uncart"){
      commit(next=>{
        const r=next.cart.splice(i,1)[0];
        if(op==="bought")addBag(next,r.name,r.n,"Shop công cụ");
        note(next,key,(op==="bought"?"Ghi đã mua · ":"Bỏ dự toán · ")+r.name+" × "+r.n);
      },op==="bought"?"Đã cộng vào ba lô trên máy.":"Đã bỏ khỏi dự toán.");return;
    }
    if(op==="mapPoint"){
      const rect=button.getBoundingClientRect();
      if(e.detail===0)positionPin(50,50);
      else positionPin((e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height);
      return;
    }
    if(op==="pin"){
      const type=kinds[Number(val("tkType"))];
      const pin={label:val("tkSpot")||type,type,xy:[integer(val("tkX"),0,100),integer(val("tkY"),0,100)],done:false};
      currentPin=null;commit(next=>{next.pins.push(pin);note(next,key,"Ghim · "+pin.label)});return;
    }
    if(["visitPin","unpin","pinToMap"].includes(op)){
      commit(next=>{
        const p=next.pins[i];
        if(op==="pinToMap")next.places.push({name:"Plaza",zone:"",desc:p.label+" ("+p.xy.join(" / ")+"%)",done:false});
        else if(op==="visitPin")p.done=!p.done;
        else next.pins.splice(i,1);
        note(next,key,(op==="pinToMap"?"Thêm vào lộ trình":op==="unpin"?"Xóa ghim":p.done?"Đã đến":"Đánh dấu lại")+" · "+p.label);
      },op==="pinToMap"?"Đã thêm vào Chuyển map & khu.":"Đã cập nhật ghim.");return;
    }
    if(op==="route"){
      const name=val("tkOtherMap")||boardNames[Number(val("tkDest"))];
      if(name==="Khu khác")throw Error("Nhập tên map bạn muốn đến.");
      const p={name,zone:integer(val("tkZone")),desc:val("tkMeeting"),done:false};
      commit(next=>{next.places.push(p);note(next,key,"Thêm điểm · "+placeTitle(p))});return;
    }
    if(["visit","up","unroute"].includes(op)){
      commit(next=>{
        const p=next.places[i];
        if(op==="up"&&i>0)[next.places[i-1],next.places[i]]=[p,next.places[i-1]];
        if(op==="visit")p.done=!p.done;
        if(op==="unroute")next.places.splice(i,1);
        note(next,key,(op==="up"?"Đổi thứ tự":op==="unroute"?"Bỏ điểm":p.done?"Đã đến":"Đánh dấu lại")+" · "+placeTitle(p));
      });return;
    }
    if(op==="copyRoute"){copyText(s.places.map((p,j)=>(j+1)+". "+placeTitle(p)+(p.done?" ✓":"")).join("\n"));return}
    if(op==="csv"){
      const rows=historyRows();
      if(!rows.length)throw Error("Chưa có hoạt động để tải.");
      download("Eri_lich_su.csv",historyCSV(rows),"csv");return;
    }
    if(op==="plan"){
      const name=val("tkPlan"),day=val("tkEnd"),end=new Date(day+"T23:59:59").getTime();
      if(!name||!day||!Number.isFinite(end))throw Error("Nhập tên gói và chọn ngày hết hạn.");
      const limit=integer(val("tkLimit"));
      commit(next=>{next.plan={name,day,end,limit,notified:end<=Date.now()};note(next,key,name+" · Hết ngày "+day)});return;
    }
    if(op==="unplan")commit(next=>{note(next,key,"Bỏ theo dõi · "+next.plan.name);next.plan=null});
  }
  const listeners={tkFind:filterTarget,tkCardFind:()=>cardFilter(),tkItemSearch:filterBag,tkSearchHistory:filterHistory};
  const changes={
    tkTarget:chooseTarget,tkEvent:()=>{el("tkSet").value="0";cardFilter()},tkSet:()=>cardFilter(),tkOwned:()=>cardFilter(),
    tkItemGroup:filterBag,tkEquip:filterBag,tkShop:selectShop,tkMerch:previewItem,tkKind:filterHistory,
    tkLayer:()=>host.querySelector(".tkMap").classList.toggle("noPins",!el("tkLayer").checked),
    tkX:()=>positionPin(val("tkX"),val("tkY")),tkY:()=>positionPin(val("tkX"),val("tkY"))
  };
  for(const panel of [el("autoTools"),el("extraTools")]){
    panel.addEventListener("input",e=>{if(el("tkError"))el("tkError").textContent="";listeners[e.target.id]?.()});
    panel.addEventListener("change",e=>changes[e.target.id]?.());
    panel.addEventListener("click",e=>{
      const b=e.target.closest("button[data-tool]");
      if(!b||host!==panel)return;
      try{taskClick(b.dataset.tool,b.dataset.i,b,e)}
      catch(err){message(err.message)}
    });
  }
  return {display,removeScopes};
}


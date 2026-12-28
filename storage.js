// One transaction for each import, edit or deletion. A stale tab must refresh before saving.
const KEY="ptg:records:v1";
let db,rev=0,mode="memory";
let snapshot={rev:0,rows:[]};
function openStore(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open("zgwenTools",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("lists");
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=()=>reject(Error("Trình duyệt chưa cho phép mở kho dữ liệu."));
  });
}
function transaction(rows){
  return new Promise((resolve,reject)=>{
    let result;
    const tx=db.transaction("lists",rows?"readwrite":"readonly");
    const table=tx.objectStore("lists");
    const req=table.get(KEY);
    req.onsuccess=()=>{
      result=req.result||{rev:0,rows:[]};
      if(!rows)return;
      if(result.rev!==rev){tx.abort();return}
      result={rev:rev+1,rows};table.put(result,KEY);
    };
    tx.onabort=()=>reject(Error(tx.error?"Không thể lưu dữ liệu. Kiểm tra dung lượng của trình duyệt.":"Dữ liệu vừa thay đổi ở tab khác. Hãy tải lại trang."));
    tx.oncomplete=()=>resolve(result);
  });
}
export async function startStorage(){
  try{
    db=await openStore();
    snapshot=await transaction(null);mode="database";
  }catch{
    try{
      localStorage.setItem("ptg:test","ok");localStorage.removeItem("ptg:test");
      snapshot=JSON.parse(localStorage.getItem(KEY)||"null")||snapshot;mode="local";
    }catch{mode="memory"}
  }
  rev=snapshot.rev;
  return {records:snapshot.rows,mode};
}
export async function persist(rows){
  if(mode==="database")snapshot=await transaction(rows);
  else{
    const update={rev:rev+1,rows};
    if(mode==="local"){
      if((JSON.parse(localStorage.getItem(KEY)||"null")?.rev||0)!==rev)throw Error("Dữ liệu vừa thay đổi ở tab khác. Hãy tải lại trang.");
      try{localStorage.setItem(KEY,JSON.stringify(update))}
      catch{throw Error("Kho dữ liệu đã đầy. Hãy xuất danh sách trước khi giải phóng dung lượng.")}
    }
    snapshot=update;
  }
  rev=snapshot.rev;
}


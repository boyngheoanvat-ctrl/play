// A tab owns a snapshot revision, never a long-lived database connection.
const KEY="ptg:records:v1";
const STALE="Dữ liệu vừa thay đổi ở tab khác. Hãy tải lại trang.";
const UNAVAILABLE="Không mở được kho dữ liệu. Hãy thử lại.";
const BLOCKED="Kho dữ liệu đang được dùng ở thẻ khác. Hãy đóng thẻ cũ rồi thử lại.";
const FULL="Kho dữ liệu đã đầy. Hãy xuất danh sách trước khi giải phóng dung lượng.";
let mode,rev=0;

function openStore(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open("zgwenTools",1);
    let finished=false;
    const timer=setTimeout(()=>fail(new DOMException("Mở kho quá lâu.","TimeoutError")),5000);
    function fail(error){
      finished=true;
      clearTimeout(timer);
      reject(error);
    }
    req.onupgradeneeded=()=>{
      if(finished){req.transaction.abort();return}
      if(!req.result.objectStoreNames.contains("lists"))req.result.createObjectStore("lists");
    };
    req.onerror=()=>fail(req.error||Error(UNAVAILABLE));
    req.onblocked=()=>fail(Error(BLOCKED));
    req.onsuccess=()=>{
      clearTimeout(timer);
      const db=req.result;
      // Even a timed-out or blocked open can complete later.
      if(finished){db.close();return}
      finished=true;
      db.onversionchange=()=>db.close();
      resolve(db);
    };
  });
}

function transact(db,rows,expected){
  return new Promise((resolve,reject)=>{
    const writing=rows!==null;
    const tx=db.transaction("lists",writing?"readwrite":"readonly");
    let result,failure;
    const closed=()=>new DOMException("Kho dữ liệu bị ngắt kết nối.","AbortError");
    db.onclose=()=>reject(failure||closed());
    tx.onabort=()=>reject(failure||tx.error||closed());
    tx.oncomplete=()=>failure?reject(failure):resolve(result);
    const table=tx.objectStore("lists");
    const req=table.get(KEY);
    req.onsuccess=()=>{
      try{
        result=req.result??{rev:0,rows:[]};
        if(!writing)return;
        // Check the original revision on every retry, in the same transaction as put.
        if(result.rev!==expected)throw Error(STALE);
        result={rev:expected+1,rows};
        table.put(result,KEY);
      }catch(e){
        failure=e;
        try{tx.abort()}catch{reject(e)}
      }
    };
  });
}

function interrupted(e){
  return ["InvalidStateError","AbortError","UnknownError","TimeoutError"].includes(e?.name)||
    /database connection is clos|connection to (?:the )?indexed database server lost/i.test(e?.message||"");
}
async function access(rows,expected){
  for(let attempt=0;;attempt++){
    let db;
    try{
      db=await openStore();
      return await transact(db,rows,expected);
    }catch(e){
      if(!interrupted(e)||attempt===2)throw e;
    }finally{
      db?.close();
    }
    await new Promise(resolve=>setTimeout(resolve,attempt===0?100:300));
  }
}

export async function startStorage(){
  let snapshot;
  try{
    if(!globalThis.indexedDB)throw new DOMException("IndexedDB","NotSupportedError");
    snapshot=await access(null);
    mode="database";
  }catch(e){
    // A temporarily closed database must not create a second, empty account list.
    if(!["SecurityError","NotSupportedError"].includes(e?.name)){
      throw Error(e?.message===BLOCKED?BLOCKED:UNAVAILABLE);
    }
    try{
      localStorage.setItem("ptg:test","ok");localStorage.removeItem("ptg:test");
      snapshot=JSON.parse(localStorage.getItem(KEY)||"null")??{rev:0,rows:[]};
      mode="local";
    }catch{
      snapshot={rev:0,rows:[]};mode="memory";
    }
  }
  if(!Array.isArray(snapshot.rows)||!Number.isSafeInteger(snapshot.rev))throw Error(UNAVAILABLE);
  rev=snapshot.rev;
  return {records:snapshot.rows,mode};
}

export async function persist(rows){
  if(!mode)throw Error(UNAVAILABLE);
  const expected=rev;
  try{
    if(mode==="database"){
      await access(rows,expected);
    }else if(mode==="local"){
      if((JSON.parse(localStorage.getItem(KEY)||"null")?.rev??0)!==expected)throw Error(STALE);
      localStorage.setItem(KEY,JSON.stringify({rev:expected+1,rows}));
    }
    rev=expected+1;
  }catch(e){
    if(e?.message===STALE||e?.message===BLOCKED)throw e;
    if(e?.name==="QuotaExceededError")throw Error(FULL);
    throw Error("Chưa lưu được thay đổi. Hãy giữ trang này mở và thử lưu lại.");
  }
}

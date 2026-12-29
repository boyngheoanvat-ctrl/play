// Never store, log or include a key in a URL. Only send one on the requested action.
async function callTMProxy(action,key,region,signal){
  const body=action==="regions"?{}:action==="current"?{key}:{key,region,confirmed:true};
  const response=await fetch("/api/tmproxy/"+action,{
    method:"POST",mode:"same-origin",credentials:"omit",referrerPolicy:"strict-origin",
    signal,redirect:"error",cache:"no-store",headers:{"Content-Type":"application/json","X-Eri-Request":"1"},
    body:JSON.stringify(body)
  });
  if(!response.ok)return {error:"service"};
  return await response.json();
}

export function initTMProxy(){
  const el=id=>document.getElementById(id);
  const key=el("tmKey"),region=el("tmRegion"),confirmBox=el("tmConfirm");
  let active=null,until=0,clock=null;
  function status(text="",error=false){
    el("tmStatus").textContent=text;
    el("tmStatus").dataset.error=String(error);
  }
  function buttons(){
    const waiting=Math.max(0,Math.ceil((until-Date.now())/1000));
    const busy=Boolean(active);
    el("tmWait").textContent=waiting?"Có thể yêu cầu đổi IP sau "+waiting+" giây.":"";
    if(!waiting){clearInterval(clock);clock=null}
    key.readOnly=busy;
    region.disabled=busy||!confirmBox.hidden;
    el("tmGet").disabled=el("tmLocations").disabled=busy||!confirmBox.hidden;
    el("tmNew").disabled=busy||Boolean(waiting)||!confirmBox.hidden;
    el("tmApprove").disabled=busy||Boolean(waiting);
  }
  function forget(wipe=true){
    active?.abort();active=null;
    if(wipe)key.value="";
    until=0;
    confirmBox.hidden=true;
    el("tmResult").hidden=true;
    for(const id of ["tmIP","tmHttp","tmSocks"])el(id).textContent="";
    status();buttons();
  }
  function valid(){
    const token=key.value.trim();
    if(token&&!/\s/.test(token))return true;
    status("Hãy nhập API key TMProxy, không kèm khoảng trắng.",true);
    key.focus();
    return false;
  }
  function showData(result){
    const oldIP=el("tmIP").textContent;
    el("tmIP").textContent=result.publicIP||"Chưa có";
    el("tmHttp").textContent=result.http||"—";
    el("tmSocks").textContent=result.socks||"—";
    el("tmResult").hidden=false;
    return Boolean(oldIP&&result.publicIP&&oldIP===result.publicIP);
  }
  async function request(action){
    if(active||action!=="regions"&&!valid())return;
    if(action==="rotate"&&(confirmBox.hidden||Date.now()<until))return;
    confirmBox.hidden=true;
    const controller=new AbortController();
    active=controller;
    const timer=setTimeout(()=>controller.abort(),15000);
    buttons();
    if(action!=="regions")el("tmResult").hidden=true;
    status(action==="rotate"?"Đang yêu cầu đổi IP…":"Đang kết nối TMProxy…");
    try{
      const data=await callTMProxy(action,action==="regions"?"":key.value.trim(),Number(region.value),controller.signal);
      if(active!==controller)return;
      if(data.wait&&action!=="regions"){
        until=Date.now()+data.wait*1000;
        if(!clock)clock=setInterval(buttons,1000);
      }
      if(data.error){
        const messages={
          limit:"TMProxy giới hạn yêu cầu. Hãy chờ rồi thử lại.",
          denied:"TMProxy từ chối yêu cầu. Kiểm tra quyền truy cập của gói.",
          rejected:"TMProxy chưa chấp nhận yêu cầu. Hãy kiểm tra key, thời hạn gói và thời gian chờ đổi IP.",
          empty:"TMProxy chưa trả về địa chỉ. Kiểm tra gói của bạn trên TMProxy.",
          regions:"Chưa có danh sách khu vực. Bạn vẫn có thể chọn Tự động.",
          timeout:"TMProxy phản hồi quá lâu. Vui lòng kiểm tra IP trước khi thử lại.",
          service:"Chưa nhận được phản hồi hợp lệ từ TMProxy.",
          invalid:"Kiểm tra key TMProxy và khu vực đã chọn."
        };
        status((messages[data.error]||messages.service)+(action==="rotate"&&data.error==="service"?" Hãy kiểm tra IP trước khi thử lại.":""),true);return;
      }
      if(action==="regions"){
        const current=region.value;
        region.replaceChildren(new Option("Tự động","0"),...data.regions.map(r=>new Option(r.name,String(r.id))));
        region.value=current;
        if(region.selectedIndex<0)region.selectedIndex=0;
        status("Đã tải danh sách khu vực từ TMProxy.");return;
      }
      const same=showData(data);
      status(action==="current"?"Đã nhận thông tin proxy từ TMProxy.":same?"TMProxy trả về cùng địa chỉ IP.":"TMProxy đã trả về thông tin sau yêu cầu đổi IP.");
    }catch{
      if(active!==controller)return;
      const note=action==="rotate"?" Hãy xem IP hiện tại trước khi thử đổi lại.":"";
      status((controller.signal.aborted?"TMProxy phản hồi quá lâu.":"Chưa kết nối được dịch vụ TMProxy. Hãy kiểm tra kết nối mạng.")+note,true);
    }finally{
      clearTimeout(timer);
      if(active===controller){active=null;buttons()}
    }
  }
  key.addEventListener("input",()=>forget(false));
  el("tmClear").onclick=()=>{forget();key.focus()};
  el("tmLocations").onclick=()=>request("regions");
  el("tmGet").onclick=()=>request("current");
  el("tmNew").onclick=()=>{
    if(active||Date.now()<until||!valid())return;
    el("tmConfirmText").textContent="Khu vực · "+region.selectedOptions[0].text+". Kết nối đang dùng proxy này có thể gián đoạn.";
    confirmBox.hidden=false;buttons();el("tmCancel").focus();
  };
  el("tmCancel").onclick=()=>{confirmBox.hidden=true;buttons();el("tmNew").focus()};
  el("tmApprove").onclick=()=>request("rotate");
  window.addEventListener("pagehide",()=>forget());
  return forget;
}

// The browser only selects an action. Cloudflare handles provider authentication.
async function callTMProxy(action,region,signal){
  const body=action==="rotate"?{region,confirmed:true}:{};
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
  const region=el("tmRegion"),confirmBox=el("tmConfirm");
  let active=null,until=0,clock=null,ready=false;
  function availability(value){
    ready=value===true;
    el("tmAvailability").dataset.ready=String(ready);
    el("tmAvailability").textContent=ready?"Đã cấu hình":value===false?"Chưa kích hoạt":value==="loading"?"Đang kiểm tra…":"Chưa kết nối";
    el("tmNotice").textContent=value===false?"Chủ web chưa kích hoạt tính năng xem và đổi IP. Bạn vẫn có thể tải khu vực và gán nguồn.":"";
  }
  function status(text="",error=false){
    el("tmStatus").textContent=text;
    el("tmStatus").dataset.error=String(error);
  }
  function buttons(){
    const waiting=Math.max(0,Math.ceil((until-Date.now())/1000));
    const busy=Boolean(active);
    el("tmWait").textContent=waiting?"Có thể yêu cầu đổi IP sau "+waiting+" giây.":"";
    if(!waiting){clearInterval(clock);clock=null}
    region.disabled=busy||!confirmBox.hidden;
    el("tmLocations").disabled=busy||!confirmBox.hidden;
    el("tmGet").disabled=!ready||busy||!confirmBox.hidden;
    el("tmNew").disabled=!ready||busy||Boolean(waiting)||!confirmBox.hidden;
    el("tmApprove").disabled=!ready||busy||Boolean(waiting);
  }
  function leave(){
    active?.abort();active=null;
    availability("loading");
    until=0;
    confirmBox.hidden=true;
    el("tmResult").hidden=true;
    for(const id of ["tmIP","tmHttp","tmSocks"])el(id).textContent="";
    status();buttons();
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
    if(active||(!ready&&action!=="regions"&&action!=="status"))return;
    if(action==="rotate"&&(confirmBox.hidden||Date.now()<until))return;
    confirmBox.hidden=true;
    const controller=new AbortController();
    active=controller;
    const timer=setTimeout(()=>controller.abort(),15000);
    buttons();
    if(action!=="regions")el("tmResult").hidden=true;
    status(action==="status"?"":action==="rotate"?"Đang yêu cầu đổi IP…":"Đang kết nối TMProxy…");
    try{
      const data=await callTMProxy(action,Number(region.value),controller.signal);
      if(active!==controller)return;
      if(action==="status"){
        if(typeof data.configured!=="boolean")throw Error();
        availability(data.configured);return;
      }
      if(data.error==="unavailable"){availability(false);status();return}
      if(data.wait&&action!=="regions"){
        until=Date.now()+data.wait*1000;
        if(!clock)clock=setInterval(buttons,1000);
      }
      if(data.error){
        const messages={
          limit:"TMProxy giới hạn yêu cầu. Hãy chờ rồi thử lại.",
          denied:"TMProxy từ chối yêu cầu. Kiểm tra quyền truy cập của gói.",
          rejected:"TMProxy chưa chấp nhận yêu cầu. Hãy thử lại sau hoặc liên hệ chủ web.",
          empty:"TMProxy chưa trả về địa chỉ IP.",
          regions:"Chưa có danh sách khu vực. Bạn vẫn có thể chọn Tự động.",
          timeout:"TMProxy phản hồi quá lâu. Vui lòng kiểm tra IP trước khi thử lại.",
          service:"Chưa nhận được phản hồi hợp lệ từ TMProxy.",
          invalid:"Hãy tải lại trang và chọn lại khu vực."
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
      if(action==="status"){
        availability(null);status("Chưa kiểm tra được dịch vụ. Hãy mở lại mục Proxy xoay.",true);return;
      }
      const note=action==="rotate"?" Hãy xem IP hiện tại trước khi thử đổi lại.":"";
      status((controller.signal.aborted?"TMProxy phản hồi quá lâu.":"Chưa kết nối được dịch vụ TMProxy. Hãy kiểm tra kết nối mạng.")+note,true);
    }finally{
      clearTimeout(timer);
      if(active===controller){active=null;buttons()}
    }
  }
  el("tmLocations").onclick=()=>request("regions");
  el("tmGet").onclick=()=>request("current");
  el("tmNew").onclick=()=>{
    if(!ready||active||Date.now()<until)return;
    el("tmConfirmText").textContent="Khu vực · "+region.selectedOptions[0].text+". Thay đổi này có thể ngắt kết nối của tất cả người đang dùng proxy này.";
    confirmBox.hidden=false;buttons();el("tmCancel").focus();
  };
  el("tmCancel").onclick=()=>{confirmBox.hidden=true;buttons();el("tmNew").focus()};
  el("tmApprove").onclick=()=>request("rotate");
  function enter(){leave();return request("status")}
  window.addEventListener("pagehide",leave);
  window.addEventListener("pageshow",event=>{
    if(event.persisted&&!el("tmPanel").hidden&&!el("sources").classList.contains("hide"))enter();
  });
  return {enter,leave};
}

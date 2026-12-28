// Start on every visit. If sound needs a gesture, retry during normal page use.
(()=>{
  const track=document.getElementById("bgMusic");
  if(!track)return;
  let started=false;
  const gestures=["pointerup","touchend","click","keydown"];
  function ready(){
    started=true;
    for(const name of gestures)document.removeEventListener(name,start,true);
    document.removeEventListener("visibilitychange",onVisible);
  }
  function start(event){
    if(started||document.hidden||event?.isTrusted===false)return;
    try{
      const play=track.play();
      if(play)play.then(ready).catch(()=>{});
    }catch{}
  }
  function onVisible(){if(!document.hidden)start()}
  track.addEventListener("playing",ready,{once:true});
  for(const name of gestures)document.addEventListener(name,start,{capture:true,passive:true});
  document.addEventListener("visibilitychange",onVisible);
  start();
})();

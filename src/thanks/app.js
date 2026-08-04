// Page logic ported verbatim from the original Zygn thanks page.
// Wrapped as a function so the React component can run it after mount.
export function runThanks() {
(function(){
  // If TidyCal redirected here inside its embedded calendar, break out to full page.
  if (window.top !== window.self){
    try{ window.top.location.href = window.location.href; }catch(e){}
    return;
  }
  // Top level: count the booking once, then celebrate.
  if (window.fbq){ fbq('track','PageView'); fbq('track','Schedule',{content_name:'zygn_demo'}); }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var cv = document.getElementById('confetti'); if(!cv) return;
  var ctx = cv.getContext('2d'), W, H, dpr;
  function size(){ dpr=Math.min(window.devicePixelRatio||1,2); W=cv.width=innerWidth*dpr; H=cv.height=innerHeight*dpr; cv.style.width=innerWidth+'px'; cv.style.height=innerHeight+'px'; }
  size(); window.addEventListener('resize', size);

  var colors=['#2E8B7C','#D04E2A','#9B3621','#E8A82E','#ffffff'];
  var P=[], N=150;
  for(var i=0;i<N;i++){
    P.push({ x:Math.random()*W, y:-Math.random()*H*0.4,
      w:(6+Math.random()*7)*dpr, h:(9+Math.random()*9)*dpr,
      c:colors[(Math.random()*colors.length)|0],
      vx:(-1+Math.random()*2)*dpr, vy:(2.4+Math.random()*3.2)*dpr,
      rot:Math.random()*Math.PI, vr:(-0.18+Math.random()*0.36), sway:Math.random()*Math.PI*2 });
  }
  var start=Date.now(), DUR=4200;
  function frame(){
    var t=Date.now()-start, alive=false;
    ctx.clearRect(0,0,W,H);
    for(var i=0;i<P.length;i++){
      var p=P[i];
      p.sway+=0.03; p.x+=p.vx+Math.sin(p.sway)*0.6*dpr; p.y+=p.vy; p.rot+=p.vr; p.vy+=0.018*dpr;
      if(p.y<H+20*dpr) alive=true;
      var fade = t>DUR-900 ? Math.max(0,(DUR-t)/900) : 1;
      ctx.save(); ctx.globalAlpha=fade; ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.fillStyle=p.c; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore();
    }
    if(t<DUR && alive){ requestAnimationFrame(frame); }
    else { ctx.clearRect(0,0,W,H); if(cv.parentNode) cv.parentNode.removeChild(cv); }
  }
  requestAnimationFrame(frame);
})();
}

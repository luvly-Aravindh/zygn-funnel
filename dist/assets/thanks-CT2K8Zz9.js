import{r as m,j as g,c as x}from"./tailwind-CVQaYx50.js";const E=`<canvas id="confetti"></canvas>
<div class="page">
<div class="wrap">
  <div class="brand">
    <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-label="Zygn">
      <g transform="rotate(14 20 20)">
        <rect x="7" y="7" width="12.5" height="12.5" fill="#2E8B7C"/>
        <rect x="20.5" y="7" width="12.5" height="12.5" fill="#D04E2A"/>
        <rect x="7" y="20.5" width="12.5" height="12.5" fill="#9B3621"/>
        <rect x="20.5" y="20.5" width="12.5" height="12.5" fill="#E8A82E"/>
      </g>
    </svg>
    <div class="wm">Zyg<span>n</span></div>
  </div>

  <div class="card">
    <div class="check"></div>
    <div class="eyebrow">You're booked</div>
    <h1>Your 30-minute Zygn demo is confirmed.</h1>
    <div class="sub">The calendar invite and the meeting link are on their way to <b>your inbox</b>. If you do not see it in a few minutes, check spam or promotions.</div>

    <div class="divide"></div>

    <div class="sec-k">What to expect on the call</div>
    <div class="steps">
      <div class="step"><div class="n">1</div><div class="t"><b>We start with your studio.</b> A few minutes on how you run projects today and where the time and money leak.</div></div>
      <div class="step"><div class="n">2</div><div class="t"><b>You see Zygn run a real project.</b> One record moving from first enquiry through design, procurement and site, to handover.</div></div>
      <div class="step"><div class="n">3</div><div class="t"><b>You get a straight answer on fit.</b> If Zygn is right for your studio, we will say so. If it is not, we will say that too.</div></div>
    </div>

    <div class="divide"></div>

    <div class="sec-k">One thing that makes the demo better</div>
    <div class="prep">
      <div class="ic"></div>
      <div class="t"><b>Come with one live project in mind.</b> The demo is most useful when it is about your actual work, not a generic tour. Even a project name and its current stage is enough.</div>
    </div>

    <div class="divide"></div>

    <div class="sec-k">Who already runs on Zygn</div>
    <div class="proof">
      <div class="p"><div class="pn">50+</div><div class="pl">studios</div></div>
      <div class="p"><div class="pn">6</div><div class="pl">cities</div></div>
      <div class="p"><div class="pn">8</div><div class="pl">modules</div></div>
      <div class="p"><div class="pn">2-3 hrs</div><div class="pl">saved daily</div></div>
    </div>

    <div class="reschedule"><b>Need a different time?</b> Use the reschedule link in your confirmation email. No need to start over.</div>
  </div>

  </div><!-- /wrap -->
</div><!-- /page -->

<footer class="darkftr">
  <div class="inner">
    <div class="fbrand">
      <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-label="Zygn">
        <g transform="rotate(14 20 20)">
          <rect x="7" y="7" width="12.5" height="12.5" fill="#2E8B7C"/>
          <rect x="20.5" y="7" width="12.5" height="12.5" fill="#D04E2A"/>
          <rect x="7" y="20.5" width="12.5" height="12.5" fill="#9B3621"/>
          <rect x="20.5" y="20.5" width="12.5" height="12.5" fill="#E8A82E"/>
        </g>
      </svg>
      <span class="fwm">Zygn</span>
    </div>
    <div class="ftag"><b>One platform for interior and design-build studios.</b> From the first enquiry to the final handover, on one workflow.</div>
    <div class="fline"></div>
    <div class="fnote">Built for studios across Bengaluru, Chennai, Mumbai, Pune, Hyderabad and Delhi NCR.<br>&#169; 2026 Zygn. All rights reserved.</div>
  </div>
</footer>`;function M(){(function(){if(window.top!==window.self){try{window.top.location.href=window.location.href}catch{}return}window.fbq&&(fbq("track","PageView"),fbq("track","Schedule",{content_name:"zygn_demo"}));var s=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(s)return;var i=document.getElementById("confetti");if(!i)return;var t=i.getContext("2d"),d,a,n;function c(){n=Math.min(window.devicePixelRatio||1,2),d=i.width=innerWidth*n,a=i.height=innerHeight*n,i.style.width=innerWidth+"px",i.style.height=innerHeight+"px"}c(),window.addEventListener("resize",c);for(var h=["#2E8B7C","#D04E2A","#9B3621","#E8A82E","#ffffff"],o=[],y=150,f=0;f<y;f++)o.push({x:Math.random()*d,y:-Math.random()*a*.4,w:(6+Math.random()*7)*n,h:(9+Math.random()*9)*n,c:h[Math.random()*h.length|0],vx:(-1+Math.random()*2)*n,vy:(2.4+Math.random()*3.2)*n,rot:Math.random()*Math.PI,vr:-.18+Math.random()*.36,sway:Math.random()*Math.PI*2});var p=Date.now(),v=4200;function u(){var r=Date.now()-p,w=!1;t.clearRect(0,0,d,a);for(var l=0;l<o.length;l++){var e=o[l];e.sway+=.03,e.x+=e.vx+Math.sin(e.sway)*.6*n,e.y+=e.vy,e.rot+=e.vr,e.vy+=.018*n,e.y<a+20*n&&(w=!0);var b=r>v-900?Math.max(0,(v-r)/900):1;t.save(),t.globalAlpha=b,t.translate(e.x,e.y),t.rotate(e.rot),t.fillStyle=e.c,t.fillRect(-e.w/2,-e.h/2,e.w,e.h),t.restore()}r<v&&w?requestAnimationFrame(u):(t.clearRect(0,0,d,a),i.parentNode&&i.parentNode.removeChild(i))}requestAnimationFrame(u)})()}function k(){const s=m.useRef(!1);return m.useEffect(()=>{if(!s.current){s.current=!0;try{M()}catch(i){console.error(i)}}},[]),g.jsx("div",{dangerouslySetInnerHTML:{__html:E}})}x(document.getElementById("root")).render(g.jsx(k,{}));

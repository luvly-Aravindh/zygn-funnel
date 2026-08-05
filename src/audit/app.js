// Page logic ported verbatim from the original Zygn audit page.
// Wrapped as a function so the React component can run it after mount.
export function runAudit() {
// Booking link qualified studios are sent to.
  window.TIDYCAL_URL  = "https://tidycal.com/marketingptgtech/30min-free-editorial-zygn-demo";
  // Optional: a webhook (Zapier / Make / your backend) to store every lead.
  // Leave blank to skip. Leads still fire to the Meta Pixel either way.
  window.LEAD_WEBHOOK = "https://getnos.io/zygn-funnel/api/lead.php";
  // Title of the free ebook your automation emails to studios too small to
  // qualify. Wire your automation to send it when a lead arrives with
  // segment "too_small". Leave blank for a generic line.
  window.EBOOK_TITLE  = "The Lean Studio Playbook";
  // Where a booked studio lands after the calendar. Relative filename works when
  // all pages sit in the same folder. In production, set this same URL as the
  // redirect in your TidyCal booking so the hop happens automatically.
  window.THANKYOU_URL = "thanks.html";

(function(){
  var TIDYCAL = window.TIDYCAL_URL || "#";
  var THANKYOU = window.THANKYOU_URL || "#";

  var questions = [
    { id:'type', q:'What best describes your studio?', sub:'Pick the closest fit.',
      opts:[
        {l:'Interior design studio', s:2},
        {l:'Design-build or turnkey firm', s:3},
        {l:'Architecture practice', s:2},
        {l:'Contractor or construction firm', s:2},
        {l:'Something else', s:0, dq:true}
      ]},
    { id:'role', q:'And your role there?',
      opts:[
        {l:'Founder or owner', s:3},
        {l:'Partner or director', s:3},
        {l:'Project lead or manager', s:2},
        {l:'Part of the team', s:1}
      ]},
    { id:'projects', q:'How many live projects does the studio run at once?', sub:'A rough number is fine.',
      opts:[
        {l:'1 to 2', s:1},
        {l:'3 to 6', s:2},
        {l:'7 to 15', s:3},
        {l:'More than 15', s:4}
      ]},
    { id:'team', q:'How many employees are there in your studio?',
      opts:[
        {l:'Just me', s:1},
        {l:'2 to 5 people', s:2},
        {l:'6 to 15 people', s:3},
        {l:'16 or more', s:4}
      ]},
    { id:'tools', q:'How do you run projects today?', sub:'The setup you lean on most.',
      opts:[
        {l:'WhatsApp groups and phone calls', s:3},
        {l:'Mostly Excel sheets', s:3},
        {l:'A mix of separate tools', s:2},
        {l:'A general tool like Trello or Asana', s:2},
        {l:'An industry platform already', s:1}
      ]},
    { id:'leak', q:'Where does a project leak the most time or money?', sub:'The one that stings most.',
      opts:[
        {l:'Lead follow-up and sales', s:1, leak:'sales'},
        {l:'Design and revisions', s:1, leak:'design'},
        {l:'Procurement and vendor coordination', s:1, leak:'procurement'},
        {l:'Site execution and updates', s:1, leak:'site'},
        {l:'Accounts, billing and payments', s:1, leak:'accounts'},
        {l:'Honestly, all of it', s:2, leak:'all'}
      ]},
    { id:'hours', q:'How many hours a week do you personally lose to chasing updates, reconciling sheets and forwarding messages?',
      opts:[
        {l:'Under 5', s:1},
        {l:'5 to 10', s:2},
        {l:'10 to 20', s:3},
        {l:'20 or more', s:4}
      ]},
    { id:'timeline', q:'If one system could hold all of this, when would you want it live?',
      opts:[
        {l:'As soon as possible', s:3},
        {l:'Sometime this quarter', s:2},
        {l:'Just exploring for now', s:1}
      ]},
    { id:'city', q:'Where is the studio based?',
      opts:[
        {l:'Bengaluru, Chennai, Mumbai, Pune, Hyderabad or Delhi NCR', s:2},
        {l:'Elsewhere in India', s:2},
        {l:'Outside India', s:0, dq:true}
      ]}
  ];

  var leakCopy = {
    sales:      'Leads slip because follow-up lives in someone\'s phone. <b>Zygn keeps every enquiry in one pipeline,</b> from first contact to won, so nothing goes cold.',
    design:     'Revisions get lost across chats and drives. <b>Zygn keeps design versions and client approvals on the project record,</b> so the latest is always the one everyone sees.',
    procurement:'This is where margin quietly disappears. <b>Zygn puts vendors, purchase orders and the BOQ next to the design,</b> so nothing gets ordered twice.',
    site:       'Site updates live in WhatsApp and never reach the office. <b>Zygn moves site progress, photos and instructions onto the project,</b> where the whole team can see them.',
    accounts:   'Money owed and money spent sit in different places. <b>Zygn ties billing and payments to each project\'s actuals,</b> so you always know where a job really stands.',
    all:        'The leak is the gaps between tools. <b>Zygn replaces the patchwork with one workflow</b> from first enquiry to final handover, so work stops falling between apps.'
  };

  var answers = {}, idx = -1, history = [];
  var completed = false, abandonSent = false;

  // If the lead entered the quiz, answered at least one question, and leaves
  // before finishing, send what they answered as segment "abandoned".
  // sendBeacon survives the page closing; the body is form-urlencoded, the
  // shape the PHP endpoint reads natively.
  window.addEventListener('pagehide', function(){
    if(completed || abandonSent) return;
    if(!lead.email) return;
    var any = false; for(var k in answers){ any = true; break; }
    if(!any) return;
    abandonSent = true;
    var d = auditData({segment:'abandoned'});
    var sent = false;
    try{
      if(window.LEAD_WEBHOOK && navigator.sendBeacon){
        sent = navigator.sendBeacon(window.LEAD_WEBHOOK, encodeForm(d));
      }
    }catch(e){}
    if(!sent) pushWebhook(d);
  });
  var lead = {name:'', email:'', phone:''};
  var maxScore = questions.reduce(function(t,q){
    return t + Math.max.apply(null, q.opts.map(function(o){return o.s;}));
  }, 0);

  var screen = document.getElementById('screen');
  var prog   = document.getElementById('prog');

  function setProg(){
    var p = idx < 0 ? 0 : ((idx+1)/(questions.length+1))*100;
    prog.style.width = Math.min(p,100) + '%';
  }

  function intro(){
    idx = -1; setProg();
    screen.innerHTML =
      '<div class="scr">'+
      '<div class="eyebrow">Studio operations check</div>'+
      '<h1 class="qh">Find out where your studio is leaking, in about 2 minutes.</h1>'+
      '<div class="qsub">Add your details, answer nine quick questions, and get a straight read on where your projects lose time and money, sent to your inbox.</div>'+
      '<div class="fld" id="f-name"><label>Your name</label><input id="i-name" placeholder="First and last name" autocomplete="name" value="'+esc(lead.name)+'"><div class="errmsg">Please enter your name.</div></div>'+
      '<div class="fld" id="f-email"><label>Work email</label><input id="i-email" type="email" placeholder="you@studio.com" inputmode="email" autocomplete="email" value="'+esc(lead.email)+'"><div class="errmsg">Enter a valid email.</div></div>'+
      '<div class="fld" id="f-phone"><label>Phone number</label><input id="i-phone" type="tel" placeholder="10 digit mobile number" inputmode="numeric" maxlength="10" autocomplete="tel" value="'+esc(lead.phone)+'"><div class="errmsg">Enter a 10 digit phone number.</div></div>'+
      '<button class="btn" id="start">Start the check</button>'+
      '<ul class="introlist">'+
        '<li><span class="ck"></span>Built only for interior and design-build studios</li>'+
        '<li><span class="ck"></span>Personalised to your studio in 2 minutes</li>'+
        '<li><span class="ck"></span>Honest answer on fit, not a sales pitch</li>'+
      '</ul>'+
      '<div class="trust"><span><b>50+</b> studios</span><span><b>6</b> cities</span><span><b>8</b> modules</span><span>Enquiry to handover</span></div>'+
      '</div>';

    // Phone input: digits only, hard capped at 10.
    // keydown blocks non-digit characters before they ever appear.
    // input cleans anything that arrives another way (paste, drag, autofill)
    // and strips a pasted +91 or leading 0 so "+91 98765 43210" lands as
    // the correct 10 digits, not the country code plus 8 digits.
    var ph = document.getElementById('i-phone');
    ph.addEventListener('keydown', function(e){
      if(e.key && e.key.length===1 && !/\d/.test(e.key) && !e.ctrlKey && !e.metaKey){ e.preventDefault(); }
    });
    ph.addEventListener('input', function(){
      var d = cleanPhone(this.value);
      if(this.value !== d) this.value = d;
    });

    document.getElementById('start').onclick = function(){
      var ok=true, nf=document.getElementById('f-name'), ef=document.getElementById('f-email'), pf=document.getElementById('f-phone');
      var nm=val('i-name'), em=val('i-email'), phn=cleanPhone(val('i-phone'));
      if(nm.length>1){nf.classList.remove('err');}else{nf.classList.add('err');ok=false;}
      if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ef.classList.remove('err');}else{ef.classList.add('err');ok=false;}
      if(/^\d{10}$/.test(phn)){pf.classList.remove('err');}else{pf.classList.add('err');ok=false;}
      if(!ok) return;
      lead.name=nm; lead.email=em; lead.phone=phn;
      var d=auditData({segment:'started'});
      if(window.fbq) fbq('track','Lead', d);
      pushWebhook(d);
      history=[]; goTo(0);
    };
  }

  function render(){
    setProg();
    var q = questions[idx];
    var sel = answers[q.id] != null ? answers[q.id] : -1;
    var html = '<div class="scr">'+
      '<div class="eyebrow">Question '+(idx+1)+' of '+questions.length+'</div>'+
      '<div class="qh">'+q.q+'</div>'+
      (q.sub? '<div class="qsub">'+q.sub+'</div>' : '<div style="height:14px"></div>')+
      '<div class="opts">';
    q.opts.forEach(function(o,i){
      html += '<button class="opt'+(i===sel?' sel':'')+'" data-i="'+i+'"><span class="dot"></span><span>'+o.l+'</span></button>';
    });
    html += '</div><div class="nav">'+
      '<button class="back" id="back">'+(idx===0?'':'\u2190 Back')+'</button>'+
      '<span class="count">'+(idx+1)+' / '+questions.length+'</span>'+
      '</div></div>';
    screen.innerHTML = html;

    Array.prototype.forEach.call(screen.querySelectorAll('.opt'), function(btn){
      btn.onclick = function(){
        var i = +btn.getAttribute('data-i');
        answers[q.id] = i;
        Array.prototype.forEach.call(screen.querySelectorAll('.opt'), function(b){b.classList.remove('sel');});
        btn.classList.add('sel');
        setTimeout(next, 250);
      };
    });
    var back = document.getElementById('back');
    if(back) back.onclick = function(){ goBack(); };
  }

  function goTo(i){ history.push(idx); idx = i; render(); }
  function goBack(){
    if(history.length){ idx = history.pop(); if(idx<0){ intro(); return; } render(); }
    else intro();
  }
  function next(){
    if(idx < questions.length-1){ history.push(idx); idx++; render(); }
    else analysing();
  }

  function analysing(){
    setProg();
    screen.innerHTML = '<div class="analy"><div class="spin"></div>'+
      '<div class="at">Reading your answers</div>'+
      '<div class="as">Mapping where your studio leaks most</div></div>';
    prog.style.width = '100%';
    setTimeout(result, 1150);
  }

  function score(){
    var t = 0;
    questions.forEach(function(q){
      var a = answers[q.id];
      if(a!=null) t += q.opts[a].s;
    });
    return t;
  }
  function isDQ(){
    return questions.some(function(q){
      var a = answers[q.id];
      return a!=null && q.opts[a].dq;
    });
  }

  function auditData(extra){
    var data = {content_name:'studio_audit', name:lead.name, email:lead.email};
    if(lead.phone) data.phone = lead.phone;
    // Every question is always present in the payload. Answered questions
    // carry the selected option text, unanswered ones carry '' so the email
    // shows them as (not answered) instead of leaving the field out.
    questions.forEach(function(q){
      var a = answers[q.id];
      data[q.id] = (a!=null) ? q.opts[a].l : '';
    });
    data.score = score();
    if(extra) for(var k in extra) data[k]=extra[k];
    return data;
  }
  // TidyCal booking URL with the lead's details appended, so the calendar
  // form arrives pre-filled and the studio never retypes anything.
  function bookingUrl(){
    var q = [];
    if(lead.name)  q.push('name='+encodeURIComponent(lead.name));
    if(lead.email) q.push('email='+encodeURIComponent(lead.email));
    if(lead.phone) q.push('phone='+encodeURIComponent(lead.phone));
    if(!q.length) return TIDYCAL;
    return TIDYCAL + (TIDYCAL.indexOf('?')>-1 ? '&' : '?') + q.join('&');
  }
  // Flatten a lead object into application/x-www-form-urlencoded, the body
  // shape the PHP endpoint reads natively via $_POST. This is the transport
  // that is proven to deliver on this host.
  function encodeForm(data){
    var p = new URLSearchParams();
    for(var k in data){
      if(!Object.prototype.hasOwnProperty.call(data,k)) continue;
      p.append(k, data[k] == null ? '' : String(data[k]));
    }
    return p;
  }

  function pushWebhook(data){
    // Reliable fire-and-forget. Three layers:
    //   1. fetch with a text/plain body (a CORS "simple request", so no
    //      preflight can block it even when the funnel and the API live
    //      on different domains). lead.php parses the raw JSON body
    //      regardless of content type.
    //   2. Two automatic retries with backoff on network failure or a
    //      non-2xx response.
    //   3. navigator.sendBeacon as the last resort, which survives the
    //      user navigating away mid-send.
    // The UI never waits on any of this, so the flow is unchanged.
    if(!window.LEAD_WEBHOOK) return;
    var url = window.LEAD_WEBHOOK;
    var body = encodeForm(data);
    function beacon(){
      try{
        if(navigator.sendBeacon){
          navigator.sendBeacon(url, encodeForm(data));
        }
      }catch(e){}
    }
    function attempt(triesLeft){
      var fired = false;
      try{
        fetch(url,{
          method:'POST',
          body:body,
          keepalive:true,
          credentials:'omit',
          cache:'no-store'
        }).then(function(r){
          if(!r.ok) throw new Error('HTTP '+r.status);
        }).catch(function(){
          if(triesLeft>0){ setTimeout(function(){ attempt(triesLeft-1); }, 1800); }
          else { beacon(); }
        });
        fired = true;
      }catch(e){}
      if(!fired) beacon();
    }
    attempt(2);
  }
  function ansLabel(id){
    for(var i=0;i<questions.length;i++){ if(questions[i].id===id){ var a=answers[id]; return a!=null? questions[i].opts[a].l : null; } }
    return null;
  }
  function isTooSmall(){
    var t=ansLabel('team'), p=ansLabel('projects');
    if(!t||!p) return false;
    return (t==='Just me' || t==='2 to 5 people') && (p==='1 to 2');
  }

  function notFit(){
    completed = true;
    var d=auditData({segment:'not_fit'});
    if(window.fbq) fbq('trackCustom','AuditComplete',{segment:'not_fit'});
    pushWebhook(d);
    screen.innerHTML = '<div class="scr">'+
      '<div class="eyebrow rust">A quick, honest note</div>'+
      '<div class="qh">Zygn is built for interior and design-build studios in India.</div>'+
      '<div class="qsub">From your answers, it may not be the right fit right now, and we would rather tell you that than take your time. We have your details, so if Zygn becomes a fit for your studio, we will reach out.</div>'+
      '<div class="reassure" style="margin-top:20px">Prefer to get started right away? Create your account here:</div>'+
      '<a class="btn teal" href="https://portal.zygn.app/sign-up" target="_blank" rel="noopener" style="margin-top:8px">Create your account \u2192</a>'+
      '</div>';
  }

  function tooSmall(){
    completed = true;
    var d=auditData({segment:'too_small'});
    if(window.fbq) fbq('trackCustom','AuditComplete',{segment:'too_small',score:d.score});
    pushWebhook(d); // your automation emails the ebook when segment is too_small
    var book = window.EBOOK_TITLE ? '<b>'+esc(window.EBOOK_TITLE)+'</b>' : 'a free studio operations guide';
    var first = lead.name ? esc(lead.name.split(' ')[0]) : 'there';
    screen.innerHTML = '<div class="scr">'+
      '<div class="eyebrow rust">A straight answer</div>'+
      '<div class="qh">Zygn would be more than your studio needs right now, '+first+'.</div>'+
      '<div class="qsub">Zygn earns its keep when a studio is juggling several live projects across a team. With a smaller team and one or two projects at a time, a full operating system is more than the problem calls for. We would rather say that than sell you a seat you do not need yet.</div>'+
      '<div class="diag" style="background:#fff7ef;border-color:#f0dcc2">'+
        '<div class="dk" style="color:#9B3621">On its way to your inbox</div>'+
        '<div class="dt">We have emailed you '+book+', so you can tighten how projects run today and grow into a system later.</div>'+
      '</div>'+
      '<div class="reassure">Check your email in the next few minutes. When you are running three or more projects across a team, come back and we will pick this up.</div>'+
      '<div class="reassure" style="margin-top:20px">Prefer to get started right away? Create your account here:</div>'+
      '<a class="btn teal" href="https://portal.zygn.app/sign-up" target="_blank" rel="noopener" style="margin-top:8px">Create your account \u2192</a>'+
      '</div>';
  }

  function result(){
    if(isDQ()){ notFit(); return; }
    if(isTooSmall()){ tooSmall(); return; }

    var pct = Math.round(score()/maxScore*100);
    pct = Math.max(pct, 38); // floor so the meter never reads discouraging
    var tierLabel, tierNote;
    if(pct>=65){ tierLabel='High operations pressure'; tierNote='Your studio is carrying real operational load. This is exactly where one system pays off fastest.'; }
    else if(pct>=48){ tierLabel='Building operations pressure'; tierNote='You are at the point where the patchwork starts to cost you. Worth seeing what one system changes.'; }
    else { tierLabel='Worth getting ahead of'; tierNote='Even early, the habits you set now save you later. Here is where Zygn would start.'; }

    var leak = (function(){ var a=answers['leak']; return a!=null? questions[5].opts[a].leak : 'all'; })();

    screen.innerHTML = '<div class="scr">'+
      '<div class="eyebrow">Your result</div>'+
      '<div class="qh">'+tierNote+'</div>'+
      '<div style="height:18px"></div>'+
      '<div class="meter">'+
        '<div class="mtop"><span class="mlabel">'+tierLabel+'</span><span class="mpct" id="mp">0%</span></div>'+
        '<div class="track"><div class="fill" id="mf"></div></div>'+
        '<div class="mnote">Based on your nine answers. Illustrative, not a guarantee.</div>'+
      '</div>'+
      '<div class="diag"><div class="dk">Your biggest leak</div><div class="dt">'+leakCopy[leak]+'</div></div>'+
      '<div class="eyebrow" style="margin-top:4px">What a demo would show you</div>'+
      '<ul class="does">'+
        '<li><span class="ic"></span>One login from first enquiry to final handover, with no re-keying between apps.</li>'+
        '<li><span class="ic"></span>Sales, design, procurement, site, inventory and accounts on one project record.</li>'+
        '<li><span class="ic"></span>Where every project stands, without chasing a single person.</li>'+
      '</ul>'+
      '<div class="formhead">Pick a time for your demo</div>'+
      '<div class="formsub">Choose a slot and add your details in the calendar below. Bring one live project in mind. We will use it as the example.</div>'+
      '<div class="calbox"><iframe class="calframe" src="'+esc(bookingUrl())+'" title="Book your Zygn demo" loading="lazy"></iframe></div>'+
      '<div class="nav"><button class="back" id="back2">\u2190 Back</button><span class="count"></span></div>'+
      '</div>';

    // animate meter
    requestAnimationFrame(function(){
      setTimeout(function(){
        document.getElementById('mf').style.width = pct+'%';
        var mp=document.getElementById('mp'), c=0;
        var iv=setInterval(function(){ c+=Math.ceil(pct/22); if(c>=pct){c=pct;clearInterval(iv);} mp.textContent=c+'%'; },34);
      },120);
    });

    document.getElementById('back2').onclick = function(){ idx=questions.length-1; render(); };

    // The studio qualified. Record the lead (answers + score). TidyCal collects
    // the booking details when they pick a slot in the calendar above.
    completed = true;
    var d=auditData({segment:'qualified'});
    if(window.fbq) fbq('trackCustom','AuditComplete',{segment:'qualified',score:d.score});
    pushWebhook(d);
  }

  function val(id){ var e=document.getElementById(id); return e? e.value.trim() : ''; }
  // Digits only, capped at 10. If a pasted number carries the 91 country
  // code or a leading 0, strip it so the real 10 digit number survives.
  function cleanPhone(v){
    var d = (v||'').replace(/\D/g,'');
    if(d.length > 10){
      if(d.slice(0,2) === '91' && d.length >= 12){ d = d.slice(2); }
      else if(d.charAt(0) === '0' && d.length === 11){ d = d.slice(1); }
    }
    return d.slice(0,10);
  }
  function esc(s){ return (s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  intro();
})();
}
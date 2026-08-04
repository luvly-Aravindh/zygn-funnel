// Page logic ported verbatim from the original Zygn editorial page.
// Wrapped as a function so the React component can run it after mount.
export function runEditorial() {
// Point every call-to-action at your audit / scheduling flow.
  // Next step in the funnel. A relative filename works when all pages sit in the
  // same folder (local or hosted). Swap for a full URL if you host them apart.
  window.AUDIT_URL = "audit.html";



(function(){
  var url = window.AUDIT_URL || "#";
  document.querySelectorAll('[data-audit]').forEach(function(el){
    el.setAttribute('href', url);
    el.addEventListener('click', function(){
      if (window.fbq) fbq('trackCustom','AuditClick',{content_name:'studio_audit'});
    });
  });
  // dateline = today, IST format
  try{
    var d = new Date();
    var dow = d.toLocaleDateString('en-IN', {weekday:'long'});
    var rest = d.toLocaleDateString('en-IN', {year:'numeric', month:'long', day:'numeric'});
    var el = document.getElementById('dateline');
    if(el) el.innerHTML = '<span class="dow">'+dow+', </span>'+rest;
  }catch(e){}
})();
}

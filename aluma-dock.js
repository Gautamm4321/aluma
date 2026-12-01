/* Aluma contact folder: small 2x2 folder fixed at the bottom-right corner.
   Tap it and it opens full screen with big WhatsApp, Call, Instagram and Email buttons.
   Edit the four links here once and every page updates. */
(function(){
  var LINKS={
    whatsapp:'https://wa.me/917892962859?text='+encodeURIComponent('Hi Aluma, I would like to know more.'),
    phone:'tel:+917892962859',
    instagram:'https://www.instagram.com/aluma.salon/',
    email:'mailto:info@aluma.salon'
  };
  var I={
    whatsapp:'<path d="M12 2.6a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.6z"/><path transform="translate(6.55 6.55) scale(.455)" fill="currentColor" stroke="none" d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/>',
    phone:'<path fill="currentColor" stroke="none" d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/>',
    instagram:'<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" stroke="none"/>',
    email:'<rect x="2.8" y="5" width="18.4" height="14" rx="2.6"/><path d="M3.4 6.6 12 13.2l8.6-6.6"/>'
  };
  var NAMES={whatsapp:'WhatsApp',phone:'Call',instagram:'Instagram',email:'Email'};
  var ORDER=['whatsapp','phone','instagram','email'];
  function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[k]+'</svg>'; }
  var css=''+
  '.adk-f{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom),var(--adk-b,0px));z-index:2147483000;width:66px;height:66px;padding:6px;cursor:pointer;'+
    'display:grid;grid-template-columns:1fr 1fr;gap:4px;background:transparent;border:0;border-radius:18px;transition:transform .25s,opacity .25s,bottom .3s}'+
  '.adk-f:hover{transform:scale(1.08)}.adk-f:active{transform:scale(.94)}'+
  '.adk-f span{display:grid;place-items:center;color:var(--adk-c,#fff);transition:color .35s}.adk-f svg{width:24px;height:24px;filter:drop-shadow(0 1px 3px var(--adk-s,rgba(0,0,0,.7)));transition:filter .35s}'+
  '.adk-f:focus{outline:none}.adk-f:focus-visible{outline:2px solid #fff;outline-offset:2px}'+
  '.adk-o{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;padding:24px;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);'+
    'opacity:0;pointer-events:none;transition:opacity .3s}'+
  '.adk-o.on{opacity:1;pointer-events:auto}'+
  '.adk-p{width:min(440px,100%);padding:28px 26px 34px;border-radius:32px;background:#000;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px rgba(0,0,0,.6);'+
    'transform-origin:100% 100%;transform:scale(.25) translate(40%,40%);transition:transform .38s cubic-bezier(.2,.9,.25,1.15)}'+
  '.adk-o.on .adk-p{transform:none}'+
  '.adk-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:30px;color:#fff;font:600 13px/1 "Jost",system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase}'+
  '.adk-x{width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:none;color:#fff;font-size:20px;line-height:1;cursor:pointer}'+
  '.adk-g{display:grid;grid-template-columns:1fr 1fr;gap:38px 16px}'+
  '.adk-g a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:6px;text-decoration:none;color:#fff;background:none;border:0;border-radius:16px;'+
    'font:500 17px/1 "Jost",system-ui,sans-serif;transition:transform .2s,opacity .2s}'+
  '.adk-g a:hover{transform:translateY(-3px)}.adk-g a:active{transform:scale(.95)}'+
  '.adk-g a:focus{outline:none}.adk-g a:focus-visible{outline:2px solid #fff;outline-offset:4px}'+
  '.adk-g svg{width:64px;height:64px}'+
  '@media (max-width:820px){.adk-f{width:60px;height:60px;padding:5px}.adk-f svg{width:22px;height:22px}.adk-g svg{width:56px;height:56px}}'+
  '@media (prefers-reduced-motion:reduce){.adk-p,.adk-o{transition:none}}';
  function init(){
    if(document.querySelector('.adk-f')) return;
    var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
    var f=document.createElement('button'); f.type='button'; f.className='adk-f'; f.setAttribute('aria-label','Contact Aluma'); f.setAttribute('aria-haspopup','dialog');
    f.innerHTML=ORDER.map(function(k){return '<span>'+svg(k)+'</span>'}).join('');
    var o=document.createElement('div'); o.className='adk-o'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','Contact Aluma');
    o.innerHTML='<div class="adk-p"><div class="adk-h"><span>Contact Aluma</span><button type="button" class="adk-x" aria-label="Close">×</button></div><div class="adk-g">'+
      ORDER.map(function(k){ var ext=/^https?:/.test(LINKS[k]); return '<a href="'+LINKS[k]+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+svg(k)+'<span>'+NAMES[k]+'</span></a>'; }).join('')+'</div></div>';
    document.body.appendChild(f); document.body.appendChild(o);
    function open(){ o.classList.add('on'); f.style.opacity='0'; setTimeout(function(){ o.querySelector('.adk-g a').focus({preventScroll:true}); },300); }
    function close(){ o.classList.remove('on'); f.style.opacity=''; f.focus(); }
    f.addEventListener('click',open);
    /* follow the header: white on dark sections, dark on light ones */
    function rgb(c){ var m=c&&c.match(/[\d.]+/g); return m?m.map(Number):null; }
    function lum(a){ return (0.2126*a[0]+0.7152*a[1]+0.0722*a[2])/255; }
    function bgUnder(){
      var r=f.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, els=document.elementsFromPoint?document.elementsFromPoint(x,y):[];
      for(var i=0;i<els.length;i++){ var e=els[i]; if(e===f||f.contains(e)) continue;
        for(var n=e;n&&n.nodeType===1;n=n.parentElement){ var c=rgb(getComputedStyle(n).backgroundColor); if(c&&(c.length<4||c[3]>.5)) return c; } }
      var b=rgb(getComputedStyle(document.body).backgroundColor); return b&&(b.length<4||b[3]>.5)?b:null; }
    var last='';
    function tint(){
      var col='#fff', s=document.querySelector('header.nav .brand b');
      if(s){ var c=rgb(getComputedStyle(s).color); if(c) col='rgb('+c.slice(0,3).join(',')+')'; }
      else if(!document.querySelector('header.hdr')){ var bg=bgUnder(); if(bg&&lum(bg)>.6) col='#111'; }
      var light=lum(rgb(col.charAt(0)==='#'?(col==='#fff'?'255,255,255':'17,17,17'):col))>.5;
      var key=col+light; if(key!==last){ last=key; f.style.setProperty('--adk-c',col); f.style.setProperty('--adk-s',light?'rgba(0,0,0,.7)':'rgba(255,255,255,.55)'); }
    }
    tint(); setInterval(tint,200); addEventListener('scroll',tint,{passive:true});
    o.addEventListener('click',function(e){ if(e.target===o||e.target.closest('.adk-x')) close(); });
    addEventListener('keydown',function(e){ if(e.key==='Escape'&&o.classList.contains('on')) close(); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();

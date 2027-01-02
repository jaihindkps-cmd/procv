/* Shail Legal Safety Pack — consent gate v1.1
 * Drop into ANY app (WebView/PWA/HTML). Nothing is sent anywhere: proof is kept only on the user's device.
 * Flow: Terms -> (app: user fills own data) -> Upgrade consent -> Permissions consent.
 * Usage:
 *   ShailConsent.require("terms",{app:"Shail Sanchaya",owner:"Kshiteesh Kumar Singh",terms:"<p>..</p>"}).then(ok=>{...});
 *   ShailConsent.require("upgrade",{app:..}).then(...)      // before showing any paid/Pro upgrade
 *   ShailConsent.require("permissions",{app:..,items:["All files access: ..."]}).then(...) // before OS permission prompts
 *   ShailConsent.record("terms")  -> {name,time,version} or null ; ShailConsent.revoke()  -> clears all proof
 */
(function(w){
"use strict";
var VER="1.1|2026-12-25",KEY="shail_consent_v1";
var T={en:{terms:"Terms & Conditions",upgrade:"Before you upgrade",permissions:"Permissions we will ask",scroll:"Scroll to the end to continue",typ:"Type your full name to confirm",agree:"I have read and I agree",cont:"Continue",decl:"Not now",name:"Your full name",noext:"Your acceptance is saved only on this device. Nothing is sent to anyone.",need:"Please type your name (at least 3 letters) and tick the box.",upg:"Premium is optional. It unlocks extra tools for the price shown at purchase. Refunds follow the Terms. You can keep using the free version.",pm:"We ask only for what the app needs to work. You can refuse or withdraw any permission in phone settings; some tools then stop working."},
hi:{terms:"नियम और शर्तें",upgrade:"अपग्रेड से पहले",permissions:"हम कौन-सी अनुमतियाँ माँगेंगे",scroll:"आगे बढ़ने के लिए नीचे तक पढ़ें",typ:"पुष्टि के लिए अपना पूरा नाम लिखें",agree:"मैंने पढ़ लिया है और मैं सहमत हूँ",cont:"आगे बढ़ें",decl:"अभी नहीं",name:"आपका पूरा नाम",noext:"आपकी सहमति सिर्फ़ इसी डिवाइस पर रखी जाती है। किसी को कुछ नहीं भेजा जाता।",need:"कृपया नाम लिखें (कम से कम 3 अक्षर) और बॉक्स पर टिक करें।",upg:"प्रीमियम वैकल्पिक है। इससे अतिरिक्त टूल खुलते हैं, कीमत खरीद के समय दिखती है। रिफ़ंड शर्तों के अनुसार। आप फ़्री संस्करण चलाते रह सकते हैं।",pm:"हम सिर्फ़ वही माँगते हैं जो ऐप को चलाने के लिए ज़रूरी है। आप फ़ोन की सेटिंग में कभी भी अनुमति मना या वापस ले सकते हैं; तब कुछ टूल बंद हो जाएँगे।"}};
function lang(){var l="";try{l=localStorage.getItem("shail_lang")||""}catch(e){}return (l||navigator.language||"en").indexOf("hi")==0?"hi":"en"}
/* सहेजा रिकॉर्ड खराब हो (null, सूची, अंक) तो उसे "सहमति नहीं" मानें; पहले यहाँ ऐप बिना शर्तें दिखाए खुल जाता था */
function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||"{}");return o&&typeof o=="object"&&!Array.isArray(o)?o:{}}catch(e){return{}}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function record(step){var r=load()[step];return r&&r.version==VER?r:null}
function revoke(){try{localStorage.removeItem(KEY)}catch(e){}}
function require(step,o){o=o||{};return new Promise(function(res){
 if(record(step)){res(true);return}
 var L=T[lang()],box=document.createElement("div");
 box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");
 box.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(5,9,20,.96);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,'Noto Sans Devanagari',sans-serif";
/* ऐप की अपनी CSS (input{width:100%}, p{color:..}) शर्तों के पन्ने को न बिगाड़े */
 var css="<style>#sc_x,#sc_x *{box-sizing:border-box}#sc_x p,#sc_x li,#sc_x label{color:inherit;max-width:none}#sc_x label{flex-direction:row!important;justify-content:flex-start!important;width:100%;min-height:44px;cursor:pointer}#sc_x input[type=checkbox]{appearance:auto;-webkit-appearance:checkbox;flex:none!important;width:22px!important;height:22px!important;min-height:0!important;margin:0!important;padding:0!important}#sc_x button{min-height:46px;font-size:15px;cursor:pointer}</style>";
 var body=step=="terms"?(o.terms||""):step=="upgrade"?"<p>"+L.upg+"</p>":"<p>"+L.pm+"</p><ul>"+(o.items||[]).map(function(i){return"<li>"+esc(i)+"</li>"}).join("")+"</ul>";
 box.innerHTML=css+'<div id="sc_x" style="background:#0f172a;color:#f1f5f9;border:1px solid #1e293b;border-radius:16px;max-width:560px;width:100%;max-height:92vh;display:flex;flex-direction:column;overflow:hidden"><div style="padding:14px 16px;border-bottom:1px solid #1e293b"><div lang="sa" style="text-align:center;color:#f5c451;font-size:13px;font-weight:600;margin-bottom:4px">॥ श्री राधा ॥</div><b style="color:#f59e0b;font-size:17px">'+L[step]+'</b><div style="font-size:12px;color:#94a3b8">'+esc(o.app||"")+' · v'+VER+'</div></div><div id="sc_b" style="padding:12px 16px;overflow:auto;font-size:14px;line-height:1.6;flex:1">'+body+'</div><div style="padding:12px 16px;border-top:1px solid #1e293b"><div id="sc_h" style="font-size:12px;color:#f59e0b;margin-bottom:6px">'+(step=="terms"?L.scroll:"")+'</div>'+(step=="terms"?'<input id="sc_n" placeholder="'+L.name+'" autocomplete="name" disabled style="width:100%;padding:11px;border-radius:9px;border:1px solid #334155;background:#050914;color:#fff;margin-bottom:8px">':"")+'<label style="display:flex;gap:8px;font-size:13.5px;align-items:center;margin-bottom:8px"><input type="checkbox" id="sc_c" disabled> '+L.agree+'</label><div style="font-size:11.5px;color:#94a3b8;margin-bottom:8px">'+L.noext+'</div><div id="sc_e" style="color:#ef4444;font-size:12px;min-height:16px"></div><div style="display:flex;gap:8px"><button id="sc_no" style="flex:1;padding:12px;border-radius:10px;border:1px solid #334155;background:none;color:#cbd5e1">'+L.decl+'</button><button id="sc_ok" style="flex:2;padding:12px;border-radius:10px;border:0;background:#38bdf8;color:#04101c;font-weight:800">'+L.cont+'</button></div></div></div>';
 document.body.appendChild(box);
 var b=box.querySelector("#sc_b"),c=box.querySelector("#sc_c"),n=box.querySelector("#sc_n");
 function unlock(){c.disabled=false;if(n)n.disabled=false;box.querySelector("#sc_h").textContent=""}
 if(step!="terms"||b.scrollHeight<=b.clientHeight+8)unlock();
 b.addEventListener("scroll",function(){if(b.scrollTop+b.clientHeight>=b.scrollHeight-8)unlock()});
 box.querySelector("#sc_no").onclick=function(){box.remove();res(false)};
 box.querySelector("#sc_ok").onclick=function(){
  var nm=n?n.value.trim():"";
  if(c.disabled||!c.checked||(n&&nm.replace(/\s/g,"").length<3)){box.querySelector("#sc_e").textContent=L.need;return}
  var all=load();all[step]={name:nm,time:new Date().toISOString(),version:VER};save(all);box.remove();res(true)};
})}
w.ShailConsent={require:require,record:record,revoke:revoke,VERSION:VER};
})(window);

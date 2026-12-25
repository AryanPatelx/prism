(function(){var s=navigator.serviceWorker;if(!s)return;
try{var L=localStorage,d={'prism-calendar-view':'day','prism-calendar-view-type':'day','prism-new-look-offer-dismissed':'1','prism-screensaver-outlines':'off','prism-screensaver-motion':'fireworks','prism-screensaver-motion-v2':'1'};for(var k in d)if(L.getItem(k)===null)L.setItem(k,d[k])}catch{}
sessionStorage.demoTries=0;
function put(c){document.cookie=c.name+'='+(c.value===null?'; max-age=0':encodeURIComponent(c.value))+'; path=/'}
s.addEventListener('message',function(e){if(e.data&&e.data.demoCookie)put(e.data.demoCookie)});
function beat(){if(s.controller)s.controller.postMessage('here',[new MessageChannel().port2])}
beat();setInterval(beat,15000)})();

/* Pulse PWA delivery shell. No fetch handler or private data cache. */
self.addEventListener("push",function(event){
 // No notification content or private workflow identifiers are trusted from payloads.
 // A registered push subscription and authorized server sender are required.
 var payload;try{payload=event.data&&event.data.json();}catch(_){return;}
 if(!payload||payload.kind!=="free-will")return;
 const messages=["Your rhythm is calling. Ready when you are.","A little intention goes a long way. Make this moment yours.","A moment for you. Tap when you’re ready.","Something on your rhythm deserves a little attention.","Your next moment is waiting. Make it count.","A gentle nudge to keep your day moving."];
 const body=messages[Math.floor(Math.random()*messages.length)];
 event.waitUntil(self.registration.showNotification("Pulse",{body:body,tag:"habitat-free-will",data:{kind:"free-will"},actions:[{action:"open",title:"Respond"}],icon:"habitat-icon.svg"}));
});
self.addEventListener("notificationclick",function(event){
 event.notification.close();
 if(!event.notification.data||event.notification.data.kind!=="free-will")return;
 var url=new URL("./?open=free-will",self.registration.scope).href;
 event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(windows){var existing=windows.find(function(c){return c.url===url;});return existing?existing.focus():self.clients.openWindow(url);}));
});

/* Free Will PWA delivery shell. No fetch handler or private data cache. */
self.addEventListener("push",function(event){
 // No notification content or private workflow identifiers are trusted from payloads.
 // A registered push subscription and authorized server sender are required.
 var payload;try{payload=event.data&&event.data.json();}catch(_){return;}
 if(!payload||payload.kind!=="free-will")return;
 event.waitUntil(self.registration.showNotification("The Habitat",{body:"You have a Free Will update. Open your private inbox.",tag:"habitat-free-will",data:{kind:"free-will"},actions:[{action:"open",title:"Open Free Will"}],icon:"habitat-icon.svg"}));
});
self.addEventListener("notificationclick",function(event){
 event.notification.close();
 if(!event.notification.data||event.notification.data.kind!=="free-will")return;
 var url=new URL("./?open=free-will",self.registration.scope).href;
 event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(windows){var existing=windows.find(function(c){return c.url===url;});return existing?existing.focus():self.clients.openWindow(url);}));
});

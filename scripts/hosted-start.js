// Hosted only. Retry a failed script download once under a fresh module URL.
// Never run a second copy just because the first is slow.
const app=document.getElementById('app');
const message=document.createElement('span');
const retry=document.createElement('a');
retry.href=location.href;
retry.textContent='Try again';
retry.onclick=event=>{event.preventDefault();location.reload()};
message.textContent='Opening Pīn… ';
app.replaceChildren(message,retry);
const slow=setTimeout(()=>{
 if(message.isConnected)message.textContent='Still downloading Pīn. Check your connection. ';
},15000);
function load(second=false){
 const script=document.createElement('script');
 script.type='module';
 script.src='../../build/apps/web/main.js'+(second?'?retry=1':'');
 script.onload=()=>clearTimeout(slow);
 script.onerror=()=>{
  if(!message.isConnected)return;
  if(!second){
   message.textContent='Download interrupted. Retrying… ';
   setTimeout(()=>load(true),600);
  }else{
   clearTimeout(slow);
   message.textContent='Pīn could not download. Check your connection. ';
  }
 };
 document.head.append(script);
}
load();

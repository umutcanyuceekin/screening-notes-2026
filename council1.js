"use strict";
const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
// Optional invitation details live only in the fragment, never in the published source.
function getInvitation(){
  try {
    const encoded=new URLSearchParams(location.hash.slice(1)).get("i")||"";
    if(!encoded||encoded.length>1024||!/^[-_A-Za-z0-9]+$/.test(encoded))return {};
    const raw=atob(encoded.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-encoded.length%4)%4));
    const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
    return data&&typeof data==="object"?data:{};
  }catch{return {};}
}
const invitation=getInvitation();
$(".home-link").href="./?rev=cinema3"+location.hash;
const recipient=typeof invitation.n==="string"&&/^\d{10,15}$/.test(invitation.n)?invitation.n:"";
const secretWord=typeof invitation.s==="string"&&invitation.s.trim()&&invitation.s.length<=64?invitation.s:"Gizli konu";
const secretQuestion=typeof invitation.q==="string"&&invitation.q.trim()&&invitation.q.length<=100?invitation.q:"Gizli konu neydi?";
const personalize=value=>value.replaceAll("[[question]]",secretQuestion).replaceAll("[[secret]]",secretWord);
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){const n=walker.currentNode;if(n.nodeValue.includes("[["))n.nodeValue=personalize(n.nodeValue);}
for(const node of $$("[data-topic]"))node.dataset.topic=personalize(node.dataset.topic);
const state={step:0,character:null,topics:[],tone:null,route:null,day:null,answer:null};
const replies={gandalf:"Gandalf mı? Güzel. Ben de iyi savunulan fikirleri geçiştirmem.",boromir:"Boromir. Demek kolay ikna edilmiyorsun. Güzel, rekabet iyidir.",pippin:"Pippin’in öncelikleri doğru. Güzel bir akşamın iyi yemeğe ihtiyacı olduğu tezine itirazım yok."};
const answers={yes:{title:"Yeni görev kabul edildi!",text:"Olur, uygun olduğum günü seçeyim."},later:{title:"Takvimle aramız iyi olsun.",text:"Olabilir, uygun bir akşam için takvime bakalım."},no:{title:"Konsey kararına saygı duyar.",text:"Şimdilik pas geçeyim, ama film için teşekkürler."}};
const dayInput=$("#available-day");
const dateLabel=new Intl.DateTimeFormat("tr-TR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
function dayChoices(){
  const now=new Date();
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
  dayInput.replaceChildren(new Option("Uygun olduğun günü seç",""));
  for(let offset=0;offset<21;offset++){
    const day=new Date(today.getFullYear(),today.getMonth(),today.getDate()+offset,12);
    const value=[day.getFullYear(),String(day.getMonth()+1).padStart(2,"0"),String(day.getDate()).padStart(2,"0")].join("-");
    dayInput.add(new Option(dateLabel.format(day),value));
  }
  if(state.day&&Array.from(dayInput.options).some(o=>o.value===state.day))dayInput.value=state.day;
  else state.day=null;
}
function acceptedText(value){
  const [year,month,date]=value.split("-").map(Number);
  const day=new Date(year,month-1,date,12);
  return "Olur, "+dateLabel.format(day)+" günü müsaitim.";
}
function updateInvite(){
  const parts=state.day?state.day.split("-").map(Number):null;
  const date=parts?dateLabel.format(new Date(parts[0],parts[1]-1,parts[2],12)):null;
  if(date){
    answers.yes.text=acceptedText(state.day);
    answers.later.text=date+" için takvimime bir bakalım, sonra netleştirelim.";
    answers.no.text=date+" için şimdilik pas geçeyim. Film için teşekkürler.";
  }
  for(const link of $$("[data-answer]")){
    const valid=recipient&&date;
    link.href=valid?"https://wa.me/"+recipient+"?text="+encodeURIComponent(answers[link.dataset.answer].text):"#available-day";
    link.setAttribute("aria-disabled",String(!valid));if(valid)link.target="_blank";else link.removeAttribute("target");
  }
  $("#wa-hint").textContent=!recipient?"Davet bağlantısı eksik":date?"WhatsApp’ta yanıtla • mesaj hazır":"Gün seç • WhatsApp’ta hazır yanıt";
  $("#date-note").textContent=!recipient?"Daveti gönderen kişiden tam bağlantıyı iste.":date?"Seçilen tarih: "+date+" · Her karar için ayrı mesaj hazırlanır.":"Tarih seçilmeden mesaj açılamaz. Tarihi işaretleyip kararını seç.";
  if(state.answer&&!$("#response").hidden&&date)$("#response-text").textContent=answers[state.answer].text;
}
dayInput.addEventListener("change",()=>{state.day=dayInput.value||null;updateInvite();});
function updateProgress(){
  $$("[data-step]").forEach(e=>{const n=+e.dataset.step;e.classList.toggle("current",n===state.step);e.classList.toggle("done",n<state.step);if(n===state.step)e.setAttribute("aria-current","step");else e.removeAttribute("aria-current");});
}
function show(step,focus=true){
  state.step=step;$$("[data-panel]").forEach(e=>{const on=+e.dataset.panel===step;e.hidden=!on;e.classList.toggle("active",on);});
  $("#restart").hidden=step===0;
  updateProgress();
  if(step===5){dayChoices();updateInvite();$("#agenda").hidden=!(state.topics.length||state.tone||state.route);$("#agenda-text").textContent=state.topics.join(" · ");$("#preferences-text").textContent=[state.tone,state.route].filter(Boolean).join(" · ");}
  if(focus){const title=$('[data-panel="'+step+'"] h1, [data-panel="'+step+'"] h2');if(title)title.focus({preventScroll:true});window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}
}
$$("[data-next]").forEach(btn=>btn.addEventListener("click",()=>show(+btn.dataset.next)));
$$("[data-back]").forEach(btn=>btn.addEventListener("click",()=>show(+btn.dataset.back)));
$$("[data-char]").forEach(btn=>btn.addEventListener("click",()=>{state.character=btn.dataset.char;$$("[data-char]").forEach(x=>x.setAttribute("aria-pressed",String(x===btn)));$("#char-reply").textContent=replies[state.character];$("#char-next").disabled=false;}));
$$("[data-topic]").forEach(btn=>btn.addEventListener("click",()=>{const topic=btn.dataset.topic;const selected=state.topics.includes(topic);state.topics=selected?state.topics.filter(x=>x!==topic):[...state.topics,topic];btn.setAttribute("aria-pressed",String(!selected));$("#secret-meme").hidden=!state.topics.includes(secretQuestion);}));
const toneReplies={"Dostça atışma":"Anlaştık. Kazananı konsey seçsin; kaybeden kahvesini yudumlar.","Derin teoriler":"İddialı seçim. Gözden kaçırdığım detayları duymak isterim.","Bol kahkaha":"Güzel. Filmi ciddiye alalım, kendimizi o kadar değil."};
const routeReplies={"Sakin bir köşe":"Kahve iyi bir bahane, sohbet asıl mesele. Mekân konusunda rahat ol.","Kahve yanında tatlı":"Pippin haklı çıktı. Tatlıyı da konsey gündemine ekliyoruz.","Sürpriz":"Güvenin takdire şayan. Gerisini ben düşünürüm."};
for(const key of ["tone","route"]){const notes=key==="tone"?toneReplies:routeReplies;$$("[data-"+key+"]").forEach(btn=>btn.addEventListener("click",()=>{state[key]=state[key]===btn.dataset[key]?null:btn.dataset[key];$$("[data-"+key+"]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset[key]===state[key])));$("#"+key+"-reply").textContent=state[key]?notes[state[key]]:key==="tone"?"Bir usul seçebilirsin. Benim için iyi sohbet zaten yeterince iddialı.":"Mekânı düşünmek benim işim. Tercihin son davette görünecek; yanıtın yine tamamen sana ait."; }));}
$$("[data-answer]").forEach(btn=>btn.addEventListener("click",event=>{if(!recipient){event.preventDefault();$("#date-note").textContent="Daveti gönderen kişiden tam bağlantıyı iste.";return;}if(!state.day){event.preventDefault();$("#date-note").textContent="Konseyin tarih hanesi boş kalmasın; önce bir gün seçelim. :)";dayInput.focus();dayInput.scrollIntoView({block:"center",behavior:"smooth"});return;}state.answer=btn.dataset.answer;$$("[data-answer]").forEach(x=>{x.classList.toggle("selected",x===btn);if(x.tagName==="BUTTON")x.setAttribute("aria-pressed",String(x===btn));});$("#response").hidden=false;$("#response-title").textContent=answers[state.answer].title;$("#response-text").textContent=answers[state.answer].text;$("#copy-status").textContent="WhatsApp’ta mesajı kontrol edip Gönder’e basabilirsin.";}));
$("#copy-answer").addEventListener("click",async()=>{if(!state.answer)return;try{await navigator.clipboard.writeText(answers[state.answer].text);$("#copy-status").textContent="Yanıt kopyalandı. İstersen mesaj olarak gönderebilirsin.";}catch{$("#copy-status").textContent="Kopyalama izinli değil. Yukarıdaki metni seçip kopyalayabilirsin.";}})
$("#ring").addEventListener("click",()=>{$("#ring").classList.toggle("lit");$("#ring-note").textContent=$("#ring").classList.contains("lit")?secretQuestion+" Konseyin en gizli maddesi bulundu. 😄":"Küçük bir Orta Dünya görevi · Yaklaşık 2 dakika";});
$("#restart").addEventListener("click",()=>{state.character=null;state.topics=[];state.tone=null;state.route=null;state.day=null;state.answer=null;dayInput.value="";updateInvite();$("#tone-reply").textContent="Bir usul seçebilirsin. Benim için iyi sohbet zaten yeterince iddialı.";$("#route-reply").textContent="Mekânı düşünmek benim işim. Tercihin son davette görünecek; yanıtın yine tamamen sana ait.";$$("[aria-pressed]").forEach(btn=>btn.setAttribute("aria-pressed","false"));$$("[data-answer]").forEach(btn=>btn.classList.remove("selected"));$("#char-next").disabled=true;$("#response").hidden=true;$("#secret-meme").hidden=true;$("#ring").classList.remove("lit");$("#ring-note").textContent="Küçük bir Orta Dünya görevi · Yaklaşık 2 dakika";$("#char-reply").textContent="Doğru cevap yok. Ama iyi bir karşı argümanı her zaman takdir ederim.";show(0);});
show(0,false);

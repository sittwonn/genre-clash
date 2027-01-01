const $ = id => document.getElementById(id);
const themes = {
  "Gothic Rock": ["🦇","GOTHIC ROCK","linear-gradient(135deg,#21152e,#08080d)","#c6a0ff"],
  "Country": ["🤠","COUNTRY","linear-gradient(135deg,#53351f,#21180f)","#e9b66d"],
  "Disco": ["🪩","DISCO","linear-gradient(135deg,#4a1762,#17102d)","#ff8be8"],
  "Emo": ["🖤","EMO","linear-gradient(135deg,#39203b,#111018)","#f28bd3"],
  "Hip-Hop": ["🎤","HIP-HOP","linear-gradient(135deg,#563016,#19130f)","#ffb35c"],
  "Classical": ["🎼","CLASSICAL","linear-gradient(135deg,#263e48,#101a20)","#b9d6d6"],
  "R&B": ["🎙️","R&B","linear-gradient(135deg,#45213d,#17101b)","#f3a6d6"],
  "Punk": ["🧷","PUNK","linear-gradient(135deg,#4a2020,#171010)","#ff746d"],
  "Glam Rock": ["⭐","GLAM ROCK","linear-gradient(135deg,#563a18,#1b1420)","#ffd36b"],
  "Jazz": ["🎷","JAZZ","linear-gradient(135deg,#173d3c,#101b1b)","#8de0c8"],
  "Grunge": ["🎸","GRUNGE","linear-gradient(135deg,#343b2c,#141710)","#c1d18b"],
  "Heavy Metal": ["🤘","HEAVY METAL","linear-gradient(135deg,#3d2020,#0e0e12)","#ff7777"],
  "Synthwave": ["🌆","SYNTHWAVE","linear-gradient(135deg,#321d70,#160e35)","#a997ff"],
  "Reggae": ["🌴","REGGAE","linear-gradient(135deg,#28462c,#171d13)","#c5e879"],
  "Funk": ["🕺","FUNK","linear-gradient(135deg,#55351a,#201315)","#ffc36a"]
};
async function refresh(){
  try { const r=await fetch("/api/status"); const s=await r.json(); $("counter").textContent=`ЗАЛИШИЛОСЯ ${s.remaining} / ${s.total}`; }
  catch { $("counter").textContent="НЕМАЄ ЗВ’ЯЗКУ"; }
}
$("draw").addEventListener("click", async () => {
  const name=$("name").value.trim();
  if(!name){$("hint").textContent="Спочатку введи своє ім’я."; $("name").focus(); return;}
  const btn=$("draw"); btn.disabled=true; btn.textContent="ШУКАЄМО…";
  $("hint").textContent="Випадковий жанр уже обирається…";
  try{
    const response=await fetch("/api/draw",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"Не вдалося провести жеребкування.");
    const [emoji,label,bg,accent]=themes[data.genre];
    $("result").classList.remove("reveal"); void $("result").offsetWidth; $("result").classList.add("reveal");
    $("result").style.background=bg; $("result").style.borderColor=accent;
    $("emoji").textContent=emoji; $("resultLabel").textContent=data.alreadyDrawn?"ТВІЙ УЖЕ ЗАКРІПЛЕНИЙ ЖАНР":"ТВІЙ ЖАНР";
    $("genre").textContent=data.genre; $("genre").style.color=accent;
    $("resultNote").textContent=data.alreadyDrawn?"Для цього імені жанр уже був обраний — він не змінюється.":"Збережи результат і готуй свій музичний образ!";
    $("hint").textContent="Результат показано тільки на цьому екрані. Жанр більше нікому не випаде.";
    await refresh();
  }catch(e){$("hint").textContent=e.message;}
  finally{btn.disabled=false;btn.textContent="ВИТЯГНУТИ ↗";}
});
$("name").addEventListener("keydown",e=>{if(e.key==="Enter")$("draw").click();});
refresh();
// Garage Log - PWA con mantenimiento
const defaultVehicles = [
  "Golf Mk3 16v",
  "Golf GTD 1.9 AFN",
  "SEAT Exeo 2.0 TDI",
  "Smart 1.5 CDI",
  "Audi A4 2.0 TFSI",
  "VW T4 2.5 TDI",
  "Opel Vivaro 1.9 DTI",
  "Lexus RX400h",
  "BMW 330xd E46",
  "V-Strom 650 DL",
  "Polo 1.05 (1987)",
  "GSX 750F Katana (1987)"
];

const LS_KEY = "garage-log:v2";
let state = { vehicles: [] };

function load() {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) state = JSON.parse(raw);
  if (!state.vehicles || state.vehicles.length===0) {
    state.vehicles = defaultVehicles.map(name=>({name, history:[], threshold:30, maintenance:{}, maintItems:[]}));
    save(true);
  }
}

function save(skipRender) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
  if (!skipRender) render();
}

function render() {
  const container = document.getElementById("vehicles");
  container.innerHTML = "";
  const tpl = document.getElementById("vehicleTpl");
  state.vehicles.forEach((v, idx)=>{
    const node = tpl.content.cloneNode(true);
    node.querySelector(".v-name").textContent = v.name;
    node.querySelector(".thresholdInput").value = v.threshold||document.getElementById("defaultThreshold").value;
    node.querySelector(".logBtn").onclick = ()=>{ logToday(idx); };
    node.querySelector(".historyBtn").onclick = (e)=>{ toggleHistory(idx, e.target); };
    node.querySelector(".maintBtn").onclick = (e)=>{ toggleMaintenance(idx, e.target); };
    node.querySelector(".editBtn").onclick = ()=>{ editName(idx); };
    node.querySelector(".deleteBtn").onclick = ()=>{ if(confirm("Borrar "+v.name+"?")) { state.vehicles.splice(idx,1); save(); } };
    node.querySelector(".thresholdInput").onchange = (e)=>{ v.threshold = parseInt(e.target.value)||30; save(); };

    // history
    const histList = node.querySelector(".histList");
    histList.innerHTML = (v.history||[]).slice().reverse().map(d=>"<li>"+d+"</li>").join("") || "<li><small>No hay registros</small></li>";

    // maintenance fields populate
    const m = v.maintenance || {};
    const setVal = (sel, val)=> { const el = node.querySelector(sel); if (el) el.value = val||""; };
    setVal(".m-oil-date", m.oil_date); setVal(".m-oil-km", m.oil_km);
    setVal(".m-fo-date", m.fo_date); setVal(".m-fo-km", m.fo_km);
    setVal(".m-fa-date", m.fa_date); setVal(".m-fa-km", m.fa_km);
    setVal(".m-ff-date", m.ff_date); setVal(".m-ff-km", m.ff_km);
    setVal(".m-fc-date", m.fc_date); setVal(".m-fc-km", m.fc_km);
    setVal(".m-dist-date", m.dist_date); setVal(".m-dist-km", m.dist_km);
    setVal(".m-brake-date", m.brake_date);
    setVal(".m-cool-date", m.cool_date); setVal(".m-cool-km", m.cool_km);
    setVal(".m-gear-date", m.gear_date); setVal(".m-gear-km", m.gear_km);
    setVal(".m-itv-date", m.itv_date);

    // maintenance save button
    node.querySelector(".saveMaintBtn").onclick = ()=>{
      const get = sel=> { const el = node.querySelector(sel); return el? el.value : ""; };
      v.maintenance = {
        oil_date: get(".m-oil-date"), oil_km: get(".m-oil-km"),
        fo_date: get(".m-fo-date"), fo_km: get(".m-fo-km"),
        fa_date: get(".m-fa-date"), fa_km: get(".m-fa-km"),
        ff_date: get(".m-ff-date"), ff_km: get(".m-ff-km"),
        fc_date: get(".m-fc-date"), fc_km: get(".m-fc-km"),
        dist_date: get(".m-dist-date"), dist_km: get(".m-dist-km"),
        brake_date: get(".m-brake-date"),
        cool_date: get(".m-cool-date"), cool_km: get(".m-cool-km"),
        gear_date: get(".m-gear-date"), gear_km: get(".m-gear-km"),
        itv_date: get(".m-itv-date")
      };
      save();
      alert("Mantenimiento guardado para " + v.name);
    };

    // maintenance items (repairs)
    const maintList = node.querySelector(".maintList");
    maintList.innerHTML = (v.maintItems||[]).slice().reverse().map((it, i)=>{
      const idxReal = (v.maintItems.length-1)-i;
      return `<li><strong>${it.title}</strong> — ${it.date||""} ${it.km?("- "+it.km+" km"):""} ${it.cost?("- "+it.cost+" €"):""}<div>${it.notes||""}</div><button class="delItem" data-i="${idxReal}">Borrar</button></li>`;
    }).join("") || "<li><small>No hay entradas</small></li>";
    maintList.querySelectorAll && maintList.querySelectorAll(".delItem").forEach(btn=>{
      btn.onclick = ()=>{ const i = parseInt(btn.dataset.i); v.maintItems.splice(i,1); save(); };
    });

    node.querySelector(".addMaintItemBtn").onclick = ()=>{
      const title = node.querySelector(".newMaintTitle").value.trim();
      if (!title) { alert("Pon una descripción"); return; }
      const item = {
        title,
        date: node.querySelector(".newMaintDate").value || null,
        km: node.querySelector(".newMaintKm").value || null,
        cost: node.querySelector(".newMaintCost").value || null,
        notes: node.querySelector(".newMaintNotes").value || null
      };
      v.maintItems = v.maintItems || [];
      v.maintItems.push(item);
      // clear inputs
      node.querySelector(".newMaintTitle").value = "";
      node.querySelector(".newMaintDate").value = "";
      node.querySelector(".newMaintKm").value = "";
      node.querySelector(".newMaintCost").value = "";
      node.querySelector(".newMaintNotes").value = "";
      save();
    };

    container.appendChild(node);
  });
  updateOverdue();
}

function logToday(idx){
  const today = new Date().toISOString().slice(0,10);
  const v = state.vehicles[idx];
  v.history = v.history || [];
  if (v.history.includes(today)) {
    alert("Ya registrado hoy para "+v.name);
    return;
  }
  v.history.push(today);
  save();
  notifyIfNeeded(v);
}

function notifyIfNeeded(v){
  render(); // keep UI updated
}

function toggleHistory(idx, btn){
  const article = btn.closest("article");
  const h = article.querySelector(".history");
  h.style.display = (h.style.display==="none"||h.style.display==="")?"block":"none";
}

function toggleMaintenance(idx, btn){
  const article = btn.closest("article");
  const h = article.querySelector(".maintenance");
  h.style.display = (h.style.display==="none"||h.style.display==="")?"block":"none";
}

function editName(idx){
  const newName = prompt("Nuevo nombre:", state.vehicles[idx].name);
  if (newName) { state.vehicles[idx].name = newName; save(); }
}

function updateOverdue(){
  const list = document.getElementById("overdueList");
  list.innerHTML = "";
  const defaultThreshold = parseInt(document.getElementById("defaultThreshold").value) || 30;
  const now = new Date();
  state.vehicles.forEach(v=>{
    const threshold = v.threshold || defaultThreshold;
    let last = v.history && v.history.length ? v.history[v.history.length-1] : null;
    let days = last ? Math.floor((now - new Date(last))/86400000) : null;
    if (days === null || days >= threshold) {
      const li = document.createElement("li");
      li.innerHTML = `<strong>${v.name}</strong> — ${days===null? "Nunca usado": days+" días"} (umbral ${threshold}d)`;
      list.appendChild(li);
    }
  });
}

function exportCSV(){
  let rows = [["vehicle","date"]];
  state.vehicles.forEach(v=>{
    (v.history||[]).forEach(d=> rows.push([v.name, d]));
  });
  const csv = rows.map(r=>`"${r[0].replace(/"/g,'""')}","${r[1]}"`).join("\n");
  const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "garage-log.csv"; document.body.appendChild(a); a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportJSON(){
  const blob = new Blob([JSON.stringify(state,null,2)],{type:"application/json;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "garage-log-backup.json"; document.body.appendChild(a); a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importFile(file){
  const reader = new FileReader();
  reader.onload = ()=>{
    const txt = reader.result;
    try {
      if (file.name.toLowerCase().endsWith(".json")) {
        const obj = JSON.parse(txt);
        if (obj && obj.vehicles) { state = obj; save(); alert("Importado JSON con éxito"); return; }
      }
      // try CSV import: expect "vehicle","date" header
      const lines = txt.split(/\r?\n/).filter(Boolean);
      lines.forEach((ln,i)=>{
        if (i===0) return;
        const parts = ln.split(/","/).map(s=>s.replace(/^"|"$/g,''));
        if (parts.length>=2){
          let v = state.vehicles.find(x=>x.name===parts[0]);
          if (!v) { v = {name:parts[0], history:[], threshold:30, maintenance:{}, maintItems:[]}; state.vehicles.push(v); }
          if (!v.history.includes(parts[1])) v.history.push(parts[1]);
        }
      });
      save();
      alert("Importado CSV con éxito");
    } catch(e) { alert("Error al importar: "+e.message); }
  };
  reader.readAsText(file);
}

function requestNotificationPermission(){
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") Notification.requestPermission().then(()=>{});
}

document.getElementById("addVehicleBtn").onclick = ()=>{
  const name = prompt("Nombre del vehículo:");
  if (name) { state.vehicles.push({name, history:[], threshold:parseInt(document.getElementById("defaultThreshold").value)||30, maintenance:{}, maintItems:[]}); save(); }
};
document.getElementById("exportBtn").onclick = exportCSV;
document.getElementById("exportAllBtn").onclick = exportJSON;
document.getElementById("importBtn").onclick = ()=> document.getElementById("importFile").click();
document.getElementById("importFile").onchange = (e)=>{ if(e.target.files[0]) importFile(e.target.files[0]); };
document.getElementById("defaultThreshold").onchange = ()=>{ save(); };

// init
load();
render();
requestNotificationPermission();

// auto-refresh overdue while open
setInterval(updateOverdue, 1000*60*60*12);

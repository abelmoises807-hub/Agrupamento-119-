(() => {
  const ADMIN_PASSWORD = "comite119";
  const STORAGE_KEY = "agr119_responses";
  const thead = document.getElementById("thead");
  const tbody = document.getElementById("tbody");
  const summary = document.getElementById("summary");
  const fileImport = document.getElementById("fileImport");
  const btnExport = document.getElementById("btnExport");
  const btnClear = document.getElementById("btnClear");
  const btnLogout = document.getElementById("btnLogout");
  const searchInput = document.getElementById("search");
  function requireAuth(){
    const ok = sessionStorage.getItem("agr119_admin_ok");
    if (ok === "1") return true;
    const pass = prompt("Palavra‑passe do Comité:");
    if (pass === ADMIN_PASSWORD){
      sessionStorage.setItem("agr119_admin_ok","1");
      return true;
    }
    alert("Palavra‑passe incorreta.");
    window.location.href = "index.html";
    return false;
  }
  if (!requireAuth()) return;
  function getStored(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch(e){ return []; } }
  function setStored(arr){ localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }
  function download(filename, content){ const a=document.createElement("a"); const blob=new Blob([content],{type:"text/csv;charset=utf-8;"}); a.href=URL.createObjectURL(blob); a.download=filename; document.body.appendChild(a); a.click(); a.remove(); }
  function renderTable(filterText=""){
    const arr = getStored();
    if (!arr.length){ thead.innerHTML = "<tr><th>Nenhuma resposta armazenada</th></tr>"; tbody.innerHTML = ""; summary.innerHTML = "<strong>Respostas: 0</strong>"; return; }
    const keys = Array.from(arr.reduce((s,o)=>{ Object.keys(o).forEach(k=>s.add(k)); return s; }, new Set()));
    thead.innerHTML = "";
    const htr = document.createElement("tr");
    keys.forEach(k => { const th = document.createElement("th"); th.textContent = k; htr.appendChild(th); });
    const thActions = document.createElement("th"); thActions.textContent = "Ações"; htr.appendChild(thActions); thead.appendChild(htr);
    tbody.innerHTML = "";
    const filtered = arr.filter(o => { if (!filterText) return true; const s = JSON.stringify(o).toLowerCase(); return s.indexOf(filterText.toLowerCase()) !== -1; });
    filtered.forEach((o) => {
      const tr = document.createElement("tr");
      keys.forEach(k => { const td = document.createElement("td"); const v = o[k]; td.textContent = Array.isArray(v) ? v.join("; ") : (v===undefined ? "" : String(v)); tr.appendChild(td); });
      const tdAct = document.createElement("td");
      const btnDel = document.createElement("button"); btnDel.textContent = "Apagar"; btnDel.className = "btn"; btnDel.style.background = "#e05a5a";
      btnDel.addEventListener("click", ()=> { if (!confirm("Apagar esta resposta?")) return; const all = getStored(); const idx = all.indexOf(o); if (idx >= 0){ all.splice(idx,1); setStored(all); renderTable(searchInput.value.trim()); } });
      tdAct.appendChild(btnDel); tr.appendChild(tdAct); tbody.appendChild(tr);
    });
    const count = arr.length;
    const numericSums = {}; const numericCounts = {};
    keys.forEach(k => { arr.forEach(o=>{ const v = o[k]; if (v === undefined) return; const nv = parseFloat(Array.isArray(v) ? v[0] : v); if (!isNaN(nv)){ numericSums[k] = (numericSums[k]||0) + nv; numericCounts[k] = (numericCounts[k]||0) + 1; } }); });
    let html = `<strong>Respostas:</strong> ${count}<br/>`; const nkeys = Object.keys(numericSums);
    if (nkeys.length){ html += `<strong>Médias:</strong><ul>`; nkeys.forEach(k => { const avg = numericSums[k] / numericCounts[k]; html += `<li>${k}: ${avg.toFixed(2)} (n=${numericCounts[k]})</li>`; }); html += `</ul>`; }
    summary.innerHTML = html;
  }
  function parseCsv(text){
    const rows = text.split(/\r?\n/).filter(r=>r.trim()!=="");
    if (!rows.length) return [];
    const headers = csvLineToArray(rows[0]); const out = [];
    for(let i=1;i<rows.length;i++){ const cols = csvLineToArray(rows[i]); const obj = {}; headers.forEach((h,idx)=>{ if (cols[idx] !== undefined) obj[h] = cols[idx]; }); out.push(obj); }
    return out;
  }
  function csvLineToArray(line){ const res=[]; let cur=""; let inQ=false; for(let i=0;i<line.length;i++){ const ch = line[i]; if (ch === '"'){ if (inQ && line[i+1] === '"'){ cur+='"'; i++; continue; } inQ=!inQ; continue; } if (ch === ',' && !inQ){ res.push(cur); cur=""; continue; } cur += ch; } res.push(cur); return res.map(s=>s.trim()); }
  btnExport.addEventListener("click", ()=>{ const arr = getStored(); if (!arr.length) return alert("Sem respostas para exportar."); const allKeys = Array.from(arr.reduce((s,o)=>{ Object.keys(o).forEach(k=>s.add(k)); return s; }, new Set())); const rows = []; rows.push(allKeys.map(k=>`"${k.replace(/"/g,'""')}"`).join(",")); arr.forEach(o=>{ rows.push(allKeys.map(k=>{ const v = o[k]; const s = Array.isArray(v) ? v.join("; ") : (v===undefined ? "" : String(v)); return `"${s.replace(/"/g,'""')}"`; }).join(",")); }); download(`agr119_respostas_${new Date().toISOString().slice(0,19).replace("T","_")}.csv`, rows.join("\n")); });
  fileImport.addEventListener("change", (e)=>{ const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const imported = parseCsv(r.result); if (!imported.length) return alert("CSV sem dados."); const stored = getStored(); const now = new Date().toISOString(); imported.forEach(it => it._imported_at = now); setStored(stored.concat(imported)); alert(`${imported.length} respostas importadas.`); renderTable(); }; r.readAsText(f, "utf-8"); fileImport.value = ""; });
  btnClear.addEventListener("click", ()=>{ if (!confirm("Apagar todas as respostas armazenadas localmente? Esta ação é irreversível.")) return; setStored([]); renderTable(); });
  btnLogout.addEventListener("click", ()=>{ sessionStorage.removeItem("agr119_admin_ok"); alert("Sessão encerrada."); window.location.href = "index.html"; });
  searchInput.addEventListener("input", ()=> renderTable(searchInput.value.trim()));
  renderTable();
})();
// Config: se quiser enviar a um endpoint, substituir endpointURL por URL do servidor / Google Apps Script
const endpointURL = ""; // ex: "https://script.google.com/macros/s/XXX/exec"

// chave localStorage
const STORAGE_KEY = "agr119_responses";

document.addEventListener("DOMContentLoaded", () => {
  const responder = document.getElementById("responder");
  const sections = {
    "Dirigente": document.querySelector(".section-dirigente"),
    "Lobito": document.querySelector(".section-membros"),
    "Explorador": document.querySelector(".section-membros"),
    "Pioneiro": document.querySelector(".section-membros"),
    "Caminheiro": document.querySelector(".section-membros"),
    "Encarregado de Educação": document.querySelector(".section-encarregados")
  };
  const geral = document.querySelector(".section-geral");
  const actions = document.getElementById("actions");
  const form = document.getElementById("inquerito");
  const downloadBtn = document.getElementById("download");
  const status = document.getElementById("status");
  const logoImg = document.getElementById("logoImg");

  // fallback visual se logo falhar
  if (logoImg){
    logoImg.addEventListener('error', () => {
      logoImg.style.display = 'none';
      const alt = document.createElement('div');
      alt.className = 'logo-alt';
      alt.textContent = 'Agrupamento 119';
      alt.style.fontWeight = '700';
      alt.style.fontSize = '18px';
      alt.style.color = '#0b6efd';
      logoImg.parentNode.appendChild(alt);
    });
  }

  responder.addEventListener("change", () => {
    // esconder todas as secções específicas
    Object.values(sections).forEach(s => s && s.classList.add("hidden"));
    geral.classList.add("hidden");
    actions.classList.add("hidden");

    // aplicar modo dirigente se necessário
    const v = responder.value;
    if (v === "Dirigente") {
      document.body.classList.add("dirigente-mode");
    } else {
      document.body.classList.remove("dirigente-mode");
    }

    // mostrar a secção selecionada
    if (v && sections[v]) {
      sections[v].classList.remove("hidden");
      geral.classList.remove("hidden");
      actions.classList.remove("hidden");
      sections[v].scrollIntoView({behavior: "smooth", block: "start"});
    }
  });

  // funções de armazenamento
  function getStoredResponses(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch(e){ return []; }
  }
  function saveStoredResponses(arr){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
  }
  function addStoredResponse(obj){
    const arr = getStoredResponses();
    arr.push(obj);
    saveStoredResponses(arr);
  }

  function formToObject(formEl){
    const data = {};
    const fd = new FormData(formEl);
    for(const [k,v] of fd.entries()){
      if (data[k] !== undefined){
        if (!Array.isArray(data[k])) data[k] = [data[k]];
        data[k].push(v);
      } else {
        data[k] = v;
      }
    }
    data["quem_responde"] = document.getElementById("responder").value || "";
    data["_timestamp"] = new Date().toISOString();
    return data;
  }

  function toCSV(obj){
    const rows = [];
    const keys = Object.keys(obj);
    rows.push(keys.map(k => `"${k.replace(/"/g,'""')}"`).join(","));
    rows.push(keys.map(k => {
      const v = obj[k];
      const s = Array.isArray(v) ? v.join("; ") : (v===undefined ? "" : String(v));
      return `"${s.replace(/"/g,'""')}"`;
    }).join(","));
    return rows.join("\n");
  }

  function download(filename, content){
    const a = document.createElement("a");
    const blob = new Blob([content], {type:"text/csv;charset=utf-8;"});
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  downloadBtn.addEventListener("click", (e) => {
    const obj = formToObject(form);
    const csv = toCSV(obj);
    const now = new Date().toISOString().slice(0,19).replace("T","_");
    download(`inquerito_agr119_${now}.csv`, csv);
    status.textContent = "Ficheiro CSV gerado para download.";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const obj = formToObject(form);

    // guarda localmente
    addStoredResponse(obj);
    status.textContent = "Resposta guardada localmente.";

    // opcional: enviar para endpoint
    if (endpointURL){
      status.textContent = "A enviar…";
      try {
        const res = await fetch(endpointURL, {
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify(obj)
        });
        status.textContent = res.ok ? "Resposta enviada com sucesso." : "Erro no envio: " + res.status;
      } catch (err){
        console.error(err);
        status.textContent = "Erro no envio (ver console).";
      }
    }
  });

  // mostrar contador de respostas armazenadas, se houver
  const storedCount = getStoredResponses().length;
  if (storedCount) {
    status.textContent = `${storedCount} respostas armazenadas localmente. Use a Área Comité para ver.`;
  }
});
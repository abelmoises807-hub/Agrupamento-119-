// form-submit.js — usado por dirigentes.html, membros.html, encarregados.html
const STORAGE_KEY = "agr119_responses";
const endpointURL = ""; // opcional: URL do endpoint para envio centralizado

function getStored(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch(e){ return []; } }
function setStored(a){ localStorage.setItem(STORAGE_KEY, JSON.stringify(a)); }

function formToObject(form){
  const fd = new FormData(form);
  const obj = {};
  for (const [k,v] of fd.entries()){
    if (obj[k] !== undefined){
      if (!Array.isArray(obj[k])) obj[k] = [obj[k]];
      obj[k].push(v);
    } else obj[k] = v;
  }
  obj._page = location.pathname.split('/').pop();
  obj._timestamp = new Date().toISOString();
  return obj;
}

function downloadFile(filename, content){
  const a = document.createElement('a');
  const blob = new Blob([content], {type: 'text/csv;charset=utf-8;'});
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function objToCSV(obj){
  const keys = Object.keys(obj);
  const head = keys.map(k => `"${k.replace(/"/g,'""')}"`).join(',');
  const row = keys.map(k => {
    const v = obj[k];
    const s = Array.isArray(v) ? v.join('; ') : (v===undefined ? '' : String(v));
    return `"${s.replace(/"/g,'""')}"`;
  }).join(',');
  return head + '\n' + row;
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (!form) return;

  const btnDownload = document.getElementById('download');
  const btnSubmit = document.getElementById('submit');
  const status = document.getElementById('status');

  if (btnDownload){
    btnDownload.addEventListener('click', () => {
      const obj = formToObject(form);
      const csv = objToCSV(obj);
      downloadFile(`inquerito_agr119_${new Date().toISOString().slice(0,19).replace('T','_')}.csv`, csv);
      if (status) status.textContent = 'CSV gerado.';
    });
  }

  if (btnSubmit){
    btnSubmit.addEventListener('click', async (e) => {
      e.preventDefault();
      const obj = formToObject(form);
      const arr = getStored();
      arr.push(obj);
      setStored(arr);
      if (status) status.textContent = 'Resposta guardada localmente.';

      // envio opcional para endpoint
      if (endpointURL){
        try {
          const res = await fetch(endpointURL, {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify(obj)
          });
          if (res.ok) {
            if (status) status.textContent = 'Resposta enviada ao servidor.';
          } else {
            if (status) status.textContent = 'Erro no envio: ' + res.status;
          }
        } catch(err){
          console.error(err);
          if (status) status.textContent = 'Erro no envio (ver console).';
        }
      }
    });
  }
});
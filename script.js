/***** script.js - CrowdCare frontend (vanilla JS) *****
 Features:
 - Theme toggle (localStorage)
 - Index typewriter
 - Booking form: live preview, draft autosave, appointment ID, save multiple
 - Appointments list: search, edit, delete, view (confirmation)
 - Confirmation ticket + print
*******************************************************/

const STORAGE_KEY = "crowdcare_appointments_v2";
const DRAFT_KEY = "crowdcare_draft_v2";
const THEME_KEY = "crowdcare_theme_v2";
const LAST_BOOKED_KEY = "crowdcare_last_booked_v2";

// helpers
const $ = id => document.getElementById(id);
const save = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr || []));
const load = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY))||[] } catch { return [] } };
const uid = () => "APT-" + Math.floor(100000 + Math.random()*900000);

// THEME
(function themeInit(){
  const saved = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(saved);
  const tbtn = $("themeToggle");
  const tbtn2 = $("themeToggleHeader");
  [tbtn, tbtn2].forEach(b => {
    if(!b) return;
    b.addEventListener("click", () => {
      const cur = localStorage.getItem(THEME_KEY) || "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  });
})();
function applyTheme(t){
  if(t === "dark") document.body.classList.add("dark");
  else document.body.classList.remove("dark");
  localStorage.setItem(THEME_KEY, t);
  // update button text
  const toggles = document.querySelectorAll("#themeToggle, #themeToggleHeader");
  toggles.forEach(btn => { if(btn) btn.textContent = (t==="dark" ? "Light" : "Dark"); });
}

// INDEX: typewriter
(function indexType(){
  if(!window.location.pathname.toLowerCase().includes("index")) return;
  const phrases = ["Fast appointments","No long queues","Safe & Secure","Book in seconds"];
  const el = $("typeText");
  if(!el) return;
  let p=0, i=0, forward=true;
  function step(){
    const text = phrases[p];
    el.textContent = text.slice(0,i);
    if(forward){ i++; if(i>text.length){ forward=false; setTimeout(step,900); return; } }
    else { i--; if(i===0){ forward=true; p=(p+1)%phrases.length; } }
    setTimeout(step, 80);
  }
  step();
})();

// BOOKING PAGE
(function bookingPage(){
  const path = window.location.pathname.toLowerCase();
  if(!(path.includes("booking.html") || path.includes("/booking"))) return;

  const form = $("bookingForm");
  const preview = $("livePreview");
  const listEl = $("appointmentsList");
  const search = $("searchInput");
  const draftNote = $("draftNote");
  const resetBtn = $("resetBtn");

  let appointments = load();
  let editingId = null;

  // update preview
  function updatePreview(){
    const data = {
      name: $("name").value,
      age: $("age").value,
      email: $("email").value,
      phone: $("phone").value,
      service: $("service").value,
      date: $("date").value,
      time: $("time").value,
      notes: $("notes").value
    };
    if(!data.name && !data.email && !data.service){
      preview.innerHTML = '<p class="muted">Fill the form to see appointment preview.</p>';
      return;
    }
    const pid = editingId || uid();
    preview.innerHTML = `
      <div class="ticket">
        <div>
          <h4>${data.name || "(No name)"}</h4>
          <div class="muted">${data.email || ""} • ${data.phone || ""}</div>
          <div style="margin-top:8px"><strong>${data.service || "-"}</strong></div>
          <div class="muted" style="margin-top:6px">${data.date || "-"} • ${data.time || "-"}</div>
        </div>
        <div style="text-align:right">
          <div class="muted">Appointment ID</div>
          <div class="ticket-id">${pid}</div>
        </div>
      </div>
      <p style="margin-top:10px;color:var(--text)">${data.notes || ""}</p>
    `;
  }

  // load draft
  (function loadDraft(){
    const d = localStorage.getItem(DRAFT_KEY);
    if(!d) return;
    try{
      const obj = JSON.parse(d);
      Object.keys(obj).forEach(k => { if($(k)) $(k).value = obj[k]; });
    }catch{}
    updatePreview();
  })();

  // autosave draft on input
  ["name","age","email","phone","service","date","time","notes"].forEach(id=>{
    const el = $(id);
    if(!el) return;
    el.addEventListener("input", ()=>{
      updatePreview();
      const draft = {
        name: $("name").value,
        age: $("age").value,
        email: $("email").value,
        phone: $("phone").value,
        service: $("service").value,
        date: $("date").value,
        time: $("time").value,
        notes: $("notes").value
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      draftNote.textContent = "Draft saved";
      setTimeout(()=> draftNote.textContent = "", 1100);
    });
  });

  // render appointments list
  function renderList(filter=""){
    appointments = load();
    const q = (filter||"").trim().toLowerCase();
    if(!appointments.length){
      listEl.innerHTML = '<p class="muted">No saved appointments yet.</p>'; return;
    }
    const html = appointments
      .filter(a=>{
        if(!q) return true;
        return (a.id||"").toLowerCase().includes(q) ||
               (a.name||"").toLowerCase().includes(q) ||
               (a.email||"").toLowerCase().includes(q) ||
               (a.date||"").toLowerCase().includes(q);
      })
      .map(a=>`
        <div class="appt-row">
          <div class="appt-meta">
            <div style="font-weight:700">${a.name || "(No name)"}</div>
            <div class="muted">${a.service} • ${a.date} • ${a.time}</div>
            <div class="muted" style="font-size:12px">ID: ${a.id}</div>
          </div>
          <div class="appt-actions">
            <button class="btn small" data-edit="${a.id}">Edit</button>
            <button class="btn small" data-delete="${a.id}">Delete</button>
            <button class="btn small" data-view="${a.id}">View</button>
          </div>
        </div>`).join("");
    listEl.innerHTML = html;

    // bind
    listEl.querySelectorAll("[data-delete]").forEach(btn=>{
      btn.addEventListener("click", ()=> {
        const id = btn.getAttribute("data-delete");
        if(!confirm("Cancel appointment " + id + " ?")) return;
        appointments = appointments.filter(x=>x.id !== id);
        save(appointments);
        renderList(search.value);
      });
    });
    listEl.querySelectorAll("[data-edit]").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        const id = btn.getAttribute("data-edit");
        const appt = appointments.find(x=>x.id===id);
        if(!appt) return;
        editingId = appt.id;
        ["name","age","email","phone","service","date","time","notes"].forEach(k=>{ if($(k)) $(k).value = appt[k]||""; });
        localStorage.setItem(DRAFT_KEY, JSON.stringify(appt));
        updatePreview();
        window.scrollTo({top:0, behavior:"smooth"});
      });
    });
    listEl.querySelectorAll("[data-view]").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        const id = btn.getAttribute("data-view");
        localStorage.setItem(LAST_BOOKED_KEY, id);
        window.location.href = "confirmation.html";
      });
    });
  }

  // reset form
  resetBtn.addEventListener("click", ()=>{
    form.reset();
    editingId = null;
    updatePreview();
    localStorage.removeItem(DRAFT_KEY);
    draftNote.textContent = "Form cleared";
    setTimeout(()=> draftNote.textContent = "",1200);
  });

  // form submit
  form.addEventListener("submit", (ev)=>{
    ev.preventDefault();
    const name = $("name").value.trim();
    const service = $("service").value.trim();
    const date = $("date").value;
    const time = $("time").value;

    if(!name || !service || !date || !time){
      alert("Please provide name, service, date and time.");
      return;
    }

    appointments = load();
    if(editingId){
      appointments = appointments.map(a => a.id === editingId ? {
        id: editingId,
        name,
        age: $("age").value,
        email: $("email").value,
        phone: $("phone").value,
        service,
        date,
        time,
        notes: $("notes").value,
        createdAt: new Date().toISOString()
      } : a);
      save(appointments);
      localStorage.setItem(LAST_BOOKED_KEY, editingId);
      alert("Appointment updated: " + editingId);
    } else {
      const id = uid();
      const newAppt = {
        id,
        name,
        age: $("age").value,
        email: $("email").value,
        phone: $("phone").value,
        service,
        date,
        time,
        notes: $("notes").value,
        createdAt: new Date().toISOString()
      };
      appointments.unshift(newAppt);
      save(appointments);
      localStorage.setItem(LAST_BOOKED_KEY, id);
      alert("Appointment booked: " + id);
    }

    localStorage.removeItem(DRAFT_KEY);
    form.reset();
    editingId = null;
    updatePreview();
    renderList(search.value);
    // redirect to confirmation for the last booked
    const last = localStorage.getItem(LAST_BOOKED_KEY);
    if(last) window.location.href = "confirmation.html";
  });

  // search filter
  search.addEventListener("input", (e)=> renderList(e.target.value));

  // initial
  renderList();
  updatePreview();

})(); // bookingPage end

// CONFIRMATION PAGE
(function confirmationPage(){
  const path = window.location.pathname.toLowerCase();
  if(!(path.includes("confirmation.html") || path.includes("/confirmation"))) return;

  const content = $("ticketContent");
  const appts = load();
  const lastId = localStorage.getItem(LAST_BOOKED_KEY) || (appts.length ? appts[0].id : null);
  if(!lastId){ content.innerHTML = "<p class='muted'>No recent booking found.</p>"; return; }
  const appt = appts.find(a=>a.id === lastId);
  if(!appt){ content.innerHTML = "<p class='muted'>Booking not available.</p>"; return; }

  content.innerHTML = `
    <div class="ticket">
      <div>
        <h4>${appt.name}</h4>
        <div class="muted">${appt.email || ""} • ${appt.phone || ""}</div>
        <div style="margin-top:8px"><strong>${appt.service}</strong></div>
        <div class="muted" style="margin-top:6px">${appt.date} • ${appt.time}</div>
      </div>
      <div style="text-align:right">
        <div class="muted">Appointment ID</div>
        <div class="ticket-id">${appt.id}</div>
        <div class="muted" style="font-size:12px;margin-top:6px">Booked: ${new Date(appt.createdAt).toLocaleString()}</div>
      </div>
    </div>
    <p style="margin-top:12px;color:inherit">${appt.notes || ""}</p>
  `;

  const printBtn = $("printBtn");
  if(printBtn) printBtn.addEventListener("click", ()=> window.print());
})();

const CONFIG = window.COSTA_VIVA_SUPABASE || {};
const TABLE = "coastal_reports";
const BUCKET = "costa-viva-evidence";
const LOCAL_KEY = "costa-viva-local-reports-v1";
const COMMUNITY_POINTS = {
  "San Jacinto": [500, 310],
  "San Alejo": [563, 254],
  "San Clemente": [635, 187]
};

const demoReports = [
  { id: "demo-01", title: "Agua sobre el paso peatonal", description: "Acumulación junto al acceso del malecón después de la lluvia.", category: "Inundación", community: "San Jacinto", status: "pending", priority: "urgent", created_at: "2026-12-10T09:30:00-05:00", demo: true },
  { id: "demo-02", title: "Retroceso de arena en la playa", description: "El borde de playa está más estrecho en el sector norte.", category: "Oleaje", community: "San Clemente", status: "review", priority: "elevated", created_at: "2026-12-10T08:10:00-05:00", demo: true },
  { id: "demo-03", title: "Residuos junto al acceso costero", description: "Se observan fundas y botellas cerca de la entrada a la playa.", category: "Ambiente", community: "San Alejo", status: "resolved", priority: "normal", created_at: "2026-12-09T16:20:00-05:00", demo: true },
  { id: "demo-04", title: "Luminaria fuera de servicio", description: "El tramo junto a la cancha queda oscuro por la noche.", category: "Infraestructura", community: "San Jacinto", status: "resolved", priority: "normal", created_at: "2026-12-09T11:45:00-05:00", demo: true },
  { id: "demo-05", title: "Desagüe pluvial obstruido", description: "El canal junto a la vía secundaria necesita revisión.", category: "Inundación", community: "San Alejo", status: "pending", priority: "elevated", created_at: "2026-12-08T15:05:00-05:00", demo: true },
  { id: "demo-06", title: "Deterioro en el borde del paseo", description: "Un tramo presenta pérdida de material y requiere señalización.", category: "Infraestructura", community: "San Clemente", status: "pending", priority: "elevated", created_at: "2026-12-08T10:15:00-05:00", demo: true },
  { id: "demo-07", title: "Señal costera repuesta", description: "La señal de acceso ya está visible tras la jornada vecinal.", category: "Infraestructura", community: "San Jacinto", status: "resolved", priority: "normal", created_at: "2026-12-07T13:00:00-05:00", demo: true },
  { id: "demo-08", title: "Limpieza del sendero costero", description: "Vecinos coordinaron el retiro de residuos del sendero.", category: "Ambiente", community: "San Alejo", status: "resolved", priority: "normal", created_at: "2026-12-06T09:20:00-05:00", demo: true }
];

let reports = [];
let toastTimer;
let mapZoom = 1;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const hasSupabase = () => /^https:\/\//.test(CONFIG.url || "") && (CONFIG.publishableKey || "").length > 10;
const authHeaders = () => ({ apikey: CONFIG.publishableKey, Authorization: `Bearer ${CONFIG.publishableKey}` });

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function localReports() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function updateConnection(connected) {
  const pill = $(".sync-pill");
  pill?.classList.toggle("connected", connected);
  $("#sync-label").textContent = connected ? "SUPABASE CONECTADO" : "MODO DEMO";
}

async function fetchCloudReports() {
  const url = `${CONFIG.url.replace(/\/$/, "")}/rest/v1/${TABLE}?select=*&order=created_at.desc&limit=100`;
  const response = await fetch(url, { headers: authHeaders() });
  if (!response.ok) throw new Error(`No se pudieron leer los reportes (${response.status}).`);
  return response.json();
}

async function loadReports() {
  if (hasSupabase()) {
    try {
      reports = await fetchCloudReports();
      updateConnection(true);
      $("#demo-note").classList.add("hidden");
      $(".section-demo").textContent = "EN VIVO";
      $(".section-demo").classList.add("live-label");
      render();
      return;
    } catch (error) {
      console.error("Costa Viva / Supabase:", error);
      showToast("Supabase no responde. Revisa el proyecto y las políticas; se muestran datos de demostración.");
    }
  }
  updateConnection(false);
  reports = [...localReports(), ...demoReports];
  $("#demo-note").classList.remove("hidden");
  $(".section-demo").textContent = "DEMO";
  $(".section-demo").classList.remove("live-label");
  render();
}

function statusText(status) {
  if (["resolved", "closed", "atendido"].includes(String(status).toLowerCase())) return "Atendida";
  if (["review", "in_review", "en_revision"].includes(String(status).toLowerCase())) return "En revisión";
  return "Pendiente";
}

function statusClass(status) {
  if (["resolved", "closed", "atendido"].includes(String(status).toLowerCase())) return "done";
  if (["review", "in_review", "en_revision"].includes(String(status).toLowerCase())) return "watch";
  return "";
}

function categoryClass(category) {
  if (["Ambiente", "Basura", "Limpieza"].some((key) => String(category).toLowerCase().includes(key.toLowerCase()))) return "environment";
  if (["Infraestructura", "Vía", "calle"].some((key) => String(category).toLowerCase().includes(key.toLowerCase()))) return "infrastructure";
  if (["Oleaje", "Inundación", "Agua"].some((key) => String(category).toLowerCase().includes(key.toLowerCase()))) return "water";
  return "";
}

function relativeTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Reciente";
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Ayer" : `Hace ${days} días`;
}

function shortDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Reciente";
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

function visibleReports() {
  const community = $("#filter-select").value;
  const category = $("#category-filter").value;
  const query = $("#search-input").value.trim().toLocaleLowerCase("es");
  return reports.filter((item) => {
    const matchesCommunity = community === "all" || item.community === community;
    const matchesCategory = category === "all" || item.category === category;
    const matchesQuery = !query || `${item.title} ${item.description} ${item.community} ${item.category}`.toLocaleLowerCase("es").includes(query);
    return matchesCommunity && matchesCategory && matchesQuery;
  });
}

function renderMetrics() {
  const total = reports.length;
  const pending = reports.filter((item) => statusClass(item.status) !== "done").length;
  const resolved = total - pending;
  $("#metric-total").textContent = String(total).padStart(2, "0");
  $("#metric-pending").textContent = String(pending).padStart(2, "0");
  $("#metric-resolved").textContent = String(resolved).padStart(2, "0");
  $("#priority-count").textContent = String(pending).padStart(2, "0");
  $("#nav-count").textContent = String(total).padStart(2, "0");
}

function renderCards(items) {
  const grid = $("#incident-grid");
  grid.innerHTML = items.map((item) => {
    const state = statusClass(item.status);
    const sourceMark = item.demo ? "DEMO" : item.localOnly ? "LOCAL" : "";
    const details = item.photo_url ? `<span>↗ Foto</span>` : "";
    return `<article class="incident-card" data-id="${safe(item.id)}">
      <div class="incident-card-top"><span class="category-chip ${categoryClass(item.category)}"><i></i>${safe(item.category)}</span><span class="status-chip ${state}">${statusText(item.status)}</span></div>
      <h3>${safe(item.title)}</h3><div class="incident-location"><span class="pin">⌖</span>${safe(item.community)}${item.location_label ? ` · ${safe(item.location_label)}` : ""}</div>
      <p class="incident-description">${safe(item.description || "Sin detalle adicional.")}</p>
      ${sourceMark ? `<span class="demo-card-mark">${sourceMark}</span>` : ""}
      <div class="incident-foot"><span>${item.demo ? shortDate(item.created_at) : relativeTime(item.created_at)}</span><button data-report-id="${safe(item.id)}" data-action="details">Ver detalle ${details}</button></div>
    </article>`;
  }).join("");
  const empty = items.length === 0;
  grid.classList.toggle("hidden", empty);
  $("#empty-state").classList.toggle("hidden", !empty);
}

function renderPins(items) {
  const layer = $("#map-pins");
  const community = $("#filter-select").value;
  const grouped = new Map();
  items.forEach((item, index) => {
    if (item.demo || item.localOnly) {
      const key = item.community;
      const count = grouped.get(key) || 0;
      grouped.set(key, count + 1);
      const [x, y] = COMMUNITY_POINTS[key] || [570, 250];
      const offset = count === 0 ? [0, 0] : count === 1 ? [15, -12] : count === 2 ? [-14, 12] : [20, 14];
      item.mapPoint = [x + offset[0], y + offset[1]];
    } else {
      const [x, y] = COMMUNITY_POINTS[item.community] || [570, 250];
      const offset = index % 3 === 0 ? [0, 0] : index % 3 === 1 ? [13, -12] : [-13, 11];
      item.mapPoint = [x + offset[0], y + offset[1]];
    }
  });
  const markerItems = items.filter((item) => community === "all" || item.community === community).slice(0, 14);
  layer.innerHTML = markerItems.map((item, index) => {
    const base = item.mapPoint || COMMUNITY_POINTS[item.community] || [570, 250];
    const [x, y] = base;
    const state = statusClass(item.status) === "done" ? "done" : item.priority === "urgent" ? "urgent" : "watch";
    const label = `${item.community} · ${item.title}`;
    return `<g class="map-marker ${state}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${safe(label)}" data-marker-id="${safe(item.id)}"><title>${safe(label)}</title><circle class="marker-pulse" r="12"/><ellipse class="marker-shadow" cy="10" rx="10" ry="4"/><path class="marker-pin ${state}" d="M0-13c-7.2 0-11.6 5.5-11.6 11.7C-11.6 5.4 0 17 0 17S11.6 5.4 11.6-1.3C11.6-7.5 7.2-13 0-13Z"/><circle class="marker-core" cy="-2" r="3.3"/><rect class="marker-label-bg" x="14" y="-12" width="${Math.min(94, Math.max(54, item.community.length * 3.3 + 17))}" height="15" rx="5"/><text class="marker-label" x="19" y="-2">${safe(item.community.split(" ")[1])} · ${index + 1}</text></g>`;
  }).join("");
}

function renderPriority(items) {
  const pending = items.filter((item) => statusClass(item.status) !== "done").sort((a, b) => (a.priority === "urgent" ? -1 : 0) - (b.priority === "urgent" ? -1 : 0)).slice(0, 3);
  $("#priority-list").innerHTML = pending.map((item) => `<div class="priority-item"><i class="tiny-marker ${item.priority === "urgent" ? "" : "watch"}"></i><span><strong>${safe(item.title)}</strong><small>${safe(item.community)} · ${safe(item.category)}</small></span><time>${item.demo ? shortDate(item.created_at).split(",")[0] : relativeTime(item.created_at)}</time></div>`).join("");
  if (!pending.length) $("#priority-list").innerHTML = `<div class="priority-item"><i class="tiny-marker watch"></i><span><strong>Sin reportes pendientes</strong><small>La comunidad mantiene el seguimiento</small></span></div>`;
  const max = Math.max(items.length, 1);
  $(".priority-bar i").style.width = `${Math.max(8, Math.round(pending.length / max * 100))}%`;
}

function renderInsights() {
  const communities = ["San Jacinto", "San Alejo", "San Clemente"];
  const grid = $("#insight-grid");
  grid.innerHTML = communities.map((community, index) => {
    const items = reports.filter((item) => item.community === community);
    const pending = items.filter((item) => statusClass(item.status) !== "done").length;
    const high = items.filter((item) => item.priority === "urgent").length;
    const ratio = items.length ? Math.round(pending / items.length * 100) : 0;
    const trend = high ? `${high} prioridad alta` : pending ? "Seguimiento comunitario" : "Sin pendientes registrados";
    return `<article class="insight-card"><div class="insight-card-top"><span class="community-index">0${index + 1}</span><span class="insight-live">${items.some((item) => item.demo) ? "MUESTRA" : "REPORTES"}</span></div><h3>${safe(community)}</h3><p>${items.length} ${items.length === 1 ? "reporte" : "reportes"} registrados</p><div class="insight-meter" aria-label="${pending} reportes pendientes de ${items.length}"><i style="width:${ratio}%"></i></div><div class="insight-card-foot"><strong>${pending} pendientes</strong><span>${safe(trend)}</span></div></article>`;
  }).join("");
}

function render() {
  renderMetrics();
  const filtered = visibleReports();
  renderCards(filtered);
  renderPins(reports);
  renderPriority(reports);
  renderInsights();
}

function showToast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3800);
}

function openReportDialog() {
  $("#form-status").textContent = "";
  $("#report-dialog").showModal();
}

function goToView(view) {
  $$(".side-nav .nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  $$(".mobile-bottom-nav button").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  if (view === "reports") {
    $("#incidencias").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#search-input").focus({ preventScroll: true });
  } else if (view === "insights") {
    $("#puntos-criticos").scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (view === "community") {
    $("#comunidades").scrollIntoView({ behavior: "smooth", block: "start" });
  } else window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleAction(button) {
  const action = button.dataset.action;
  if (action === "new-report") openReportDialog();
  else if (action === "close-dialog") $("#report-dialog").close();
  else if (action === "search") { $("#incidencias").scrollIntoView({ behavior: "smooth" }); $("#search-input").focus(); }
  else if (action === "help") showToast("Registra una observación, elige la comunidad y añade una referencia clara. Esta plataforma no sustituye a los servicios de emergencia.");
  else if (action === "zoom-in") { mapZoom = Math.min(1.4, mapZoom + .1); $(".map-stage").classList.toggle("zoomed", mapZoom > 1.05); $(".coast-map").style.transform = `scale(${mapZoom})`; }
  else if (action === "zoom-out") { mapZoom = Math.max(.9, mapZoom - .1); $(".map-stage").classList.toggle("zoomed", mapZoom > 1.05); $(".coast-map").style.transform = `scale(${mapZoom})`; }
  else if (action === "reset-map") { mapZoom = 1; $(".map-stage").classList.remove("zoomed"); $(".coast-map").style.transform = "scale(1)"; $("#filter-select").value = "all"; $("#filter-label").textContent = "Todas las zonas"; render(); }
  else if (action === "details") {
    const report = reports.find((item) => String(item.id) === button.dataset.reportId);
    if (report) showToast(`${report.title} · ${report.community} · ${statusText(report.status)}${report.demo ? " · dato de demostración" : ""}`);
  }
}

async function uploadPhoto(file) {
  if (!file) return null;
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `reports/${crypto.randomUUID()}.${ext}`;
  const response = await fetch(`${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": file.type, "x-upsert": "false" },
    body: file
  });
  if (!response.ok) throw new Error("No se pudo guardar la fotografía.");
  return `${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function insertCloudReport(report, file) {
  let photoUrl = null;
  if (file) photoUrl = await uploadPhoto(file);
  const body = {
    title: report.title,
    description: report.description,
    category: report.category,
    community: report.community,
    status: "pending",
    priority: report.priority,
    location_label: report.location_label,
    photo_url: photoUrl,
    source: "citizen"
  };
  const response = await fetch(`${CONFIG.url.replace(/\/$/, "")}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail.slice(0, 180) || "No se pudo guardar el reporte.");
  }
  const created = await response.json();
  return Array.isArray(created) ? created[0] : created;
}

function validatePhoto(file) {
  if (!file) return "";
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return "Usa una imagen JPG, PNG o WEBP.";
  if (file.size > 8 * 1024 * 1024) return "La fotografía supera el límite de 8 MB.";
  return "";
}

async function submitReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const file = formData.get("photo");
  const fileError = validatePhoto(file);
  if (fileError) { $("#form-status").textContent = fileError; return; }
  if (!title || !description) { $("#form-status").textContent = "Completa el resumen y el detalle de la incidencia."; return; }

  const submit = $("button[type='submit']", form);
  submit.disabled = true;
  submit.innerHTML = "<span>…</span> Guardando";
  $("#form-status").textContent = "";
  const report = {
    id: crypto.randomUUID(), title, description,
    category: String(formData.get("category")),
    community: String(formData.get("community")),
    location_label: "Ubicación indicada por la comunidad",
    status: "pending",
    priority: ["Oleaje", "Inundación"].includes(String(formData.get("category"))) ? "elevated" : "normal",
    created_at: new Date().toISOString(), localOnly: !hasSupabase()
  };

  let submittedToCloud = false;
  if (hasSupabase()) {
    try {
      const stored = await insertCloudReport(report, file);
      report.id = stored.id || report.id;
      report.created_at = stored.created_at || report.created_at;
      report.localOnly = false;
      submittedToCloud = true;
    } catch (error) {
      console.error("Costa Viva / publicación:", error);
      $("#form-status").textContent = "No se publicó en Supabase. Se guardó solo en este dispositivo; revisa las políticas y vuelve a intentar.";
      report.localOnly = true;
      if (file) report.photo_note = "La fotografía no se sincronizó.";
    }
  }

  if (!submittedToCloud) {
    const stored = localReports();
    stored.unshift(report);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(stored.slice(0, 50)));
    reports = [report, ...reports.filter((item) => item.demo)];
  } else {
    reports = [report, ...reports.filter((item) => !item.demo && !item.localOnly)];
    updateConnection(true);
  }
  $("#demo-note").classList.toggle("hidden", submittedToCloud);
  render();
  form.reset();
  $("#file-name").textContent = "Opcional";
  if (submittedToCloud) {
    $("#report-dialog").close();
    showToast("Reporte publicado en Supabase. La comunidad ya puede consultarlo.");
  } else if (!hasSupabase()) {
    $("#report-dialog").close();
    showToast("Reporte guardado en este dispositivo. Conecta Supabase para compartirlo con la comunidad.");
  } else {
    showToast("El reporte quedó local en este dispositivo. No se publicó en Supabase.");
  }
  submit.disabled = false;
  submit.innerHTML = "<span>↗</span> Publicar reporte";
}

document.body.addEventListener("click", (event) => {
  const communityButton = event.target.closest("[data-community-filter]");
  if (communityButton) {
    $("#filter-select").value = communityButton.dataset.communityFilter;
    $("#filter-label").textContent = communityButton.dataset.communityFilter;
    render();
    $("#incidencias").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) { goToView(viewButton.dataset.view); return; }
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) handleAction(actionButton);
  const marker = event.target.closest("[data-marker-id]");
  if (marker && !actionButton) {
    const report = reports.find((item) => String(item.id) === marker.dataset.markerId);
    if (report) showToast(`${report.title} · ${report.community} · ${statusText(report.status)}${report.demo ? " · demo" : ""}`);
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-marker-id]")) {
    event.preventDefault();
    const marker = event.target;
    const report = reports.find((item) => String(item.id) === marker.dataset.markerId);
    if (report) showToast(`${report.title} · ${report.community} · ${statusText(report.status)}${report.demo ? " · demo" : ""}`);
  }
});

$("#filter-select").addEventListener("change", (event) => {
  $("#filter-label").textContent = event.target.value === "all" ? "Todas las zonas" : event.target.value;
  render();
});
$("#category-filter").addEventListener("change", render);
$("#search-input").addEventListener("input", render);
$("#report-form").addEventListener("submit", submitReport);
$("#report-photo").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  $("#file-name").textContent = file ? safe(file.name) : "Opcional";
  $("#form-status").textContent = validatePhoto(file);
});
$("#report-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

loadReports();


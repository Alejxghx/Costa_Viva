const TABLE = "coastal_reports";
const LOCAL_KEY = "costa-viva-local-reports-v1";

export function getSupabaseConfig() {
  const config = window.COSTA_VIVA_SUPABASE || {};
  return /^https:\/\//.test(config.url || "") && (config.publishableKey || "").length > 10
    ? config
    : null;
}

function headers(config, extra = {}) {
  return { apikey: config.publishableKey, ...extra };
}

export async function fetchReports(config) {
  const response = await fetch(`${config.url.replace(/\/$/, "")}/rest/v1/${TABLE}?select=*&order=created_at.desc&limit=100`, {
    headers: headers(config),
  });
  if (!response.ok) throw new Error(`Supabase respondió ${response.status}.`);
  return response.json();
}

export async function createCloudReport(config, report) {
  const response = await fetch(`${config.url.replace(/\/$/, "")}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: headers(config, { "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify({ ...report, source: "citizen" }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail.slice(0, 160) || "No se pudo guardar el reporte.");
  }
  const created = await response.json();
  return Array.isArray(created) ? created[0] : created;
}

export function readLocalReports() {
  try {
    const reports = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(reports) ? reports : [];
  } catch {
    return [];
  }
}

export function saveLocalReport(report) {
  const reports = [report, ...readLocalReports()].slice(0, 50);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(reports));
  return reports;
}

export const communities = ["San Jacinto", "San Alejo", "San Clemente"];

export const demoReports = [
  { id: "demo-01", title: "Agua sobre el paso peatonal", description: "Acumulación junto al acceso del malecón después de la lluvia.", category: "Inundación", community: "San Jacinto", status: "pending", priority: "urgent", created_at: "2026-12-10T09:30:00-05:00", demo: true },
  { id: "demo-02", title: "Retroceso de arena en la playa", description: "El borde de playa está más estrecho en el sector norte.", category: "Oleaje", community: "San Clemente", status: "review", priority: "elevated", created_at: "2026-12-10T08:10:00-05:00", demo: true },
  { id: "demo-03", title: "Residuos junto al acceso costero", description: "Se observan residuos cerca de la entrada a la playa.", category: "Ambiente", community: "San Alejo", status: "resolved", priority: "normal", created_at: "2026-12-09T16:20:00-05:00", demo: true },
  { id: "demo-04", title: "Deterioro en el borde del paseo", description: "Un tramo presenta pérdida de material y requiere señalización.", category: "Infraestructura", community: "San Clemente", status: "pending", priority: "elevated", created_at: "2026-12-08T10:15:00-05:00", demo: true },
];

export const mapPoints = {
  "San Jacinto": [503, 302],
  "San Alejo": [573, 246],
  "San Clemente": [638, 185],
};

export function isResolved(status = "") {
  return ["resolved", "closed", "atendido"].includes(String(status).toLowerCase());
}

export function statusLabel(status = "pending") {
  if (isResolved(status)) return "Atendida";
  if (["review", "in_review", "en_revision"].includes(String(status).toLowerCase())) return "En revisión";
  return "Pendiente";
}

export function relativeTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Reciente";
  const mins = Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  return hours < 48 ? "Ayer" : `Hace ${Math.floor(hours / 24)} días`;
}

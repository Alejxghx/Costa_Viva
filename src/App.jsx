import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  Activity, ArrowRight, ArrowUpRight, Check, ChevronRight,
  CircleAlert, Compass, LifeBuoy, MapPin, MapPinned, Menu, Plus, Radio,
  Search, ShieldCheck, UsersRound, Waves, X,
} from "lucide-react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import { communities, demoReports, isResolved, mapPoints, relativeTime, statusLabel } from "./data.js";
import { createCloudReport, fetchReports, getSupabaseConfig, readLocalReports, saveLocalReport } from "./lib/supabase.js";

const NAV = [
  { to: "/", label: "Radar costero", icon: Compass, end: true },
  { to: "/incidencias", label: "Incidencias", icon: Activity },
  { to: "/puntos-criticos", label: "Puntos críticos", icon: CircleAlert },
  { to: "/comunidades", label: "Comunidades", icon: UsersRound },
];

function Reveal({ children, className = "", delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduce ? 0 : 0.58, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function BrandMark({ small = false }) {
  return <span className={`brand-mark${small ? " brand-mark-small" : ""}`}><Waves size={small ? 19 : 22} strokeWidth={1.8} /></span>;
}

function Sidebar({ reportCount, onReport }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <>
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="Costa Viva, inicio">
          <BrandMark />
          <span className="brand-copy"><strong>costa viva</strong><small>RED COSTERA · MANABÍ</small></span>
        </Link>
        <p className="nav-caption">PLATAFORMA CIUDADANA</p>
        <nav className="side-nav" aria-label="Navegación principal">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {to === "/incidencias" && <span className="nav-count">{String(reportCount).padStart(2, "0")}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-region">
          <span className="region-orbit"><Waves size={17} /></span>
          <div><small>UN MISMO LITORAL</small><strong>3 comunidades<br />conectadas</strong></div>
        </div>
        <button className="nav-link help-link" onClick={() => window.dispatchEvent(new CustomEvent("costa-help"))}>
          <LifeBuoy size={18} strokeWidth={1.8} /><span>Cómo funciona</span>
        </button>
        <button className="sidebar-cta" onClick={onReport}><span><Plus size={17} /></span>Reportar una incidencia</button>
        <div className="sidebar-footer"><span className="cv-avatar">CV</span><span><strong>Red Costa Viva</strong><small>Participación abierta</small></span><span className="online-indicator" /></div>
      </aside>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="mobile-menu-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)}>
            <motion.nav className="mobile-menu" aria-label="Menú móvil" initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -18, opacity: 0 }} transition={{ duration: 0.2 }} onClick={(event) => event.stopPropagation()}>
              <div className="mobile-menu-heading"><span>Explora Costa Viva</span><button onClick={() => setMobileOpen(false)} aria-label="Cerrar menú"><X size={20} /></button></div>
              {NAV.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}><Icon size={18} /><span>{label}</span></NavLink>)}
              <button className="sidebar-cta" onClick={() => { setMobileOpen(false); onReport(); }}><span><Plus size={17} /></span>Reportar una incidencia</button>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
      <button className="mobile-menu-trigger" onClick={() => setMobileOpen(true)} aria-label="Abrir menú"><Menu size={20} /></button>
    </>
  );
}

function MetricCard({ label, value, detail, icon: Icon, tone = "mint", delay = 0 }) {
  return (
    <Reveal delay={delay} className="metric-wrap">
      <article className={`metric-card metric-${tone}`}>
        <div className="metric-card-top"><span>{label}</span><span className="metric-icon"><Icon size={17} strokeWidth={1.8} /></span></div>
        <div className="metric-value">{String(value).padStart(2, "0")}</div>
        <div className="metric-detail"><i />{detail}</div>
      </article>
    </Reveal>
  );
}

function CommunityMap({ reports, onSelect }) {
  const reduce = useReducedMotion();
  const counts = useMemo(() => {
    const seen = {};
    return reports.map((report) => {
      const n = seen[report.community] || 0;
      seen[report.community] = n + 1;
      const [x, y] = mapPoints[report.community] || [570, 250];
      const offsets = [[0, 0], [16, -12], [-13, 12], [18, 14]];
      return { ...report, point: [x + offsets[n % offsets.length][0], y + offsets[n % offsets.length][1]] };
    });
  }, [reports]);
  return (
    <div className="map-stage">
      <div className="map-water-label"><span className="water-dot" />OCÉANO PACÍFICO <b>— 0° 35′ S</b></div>
      <svg className="coast-map" viewBox="0 0 760 390" role="img" aria-label="Mapa esquemático de San Jacinto, San Alejo y San Clemente">
        <defs>
          <pattern id="seaLines" width="68" height="25" patternUnits="userSpaceOnUse"><path d="M0 12c12-5 22-5 34 0s22 5 34 0" fill="none" stroke="#8ebdb1" strokeWidth="1" opacity=".27" /></pattern>
          <pattern id="landDots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1" fill="#baae8e" opacity=".34" /></pattern>
          <linearGradient id="seaWash" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#dff0e9" /><stop offset="1" stopColor="#cde3dc" /></linearGradient>
        </defs>
        <path className="sea-shape" d="M0 0h760v390H0z" fill="url(#seaWash)" />
        <path d="M0 0h760v390H0z" fill="url(#seaLines)" />
        <path className="land" d="M760 0v390H395c21-25 14-39 32-62 15-20 12-46 31-63 17-16 14-37 29-53 20-20 20-47 38-64 14-14 12-39 28-54 15-14 13-31 27-46 16-16 14-31 28-48Z" />
        <path d="M760 0v390H395c21-25 14-39 32-62 15-20 12-46 31-63 17-16 14-37 29-53 20-20 20-47 38-64 14-14 12-39 28-54 15-14 13-31 27-46 16-16 14-31 28-48Z" fill="url(#landDots)" />
        <path className="coast-edge" d="M395 390c21-25 14-39 32-62 15-20 12-46 31-63 17-16 14-37 29-53 20-20 20-47 38-64 14-14 12-39 28-54 15-14 13-31 27-46 16-16 14-31 28-48" />
        <path className="road" d="M456 348c48-16 79-43 116-70 42-30 74-68 117-117M450 325c53-15 73-40 109-65 45-31 83-71 126-108" />
        <path className="river" d="M480 390c2-33-18-48-3-72 10-17 5-28-5-42m102 114c-8-23 3-38 20-51 13-10 11-25 3-36m-211 87c-9-22-3-43 13-58" />
        <text className="map-terrain" x="618" y="340">CHARAPOTÓ</text><text className="map-terrain map-terrain-small" x="682" y="289">MANABÍ</text>
        <g className="map-town" transform="translate(503 302)"><circle r="4" /><text x="15" y="4">SAN JACINTO</text><text className="town-detail" x="15" y="18">zona costera</text></g>
        <g className="map-town" transform="translate(573 246)"><circle r="4" /><text x="15" y="4">SAN ALEJO</text><text className="town-detail" x="15" y="18">zona costera</text></g>
        <g className="map-town" transform="translate(638 185)"><circle r="4" /><text x="15" y="4">SAN CLEMENTE</text><text className="town-detail" x="15" y="18">zona costera</text></g>
        <g className="map-compass" transform="translate(38 44)"><circle r="17" /><path d="M0-9 4 4 0 1-4 4Z" /><text x="-3" y="-23">N</text></g>
        {counts.map((report, index) => {
          const [x, y] = report.point;
          const priority = report.priority === "urgent" ? "urgent" : isResolved(report.status) ? "resolved" : "watch";
          return (
            <motion.g key={report.id} className={`map-marker marker-${priority}`} transform={`translate(${x} ${y})`} role="button" tabIndex="0" aria-label={`${report.title}, ${report.community}`} onClick={() => onSelect(report)} onKeyDown={(event) => event.key === "Enter" && onSelect(report)}
              initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : index * 0.08, type: "spring", stiffness: 280, damping: 20 }}>
              <circle className="marker-pulse" r="14" /><ellipse className="marker-shadow" cy="11" rx="8" ry="3" /><path className="marker-pin" d="M0-14c-7.5 0-11.4 5.7-11.4 11.5C-11.4 4.4 0 16 0 16S11.4 4.4 11.4-2.5C11.4-8.3 7.5-14 0-14Z" /><circle className="marker-center" cy="-3" r="3.1" />
              <rect className="marker-label-bg" x="15" y="-13" width="78" height="18" rx="8" /><text className="marker-label" x="21" y="-1">{report.community.replace("San ", "")} · {index + 1}</text>
            </motion.g>
          );
        })}
      </svg>
      <div className="map-legend"><span><i className="legend-dot urgent" />Prioridad alta</span><span><i className="legend-dot watch" />En seguimiento</span><span><i className="legend-dot resolved" />Atendida</span></div>
      <div className="map-note">MAPA ESQUEMÁTICO · UBICACIONES APROXIMADAS</div>
    </div>
  );
}

function ReportModal({ open, onClose, onSubmit, error, saving, onClearError }) {
  const dialogRef = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector("input")?.focus());
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab" && dialogRef.current) {
        const controls = [...dialogRef.current.querySelectorAll("button, input, select, textarea")].filter((item) => !item.disabled);
        const first = controls[0]; const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", onKey); before?.focus?.(); };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <motion.section ref={dialogRef} className="report-dialog" role="dialog" aria-modal="true" aria-labelledby="report-title" initial={reduce ? false : { opacity: 0, y: 22, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.99 }} transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}>
            <div className="dialog-head"><div><span className="section-kicker">OBSERVACIÓN CIUDADANA</span><h2 id="report-title">Reporta lo que ves</h2><p>Tu aviso ayuda a que la comunidad le dé seguimiento.</p></div><button className="icon-close" onClick={onClose} aria-label="Cerrar"><X size={19} /></button></div>
            <form onSubmit={onSubmit} onChange={() => error && onClearError()}>
              <label className="form-field">¿Qué está pasando?<select name="category" required><option value="Oleaje">Oleaje o aguaje</option><option value="Inundación">Acumulación de agua</option><option value="Infraestructura">Vía o espacio público</option><option value="Ambiente">Basura o contaminación</option><option value="Otro">Otra observación</option></select></label>
              <label className="form-field">Comunidad<select name="community" required>{communities.map((community) => <option key={community}>{community}</option>)}</select></label>
              <label className="form-field">Resumen<input name="title" maxLength="90" placeholder="Ej. Agua junto al acceso del malecón" required minLength="4" /></label>
              <label className="form-field">Detalle<textarea name="description" rows="3" maxLength="500" placeholder="Describe lo que observaste y una referencia cercana…" required minLength="8" /></label>
              <div className="privacy-note"><ShieldCheck size={16} /><span>No incluyas nombres, teléfonos ni datos personales.</span></div>
              {error && <div className="form-error" role="alert"><CircleAlert size={16} /><span>{error}</span></div>}
              <div className="form-foot"><span>Se publicará como reporte comunitario.</span><button className="button-primary" type="submit" disabled={saving}><ArrowUpRight size={17} /> {saving ? "Publicando…" : "Publicar reporte"}</button></div>
            </form>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Dashboard() {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [communityFilter, setCommunityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef();
  const config = useMemo(() => getSupabaseConfig(), []);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.25 });

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      if (config) {
        try {
          const cloud = await fetchReports(config);
          if (!alive) return;
          setReports(cloud);
          setConnected(true);
          setLoading(false);
          return;
        } catch (error) {
          console.warn("Costa Viva: Supabase no respondió; se usa modo de demostración.", error);
        }
      }
      if (alive) {
        setReports([...readLocalReports(), ...demoReports]);
        setConnected(false);
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [config]);

  useEffect(() => {
    const sectionByPath = { "/incidencias": "incidencias", "/puntos-criticos": "puntos-criticos", "/comunidades": "comunidades" };
    const id = sectionByPath[pathname];
    if (!id) { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }), 40);
    return () => window.clearTimeout(timer);
  }, [pathname, reduce]);

  useEffect(() => {
    const handler = () => flash("Costa Viva registra observaciones para seguimiento comunitario. No reemplaza a los servicios de emergencia ni a las alertas oficiales.");
    window.addEventListener("costa-help", handler);
    return () => window.removeEventListener("costa-help", handler);
  }, []);

  function flash(message) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 4200);
  }

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return reports.filter((report) => {
      const sameCommunity = communityFilter === "all" || report.community === communityFilter;
      const sameCategory = categoryFilter === "all" || report.category === categoryFilter;
      const matches = !normalized || `${report.title} ${report.description} ${report.community} ${report.category}`.toLocaleLowerCase("es").includes(normalized);
      return sameCommunity && sameCategory && matches;
    });
  }, [reports, query, communityFilter, categoryFilter]);
  const pending = reports.filter((report) => !isResolved(report.status)).length;
  const resolved = reports.length - pending;

  async function handleReport(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setFormError("");
    setSaving(true);
    const values = new FormData(event.currentTarget);
    const category = String(values.get("category"));
    const report = {
      id: crypto.randomUUID(),
      title: String(values.get("title")).trim(),
      description: String(values.get("description")).trim(),
      category,
      community: String(values.get("community")),
      status: "pending",
      priority: ["Oleaje", "Inundación"].includes(category) ? "elevated" : "normal",
      location_label: "Referencia indicada por la comunidad",
      created_at: new Date().toISOString(),
    };
    if (config && connected) {
      try {
        const created = await createCloudReport(config, report);
        setReports((current) => [created, ...current]);
        setModalOpen(false);
        form.reset();
        flash("Reporte publicado en Supabase y visible para la comunidad.");
      } catch (error) {
        console.error("Costa Viva: no se pudo publicar en Supabase.", error);
        setFormError("No se publicó en Supabase. Revisa la conexión e inténtalo de nuevo.");
      }
    } else {
      saveLocalReport({ ...report, localOnly: true });
      setReports((current) => [report, ...current]);
      setModalOpen(false);
      form.reset();
      flash("Reporte guardado en este dispositivo; conecta Supabase para compartirlo.");
    }
    setSaving(false);
  }

  function chooseCommunity(community) {
    setCommunityFilter(community);
    navigate("/incidencias");
  }

  return (
    <div className="app-shell">
      <motion.div className="page-progress" style={{ scaleX: progress }} />
      <Sidebar reportCount={reports.length} onReport={() => setModalOpen(true)} />
      <main className="main-content" id="inicio">
        <header className="topbar">
          <div className="breadcrumbs"><span>Manabí</span><ChevronRight size={14} /><strong>Radar costero</strong></div>
          <div className="top-actions">
            <div className={`sync-pill${connected ? " sync-connected" : ""}`} aria-live="polite"><span className="sync-dot" />{loading ? "CONECTANDO" : connected ? "SUPABASE CONECTADO" : "MODO DEMO"}</div>
            <button className="top-search" onClick={() => { navigate("/incidencias"); window.setTimeout(() => document.querySelector("#search-reports")?.focus(), 120); }} aria-label="Buscar reportes"><Search size={17} /></button>
            <span className="avatar-small" aria-label="Red Costa Viva">CV</span>
          </div>
        </header>

        <div className="page-wrap">
          <section className="welcome-row">
            <motion.div className="welcome-copy" initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}>
              <div className="eyebrow"><span className="eyebrow-rule" />PROTECCIÓN COSTERA <b>·</b> ECUADOR</div>
              <h1><span>La costa se cuida</span><br /><em>entre todos.</em></h1>
              <p>Un solo lugar para reportar, entender y cuidar nuestro litoral.</p>
            </motion.div>
            <motion.button className="report-main-button" onClick={() => setModalOpen(true)} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.18, duration: 0.5 }} whileHover={reduce ? undefined : { y: -3 }} whileTap={reduce ? undefined : { scale: 0.98 }}><Plus size={18} />Reportar incidencia<ArrowUpRight className="button-arrow" size={17} /></motion.button>
          </section>

          <section className="metric-grid" aria-label="Resumen de incidencias">
            <MetricCard label="REPORTES EN LA RED" value={reports.length} detail={connected ? "Datos sincronizados" : "Incluye datos demo"} icon={Radio} tone="mint" delay={0.03} />
            <MetricCard label="EN SEGUIMIENTO" value={pending} detail="Necesitan atención" icon={CircleAlert} tone="coral" delay={0.08} />
            <MetricCard label="RESUELTAS" value={resolved} detail="Acción comunitaria" icon={Check} tone="sage" delay={0.13} />
            <MetricCard label="COMUNIDADES" value={3} detail="Un litoral compartido" icon={UsersRound} tone="sand" delay={0.18} />
          </section>

          {!connected && <div className="demo-note"><span className="info-mark">i</span>Datos de demostración: las incidencias de ejemplo no son reportes reales.</div>}

          <section className="dashboard-grid" aria-label="Radar de incidencias">
            <Reveal className="map-panel panel">
              <div className="panel-heading map-heading"><div><div className="panel-kicker"><span className="live-pulse" />VISTA TERRITORIAL</div><h2>El litoral, en contexto</h2><p>Explora señales reportadas en las comunidades costeras.</p></div>
                <label className="select-control"><span className="sr-only">Filtrar el mapa por comunidad</span><select value={communityFilter} onChange={(event) => setCommunityFilter(event.target.value)}><option value="all">Todas las zonas</option>{communities.map((community) => <option key={community}>{community}</option>)}</select><ChevronRight size={14} /></label>
              </div>
              <CommunityMap reports={reports.filter((report) => communityFilter === "all" || report.community === communityFilter)} onSelect={(report) => flash(`${report.title} · ${report.community} · ${statusLabel(report.status)}${report.demo ? " · dato de demostración" : ""}`)} />
              <div className="map-footer"><span className="map-footer-icon"><MapPinned size={19} /></span><span><strong>San Jacinto · San Alejo · San Clemente</strong><small>Ubicaciones aproximadas para orientación comunitaria.</small></span><Link to="/incidencias" className="map-link">Ver reportes<ArrowRight size={16} /></Link></div>
            </Reveal>

            <aside className="right-rail">
              <Reveal className="coastal-status panel" delay={0.06}>
                <div className="panel-heading compact-heading"><div><div className="panel-kicker">SEÑALES DEL LITORAL</div><h2>Condiciones costeras</h2></div><span className="source-tag">SIN CONEXIÓN</span></div>
                <div className="conditions-content"><span className="conditions-icon"><Waves size={21} /></span><span><strong>Boletines oficiales</strong><small>Conecta una fuente del INOCAR para mostrar avisos vigentes.</small></span></div>
                <div className="source-footer"><i /> No se muestran alertas en vivo</div>
              </Reveal>
              <Reveal className="attention-panel panel" delay={0.12}>
                <div className="panel-heading compact-heading"><div><div className="panel-kicker">PULSO COMUNITARIO</div><h2>Atención prioritaria</h2></div><span className="attention-icon"><Activity size={16} /></span></div>
                <div className="priority-summary"><strong>{String(pending).padStart(2, "0")}</strong><span>reportes<br /><b>pendientes</b></span><div className="priority-meter"><i style={{ width: `${reports.length ? Math.max(8, (pending / reports.length) * 100) : 0}%` }} /></div></div>
                <div className="priority-list">
                  {reports.filter((report) => !isResolved(report.status)).slice(0, 3).map((report) => <button className="priority-item" key={report.id} onClick={() => { chooseCommunity(report.community); }}><i className={report.priority === "urgent" ? "priority-dot urgent" : "priority-dot"} /><span><strong>{report.title}</strong><small>{report.community} · {report.category}</small></span><ChevronRight size={15} /></button>)}
                  {!pending && <div className="priority-empty"><span><ShieldCheck size={17} /></span><p><strong>Sin reportes pendientes</strong><small>La comunidad mantiene el seguimiento.</small></p></div>}
                </div>
                <Link to="/incidencias" className="panel-action">Abrir mesa de seguimiento<ArrowRight size={16} /></Link>
              </Reveal>
              <Reveal className="community-callout" delay={0.18}>
                <div className="callout-art" aria-hidden="true"><span className="callout-sun" /><i /><i /><i /></div>
                <div className="callout-copy"><span>VECINOS · VISITANTES · COMERCIOS</span><strong>Tu mirada<br />también protege.</strong><button onClick={() => setModalOpen(true)}>Compartir una observación<ArrowUpRight size={15} /></button></div>
              </Reveal>
            </aside>
          </section>

          <section id="incidencias" className="incidents-section page-section">
            <Reveal className="section-heading"><div><div className="panel-kicker">OBSERVACIONES DE LA COMUNIDAD <span className={`section-status${connected ? " is-live" : ""}`}>{connected ? "EN VIVO" : "DEMO"}</span></div><h2>Lo que pasa cerca</h2><p>Filtra los reportes y conoce su estado de seguimiento.</p></div><div className="section-count"><strong>{String(filtered.length).padStart(2, "0")}</strong><span>resultados</span></div></Reveal>
            <div className="section-tools"><label className="search-field"><Search size={17} /><input id="search-reports" type="search" placeholder="Buscar por lugar o incidencia" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="category-filter"><span className="sr-only">Filtrar por categoría</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Todas las categorías</option><option>Oleaje</option><option>Inundación</option><option>Infraestructura</option><option>Ambiente</option><option>Otro</option></select><ChevronRight size={14} /></label></div>
            {loading ? <div className="loading-state"><span className="loading-spinner" />Cargando reportes de la red…</div> : filtered.length ? (
              <div className="incident-list">
                <AnimatePresence initial={false} mode="popLayout">
                  {filtered.map((report, index) => <motion.article layout key={report.id} className="incident-row" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} transition={{ duration: reduce ? 0 : 0.28, delay: reduce ? 0 : Math.min(index * 0.035, 0.18) }}>
                    <span className={`incident-category-dot category-${report.category.toLowerCase().replaceAll(" ", "-")}`} />
                    <div className="incident-copy"><div className="incident-tags"><span>{report.category}</span>{report.demo && <span className="demo-tag">MUESTRA</span>}</div><h3>{report.title}</h3><p><MapPin size={13} />{report.community}{report.location_label ? ` · ${report.location_label}` : ""}</p></div>
                    <span className={`status-badge status-${isResolved(report.status) ? "resolved" : ["review", "in_review", "en_revision"].includes(String(report.status).toLowerCase()) ? "review" : "pending"}`}><i />{statusLabel(report.status)}</span>
                    <time>{report.demo ? relativeTime(report.created_at) : relativeTime(report.created_at)}</time>
                    <button className="incident-arrow" aria-label={`Ver ${report.title}`} onClick={() => flash(`${report.title} · ${report.community} · ${statusLabel(report.status)}${report.demo ? " · dato de demostración" : ""}`)}><ArrowUpRight size={17} /></button>
                  </motion.article>)}
                </AnimatePresence>
              </div>
            ) : (
              <div className="empty-state"><span className="empty-icon"><Compass size={22} /></span><strong>{reports.length ? "No encontramos coincidencias" : "La red empieza con tu primera observación"}</strong><p>{reports.length ? "Prueba otro filtro o busca una comunidad diferente." : "Todavía no hay incidencias guardadas en Supabase. Comparte una señal del litoral."}</p><button className="button-secondary" onClick={() => setModalOpen(true)}><Plus size={16} />Registrar una observación</button></div>
            )}
          </section>

          <section id="puntos-criticos" className="insights-section page-section">
            <Reveal className="section-heading"><div><div className="panel-kicker">LECTURA TERRITORIAL</div><h2>Puntos críticos</h2><p>Una lectura de los reportes, sin sustituir una evaluación técnica.</p></div><span className="approx-tag"><MapPin size={13} />POR COMUNIDAD</span></Reveal>
            <div className="insight-grid">
              {communities.map((community, index) => {
                const items = reports.filter((report) => report.community === community);
                const open = items.filter((report) => !isResolved(report.status)).length;
                const ratio = items.length ? Math.round(open / items.length * 100) : 0;
                return <Reveal key={community} delay={index * 0.06}><button className="insight-card" onClick={() => chooseCommunity(community)}><div className="insight-top"><span className="community-number">0{index + 1}</span><ArrowUpRight size={16} /></div><h3>{community}</h3><p>{items.length} {items.length === 1 ? "reporte" : "reportes"} registrados</p><div className="insight-meter"><i style={{ width: `${ratio}%` }} /></div><div className="insight-foot"><strong>{open} por atender</strong><span>{items.length ? `${ratio}% abiertos` : "Sin datos aún"}</span></div></button></Reveal>;
              })}
            </div>
          </section>

          <section id="comunidades" className="communities-section page-section">
            <Reveal className="section-heading"><div><div className="panel-kicker">UNA RED · TRES VOCES</div><h2>Comunidades del litoral</h2><p>Consulta lo reportado en cada punto de la red Costa Viva.</p></div></Reveal>
            <div className="community-grid">
              {communities.map((community, index) => <button className="community-tile" key={community} onClick={() => chooseCommunity(community)}><span className="community-number">0{index + 1}</span><span className="community-tile-copy"><strong>{community}</strong><small>{["Malecón y entorno costero", "Accesos y espacios públicos", "Playa y actividad local"][index]}</small></span><span className="community-tile-count">{reports.filter((report) => report.community === community).length}<small>reportes</small></span><ArrowUpRight size={16} /></button>)}
            </div>
          </section>

          <footer className="footer-note"><span>© 2026 COSTA VIVA</span><span>Participación ciudadana · San Jacinto · San Alejo · San Clemente</span><span><i />MÓDULO COMUNITARIO</span></footer>
        </div>
        <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
          {NAV.filter((item) => item.to !== "/puntos-criticos").map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link${isActive ? " active" : ""}`}><Icon size={19} />{label === "Radar costero" ? "Radar" : label === "Incidencias" ? "Reportes" : "Red"}</NavLink>)}
          <button className="mobile-report" onClick={() => setModalOpen(true)}><Plus size={19} />Reportar</button>
        </nav>
      </main>
      <ReportModal open={modalOpen} onClose={() => { setModalOpen(false); setFormError(""); }} onSubmit={handleReport} error={formError} saving={saving} onClearError={() => setFormError("")} />
      <AnimatePresence>{toast && <motion.div className="toast" role="status" aria-live="polite" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: reduce ? 0 : 0.18 }}><span><Check size={16} /></span>{toast}</motion.div>}</AnimatePresence>
    </div>
  );
}

export default function App() {
  return <Routes><Route path="/" element={<Dashboard />} /><Route path="/incidencias" element={<Dashboard />} /><Route path="/puntos-criticos" element={<Dashboard />} /><Route path="/comunidades" element={<Dashboard />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}

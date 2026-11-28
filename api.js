/* Browser-side replacement for the original Flask /api/* backend.
   Same endpoints and validation; data is kept in this browser's localStorage,
   so the site needs no server and deploys as a plain static site on Netlify. */
(function () {
  const KEY = "smartroad_incidents_v1", realFetch = window.fetch.bind(window);
  const TYPES = ["Accident", "Fire / Smoke", "Traffic Blockage", "Other"],
        SEVS = ["Low", "Medium", "High", "Critical"],
        STATUSES = ["Pending", "Verified", "Responding", "Resolved", "Rejected"];
  let memory = null; // fallback if localStorage is blocked

  function samples() {
    const now = new Date().toISOString();
    return [
      ["Accident", "NH-16, near Demo Junction", "CAM-014", "High", "Pending", "Simulated possible two-vehicle collision."],
      ["Fire / Smoke", "Industrial Road, Demo Sector 2", "CAM-027", "Critical", "Verified", "Simulated smoke-like visual event."],
      ["Traffic Blockage", "City Bypass, Demo Point 5", "CAM-032", "Medium", "Responding", "Simulated lane obstruction."],
    ].map((x, i) => ({ id: i + 1, incident_type: x[0], location: x[1], camera_id: x[2],
      severity: x[3], status: x[4], description: x[5], created_at: now }));
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { if (memory) return memory; }
    const fresh = samples(); save(fresh); return fresh;
  }
  function save(list) {
    memory = list;
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  const res = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body),
    { status, headers: { "Content-Type": "application/json" } }));

  window.fetch = function (url, opts = {}) {
    const path = String(url);
    if (!path.startsWith("/api/")) return realFetch(url, opts);
    const method = (opts.method || "GET").toUpperCase();
    let body = {};
    try { body = opts.body ? JSON.parse(opts.body) : {}; } catch (e) {}
    const list = load();

    if (path === "/api/health") return res({ status: "ok", service: "SmartRoad Guardian demo" });
    if (path === "/api/incidents" && method === "GET")
      return res([...list].sort((a, b) => b.id - a.id));
    if (path === "/api/stats") {
      const n = s => list.filter(x => x.status === s).length;
      return res({ total: list.length, pending: n("Pending"), verified: n("Verified"), responding: n("Responding") });
    }
    if (path === "/api/incidents" && method === "POST") {
      const fields = ["incident_type", "location", "camera_id", "severity", "description"];
      if (fields.some(k => !String(body[k] ?? "").trim())) return res({ error: "Please complete all fields." }, 400);
      if (!TYPES.includes(body.incident_type) || !SEVS.includes(body.severity))
        return res({ error: "Invalid incident type or severity." }, 400);
      const row = { id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1,
        incident_type: body.incident_type, location: body.location, camera_id: body.camera_id,
        severity: body.severity, status: "Pending", description: body.description,
        created_at: new Date().toISOString() };
      list.push(row); save(list); return res(row, 201);
    }
    const m = path.match(/^\/api\/incidents\/(\d+)$/);
    if (m && method === "PATCH") {
      if (!STATUSES.includes(body.status)) return res({ error: "Invalid status." }, 400);
      const row = list.find(x => x.id === +m[1]);
      if (!row) return res({ error: "Incident not found." }, 404);
      row.status = body.status; save(list); return res(row);
    }
    if (path === "/api/demo/reset" && method === "POST") { save(samples()); return res({ message: "Demo data reset." }); }
    return res({ error: "Not found." }, 404);
  };
})();

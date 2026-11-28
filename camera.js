/* Camera network: public live traffic cameras + simulated accident alerts. */
(function () {
  const $ = id => document.getElementById(id), grid = $("camgrid"), status = $("camstatus");
  const SRC = { d3:"https://cwwp2.dot.ca.gov/data/d3/cctv/cctvStatusD03.json", d4:"https://cwwp2.dot.ca.gov/data/d4/cctv/cctvStatusD04.json",
                d7:"https://cwwp2.dot.ca.gov/data/d7/cctv/cctvStatusD07.json", d11:"https://cwwp2.dot.ca.gov/data/d11/cctv/cctvStatusD11.json" };
  const MAX = 6, hlsList = [], timers = [];
  let cams = [], n = 0, lastCam = null;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

  function viewEl(cam) { // returns a fresh media element for a camera
    const u = cam.url;
    if (cam.type === "youtube") { const f = document.createElement("iframe"); f.allow = "autoplay; encrypted-media"; f.allowFullscreen = true; f.src = u; return f; }
    if (cam.type === "video") { // mp4/webm file or URL: always plays, loops
      const v = document.createElement("video"); v.muted = true; v.autoplay = true; v.loop = true; v.playsInline = true; v.controls = true;
      if (!cam.local) v.crossOrigin = "anonymous"; v.src = u; v.addEventListener("loadeddata", () => v.play().catch(() => {})); return v;
    }
    if (cam.type === "hls") {
      const v = document.createElement("video"); v.muted = true; v.autoplay = true; v.playsInline = true; v.controls = false;
      let ok = false; v.addEventListener("playing", () => ok = true);
      setTimeout(() => { if (!ok) fallback(v, cam); }, 15000);
      if (window.Hls && Hls.isSupported()) { const h = new Hls(); h.loadSource(u); h.attachMedia(v); h.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {})); h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fallback(v, cam); }); hlsList.push(h); }
      else if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = u; v.play().catch(() => {}); } else fallback(v, cam);
      return v;
    }
    if (cam.type === "snap") { // proxied snapshot, refreshed every 8s
      const i = document.createElement("img"); i.alt = cam.name; const P = "/.netlify/functions/snap?u=" + encodeURIComponent(u);
      i.src = P + "&t=" + Date.now(); i.onerror = () => { i.alt = "Camera offline"; };
      timers.push(setInterval(() => { i.src = P + "&t=" + Date.now(); }, 8000)); return i;
    }
    const i = document.createElement("img"); i.alt = cam.name; i.src = u;
    if (cam.type === "image") { const t = setInterval(() => { i.src = u + (u.includes("?") ? "&" : "?") + "t=" + Date.now(); }, 6000); timers.push(t); }
    return i;
  }
  function fallback(v, cam) { if (v.parentNode && !v.dataset.fb) { v.dataset.fb = 1; if (cam.still) v.replaceWith(viewEl({ type: "image", url: cam.still, name: cam.name })); else { const m = document.createElement("div"); m.className = "nofeed"; m.textContent = "Stream unavailable"; v.replaceWith(m); } } }

  function render() {
    hlsList.splice(0).forEach(h => h.destroy()); timers.splice(0).forEach(clearInterval); grid.innerHTML = "";
    cams.forEach(cam => {
      const d = document.createElement("div"); d.className = "cam"; d.id = "cam-" + cam.id;
      d.innerHTML = '<div class="camview"><span class="live">● LIVE</span></div><div class="camfoot"><div><b>' + esc(cam.name) + "</b><span>" + esc(cam.id_label) + " · " + esc(cam.source) + '</span></div><button>Test alert</button></div>';
      d.querySelector(".camview").prepend(viewEl(cam));
      d.querySelector("button").onclick = () => accident(cam);
      grid.appendChild(d);
    });
  }

  async function loadPublic() {
    status.textContent = "Loading public cameras…";
    try {
      let r = await realFetch("/.netlify/functions/cameras?d=" + $("camsrc").value).catch(() => null); if (!r || !r.ok) r = await realFetch(SRC[$("camsrc").value]); if (!r.ok) throw 0;
      const data = (await r.json()).data || [], out = [];
      for (const e of data) {
        const c = e.cctv || e; if (c.inService !== "true" && c.inService !== true) continue;
        const st = c.imageData && c.imageData.streaming && c.imageData.streaming.streamingVideoURL,
              still = c.imageData && c.imageData.static && c.imageData.static.currentImageURL, loc = c.location || {};
        if (!st && !still) continue;
        out.push({ type: still ? "snap" : "hls", url: still || st, still, name: (loc.locationName || loc.nearbyPlace || "Public camera").slice(0, 60), source: "Caltrans (public)" });
      }
      const pick = out.sort(() => Math.random() - .5).slice(0, MAX);
      if (!pick.length) throw 0;
      cams = pick.map(x => ({ ...x, id: ++n, id_label: "CAM-" + String(100 + n) })); render();
      status.textContent = cams.length + " public cameras (snapshots refresh every 8s). AI monitoring watches them and raises an alert only if it sees a possible accident.";
    } catch (e) {
      status.innerHTML = "Could not load the public camera list. Use <b>📁 Add video file</b> or <b>＋ Add stream URL</b> (.m3u8, .mp4, YouTube link or snapshot image).";
    }
  }
  const realFetchRef = window.fetch; function realFetch(u) { return realFetchRef(u); }

  function addUrl() {
    let u = prompt("Paste a public camera URL (.m3u8 stream, YouTube live link, or JPG snapshot):"); if (!u) return; u = u.trim();
    const name = prompt("Camera / street name:", "Public camera") || "Public camera";
    let type = "image"; const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) { type = "youtube"; u = "https://www.youtube.com/embed/" + yt[1] + "?autoplay=1&mute=1"; } else if (/\.m3u8(\?|$)/i.test(u)) type = "hls"; else if (/\.(mp4|webm|mov)(\?|$)/i.test(u)) type = "video";
    cams.push({ id: ++n, id_label: "CAM-" + String(100 + n), type, url: u, name, source: "Custom feed" }); render();
  }

  async function accident(cam, ai) {
    lastCam = cam;
    const loc = cam.name, desc = ai ? "AI (Gemini) detected: " + ai.summary + " [confidence " + Math.round(ai.confidence * 100) + "%]" : "Simulated possible accident detected on live feed (" + cam.name + ").";
    let ok = true;
    try { const r = await fetch("/api/incidents", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ incident_type: "Accident", location: loc, camera_id: cam.id_label, severity: ai ? ai.severity : "High", description: desc }) }); ok = r.ok; } catch (e) { ok = false; }
    document.querySelectorAll(".cam.alert").forEach(x => x.classList.remove("alert"));
    const t = $("cam-" + cam.id); if (t) t.classList.add("alert");
    $("alerttitle").textContent = "Possible accident · " + cam.name;
    $("alertmeta").textContent = (ai ? "AI: " + ai.summary + " · " : "") + cam.id_label + " · " + new Date().toLocaleTimeString() + (ok ? " · Added to Incident centre as PENDING" : "");
    const shot = $("alertshot"); shot.innerHTML = ""; shot.appendChild(viewEl(cam));
    $("alertpop").classList.add("open");
    try { new (window.AudioContext || window.webkitAudioContext)().resume().then(() => beep()); } catch (e) {}
    if (window.refresh) refresh();
  }
  function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); setTimeout(() => o.stop(), 350); } catch (e) {} }
  function closePop() { $("alertpop").classList.remove("open"); $("alertshot").innerHTML = ""; }

  $("alertclose").onclick = closePop;
  $("alertgo").onclick = () => { closePop(); const s = $("incidents"); s.scrollIntoView({ behavior: "smooth" }); s.style.outline = "2px solid #ff5d6c"; setTimeout(() => s.style.outline = "", 3000); };
  $("camfile").onchange = e => { [...e.target.files].forEach(f => { cams.push({ id: ++n, id_label: "CAM-" + String(100 + n), type: "video", local: true, url: URL.createObjectURL(f), name: f.name.replace(/\.[^.]+$/, ""), source: "Video file" }); }); e.target.value = ""; render(); };
  $("camload").onclick = loadPublic; $("camadd").onclick = addUrl;
  
  // ---- Gemini AI detection (via /.netlify/functions/detect) ----
  const DETECT = "/.netlify/functions/detect", cool = {}, aiStatus = $("aistatus");
  function frameOf(cam) { // returns Promise<payload>
    const card = $("cam-" + cam.id), v = card && card.querySelector("video"), img = card && card.querySelector("img");
    if (v && v.videoWidth) { const c = document.createElement("canvas"); c.width = Math.min(v.videoWidth, 960); c.height = Math.round(c.width * v.videoHeight / v.videoWidth);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); return Promise.resolve({ imageBase64: c.toDataURL("image/jpeg", .8).split(",")[1], mimeType: "image/jpeg" }); }
    if (cam.type === "snap" && img && img.naturalWidth) { const c = document.createElement("canvas"); c.width = Math.min(img.naturalWidth, 960); c.height = Math.round(c.width * img.naturalHeight / img.naturalWidth);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return Promise.resolve({ imageBase64: c.toDataURL("image/jpeg", .8).split(",")[1], mimeType: "image/jpeg" }); }
    if (cam.type === "snap") return Promise.reject(new Error("camera image not loaded yet"));
    if (cam.type === "hls" && cam.still) return Promise.resolve({ imageUrl: cam.still });
    if (cam.type === "image") return Promise.resolve({ imageUrl: cam.url });
    if (cam.type === "video") return Promise.reject(new Error("video not ready"));
    return Promise.reject(new Error("YouTube/embedded feeds cannot be analysed; use an .m3u8 or snapshot URL"));
  }
  async function scan(cam, manual) {
    try {
      aiStatus.textContent = "AI scanning " + cam.name + "…";
      const r = await realFetchRef(DETECT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(await frameOf(cam)) });
      const res = await r.json(); if (!r.ok) throw new Error(res.error || "AI request failed");
      aiStatus.textContent = "AI " + new Date().toLocaleTimeString() + " · " + cam.name + ": " + (res.accident ? "ACCIDENT" : "normal") + " (" + Math.round(res.confidence * 100) + "%) — " + res.summary;
      if (res.accident && res.confidence >= 0.6 && (manual || !cool[cam.id] || Date.now() - cool[cam.id] > 120000)) { cool[cam.id] = Date.now(); accident(cam, res); }
    } catch (e) { aiStatus.textContent = "AI error: " + e.message; }
  }
  let aiTimer, aiIdx = 0;
  $("aiscan").onchange = e => { clearInterval(aiTimer); if (e.target.checked) { const tick = () => { if (cams.length && !$("alertpop").classList.contains("open")) scan(cams[aiIdx++ % cams.length]); }; setTimeout(tick, 6000); aiTimer = setInterval(tick, 12000); } else aiStatus.textContent = "AI monitoring off."; };
  $("aiscannow").onclick = () => cams.forEach(c => scan(c, true));
  $("aiscan").checked = true; $("aiscan").onchange({ target: $("aiscan") });
  loadPublic();
})();

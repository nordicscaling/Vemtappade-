(() => {
  "use strict";

  // ---- Inställningar ----
  const SAKER = ["Vante", "Mössa", "Halsduk", "Nycklar", "Gosedjur", "Mobil", "Plånbok", "Glasögon", "Cykel", "Leksak", "Väska", "Annat"];
  const DAGAR = 21;                       // inlägg försvinner efter så här många dagar
  const KOMMUN = [[55.33, 12.76], [55.57, 13.25]];   // ungefärlig ruta runt Vellinge kommun
  const NASET = [[55.375, 12.80], [55.43, 12.99]];
  const ORTER = [["Falsterbo", 55.3983, 12.8297], ["Skanör", 55.4147, 12.8498], ["Ljunghusen", 55.3917, 12.9217],
                 ["Höllviken", 55.4097, 12.9536], ["Vellinge", 55.4714, 13.0186], ["Västra Ingelstad", 55.4797, 13.1078]];

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cfg = window.HITTAT_CONFIG || {};
  const demo = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase;
  const sb = demo ? null : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

  let items = [], sel = null, adding = false, draft = null, file = null;
  const markers = new Map();

  $("sak").innerHTML = SAKER.map(s => `<option>${s}</option>`).join("");
  $("fsak").innerHTML = `<option value="">Alla saker</option>` + SAKER.map(s => `<option>${s}</option>`).join("");

  // ---- Karta ----
  const map = L.map("map", { maxBounds: L.latLngBounds(KOMMUN).pad(0.3), minZoom: 10 }).fitBounds(NASET);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsgivare'
  }).addTo(map);

  const pinIcon = cls => L.divIcon({
    className: "pin " + cls, iconSize: [30, 40], iconAnchor: [15, 40], popupAnchor: [0, -38],
    html: '<svg viewBox="-13 -38 26 40"><path d="M0 0C-3-9-11-13-11-21A11 11 0 1 1 11-21C11-13 3-9 0 0Z"/><circle cx="0" cy="-21" r="4" fill="#fff"/></svg>'
  });
  let draftMarker = null;

  // ---- Hjälpfunktioner ----
  function near(lat, lon) {
    let best = null, bd = Infinity;
    const k = Math.cos(55.45 * Math.PI / 180);
    for (const [n, la, lo] of ORTER) { const d = (la - lat) ** 2 + ((lo - lon) * k) ** 2; if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function ago(iso) {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 60) return m <= 1 ? "nyss" : `för ${m} min sedan`;
    const h = Math.round(m / 60); if (h < 24) return `för ${h} tim sedan`;
    const d = Math.round(h / 24); return d === 1 ? "i går" : `för ${d} dagar sedan`;
  }
  const inKommun = (lat, lon) => lat > KOMMUN[0][0] && lat < KOMMUN[1][0] && lon > KOMMUN[0][1] && lon < KOMMUN[1][1];
  function imgUrl(it) {
    if (it.blob) return it.blob;
    if (!it.bild) return "";
    if (demo) return it.bild;
    return sb.storage.from("bilder").getPublicUrl(it.bild).data.publicUrl;
  }
  function visible() {
    const f = $("fsak").value, lim = Date.now() - DAGAR * 864e5;
    return items.filter(i => i.status !== "hamtad" && new Date(i.skapad).getTime() > lim && (!f || i.sak === f))
      .sort((a, b) => new Date(b.skapad) - new Date(a.skapad));
  }
  function note(t) { const m = $("mode"); m.textContent = t; m.style.display = t ? "block" : "none"; }

  // ---- Rita ----
  function popHtml(i) {
    const u = imgUrl(i);
    return `<div class="pop">${u ? `<img src="${esc(u)}" alt="${esc(i.sak)}">` : ""}<div><b>${esc(i.sak)}</b><small>${esc(i.ort)} · ${ago(i.skapad)}</small>${i.text ? `<p>${esc(i.text)}</p>` : ""}<button class="btn" type="button" data-got="${esc(i.id)}">Jag har hämtat den</button></div></div>`;
  }
  function draw() {
    const v = visible(), ids = new Set(v.map(i => i.id));
    for (const [id, m] of markers) if (!ids.has(id)) { m.remove(); markers.delete(id); }
    for (const i of v) {
      let m = markers.get(i.id);
      if (!m) {
        m = L.marker([i.lat, i.lon], { icon: pinIcon("") }).addTo(map);
        m.on("click", () => select(i.id, false));
        markers.set(i.id, m);
      }
      m.setIcon(pinIcon(i.id === sel ? "sel" : ""));
    }
    $("list").innerHTML = v.length ? v.map(i => {
      const u = imgUrl(i);
      return `<button type="button" class="item${i.id === sel ? " sel" : ""}" data-id="${esc(i.id)}">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<span class="ph">Ingen bild</span>`}<span><b>${esc(i.sak)}</b><small>${esc(i.ort)} · ${ago(i.skapad)}</small>${i.text ? `<p>${esc(i.text)}</p>` : ""}</span></button>`;
    }).join("") : `<div class="empty">Inga fynd ${$("fsak").value ? "av den sorten " : ""}just nu.<br>Har du hittat något? Tryck på <b>Lägg upp ett fynd</b>.</div>`;
  }
  function select(id, fly) {
    sel = id; draw();
    const i = items.find(x => x.id === id), m = markers.get(id);
    if (!i || !m) return;
    if (fly) map.setView([i.lat, i.lon], Math.max(map.getZoom(), 16));
    m.unbindPopup().bindPopup(popHtml(i), { maxWidth: 250, minWidth: 250 }).openPopup();
  }

  // ---- Data ----
  async function load() {
    if (demo) {
      try { items = JSON.parse(localStorage.getItem("hittat-demo") || "[]"); } catch (e) { items = []; }
      note("Demoläge: ingen databas är kopplad ännu, så det du lägger upp sparas bara i den här webbläsaren. Se LASMIG.md.");
      draw(); return;
    }
    const since = new Date(Date.now() - DAGAR * 864e5).toISOString();
    const { data, error } = await sb.from("fynd").select("*").eq("status", "kvar").gte("skapad", since).order("skapad", { ascending: false }).limit(500);
    if (error) { note("Kunde inte hämta fynden just nu. Försök ladda om sidan."); return; }
    note("");
    items = data; draw();
    if (sel && !markers.has(sel)) { sel = null; map.closePopup(); }
  }
  function saveDemo() { try { localStorage.setItem("hittat-demo", JSON.stringify(items.filter(i => !i.blob))); } catch (e) {} }

  async function hamtad(id) {
    const i = items.find(x => x.id === id); if (!i) return;
    i.status = "hamtad"; sel = null; map.closePopup(); draw();
    if (demo) { saveDemo(); return; }
    const { error } = await sb.from("fynd").update({ status: "hamtad", hamtad_tid: new Date().toISOString() }).eq("id", id);
    if (error) { i.status = "kvar"; draw(); note("Kunde inte spara att den är hämtad. Försök igen."); }
  }

  // Skala ner bilden och rita om den på en canvas. Det tar också bort EXIF-data, som GPS-position i bildfilen.
  function shrink(f) {
    return new Promise((res, rej) => {
      const im = new Image(), url = URL.createObjectURL(f);
      im.onload = () => {
        const max = 1400, k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? res(b) : rej(new Error("Kunde inte läsa bilden")), "image/jpeg", 0.82);
      };
      im.onerror = () => rej(new Error("Kunde inte läsa bilden"));
      im.src = url;
    });
  }
  const toDataUrl = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });

  // ---- Lägga upp ----
  function setDraft(lat, lon, how) {
    if (!inKommun(lat, lon)) { $("fpl").textContent = "Den platsen ligger utanför Vellinge kommun. Tryck på kartan där du hittade saken."; return; }
    draft = [lat, lon];
    if (!draftMarker) {
      draftMarker = L.marker(draft, { icon: pinIcon("draft"), draggable: true }).addTo(map);
      draftMarker.on("dragend", () => { const p = draftMarker.getLatLng(); setDraft(p.lat, p.lng, "flyttad"); });
    } else draftMarker.setLatLng(draft);
    $("fpl").textContent = (how === "gps" ? "Nålen är satt där du står, nära " : "Nålen är satt nära ") + near(lat, lon) + ". Dra i den eller tryck på kartan för att flytta den.";
    $("banner").style.display = "none";
  }
  function locate() {
    if (!navigator.geolocation) { $("fpl").textContent = "Din telefon kan inte ge position. Tryck på kartan där du hittade saken."; return; }
    $("fpl").textContent = "Letar efter din position…";
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: la, longitude: lo } = p.coords;
      if (inKommun(la, lo)) { setDraft(la, lo, "gps"); map.setView([la, lo], 17); }
      else $("fpl").textContent = "Du verkar inte vara i Vellinge kommun just nu. Tryck på kartan där du hittade saken.";
    }, () => { $("fpl").textContent = "Fick ingen position. Tryck på kartan där du hittade saken."; },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }
  function startAdd() {
    adding = true; sel = null; map.closePopup(); draw();
    $("map").classList.add("adding"); $("banner").style.display = "block";
    $("f").style.display = "block"; $("fmsg").textContent = "";
    locate();
    $("f").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function stopAdd() {
    adding = false; draft = null; file = null;
    if (draftMarker) { draftMarker.remove(); draftMarker = null; }
    $("map").classList.remove("adding"); $("banner").style.display = "none";
    $("f").style.display = "none"; $("f").reset(); $("prev").style.display = "none";
  }

  $("f").addEventListener("submit", async e => {
    e.preventDefault();
    if (!draft) { $("fmsg").textContent = "Sätt ut en nål på kartan först."; return; }
    $("pub").disabled = true; $("fmsg").textContent = "Lägger upp…";
    const it = {
      sak: $("sak").value, text: $("txt").value.trim().slice(0, 120),
      lat: +draft[0].toFixed(5), lon: +draft[1].toFixed(5), ort: near(draft[0], draft[1]),
      status: "kvar", bild: null
    };
    try {
      const blob = file ? await shrink(file) : null;
      if (demo) {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        if (blob) it.bild = await toDataUrl(blob);
        items.push({ id, skapad: new Date().toISOString(), ...it }); saveDemo();
        stopAdd(); draw(); select(id, true);
      } else {
        if (blob) {
          const name = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`;
          const up = await sb.storage.from("bilder").upload(name, blob, { contentType: "image/jpeg" });
          if (up.error) throw up.error;
          it.bild = name;
        }
        const { data, error } = await sb.from("fynd").insert(it).select().single();
        if (error) throw error;
        items.push(data); stopAdd(); draw(); select(data.id, true);
      }
    } catch (err) {
      $("fmsg").textContent = "Det gick inte att lägga upp: " + (err && err.message ? err.message : "okänt fel");
    } finally { $("pub").disabled = false; }
  });

  // ---- Händelser ----
  $("add").onclick = startAdd;
  $("cancel").onclick = stopAdd;
  $("gps").onclick = locate;
  $("fsak").onchange = () => { sel = null; map.closePopup(); draw(); };
  $("pic").onchange = () => {
    file = $("pic").files[0] || null;
    const p = $("prev");
    if (file) { p.src = URL.createObjectURL(file); p.style.display = "block"; } else p.style.display = "none";
  };
  map.on("click", e => { if (adding) setDraft(e.latlng.lat, e.latlng.lng, "tryck"); });
  $("list").addEventListener("click", e => {
    const b = e.target.closest(".item"); if (!b) return;
    select(b.dataset.id, true);
    $("map").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  document.addEventListener("click", e => { const b = e.target.closest("[data-got]"); if (b) hamtad(b.dataset.got); });

  load();
  setInterval(() => { if (!adding) load(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !adding) load(); });
})();

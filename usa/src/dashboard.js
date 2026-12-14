// Digital Valley dashboard (demonstration): property owners, leasing agencies and merchants.
// No server yet: records live in this browser's storage. Roles are simulated to show what each one controls.
import { buildStreet } from "./street/nyc-fifth.js";
import { DEMO_PROPERTIES, TEMPLATES, db, rentFigures, usd, sqft } from "./street/properties.js";
import { CATEGORIES, MERCHANTS, productsFor, loadClaims, saveClaims, money } from "./street/catalog.js";
import { STORES, storeFor, analytics, sampleEvents } from "./street/atelier-data.js";
import { applications, submit as applySubmit, setStatus as applyStatus, withdraw as applyWithdraw, mine as myApps, available as availSpaces, spaces as allSpaces, STATUSES, SPACE_TYPES, ACTIVE } from "./street/spire-leasing.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const street = buildStreet();
const unitById = id => street.units.find(u => u.id === id);
const QP = new URLSearchParams(location.search);
if (QP.get("role")) localStorage.setItem("dv-cre-role", QP.get("role"));
let role = localStorage.getItem("dv-cre-role") || "owner";

const TABS = {
  tenant: [["reserve", "Reserve a space · The Fifth Spire"], ["myapps", "My applications"]],
  owner: [["spireapps", "Fifth Spire applications"], ["properties", "My properties"], ["add", "Add a property"], ["enquiries", "Enquiries"], ["viewings", "Viewing requests"], ["tenants", "Prospective tenants"], ["performance", "Listing performance"], ["plans", "Plans"]],
  agency: [["spireapps", "Fifth Spire applications"], ["profile", "Agency profile"], ["properties", "Portfolio"], ["add", "Add a property"], ["enquiries", "Leads"], ["viewings", "Viewing requests"], ["tenants", "Prospective tenants"], ["performance", "Listing performance"], ["plans", "Plans"]],
  merchant: [["showroom", "Showroom sales"], ["store", "My store"], ["products", "Products and checkout"], ["plans", "Plans"]],
  admin: [["spireapps", "Fifth Spire applications"], ["properties", "All properties"], ["enquiries", "All enquiries"], ["showroom", "Showroom sales"], ["performance", "Engagement"], ["data", "Demo data"]],
};
if (!TABS[role]) role = "owner";
let tab = TABS[role].some(([k]) => k === QP.get("tab")) ? QP.get("tab") : TABS[role][0][0];
$("#role").value = role;
$("#role").onchange = e => { role = e.target.value; localStorage.setItem("dv-cre-role", role); tab = TABS[role][0][0]; render(); };

function allProperties() {
  const demo = DEMO_PROPERTIES.map(d => { const u = street.units.find(x => x.property?.id === d.id); return { ...u.property, demo: true, unit: u }; });
  const custom = db.custom().map(c => ({ ...c, unit: unitById(c.unitRef) })).filter(c => c.unit);
  return [...demo, ...custom];
}
const fmtArea = m2 => `${Number(m2).toLocaleString("en-US")} m² (${sqft(m2).toLocaleString("en-US")} sq ft)`;
const tourLink = p => `street.html#unit-${encodeURIComponent(p.unit.id)}`;

function render() {
  $("#tabs").innerHTML = TABS[role].map(([k, v]) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${v}</button>`).join("");
  $("#tabs").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  const m = $("#main");
  m.innerHTML = (VIEWS[tab] || VIEWS.properties)();
  (WIRE[tab] || (() => {}))(m);
}

const appRow = (a, mgmt) => `<tr><td>${esc(a.id)}<br><small>${new Date(a.at).toLocaleString()}</small></td><td>${esc(SPACE_TYPES[a.type] || a.type)}<br><b>${esc(a.unit || "Any available")}</b></td><td>${esc(a.name)}<br><small>${esc(a.company || "")}</small><br><a href="mailto:${esc(a.email)}">${esc(a.email)}</a>${a.phone ? "<br>" + esc(a.phone) : ""}</td><td><small>${esc(a.country || "")} · ${esc(a.activity || "")} · team ${esc(a.team || "—")} · from ${esc(a.start || "—")} · ${esc(a.term || "—")} months</small>${a.message ? `<br><small>“${esc(a.message)}”</small>` : ""}</td>
  <td>${mgmt ? `<select data-st="${esc(a.id)}">${STATUSES.map(s => `<option ${s === a.status ? "selected" : ""}>${s}</option>`).join("")}</select><br><input data-note="${esc(a.id)}" placeholder="Reply to applicant" value="${esc(a.reply || "")}"><button class="btn" data-save="${esc(a.id)}">Save</button>` : `<b>${esc(a.status)}</b>${a.reply ? `<br><small>Management: ${esc(a.reply)}</small>` : ""}${ACTIVE(a.status) ? `<br><button class="btn" data-wd="${esc(a.id)}">Withdraw</button>` : ""}`}</td></tr>`;
const appTable = (list, mgmt) => list.length ? `<div class="scroll"><table><thead><tr><th>Application</th><th>Space</th><th>Applicant</th><th>Details</th><th>Status</th></tr></thead><tbody>${list.slice().reverse().map(a => appRow(a, mgmt)).join("")}</tbody></table></div>` : `<p class="empty">No applications yet.</p>`;
const VIEWS = {
  reserve() {
    const type = localStorage.getItem("dv-fs-type") || "office", av = availSpaces(type), total = allSpaces().filter(s => s.type === type).length;
    return `<h2>Reserve a space in The Fifth Spire</h2><p class="lead">350 Fifth Avenue · 1,000 private offices of 600 sq ft at $60 a month, 18 mega-office suites and 10 double-height showrooms. Rent for every space is $60 a month per 600 sq ft ($0.10 per sq ft per month). Choose a space, send your application, and building management will review it and reply here and by email.</p>
    <div class="row">${Object.entries(SPACE_TYPES).map(([k, v]) => `<button class="btn ${k === type ? "pri" : ""}" data-ty="${k}">${v}</button>`).join("")}</div>
    <p><b>${av.length}</b> of ${total} available. <a href="street.html#tower-spire-${type === "office" ? 20 : type === "mega" ? 51 : 2}">Tour it in 3D</a></p>
    <form id="apf" class="form"><input type="hidden" name="type" value="${type}">
      <label>Space<select name="unit"><option value="any">Any available ${type === "office" ? "office" : "space"} (management assigns)</option>${av.slice(0, 400).map(s => `<option value="${esc(s.id)}">${esc(s.id)} · floor ${s.floor} · ${s.sqft.toLocaleString("en-US")} sq ft${type !== "office" ? " · " + esc(s.name) : ""}</option>`).join("")}</select></label>
      <label>Full name<input name="name" required></label><label>Company<input name="company" required></label><label>Email<input name="email" type="email" required></label><label>Phone<input name="phone"></label>
      <label>Country<input name="country" placeholder="e.g. United Arab Emirates"></label><label>Business activity<input name="activity" placeholder="e.g. digital agency, trading, fintech"></label>
      <label>Team size<input name="team" type="number" min="1" value="3"></label><label>Preferred start<input name="start" type="date"></label>
      <label>Term<select name="term"><option>12</option><option>24</option><option>36</option><option>60</option></select> months</label>
      <label>Message<textarea name="message" placeholder="Anything management should know"></textarea></label>
      <label class="chk"><input type="checkbox" required> I understand this is a demonstration application: nothing is charged and no lease is created.</label>
      <button class="btn pri">Submit application</button></form><div id="apok"></div>`;
  },
  myapps() {
    const email = localStorage.getItem("dv-fs-email") || "";
    return `<h2>My applications</h2><p class="lead">Track your reservation. Management replies appear here.</p><div class="row"><label>Your email<input id="myem" type="email" value="${esc(email)}"></label><button class="btn" id="myok">Show</button></div>${email ? appTable(myApps(email), false) : `<p class="empty">Enter the email you applied with.</p>`}`;
  },
  spireapps() {
    const all = applications(), by = s => all.filter(a => a.status === s).length, taken = all.filter(a => ACTIVE(a.status) && a.type === "office").length;
    return `<h2>The Fifth Spire · applications</h2><p class="lead">Applications submitted from the 3D building and the tenant dashboard. Change the status and write a reply; the applicant sees it under "My applications". Email notifications start once a mail service is connected.</p>
    <div class="grid">${[["Applications", all.length], ["New", by("Submitted")], ["Under review", by("Under review")], ["Viewings", by("Viewing booked")], ["Offers sent", by("Approved · offer sent")], ["Offices reserved", `${taken} / 1,000`]].map(([k, v]) => `<div class="card"><small>${k}</small><b>${v}</b></div>`).join("")}</div>
    ${appTable(all, true)}`;
  },
  properties() {
    const ps = allProperties(), st = db.stats();
    return `<h2>${role === "admin" ? "All properties" : role === "agency" ? "Portfolio" : "My properties"}</h2><p class="lead">Each listing becomes an interactive 3D property on Fifth Avenue: visitors walk in, see it vacant, preview a future business and send enquiries to you.</p>
    <div class="grid">${ps.map(p => { const s = st[p.id] || {}, rf = p.rent?.perSqFtYear ? rentFigures(p) : null; return `<article class="card"><h3>${esc(p.id)} · ${esc(p.building)} ${p.demo ? '<span class="tag">Demonstration</span>' : `<span class="tag ${p.verified ? "ok" : "grey"}">${p.verified ? "Owner-verified" : "Unverified"}</span>`}</h3>
      <dl><dt>Address</dt><dd>${esc(p.address)}</dd><dt>Unit</dt><dd>${esc(p.unitNo)}</dd><dt>Area</dt><dd>${fmtArea(p.areaM2)}</dd><dt>Frontage</dt><dd>${esc(p.frontageM)} m</dd><dt>Ceiling</dt><dd>${esc(p.ceilingM)} m</dd>
      <dt>Rent</dt><dd>${rf ? `${usd(rf.monthly)}/month (${"$" + (p.rent.perSqFtYear/12).toFixed(2)}/sq ft/month) ${p.rent.illustrative ? '<span class="tag">Illustrative</span>' : ""}` : "Not published"}</dd><dt>Status</dt><dd>${esc(p.demo ? "Demonstration, not a real listing" : p.availability || "Not set")}</dd>
      <dt>Owner</dt><dd>${esc(p.owner)}</dd><dt>Agency</dt><dd>${esc(p.agency)}</dd><dt>Engagement</dt><dd>${s.views || 0} views · ${s.tours || 0} tours · ${s.concepts || 0} concepts · ${s.enquiries || 0} enquiries</dd></dl>
      ${p.photos?.length ? `<div class="thumbs">${p.photos.map(src => `<img alt="Property photo" src="${esc(src)}">`).join("")}</div>` : ""}${p.plan ? `<p><img alt="Floor plan" src="${esc(p.plan)}" style="max-width:100%;border-radius:8px"></p>` : ""}
      <div class="row"><a class="btn pri" href="${tourLink(p)}">Open the 3D tour</a>${!p.demo && role !== "admin" ? `<button class="btn" data-del="${esc(p.id)}">Remove</button>` : ""}</div></article>`; }).join("")}</div>`;
  },
  add() {
    const free = street.units.filter(u => u.kind === "storefront");
    return `<h2>Add a property</h2><p class="lead">Fill in what you can verify. Anything you leave marked unverified is labelled that way to visitors. The property appears on Fifth Avenue in the 3D model at the storefront you choose, using the model's frontage and depth until you upload a measured plan.</p>
    <form class="f card" id="addf">
      <label>Storefront in the 3D model<select name="unitRef" required>${free.map(u => `<option value="${u.id}">${u.id} · ${esc(u.where)} · ${u.frontageM} m</option>`).join("")}</select></label>
      <label>Property ID<input name="id" required placeholder="e.g. ACME-5A-201"></label>
      <label>Building name<input name="building" required></label><label>Unit number<input name="unitNo" required></label>
      <label>Street address<input name="addressLine" required placeholder="As on the lease"></label>
      <label>Property owner<input name="owner" required></label><label>Real estate agency<input name="agency"></label>
      <label>Available floor area (m²)<input name="areaM2" type="number" min="1" required></label><label>Ceiling height (m)<input name="ceilingM" type="number" step=".1" min="2" required></label>
      <label>Number of floors<select name="floors"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label>
      <label>Property condition<input name="condition" placeholder="Shell and core, fitted, …"></label>
      <label>Asking rent ($ per sq ft per year)<input name="rent" type="number" min="0"></label><label>Service charge ($ per sq ft per year)<input name="service" type="number" min="0"></label>
      <label class="wide">Lease terms<input name="lease"></label>
      <label>Availability<select name="availability"><option>Available</option><option>Under offer</option><option>Let</option><option>Withdrawn</option></select></label>
      <label>Contact name<input name="cname" required></label><label>Contact email<input name="cemail" type="email" required></label><label>Contact phone<input name="cphone"></label>
      <label class="wide">Photographs (JPEG or PNG, up to 6)<input name="photos" type="file" accept="image/jpeg,image/png" multiple></label>
      <label class="wide">Floor plan (image)<input name="plan" type="file" accept="image/jpeg,image/png"></label>
      <label class="wide"><span><input type="checkbox" name="verified"> I confirm I am authorised to market this property and the details above are accurate.</span></label>
      <div class="wide row"><button class="btn pri">Create the 3D listing</button></div></form><div id="addmsg"></div>`;
  },
  enquiries() {
    const es = db.enquiries().slice().reverse();
    return `<h2>${role === "agency" ? "Leads" : "Enquiries"}</h2><p class="lead">Leasing enquiries sent from the 3D tours, with the business concept the tenant was looking at. Nothing is emailed yet; this is the record the leasing desk would work from.</p>
    ${es.length ? `<div class="scroll"><table><thead><tr><th>Received</th><th>Property</th><th>Contact</th><th>Intended use</th><th>Concept viewed</th><th>Message</th><th>Status</th></tr></thead><tbody>${es.map(e => `<tr><td>${new Date(e.at).toLocaleString()}</td><td>${esc(e.property)}</td><td>${esc(e.name)}<br>${esc(e.company)}<br><a href="mailto:${esc(e.email)}">${esc(e.email)}</a><br>${esc(e.phone || "")}</td><td>${esc(TEMPLATES[e.use] || e.use)}</td><td>${e.concept ? esc(`${TEMPLATES[e.concept.template] || ""}${e.concept.name ? " · " + e.concept.name : ""}${e.concept.floor ? " · " + e.concept.floor + " floor" : ""}`) : "—"}</td><td>${esc(e.message || "")}</td><td><select data-st="${esc(e.id)}">${["New", "Contacted", "Viewing booked", "Heads of terms", "Closed"].map(s => `<option ${e.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>
    <div class="row" style="margin-top:10px"><button class="btn" id="csv">Copy as CSV</button><span id="csvmsg"></span></div>` : `<p class="empty">No enquiries yet. Open a property in the 3D street and use “Leasing enquiry” to see one arrive here.</p>`}`;
  },
  viewings() {
    const vs = db.viewings().slice().reverse();
    return `<h2>Viewing requests</h2>${vs.length ? `<div class="scroll"><table><thead><tr><th>Received</th><th>Property</th><th>Name</th><th>Email</th><th>Date</th><th>Type</th><th>Status</th></tr></thead><tbody>${vs.map(v => `<tr><td>${new Date(v.at).toLocaleString()}</td><td>${esc(v.property)}</td><td>${esc(v.name)}</td><td>${esc(v.email)}</td><td>${esc(v.date)}</td><td>${esc(v.type)}</td><td><select data-vs="${esc(v.id)}">${["Requested", "Confirmed", "Completed", "Cancelled"].map(s => `<option ${v.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No viewing requests yet.</p>`}`;
  },
  tenants() {
    const by = {}; for (const e of db.enquiries()) { const k = (e.company || e.name || "").trim().toLowerCase(); (by[k] ||= { company: e.company, name: e.name, email: e.email, uses: new Set(), props: new Set(), n: 0 }); by[k].uses.add(TEMPLATES[e.use] || e.use); by[k].props.add(e.property); by[k].n++; }
    const list = Object.values(by);
    return `<h2>Prospective tenants</h2><p class="lead">Grouped from enquiries.</p>${list.length ? `<div class="grid">${list.map(t => `<article class="card"><h3>${esc(t.company || t.name)}</h3><dl><dt>Contact</dt><dd>${esc(t.name)} · ${esc(t.email)}</dd><dt>Looking for</dt><dd>${esc([...t.uses].join(", "))}</dd><dt>Properties</dt><dd>${esc([...t.props].join(", "))}</dd><dt>Enquiries</dt><dd>${t.n}</dd></dl></article>`).join("")}</div>` : `<p class="empty">No prospective tenants yet.</p>`}`;
  },
  performance() {
    const st = db.stats(), ps = allProperties(), keys = ["views", "tours", "concepts", "enquiries", "viewings"];
    const max = Math.max(1, ...ps.flatMap(p => keys.map(k => (st[p.id] || {})[k] || 0)));
    return `<h2>${role === "admin" ? "Engagement" : "Listing performance"}</h2><p class="lead">Counted in this browser only: how often each listing was opened, toured, turned into a business concept and enquired about. A shared server will count every visitor.</p>
    <div class="grid">${ps.map(p => `<article class="card"><h3>${esc(p.id)}</h3><div class="bars">${keys.map(k => { const v = (st[p.id] || {})[k] || 0; return `<div class="bar"><span>${k[0].toUpperCase() + k.slice(1)}</span><i style="width:${Math.max(2, v / max * 100)}%"></i><b>${v}</b></div>`; }).join("")}</div></article>`).join("")}</div>`;
  },
  profile() {
    const p = db.profile();
    return `<h2>Agency profile</h2><form class="f card" id="prof"><label>Agency name<input name="agency" value="${esc(p.agency)}" required></label><label>Licence number<input name="licence" value="${esc(p.licence)}"></label><label>Email<input name="email" type="email" value="${esc(p.email)}"></label><label>Phone<input name="phone" value="${esc(p.phone)}"></label><label>Brand colour<input name="colour" type="color" value="${esc(p.colour || "#c8371e")}"></label><div class="wide row"><button class="btn pri">Save profile</button></div></form><div id="profmsg"></div>`;
  },
  store() {
    const claims = loadClaims(), mine = Object.entries(claims);
    const options = street.units.filter(u => u.kind !== "property" && (u.kind === "storefront" || claims[u.id]));
    return `<h2>My store</h2><p class="lead">Claim a storefront on Fifth Avenue and dress it with your brand. Customers can walk in, browse your products and buy through your own checkout. Digital Valley never takes payment.</p>
    ${mine.length ? `<div class="grid">${mine.map(([id, c]) => `<article class="card"><h3>${esc(c.name)}</h3><dl><dt>Store</dt><dd>${esc(id)} · ${esc(unitById(id)?.where || "")}</dd><dt>Category</dt><dd>${esc(CATEGORIES[c.cat])}</dd><dt>Products</dt><dd>${(c.products || []).length}</dd></dl><div class="row"><a class="btn pri" href="street.html#unit-${encodeURIComponent(id)}">Visit in 3D</a><button class="btn" data-unclaim="${esc(id)}">Release</button></div></article>`).join("")}</div>` : ""}
    <form class="f card" id="claimf" style="margin-top:14px"><h3 class="wide">Claim or update a store</h3>
      <label>Storefront<select name="unit">${options.map(u => `<option value="${u.id}">${u.id} · ${esc(u.where)}${claims[u.id] ? " (yours)" : ""}</option>`).join("")}</select></label>
      <label>Business name<input name="name" maxlength="28" required></label><label>Category<select name="cat">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label>Tagline<input name="tagline" maxlength="40"></label><label>Sign background<input name="bg" type="color" value="#111418"></label><label>Sign lettering<input name="fg" type="color" value="#e9d8a6"></label>
      <label class="wide"><span><input type="checkbox" name="auth" required> I am authorised to represent this business and use its name.</span></label>
      <div class="wide row"><button class="btn pri">Save my store</button></div></form><div id="claimmsg"></div>`;
  },
  products() {
    const claims = loadClaims(), ids = Object.keys(claims);
    if (!ids.length) return `<h2>Products and checkout</h2><p class="empty">Claim a store first under “My store”.</p>`;
    const id = $("#main").dataset.store && claims[$("#main").dataset.store] ? $("#main").dataset.store : ids[0], c = claims[id], ps = c.products || [];
    return `<h2>Products and checkout</h2><p class="lead">Each product can link to your own checkout page (https). Prices and availability are shown as you enter them, labelled as reported by you.</p>
    <label>Store <select id="pstore">${ids.map(k => `<option value="${k}" ${k === id ? "selected" : ""}>${esc(claims[k].name)} · ${k}</option>`).join("")}</select></label>
    <form id="prodf" class="card" style="margin-top:12px"><div class="prodrow"><b>Name</b><b>Price ($)</b><b>Description</b><b>Checkout link (https)</b><b>Stock</b><span></span></div>
      ${[...ps, {}].map((p, i) => `<div class="prodrow" data-i="${i}"><input name="name" value="${esc(p.name)}" placeholder="Product name"><input name="price" type="number" min="0" step="0.01" value="${esc(p.price)}"><input name="desc" value="${esc(p.desc)}"><input name="checkoutUrl" type="url" pattern="https://.*" value="${esc(p.checkoutUrl)}" placeholder="https://"><input name="stock" type="number" min="0" value="${esc(p.stock)}"><input name="image" type="file" accept="image/jpeg,image/png" aria-label="Product image"></div>`).join("")}
      <div class="row"><button class="btn pri">Save products</button><span id="prodmsg"></span></div></form>`;
  },
  showroom() {
    const id = localStorage.getItem("dv-dash-showroom") || "idh", st = storeFor(id), demo = localStorage.getItem("dv-dash-sample") === "1";
    const a = analytics(demo ? sampleEvents() : st.events()), cat = st.products(), nm = pid => cat.find(p => p.id === pid)?.name || pid;
    const ors = st.orderRequests(), enq = st.enquiries(), con = st.consultations();
    return `<h2>Showroom sales</h2><p class="lead">Each jeweller's own data: purchase requests, enquiries, consultations and shopper analytics from its 3D showroom and online shop. Stored in this browser for the demonstration.</p>
    <div class="row"><label>Store <select id="shsel">${Object.values(STORES).map(s => `<option value="${s.id}" ${s.id === id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <label><input type="checkbox" id="shdemo" ${demo ? "checked" : ""}> Show sample analytics (demo data)</label></div>
    <div class="grid">${a.metrics.map(([k, v]) => `<div class="card"><small>${esc(k)}</small><b>${v}</b></div>`).join("")}</div>
    ${a.insights?.length ? `<h3>Journey insights</h3><ul>${a.insights.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
    <h3>Purchase requests (${ors.length})</h3>${ors.length ? `<div class="scroll"><table><thead><tr><th>Received</th><th>Ref</th><th>Piece</th><th>Price</th><th>Customer</th><th>Delivery</th><th>Notes</th></tr></thead><tbody>${ors.map(o => `<tr><td>${new Date(o.at).toLocaleString()}</td><td>${esc(o.id)}</td><td>${esc(nm(o.product))}</td><td>${money(o.price || 0)}</td><td>${esc(o.name)}<br><a href="mailto:${esc(o.email)}">${esc(o.email)}</a><br>${esc(o.phone || "")}</td><td>${esc(o.delivery || "")}${o.size ? " · size " + esc(o.size) : ""}</td><td>${esc(o.message || "")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No purchase requests yet. Visit the showroom in a tower and use "Request to buy".</p>`}
    <h3>Enquiries (${enq.length})</h3>${enq.length ? `<div class="scroll"><table><thead><tr><th>Received</th><th>Piece</th><th>Customer</th><th>Message</th></tr></thead><tbody>${enq.map(e => `<tr><td>${new Date(e.at).toLocaleString()}</td><td>${esc(nm(e.product))}</td><td>${esc(e.name)}<br>${esc(e.email || "")}</td><td>${esc(e.message || "")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No enquiries yet.</p>`}
    <h3>Consultation requests (${con.length})</h3>${con.length ? `<ul>${con.map(c => `<li>${new Date(c.at).toLocaleString()} · ${esc(c.name || "")} · ${esc(c.when || c.date || "")}</li>`).join("")}</ul>` : `<p class="empty">None yet.</p>`}
    <p class="note">Demonstration: no payment is taken from a purchase request. In live mode the merchant confirms availability and uses its own checkout.</p>`;
  },
  plans() {
    return `<h2>Plans</h2><p class="lead">Subscription-ready structure. Commercial terms have not been configured, so nothing here charges anyone and no payment is collected.</p>
    <div class="grid">${[["Property owners", ["Property listing", "Premium 3D property tour", "Business concept visualisation", "Portfolio management"]], ["Real estate agencies", ["Multi-property dashboard", "Lead management", "Agency branding", "Leasing intelligence"]], ["Merchants", ["Virtual storefront", "Premium store design", "Sales concierge", "Product discovery"]]].map(([t, f]) => `<article class="card"><h3>${t}</h3><ul>${f.map(x => `<li>${x}</li>`).join("")}</ul><p class="tag grey">Terms to be set by GIP</p></article>`).join("")}</div>`;
  },
  data() {
    return `<h2>Demo data</h2><p class="lead">Clear everything this browser has saved for the demonstration (enquiries, viewings, concepts, added properties, statistics and claimed stores).</p><button class="btn pri" id="reset">Clear demo data</button><div id="resetmsg"></div>`;
  },
};

// Images are resized in the browser before saving (they stay in this browser).
function readImage(file, max = 1280) { return new Promise((res, rej) => { if (!file) return res(null); const fr = new FileReader(); fr.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .82)); }; img.onerror = rej; img.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); }); }

const WIRE = {
  reserve(m) {
    m.querySelectorAll("[data-ty]").forEach(b => b.onclick = () => { localStorage.setItem("dv-fs-type", b.dataset.ty); render(); });
    m.querySelector("#apf").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const r = applySubmit(d);
      if (r.error) { m.querySelector("#apok").innerHTML = `<p class="err">${esc(r.error)}</p>`; return; }
      localStorage.setItem("dv-fs-email", d.email);
      m.querySelector("#apok").innerHTML = `<p class="ok">Application <b>${esc(r.app.id)}</b> submitted for <b>${esc(r.app.unit || "the next available space")}</b>. Building management will review it and reply under "My applications" (demonstration: stored in this browser).</p>`; e.target.reset(); };
  },
  myapps(m) { m.querySelector("#myok").onclick = () => { localStorage.setItem("dv-fs-email", m.querySelector("#myem").value.trim()); render(); }; m.querySelectorAll("[data-wd]").forEach(b => b.onclick = () => { applyWithdraw(b.dataset.wd); render(); }); },
  spireapps(m) { m.querySelectorAll("[data-save]").forEach(b => b.onclick = () => { const id = b.dataset.save; applyStatus(id, m.querySelector(`[data-st="${id}"]`).value, m.querySelector(`[data-note="${id}"]`).value.trim()); render(); }); },
  showroom(m) { m.querySelector("#shsel").onchange = e => { localStorage.setItem("dv-dash-showroom", e.target.value); render(); }; m.querySelector("#shdemo").onchange = e => { localStorage.setItem("dv-dash-sample", e.target.checked ? "1" : "0"); render(); }; },
  properties(m) { m.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { db.saveCustom(db.custom().filter(c => c.id !== b.dataset.del)); render(); }); },
  add(m) {
    m.querySelector("#addf").onsubmit = async e => {
      e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)); const u = unitById(d.unitRef);
      if (allProperties().some(p => p.id === d.id)) { $("#addmsg").innerHTML = `<p class="msg">That property ID is already used.</p>`; return; }
      const photos = []; for (const file of [...f.photos.files].slice(0, 6)) photos.push(await readImage(file, 1024));
      const plan = await readImage(f.plan.files[0], 1400);
      const rec = { id: d.id, unitRef: d.unitRef, building: d.building, unitNo: d.unitNo, address: d.addressLine, owner: d.owner, agency: d.agency || "—", areaM2: +d.areaM2, frontageM: u.frontageM, depthM: u.depthM, floors: +d.floors, ceilingM: +d.ceilingM, condition: d.condition || "Not stated", rent: d.rent ? { perSqFtYear: +d.rent } : null, serviceCharge: d.service ? { perSqFtYear: +d.service } : null, lease: d.lease || "By negotiation", availability: d.availability, verified: !!d.verified, contact: { name: d.cname, email: d.cemail, phone: d.cphone }, photos, plan, highlights: [], createdBy: role };
      const list = db.custom(); list.push(rec);
      try { db.saveCustom(list); } catch { }
      if (!db.custom().some(c => c.id === rec.id)) { $("#addmsg").innerHTML = `<p class="msg">This browser ran out of storage for the photos. Try fewer or smaller images.</p>`; return; }
      $("#addmsg").innerHTML = `<p class="msg">Listing ${esc(rec.id)} created. <a href="street.html#unit-${encodeURIComponent(rec.unitRef)}">Open its 3D tour</a>.</p>`; f.reset();
    };
  },
  enquiries(m) {
    m.querySelectorAll("[data-st]").forEach(s => s.onchange = () => db.setStatus("enquiries", s.dataset.st, s.value));
    const b = m.querySelector("#csv"); if (b) b.onclick = async () => { const rows = [["received", "property", "name", "company", "email", "phone", "use", "message", "status"], ...db.enquiries().map(e => [e.at, e.property, e.name, e.company, e.email, e.phone || "", e.use, e.message || "", e.status || "New"])]; const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n"); try { await navigator.clipboard.writeText(csv); $("#csvmsg").textContent = "Copied."; } catch { $("#csvmsg").textContent = "Copying is blocked here; select the table instead."; } };
  },
  viewings(m) { m.querySelectorAll("[data-vs]").forEach(s => s.onchange = () => db.setStatus("viewings", s.dataset.vs, s.value)); },
  profile(m) { m.querySelector("#prof").onsubmit = e => { e.preventDefault(); db.saveProfile(Object.fromEntries(new FormData(e.target))); $("#profmsg").innerHTML = `<p class="msg">Saved.</p>`; }; },
  store(m) {
    m.querySelector("#claimf").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const c = loadClaims(); c[d.unit] = { ...(c[d.unit] || {}), name: d.name.trim(), cat: d.cat, tagline: d.tagline, bg: d.bg, fg: d.fg }; saveClaims(c); render(); $("#claimmsg").innerHTML = `<p class="msg">Saved. Walk past ${esc(d.unit)} on Fifth Avenue to see your sign and go inside.</p>`; };
    m.querySelectorAll("[data-unclaim]").forEach(b => b.onclick = () => { const c = loadClaims(); delete c[b.dataset.unclaim]; saveClaims(c); render(); });
  },
  products(m) {
    const sel = m.querySelector("#pstore"); if (!sel) return;
    sel.onchange = () => { $("#main").dataset.store = sel.value; render(); };
    m.querySelector("#prodf").onsubmit = async e => {
      e.preventDefault(); const c = loadClaims(), id = sel.value, prev = c[id].products || [], out = [];
      for (const row of m.querySelectorAll(".prodrow[data-i]")) {
        const g = n => row.querySelector(`[name="${n}"]`); const name = g("name").value.trim(); if (!name) continue;
        const url = g("checkoutUrl").value.trim(); if (url && !/^https:\/\//.test(url)) { $("#prodmsg").textContent = "Checkout links must start with https://"; return; }
        const i = +row.dataset.i, img = g("image").files[0] ? await readImage(g("image").files[0], 640) : prev[i]?.image || null, stock = g("stock").value;
        out.push({ id: `${id}-${out.length + 1}`, name, price: +g("price").value || 0, desc: g("desc").value, checkoutUrl: url || null, stock: stock === "" ? null : +stock, availability: stock === "" ? null : +stock > 0 ? `In stock (${stock})` : "Out of stock", availabilityVerified: false, image: img, merchant: c[id].name, merchantId: "claim-" + id, cat: c[id].cat, colour: c[id].bg });
      }
      c[id].products = out; try { saveClaims(c); $("#prodmsg").textContent = `Saved ${out.length} product${out.length === 1 ? "" : "s"}.`; } catch { $("#prodmsg").textContent = "Storage is full; use smaller images."; }
    };
  },
  data(m) { m.querySelector("#reset").onclick = () => { db.reset(); saveClaims({}); $("#resetmsg").innerHTML = `<p class="msg">Cleared.</p>`; }; },
};
render();

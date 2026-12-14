// Embedded mode (?embed=planet-america): shows only the 3D atlas, full screen, for the Planet America station in Digital Valley.
// Classic script so the class is set before first paint.
(function () {
  var mode = new URLSearchParams(location.search).get("embed");
  if (!mode) return;
  document.documentElement.classList.add("embed");
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("atlasReturn");
    if (!btn) return;
    if (window.parent === window) { btn.textContent = "Open the full site"; btn.onclick = function () { location.href = location.pathname; }; return; }
    btn.onclick = function () { window.parent.postMessage({ type: "dv-usa-close" }, "*"); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !document.querySelector("dialog[open], .st-panel:not([hidden])")) window.parent.postMessage({ type: "dv-usa-close" }, "*"); });
  });
})();

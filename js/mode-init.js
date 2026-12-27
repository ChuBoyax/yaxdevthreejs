// Runs blocking, before the stylesheets: decides which version of the portfolio
// to show so there is no flash of the wrong one. Without JavaScript the classic
// page simply stays visible.
(function () {
  var html = document.documentElement, mode = "world", saved = null;
  var want = new URLSearchParams(location.search).get("mode");
  try { saved = localStorage.getItem("yaxdev_mode"); } catch (e) {}
  if (want === "classic" || want === "world") mode = want;
  else if (location.hash.length > 1) mode = "classic"; // old links such as /#projects
  else if (saved === "classic") mode = "classic";
  if (mode === "world") {
    var ok = false;
    try { ok = !!(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2")); } catch (e) {}
    if (!ok) { mode = "classic"; html.classList.add("no-webgl"); }
  }
  html.classList.add("mode-" + mode);
})();

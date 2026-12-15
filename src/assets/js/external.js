(function () {
  var p = new URLSearchParams(location.search);
  var to = p.get("to") || "";
  var el = document.querySelector("[data-ext-target]");
  if (el && to) el.textContent = to;
  var back = document.querySelector("[data-back]");
  if (back) back.addEventListener("click", function (e) { if (history.length > 1) { e.preventDefault(); history.back(); } });
})();

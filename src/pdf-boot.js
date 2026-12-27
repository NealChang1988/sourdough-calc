(function () {
  var button = document.getElementById("download-pdf");
  if (!button) return;
  button.addEventListener("click", function () {
    if (window.__pdfReady || window.__pdfPending) return;
    window.__pdfPending = true;
    button.disabled = true;
    button.textContent = button.getAttribute("data-loading");
  });
})();

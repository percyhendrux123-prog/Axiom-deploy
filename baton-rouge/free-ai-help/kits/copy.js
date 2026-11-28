// Copy buttons for the free kits. No tracking, no network.
document.querySelectorAll('.kit-copy').forEach(function (b) {
  b.addEventListener('click', function () {
    var t = document.getElementById(b.getAttribute('data-copy')).textContent;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done, function () { b.textContent = 'Select and copy'; });
    } else { b.textContent = 'Select and copy'; }
  });
});

// Launch countdown and waitlist form on the home page. The public key can only add a row; it cannot read the list.
(function () {
  var C = window.RONECT, $ = function (i) { return document.getElementById(i); };

  var at = Date.parse(C.launchAt || ''), box = $('count'), when = $('when'), timer;
  function tick() {
    var s = Math.ceil((at - Date.now()) / 1000);
    if (s <= 0) { clearInterval(timer); box.hidden = true; when.hidden = true; $('wait-title').textContent = 'Launch day is here'; return; }
    var v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    Object.keys(v).forEach(function (k) { box.querySelector('[data-u=' + k + ']').textContent = k === 'd' ? v[k] : ('0' + v[k]).slice(-2); });
  }
  if (at) {
    box.hidden = when.hidden = false;
    when.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Luxembourg' }).format(at);
    timer = setInterval(tick, 1000); tick();
  }

  var form = $('wait'), err = $('wait-err'), btn = form.querySelector('button'), email = form.elements.email;
  function fail(m) { err.textContent = m; err.hidden = false; email.setAttribute('aria-invalid', 'true'); email.focus(); }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (btn.disabled) return;
    err.hidden = true; email.removeAttribute('aria-invalid');
    var v = email.value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return fail('Please enter a valid email address.');
    btn.disabled = true; btn.textContent = 'Adding you…';
    fetch(C.supabaseUrl + '/rest/v1/waitlist', {
      method: 'POST',
      headers: { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ email: v, role: form.elements.role.value })
    }).then(function (r) {
      if (!r.ok && r.status !== 409) throw new Error(r.status); // 409: already on the list, which is fine
      form.hidden = true; var ok = $('wait-ok'); ok.hidden = false; ok.textContent = "You're on the list. We'll email you when Ronect launches."; ok.focus();
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Join the waitlist';
      fail("That didn't go through. Check your connection and try again.");
    });
  });
})();

// Shared-activity page: shows the public details of one group session (?g=<id>). Read-only, no sign-in.
(function () {
  var C = window.RONECT, box = document.getElementById('act');
  var id = new URLSearchParams(location.search).get('g') || '';
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function missing(msg) { box.textContent = ''; box.appendChild(el('h1', 'Activity not found')); box.appendChild(el('p', msg)); }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return missing('This link is incomplete. Ask the person who shared it to send it again.');
  var url = C.supabaseUrl + '/rest/v1/group_sessions?select=title,category,description,city,starts_at,hours,capacity,audience,providers:host_id(display_name)&id=eq.' + encodeURIComponent(id);
  fetch(url, { headers: { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      var g = rows && rows[0];
      if (!g) return missing('This activity may have ended or been removed.');
      var start = new Date(g.starts_at);
      box.textContent = '';
      box.appendChild(el('h1', g.title));
      if (g.providers && g.providers.display_name) box.appendChild(el('p', 'Hosted by ' + g.providers.display_name, 'lead'));
      if (g.description) box.appendChild(el('p', g.description));
      var ul = el('ul');
      ul.appendChild(el('li', '🗓 ' + start.toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' · ' + g.hours + ' h'));
      ul.appendChild(el('li', '📍 ' + g.city + ' (the exact meeting point is shared after you book)'));
      ul.appendChild(el('li', '👥 Up to ' + g.capacity + ' people'));
      if (g.audience === 'women' || g.audience === 'men') ul.appendChild(el('li', g.audience === 'women' ? '♀ Women only: only women can book this activity' : '♂ Men only: only men can book this activity'));
      box.appendChild(ul);
      if (start.getTime() < Date.now()) box.appendChild(el('p', 'This activity has already started or ended.', 'hint'));
      document.title = g.title + ' – Ronect';
    })
    .catch(function () { missing('We couldn’t load this activity. Check your connection and try again.'); });
})();

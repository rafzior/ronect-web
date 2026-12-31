// "Become a local" sign-up: creates the account and the (not yet visible) local profile, like the app does.
// ID verification and payouts are finished in the app; a profile only goes live after both.
(function () {
  var C = window.RONECT, form = document.getElementById('join'), err = document.getElementById('err');
  var POPULAR = ['EN', 'ES', 'FR', 'DE', 'IT', 'PT'];

  // Fill the lists
  var citySel = form.city;
  C.cities.slice().sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (c) {
    var o = document.createElement('option'); o.value = c[0]; o.textContent = c[0] + ', ' + c[1]; citySel.appendChild(o);
  });
  var box = document.getElementById('langs');
  C.langs.slice().sort(function (a, b) {
    var pa = POPULAR.indexOf(a[0]), pb = POPULAR.indexOf(b[0]);
    if (pa !== pb) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
    return a[1].localeCompare(b[1]);
  }).forEach(function (l) {
    var lab = document.createElement('label'); lab.className = 'choice';
    var i = document.createElement('input'); i.type = 'checkbox'; i.name = 'lang'; i.value = l[1].split(' · ')[0]; if (l[0] === 'EN') i.checked = true;
    lab.appendChild(i); lab.appendChild(document.createTextNode(' ' + l[1])); box.appendChild(lab);
  });
  // Same ids as the app's questionnaire (src/lib/activities.ts), so the app can show and translate them.
  var ACTS = [['museum', 'Museums'], ['cinema', 'Cinema'], ['gym', 'Gym & fitness'], ['picnic', 'Picnic'], ['shopping', 'Shopping'], ['food', 'Food & restaurants'],
    ['coffee', 'Coffee & cafés'], ['nightlife', 'Nightlife'], ['sightseeing', 'Sightseeing'], ['nature', 'Nature & hiking'], ['beach', 'Beach'],
    ['music', 'Music & concerts'], ['sports', 'Sports events'], ['art', 'Art & galleries'], ['markets', 'Markets'], ['business', 'Business meetings']];
  var actBox = document.getElementById('acts');
  ACTS.forEach(function (a) {
    var lab = document.createElement('label'); lab.className = 'choice';
    var i = document.createElement('input'); i.type = 'checkbox'; i.name = 'act'; i.value = a[0];
    lab.appendChild(i); lab.appendChild(document.createTextNode(' ' + a[1])); actBox.appendChild(lab);
  });
  Object.keys(C.currencies).forEach(function (c) {
    var o = document.createElement('option'); o.textContent = c; if (c === 'EUR') o.selected = true; form.currency.appendChild(o);
  });
  function limits() { var f = C.currencies[form.currency.value] || 1; return [5 * f, 1000 * f]; }
  form.currency.addEventListener('change', function () { var l = limits(); form.rate.min = l[0]; form.rate.max = l[1]; form.rate.value = Math.round(20 * (C.currencies[form.currency.value] || 1)); });

  function fail(msg, field) { err.textContent = msg; err.hidden = false; if (field) field.focus(); }
  function api(path, opts, token) {
    opts.headers = Object.assign({ apikey: C.anonKey, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || C.anonKey) }, opts.headers || {});
    return fetch(C.supabaseUrl + path, opts).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) { var e2 = new Error((j && (j.msg || j.message || j.error_description)) || ('Error ' + r.status)); e2.status = r.status; throw e2; } return j; });
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true;
    var roles = [].slice.call(form.querySelectorAll('input[name=role]:checked')).map(function (i) { return i.value; });
    var langs = [].slice.call(form.querySelectorAll('input[name=lang]:checked')).map(function (i) { return i.value; });
    var acts = [].slice.call(form.querySelectorAll('input[name=act]:checked')).map(function (i) { return i.value; });
    var other = form.otherActs.value.split(',').map(function (x) { return x.trim().slice(0, 40); }).filter(Boolean).slice(0, 4);
    var name = form.name.value.trim(), email = form.email.value.trim(), pw = form.password.value;
    var city = C.cities.find(function (c) { return c[0] === citySel.value; });
    var rate = Number(form.rate.value), lim = limits();
    if (!roles.length) return fail('Choose translator, tour guide, or both.', form.querySelector('input[name=role]'));
    if (!name) return fail('Please enter your name.', form.name);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please enter a valid email address.', form.email);
    if (pw.length < 8) return fail('Your password needs at least 8 characters.', form.password);
    if (!city) return fail('Please choose your city.', citySel);
    if (!langs.length) return fail('Choose at least one language you speak.', box.querySelector('input'));
    if (roles.indexOf('translator') >= 0 && langs.length < 2) return fail('Translators need at least two languages.', box.querySelector('input'));
    if (!acts.length && !other.length) return fail('Pick at least one activity you would like to do with travellers.', actBox.querySelector('input'));
    if (!(rate >= lim[0] && rate <= lim[1])) return fail('Your rate must be between ' + lim[0] + ' and ' + lim[1] + ' ' + form.currency.value + '.', form.rate);
    if (!form.adult.checked) return fail('You must be 18 or older to join Ronect.', form.adult);
    if (!form.terms.checked) return fail('Please agree to the Terms to continue.', form.terms);

    var btn = document.getElementById('submit'); btn.disabled = true; btn.textContent = 'Creating your account…';
    var tz; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (x) {}
    api('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email, password: pw, data: { display_name: name } }) })
      .then(function (s) {
        var token = s && s.access_token, uid = s && s.user && s.user.id;
        if (!token || !uid) return 'confirm'; // email confirmation is switched on: profile is finished in the app
        var profile = { id: uid, display_name: name, roles: roles, languages: langs, interests: acts.concat(other), gender: (form.querySelector('input[name=gender]:checked') || {}).value || null, meet_pref: (form.querySelector('input[name=meet]:checked') || {}).value || 'everyone', city: city[0], country: city[1], lat: city[2], lng: city[3],
          rate_minor: Math.round(rate * 100), currency: form.currency.value, timezone: tz || null };
        var consents = [['terms', true], ['privacy', true], ['age_18', true], ['marketing', form.news.checked]].map(function (k) {
          return { user_id: uid, kind: k[0], granted: k[1], version: C.policyVersion };
        });
        return api('/rest/v1/providers', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(profile) }, token)
          .then(function () { return api('/rest/v1/consents', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(consents) }, token); })
          .then(function () { return 'ok'; });
      })
      .then(function (res) {
        if (res === 'confirm') document.getElementById('done-text').textContent = 'Check your inbox and confirm your email address first. Then sign in to the app to finish your profile.';
        form.hidden = true; var d = document.getElementById('done'); d.hidden = false; d.focus(); window.scrollTo(0, 0);
      })
      .catch(function (x) {
        btn.disabled = false; btn.textContent = 'Create my account';
        var m = String(x.message || '');
        if (/registered|already/i.test(m)) return fail('An account with this email already exists. Sign in to the app with it and open "Become a local".', form.email);
        if (x.status === 429) return fail('Too many sign-ups right now. Please try again in a few minutes.');
        fail('Something went wrong: ' + m + '. Please try again.');
      });
  });
})();

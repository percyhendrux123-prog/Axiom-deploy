// Agent readiness scorecard. Scores in the browser. Nothing is sent or stored:
// no network call, no cookie, no web storage, no URL or history writes, and no
// form element, so a stray Enter key cannot submit an answer anywhere.
(function () {
  var root = document.getElementById('rdy-form');
  if (!root) return;
  var AREAS = [
    { id: 'data', name: 'Data', qs: ['d1', 'd2'] },
    { id: 'route', name: 'Route', qs: ['r1', 'r2'] },
    { id: 'runtime', name: 'Runtime', qs: ['t1', 't2'] },
    { id: 'evidence', name: 'Evidence', qs: ['e1'] },
    { id: 'judgment', name: 'Judgment', qs: ['j1'] },
    { id: 'rules', name: 'Rules', qs: ['s1'] }
  ];
  var TOTAL_Q = 9, MAX = 18;
  var BANDS = [
    { n: 1, name: 'Prototype stage', read: 'Build a demo on mock data to prove the case is worth it. Do not ask for infrastructure yet.' },
    { n: 2, name: 'Pilot-ready with gaps', read: 'The agent can be built now. The zeros are the schedule risk, so request them this week.' },
    { n: 3, name: 'Production-ready path', read: 'Remaining work is the agent and its tests, not the plumbing.' }
  ];
  function $(id) { return document.getElementById(id); }
  function val(name) {
    var el = root.querySelector('input[name="' + name + '"]:checked');
    return el ? Number(el.value) : null;
  }
  function bandFor(s) { return s <= 6 ? BANDS[0] : (s <= 12 ? BANDS[1] : BANDS[2]); }
  function qText(name) {
    var fs = root.querySelector('input[name="' + name + '"]').closest('fieldset');
    var spans = fs.querySelectorAll('legend > span');
    return spans[0].textContent + ' ' + spans[1].textContent;
  }
  function clearTags() {
    var tags = document.querySelectorAll('.rdy-tag');
    for (var i = 0; i < tags.length; i++) tags[i].parentNode.removeChild(tags[i]);
    var cur = document.querySelectorAll('[aria-current]');
    for (var j = 0; j < cur.length; j++) cur[j].removeAttribute('aria-current');
  }
  function tag(li, text) {
    var t = document.createElement('span');
    t.className = 'rdy-tag';
    t.textContent = text;
    li.insertBefore(t, li.firstChild);
    li.setAttribute('aria-current', 'true');
  }
  function update() {
    var answered = 0, total = 0, areas = [], zeros = [];
    AREAS.forEach(function (a) {
      var pts = 0, ans = 0;
      a.qs.forEach(function (q) {
        var v = val(q);
        if (v === null) return;
        ans++; pts += v; answered++; total += v;
        if (v === 0) zeros.push(q);
      });
      areas.push({ a: a, pts: pts, max: a.qs.length * 2, ans: ans, all: ans === a.qs.length });
    });
    var complete = answered === TOTAL_Q;
    $('rdy-result').hidden = false;
    $('rdy-total').textContent = total + ' of ' + MAX;
    $('rdy-count').textContent = answered + ' of ' + TOTAL_Q + ' answered';
    $('rdy-bar').hidden = answered === 0;
    $('rdy-bar-score').textContent = 'Score ' + total + ' of ' + MAX;
    $('rdy-bar-note').textContent = answered + ' of ' + TOTAL_Q + ' answered';
    $('rdy-pending').hidden = complete;
    $('rdy-done').hidden = !complete;
    clearTags();
    if (!complete) return;
    var band = bandFor(total);
    $('rdy-band').textContent = total + ' of ' + MAX + ': ' + band.name;
    $('rdy-read').textContent = (band.n === 2 && zeros.length === 0) ? 'The agent can be built now. Nothing scored 0, so the schedule risk sits in the questions you scored 1. Request those this week.' : band.read;
    var bandLi = document.querySelector('#rdy-bands li[data-band="' + band.n + '"]');
    if (bandLi) tag(bandLi, 'Your band');
    var bars = $('rdy-bars');
    bars.textContent = '';
    areas.forEach(function (r) {
      var li = document.createElement('li');
      var lab = document.createElement('span'); lab.className = 'rdy-label';
      var nm = document.createElement('span'); nm.textContent = r.a.name;
      var sc = document.createElement('span'); sc.textContent = r.pts + ' of ' + r.max;
      lab.appendChild(nm); lab.appendChild(sc);
      var tr = document.createElement('span'); tr.className = 'rdy-track';
      var fi = document.createElement('span'); fi.className = 'rdy-fill';
      fi.style.width = Math.round(r.pts / r.max * 100) + '%';
      tr.appendChild(fi); li.appendChild(lab); li.appendChild(tr); bars.appendChild(li);
    });
    var zl = $('rdy-zeros');
    zl.textContent = '';
    zeros.forEach(function (q) {
      var li = document.createElement('li'); li.textContent = qText(q); zl.appendChild(li);
    });
    $('rdy-zeros-wrap').hidden = zeros.length === 0;
    var lowest = areas.slice().sort(function (x, y) {
      return (x.pts / x.max) - (y.pts / y.max);
    })[0];
    var step = $('rdy-step');
    if (lowest.pts === lowest.max) {
      step.textContent = 'Every area scored full marks, so there is no gap to close first. Keep the test set current and the transcripts readable.';
      return;
    }
    var tied = areas.filter(function (r) { return r.pts / r.max === lowest.pts / lowest.max; });
    var stepLi = $('step-' + lowest.a.id);
    step.textContent = '';
    var strong = document.createElement('strong'); strong.textContent = lowest.a.name + '. ';
    step.appendChild(strong);
    step.appendChild(document.createTextNode(stepLi.textContent.replace(/^[^.]*\.\s*/, '')));
    if (tied.length > 1) {
      var others = tied.slice(1).map(function (r) { return r.a.name; });
      step.appendChild(document.createTextNode(' ' + (others.length > 1 ? others.slice(0, -1).join(', ') + ' and ' + others[others.length - 1] : others[0]) + (others.length > 1 ? ' are' : ' is') + ' at the same level; the steps for ' + (others.length > 1 ? 'them are' : 'it is') + ' listed under One step per area.'));
    }
    tag(stepLi, 'Your lowest area');
    tied.slice(1).forEach(function (r) { tag($('step-' + r.a.id), 'Also lowest'); });
  }
  root.addEventListener('change', update);
  $('rdy-again').addEventListener('click', function () {
    var boxes = root.querySelectorAll('input[type="radio"]');
    for (var i = 0; i < boxes.length; i++) boxes[i].checked = false;
    update();
    window.scrollTo(0, 0);
  });
  window.addEventListener('pageshow', update);
  update();
})();

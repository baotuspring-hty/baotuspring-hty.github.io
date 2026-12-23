(() => {
  const { ZONES, SITES } = window.DATA;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const svg = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const zoneOf = id => ZONES.find(z => z.id === id);
  const setHash = h => { try { history.replaceState(null, '', h); } catch (_) { location.hash = h; } };
  const sitesOf = id => SITES.filter(s => s.zone === id);

  let current = 'core', activePin = null;
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash.startsWith('zone=') && zoneOf(hash.slice(5))) current = hash.slice(5);

  // 装饰性水脉与园路
  const base = $('#mapBase');
  const streams = [
    'M 90 120 C 200 150, 250 110, 340 145 S 520 120, 660 155 S 760 210, 740 330',
    'M 270 250 C 320 230, 380 290, 440 250 S 530 270, 620 260',
    'M 120 390 C 240 370, 320 430, 450 400 S 640 440, 740 410'
  ];
  streams.forEach(d => base.append(svg('path', { d, fill:'none', stroke:'#a3cdd2', 'stroke-width':9, 'stroke-linecap':'round', opacity:'.55' })));
  streams.forEach(d => base.append(svg('path', { d, fill:'none', stroke:'url(#waterPat)', 'stroke-width':9, 'stroke-linecap':'round' })));
  ['M 120 500 L 120 90', 'M 360 90 L 360 500', 'M 600 90 L 600 500', 'M 60 355 L 780 355'].forEach(d =>
    base.append(svg('path', { d, fill:'none', stroke:'#fff', 'stroke-width':3, opacity:'.75', 'stroke-dasharray':'2 6' })));
  [['北门', 360, 78], ['南门', 360, 522], ['东门', 795, 265]].forEach(([t, x, y]) => {
    const n = svg('text', { x, y, 'text-anchor':'middle', 'font-size':11, fill:'#72868b' }); n.textContent = t; base.append(n);
  });

  // 片区色块与名称
  const zLayer = $('#mapZones'), rLayer = $('#mapRoutes'), pLayer = $('#mapPins');
  const zNodes = {}, pinNodes = {};
  const zoneLabelPos = {
    core: [350, 342], ciyun: [650, 342], garden: [180, 478], shuijie: [690, 112]
  };
  ZONES.forEach(z => {
    const g = svg('g', { class:'map-zone', 'data-zone':z.id });
    g.append(svg('path', { d:z.path, fill:z.color, 'fill-opacity':'.14', stroke:z.color, 'stroke-width':1.2, 'stroke-opacity':'.45' }));
    const [lx, ly] = zoneLabelPos[z.id];
    const t1 = svg('text', { x:lx, y:ly, class:'zone-label' }); t1.textContent = z.no + ' · ' + z.name;
    g.append(t1);
    g.addEventListener('click', () => { selectZone(z.id); setHash('#zone=' + z.id); });
    zLayer.append(g); zNodes[z.id] = g;
  });

  // 片区路线（按地点顺序连线）
  function drawRoutes() {
    rLayer.replaceChildren();
    ZONES.forEach(z => {
      const list = sitesOf(z.id);
      const d = list.map((s, i) => (i ? 'L' : 'M') + ' ' + s.x + ' ' + s.y).join(' ');
      rLayer.append(svg('path', { d, class:'route-line', stroke:z.color, opacity: z.id === current ? '.95' : '.35' }));
    });
  }

  // 地点圆点与标签
  const BELOW_LABEL = ['李苦禅纪念馆', '白雪楼', '柳絮泉', '漱玉泉'];
  const LEFT_LABEL = ['泺源堂'];
  SITES.forEach(s => {
    const z = zoneOf(s.zone);
    const g = svg('g', { class:'pin-hit', 'data-site':s.id });
    g.append(svg('circle', { cx:s.x, cy:s.y, r:13, fill:z.color, 'fill-opacity':'.15', stroke:z.color, 'stroke-width':1.6, class:'pin-circle' }));
    g.append(svg('circle', { cx:s.x, cy:s.y, r:5, fill:z.color }));
    const name = s.name.replace(' · ','');
    let tx = s.x, ty = s.y + (s.y < 160 || BELOW_LABEL.includes(name) ? 28 : -20), anchor = 'middle';
    if (LEFT_LABEL.includes(name)) { tx = s.x - 20; ty = s.y + 4; anchor = 'end'; }
    const t = svg('text', { x:tx, y:ty, class:'pin-label', 'text-anchor':anchor }); t.textContent = name;
    g.append(t);
    g.addEventListener('click', e => { e.stopPropagation(); selectZone(s.zone); openSite(s.id); });
    pLayer.append(g); pinNodes[s.id] = g;
  });

  // 片区快捷卡
  const hero = $('#heroZones');
  ZONES.forEach(z => {
    const b = el('button', 'hero-zone');
    b.style.setProperty('--c', z.color); b.dataset.zone = z.id;
    b.append(el('em', '', z.no), el('div', '', ''));
    const box = b.lastChild;
    box.append(el('b', '', z.name), el('small', '', z.lead + ' · ' + sitesOf(z.id).length + ' 处'));
    b.onclick = () => { selectZone(z.id); setHash('#zone=' + z.id); };
    hero.append(b);
  });

  function realActive() {
    const w = document.querySelector('#mapRealWrap');
    return !!(w && !w.hidden && window.RealMap);
  }

  function selectZone(id) {
    current = id;
    if (activePin && pinNodes[activePin]) pinNodes[activePin].classList.remove('active');
    activePin = null;
    ZONES.forEach(z => {
      zNodes[z.id].classList.toggle('active', z.id === id);
      zNodes[z.id].querySelector('path').setAttribute('fill-opacity', z.id === id ? '.26' : '.12');
      zNodes[z.id].querySelector('path').setAttribute('stroke-opacity', z.id === id ? '.9' : '.4');
      hero.querySelector(`[data-zone="${z.id}"]`).classList.toggle('active', z.id === id);
    });
    drawRoutes();
    renderPanel();
    if (realActive()) {
      const inst = window.RealMap.createSites('realMap');
      if (inst && inst.focusZone) inst.focusZone(id);
    }
  }

  function renderPanel() {
    const z = zoneOf(current), list = sitesOf(current);
    const panel = $('#zonePanel');
    panel.replaceChildren();
    panel.append(el('em', '', z.no + ' · ' + z.en));
    const h = el('h3', '', z.name);
    panel.append(h, el('div', 'sub', z.lead), el('p', 'desc', z.desc));
    const ul = el('ul', 'site-list');
    list.forEach((s, i) => {
      const li = el('li'), b = el('button');
      const img = el('img'); img.src = 'assets/img/' + s.img; img.alt = ''; img.loading = 'lazy';
      const tx = el('div');
      tx.append(el('b', '', (i + 1) + '. ' + s.name), el('small', '', s.tag));
      b.append(img, tx);
      b.onclick = () => openSite(s.id);
      li.append(b); ul.append(li);
    });
    panel.append(ul);
  }

  const dlg = $('#siteDlg');
  function openSite(id) {
    if (activePin && pinNodes[activePin]) pinNodes[activePin].classList.remove('active');
    activePin = id;
    if (pinNodes[id]) pinNodes[id].classList.add('active');
    const s = SITES.find(x => x.id === id), z = zoneOf(s.zone);
    $('#dlgImg').src = 'assets/img/' + s.img;
    $('#dlgImg').alt = s.name + '实景';
    $('#dlgZone').textContent = z.no + ' · ' + z.name;
    $('#dlgTitle').textContent = s.name;
    $('#dlgTag').innerHTML = '<span class="pill">' + s.tag + '</span>';
    $('#dlgDesc').textContent = s.desc;
    $('#dlgNote').textContent = s.note;
    if (!dlg.open) dlg.showModal();
    setHash('#site=' + id);
  }
  $('#dlgClose').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => setHash('#zone=' + current));

  window.RoamAPI = { current: () => current, selectZone, openSite };

  selectZone(current);
  if (hash.startsWith('site=')) {
    const s = SITES.find(x => x.id === hash.slice(5));
    if (s) { selectZone(s.zone); openSite(s.id); }
  }
})();

(() => {
  const { ZONES, SITES, FLOW, BEST_ROUTES } = window.DATA;
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const RAMP = ['#e7f0ee','#c5e2df','#f0dfb8','#e5b48f','#d9776b','#a82e3e'];
  const flowColor = v => RAMP[Math.min(5, Math.max(0, v - 1))];
  const ZONE_LABEL = { core:[350,265], ciyun:[650,265], garden:[420,460], shuijie:[420,142] };

  /* ---------- 人流热力（热力一览页） ---------- */
  if ($('#timeSwitch')) {
    let timeKey = 'weekday';
    const sw = $('#timeSwitch');
    Object.entries(FLOW.byTime).forEach(([k, v]) => {
      const b = el('button', '', v.label);
      b.setAttribute('aria-pressed', String(k === timeKey));
      b.onclick = () => {
        timeKey = k;
        sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        renderFlow();
      };
      sw.append(b);
    });
    const basis = $('#basisList');
    FLOW.basis.forEach(t => basis.append(el('li', '', t)));

    function renderFlow() {
      const t = FLOW.byTime[timeKey];
      $('#timeNote').textContent = t.label + '：' + t.note;
      const map = $('#flowMap'); map.replaceChildren();
      ZONES.forEach(z => {
        const v = t.values[z.id];
        const dark = v >= 4;
        const fg = dark ? '#fff' : '#25404a';
        const sub = dark ? 'rgba(255,255,255,.88)' : '#4b6369';
        map.append(svg('path', { d:z.path, fill:flowColor(v), 'fill-opacity':'.82', stroke:'#25404a', 'stroke-width':1.1, 'stroke-opacity':'.35' }));
        const [x, y] = ZONE_LABEL[z.id];
        const n1 = svg('text', { x, y:y - 8, 'text-anchor':'middle', 'font-size':15, 'font-weight':600, fill:fg }); n1.textContent = z.name;
        const n2 = svg('text', { x, y:y + 18, 'text-anchor':'middle', 'font-size':24, 'font-weight':600, fill:fg }); n2.textContent = v + ' 级';
        const n3 = svg('text', { x, y:y + 38, 'text-anchor':'middle', 'font-size':11, fill:sub }); n3.textContent = FLOW.levels[v - 1];
        map.append(n1, n2, n3);
      });
      const tip = svg('text', { x:420, y:34, 'text-anchor':'middle', 'font-size':12, fill:'#72868b' });
      tip.textContent = '↑ 北门   ·   人流等级为定性示意，非实时监测';
      map.append(tip);

      const bars = $('#flowBars'); bars.replaceChildren();
      ZONES.forEach(z => {
        const v = t.values[z.id], row = el('div', 'bar-row'), top = el('div', 'row-top');
        top.append(el('b', '', z.name), el('span', '', v + ' 级 · ' + FLOW.levels[v - 1]));
        const track = el('div', 'bar-track'), fill = el('div', 'bar-fill');
        fill.style.width = v * 20 + '%'; fill.style.background = flowColor(v);
        track.append(fill); row.append(top, track); bars.append(row);
      });
    }
    renderFlow();
  }

  /* ---------- 路线决策依据小表（最佳路线页） ---------- */
  if ($('#flowMiniTable')) {
    const tb = $('#flowMiniTable');
    const head = '<thead><tr><th>片区</th><th>平日</th><th>周末</th><th>节假日</th><th>路线策略</th></tr></thead>';
    tb.innerHTML = head;
    const body = el('tbody');
    const STRATEGY = {
      core: '文化浓度最高，客流也最高；错峰抵近、单向循环，不反复折返',
      ciyun: '文脉密度次高，午前光线柔和，适合作为进入主泉前的铺垫',
      garden: '院落幽深、密度常年较低，用作避峰开场与休整',
      shuijie: '亲水开阔、临北门，适合作为收束与离园动线'
    };
    ZONES.forEach(z => {
      const tr = el('tr');
      const td0 = el('td');
      const a = el('a', '', z.name); a.href = 'index.html#zone=' + z.id; a.style.color = 'var(--red-dark)';
      td0.append(a);
      tr.append(td0);
      ['weekday', 'weekend', 'holiday'].forEach(k => {
        const v = FLOW.byTime[k].values[z.id];
        const td = el('td');
        const pill = el('span', 'flow-badge', v + ' 级 · ' + FLOW.levels[v - 1]);
        pill.style.background = flowColor(v);
        td.append(pill);
        tr.append(td);
      });
      tr.append(el('td', '', STRATEGY[z.id]));
      body.append(tr);
    });
    tb.append(body);
  }

  /* ---------- 最佳路线（最佳路线页） ---------- */
  if ($('#routeTabs')) {
    let routeId = 'avoid';
    const tabs = $('#routeTabs');
    BEST_ROUTES.forEach(r => {
      const b = el('button', 'chip', r.badge + ' · ' + r.name);
      b.setAttribute('aria-pressed', String(r.id === routeId));
      b.onclick = () => {
        routeId = r.id;
        tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        renderRoute();
      };
      tabs.append(b);
    });

    // 站点名 → 地图坐标
    function locate(name) {
      if (name.includes('南门')) return [360, 522];
      if (name.includes('北门')) return [360, 78];
      if (name.includes('东门')) return [795, 265];
      const exact = SITES.find(s => name.includes(s.name) || s.name.includes(name));
      if (exact) return [exact.x, exact.y];
      const keys = ['趵突泉','观澜亭','泺源堂','双御碑','望鹤亭','李清照','漱玉泉','柳絮泉','金线泉','万竹园','李苦禅','沧园','白雪楼','尚志堂','泺苑','清泉石上流','龟石','五三'];
      const k = keys.find(x => name.includes(x));
      const s = k && SITES.find(x => x.name.includes(k));
      return s ? [s.x, s.y] : null;
    }

    function renderRoute() {
      const r = BEST_ROUTES.find(x => x.id === routeId), card = $('#routeCard');
      card.replaceChildren();
      const h = el('h3', '', r.name);
      h.append(el('span', 'pill' + (r.id === 'avoid' ? '' : r.id === 'classic' ? ' blue' : ' ochre'), r.badge));
      card.append(h, el('div', 'sub', r.subtitle), el('div', 'logic', r.logic));
      const meta = el('div', 'meta');
      meta.append(el('span', '', '预计游览：' + r.time), el('span', '', r.stops.length + ' 站'));
      card.append(meta);
      const ol = el('ol', 'timeline');
      r.stops.forEach(s => {
        const li = el('li'); li.style.setProperty('--c', r.color);
        li.append(el('b', '', s.name), el('small', '', s.why));
        ol.append(li);
      });
      card.append(ol);

      $('#routeMapCap').textContent = r.name + ' · ' + r.time;
      const map = $('#routeMap'); map.replaceChildren();
      ZONES.forEach(z => map.append(svg('path', { d:z.path, fill:z.color, 'fill-opacity':'.1', stroke:z.color, 'stroke-width':1, 'stroke-opacity':'.5' })));
      const pts = r.stops.map(s => ({ p:locate(s.name), name:s.name })).filter(x => x.p);
      const d = pts.map((x, i) => (i ? 'L' : 'M') + ' ' + x.p[0] + ' ' + x.p[1]).join(' ');
      map.append(svg('path', { d, fill:'none', stroke:r.color, 'stroke-width':3, 'stroke-dasharray':'7 5', 'stroke-linecap':'round' }));

      // 短名与避让布局，保证密集核心区的点位名称互不遮挡
      const SHORT_KEYS = ['李清照纪念堂','万竹园','白雪楼','观澜亭','趵突泉','泺源堂','双御碑','望鹤亭','金线泉','漱玉泉','柳絮泉','清泉石上流','泺苑水街','五三','龟石','南门','北门','东门','沧园'];
      const shortOf = name => {
        if (name.includes('南门')) return '南门';
        if (name.includes('北门')) return '北门';
        if (name.includes('东门')) return '东门';
        if (name.includes('李清照')) return '李清照纪念堂';
        if (name.includes('五三')) return '五三纪念园';
        if (name.includes('清泉石上流')) return '清泉石上流';
        const k = SHORT_KEYS.find(x => name.includes(x));
        return k || name.split(/[·→]/)[0].trim();
      };
      const CAND = [
        [0,-24,'middle'], [0,36,'middle'], [24,5,'start'], [-24,5,'end'],
        [19,-21,'start'], [-19,-21,'end'], [19,29,'start'], [-19,29,'end'],
        [0,-44,'middle'], [0,54,'middle']
      ];
      const hit = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
      const obstacles = pts.map(x => [x.p[0]-18, x.p[1]-18, x.p[0]+18, x.p[1]+18]);
      pts.forEach((x, i) => {
        const [px, py] = x.p, label = shortOf(x.name);
        const w = label.length * 15 + 6;
        let best = null, bestScore = Infinity;
        for (const [dx, dy, anchor] of CAND) {
          const tx = px + dx, ty = py + dy;
          const l = anchor === 'middle' ? tx - w/2 : anchor === 'start' ? tx : tx - w;
          const box = [l - 2, ty - 15, l + w + 2, ty + 5];
          let score = obstacles.filter(o => hit(box, o)).length;
          if (box[0] < 6 || box[2] > 834 || box[1] < 46 || box[3] > 554) score += 10;
          if (score < bestScore) { bestScore = score; best = { tx, ty, anchor, box }; }
          if (score === 0) break;
        }
        obstacles.push(best.box);
        map.append(svg('circle', { cx:px, cy:py, r:15, fill:'#fff', stroke:r.color, 'stroke-width':2.8 }));
        const n = svg('text', { x:px, y:py + 6, 'text-anchor':'middle', 'font-size':17, 'font-weight':700, fill:r.color });
        n.textContent = i + 1;
        const t = svg('text', { x:best.tx, y:best.ty, 'text-anchor':best.anchor, 'font-size':15, 'font-weight':600,
          fill:'#25404a', stroke:'#fbfaf6', 'stroke-width':4.2, 'stroke-linejoin':'round', 'paint-order':'stroke' });
        t.textContent = label;
        map.append(n, t);
      });

      const rw = document.querySelector('#routeMapRealWrap');
      if (rw && !rw.hidden && window.RealMap) {
        const inst = RealMap.createRoute('routeRealMap');
        if (inst) inst.setRoute(r);
      }
    }
    renderRoute();
    window.RouteAPI = { current: () => routeId, getRoute: () => BEST_ROUTES.find(x => x.id === routeId), setRoute: renderRoute };
  }
})();

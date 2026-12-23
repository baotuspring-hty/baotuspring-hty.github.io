/* 高清官方导览图叠加标注（景区漫游点位 / 最佳路线站点与路线）
   底图：趵突泉景区官方导览图 assets/img/baotu-official-map.jpg（1315 × 1460）
   坐标据官方导览图上的泉池、建筑与道路位置逐一标定，供浏览参考，不作精确导航依据 */
(() => {
  const { ZONES, SITES, BEST_ROUTES } = window.DATA;
  const W = 1315, H = 1460, NS = 'http://www.w3.org/2000/svg';
  const instances = {};

  /* 19 处地点 + 三座园门在官方导览图上的像素坐标 */
  const POS = {
    'baotu-quan': [598, 955], 'guanlan-ting': [550, 965], 'luoyuan-tang': [555, 850],
    'shuang-yubei': [520, 910], 'wanghe-ting': [830, 960],
    'shuyu-quan': [930, 790], 'liqingzhao': [820, 660], 'yian-jiuju': [900, 685],
    'liuxu-quan': [945, 830], 'jinxian-quan': [935, 865],
    'wanzhu-yuan': [210, 1020], 'likuchan': [300, 1060], 'cangyuan': [980, 1130],
    'baixue-lou': [620, 1080], 'shangzhi-tang': [650, 820],
    'luoyuan-jie': [665, 620], 'qingshi-liushui': [700, 675],
    'guishi': [1000, 855], 'wusan': [850, 290],
    '南门': [680, 1340], '北门': [680, 160], '东门': [1130, 880]
  };

  /* 标签方位，减少相邻标注互相遮挡 */
  const DIR = {
    'baotu-quan': 'top', 'guanlan-ting': 'left', 'luoyuan-tang': 'top',
    'shuang-yubei': 'left', 'wanghe-ting': 'right',
    'shuyu-quan': 'right', 'liqingzhao': 'top', 'yian-jiuju': 'right',
    'liuxu-quan': 'right', 'jinxian-quan': 'bottom',
    'wanzhu-yuan': 'top', 'likuchan': 'bottom', 'cangyuan': 'right',
    'baixue-lou': 'bottom', 'shangzhi-tang': 'top',
    'luoyuan-jie': 'left', 'qingshi-liushui': 'left',
    'guishi': 'bottom', 'wusan': 'right'
  };

  /* 三条推荐路线每一站对应的图上落点与短名 */
  const STOP_POS = {
    '南门入园': [[680, 1340], '南门入园', 'bottom'],
    '万竹园 · 李苦禅纪念馆': [[255, 1040], '万竹园', 'left'],
    '观澜亭': [[550, 965], '观澜亭', 'left'],
    '趵突泉 · 泺源堂': [[590, 925], '趵突泉·泺源堂', 'bottom'],
    '娥英祠 · 双御碑': [[520, 910], '娥英祠·双御碑', 'left'],
    '望鹤亭 · 来鹤桥': [[830, 960], '望鹤亭', 'right'],
    '金线泉 · 尚志堂': [[790, 855], '金线泉·尚志堂', 'bottom'],
    '柳絮泉 · 漱玉泉 · 李清照纪念堂': [[875, 755], '漱玉泉·李清照纪念堂', 'top'],
    '「五三」纪念园': [[850, 290], '「五三」纪念园', 'right'],
    '龟石': [[1000, 855], '龟石', 'right'],
    '泺苑水街 · 清泉石上流': [[680, 650], '泺苑水街', 'left'],
    '北门出 → 五龙潭': [[680, 160], '北门出', 'right'],
    '东门 · 郭沫若题额': [[1130, 880], '东门', 'left'],
    '李清照纪念堂 · 漱玉泉': [[875, 755], '李清照纪念堂·漱玉泉', 'top'],
    '泺源堂 · 趵突泉': [[590, 925], '泺源堂·趵突泉', 'bottom'],
    '泺苑水街 · 北门出': [[680, 160], '泺苑水街·北门出', 'right'],
    '白雪楼': [[620, 1080], '白雪楼', 'bottom'],
    '沧园': [[980, 1130], '沧园', 'right'],
    '北门出': [[680, 160], '北门出', 'right']
  };

  const zoneColor = id => (ZONES.find(z => z.id === id) || {}).color || '#c2455a';
  const shortName = name => name.replace(' · ', '·').replace(/[「」]/g, '');
  const pct = ([x, y]) => ({ left: (x / W * 100) + '%', top: (y / H * 100) + '%' });
  const svg = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const node = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

  function polyline(lines, pts, color, width, dash, opacity) {
    const d = pts.map(p => p.join(',')).join(' ');
    lines.append(svg('polyline', {
      points: d, fill: 'none', stroke: '#ffffff', 'stroke-width': width + 6,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: opacity * .9
    }));
    lines.append(svg('polyline', {
      points: d, fill: 'none', stroke: color, 'stroke-width': width,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'stroke-dasharray': dash || '16 10', opacity
    }));
  }

  /* 创建高清导览图容器、缩放与拖拽 */
  function frame(containerId, mode) {
    const el = document.getElementById(containerId);
    if (!el) return null;
    el.replaceChildren();
    el.classList.remove('real-map-error');
    el.classList.add('guide-map');

    const head = node('div', 'guide-head');
    const b = node('b', '', '趵突泉景区官方导览图');
    const span = node('span', '', mode === 'sites'
      ? '高清园区平面图 · 已标注 19 处点位与片区路线 · 点击圆点查看图片与简介'
      : '高清园区平面图 · 已标注当前路线站点与顺序 · 滚轮或按钮可放大');
    head.append(b, span);

    const vp = node('div', 'guide-viewport');
    const stage = node('div', 'guide-stage');
    const img = node('img');
    img.src = 'assets/img/baotu-official-map.jpg';
    img.alt = '趵突泉景区官方导览图';
    img.draggable = false;
    const lines = svg('svg', { class: 'guide-lines', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none' });
    const pins = node('div', 'guide-pins');
    stage.append(img, lines, pins);
    vp.append(stage);

    const tools = node('div', 'g-tools');
    const zoomIn = node('button', '', '+'), zoomOut = node('button', '', '−'), reset = node('button', 'reset', '复位');
    zoomIn.title = '放大'; zoomOut.title = '缩小'; reset.title = '复位视图';
    tools.append(zoomIn, zoomOut, reset);

    el.append(head, vp, tools);

    let scale = 1, tx = 0, ty = 0;
    const clamp = () => {
      const mx = Math.max(0, (scale - 1) * vp.clientWidth / 2);
      const my = Math.max(0, (scale - 1) * vp.clientHeight / 2);
      tx = Math.max(-mx, Math.min(mx, tx));
      ty = Math.max(-my, Math.min(my, ty));
    };
    const apply = () => {
      clamp();
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    };
    const setScale = v => { scale = Math.max(1, Math.min(2.6, v)); if (scale === 1) { tx = 0; ty = 0; } apply(); };
    zoomIn.onclick = () => setScale(scale + 0.35);
    zoomOut.onclick = () => setScale(scale - 0.35);
    reset.onclick = () => { scale = 1; tx = 0; ty = 0; apply(); };
    vp.addEventListener('wheel', e => {
      e.preventDefault();
      setScale(scale + (e.deltaY < 0 ? .18 : -.18));
    }, { passive: false });

    let drag = null;
    vp.addEventListener('pointerdown', e => {
      if (scale <= 1 || e.target.closest('.g-pin')) return;
      drag = { x: e.clientX - tx, y: e.clientY - ty };
      vp.classList.add('dragging');
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', e => {
      if (!drag) return;
      tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply();
    });
    const endDrag = () => { drag = null; vp.classList.remove('dragging'); };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);

    return { el, lines, pins, zoomIn, zoomOut, reset };
  }

  /* 景区漫游：19 处点位 + 四片区路线（当前片区高亮） */
  function createSites(containerId) {
    if (instances[containerId]) return instances[containerId];
    const f = frame(containerId, 'sites');
    if (!f) return null;
    const { lines, pins } = f;

    const zoneLines = {};
    ZONES.forEach(z => {
      const pts = SITES.filter(s => s.zone === z.id).map(s => POS[s.id]).filter(Boolean);
      const g = svg('g', { class: 'g-zone-route', 'data-zone': z.id });
      lines.append(g);
      zoneLines[z.id] = g;
    });

    const pinNodes = {};
    SITES.forEach(s => {
      const p = POS[s.id]; if (!p) return;
      const color = zoneColor(s.zone);
      const pin = node('div', 'g-pin', '');
      Object.assign(pin.style, pct(p));
      pin.dataset.site = s.id;
      pin.dataset.zone = s.zone;
      const dot = node('button', 'g-dot', '');
      dot.style.setProperty('--c', color);
      dot.type = 'button';
      dot.title = s.name + ' · 点击查看图片与简介';
      dot.setAttribute('aria-label', s.name);
      const label = node('span', 'g-label dir-' + (DIR[s.id] || 'top'), shortName(s.name));
      pin.append(dot, label);
      pin.addEventListener('click', () => {
        if (window.RoamAPI && window.RoamAPI.openSite) window.RoamAPI.openSite(s.id);
      });
      pins.append(pin);
      pinNodes[s.id] = pin;
    });

    [['南门', 'bottom'], ['北门', 'top'], ['东门', 'right']].forEach(([name, dir]) => {
      const pin = node('div', 'g-gate dir-' + dir, name);
      Object.assign(pin.style, pct(POS[name]));
      pins.append(pin);
    });

    const api = {
      mode: 'sites', embed: false,
      focusZone(id) {
        Object.entries(zoneLines).forEach(([k, g]) => {
          g.replaceChildren();
          const pts = SITES.filter(s => s.zone === k).map(s => POS[s.id]).filter(Boolean);
          polyline(g, pts, zoneColor(k), k === id ? 7 : 4, '14 10', k === id ? .95 : .3);
        });
        Object.entries(pinNodes).forEach(([k, p]) => p.classList.toggle('active', SITES.find(s => s.id === k).zone === id));
      },
      focusSite(id) {
        if (pinNodes[id]) pinNodes[id].classList.add('active');
      },
      reset() { api.focusZone(window.RoamAPI ? window.RoamAPI.current() : 'core'); f.reset.onclick(); }
    };
    api.focusZone(window.RoamAPI ? window.RoamAPI.current() : 'core');
    instances[containerId] = api;
    return api;
  }

  /* 最佳路线：在官方导览图上标注当前路线的站点序号与顺序连线 */
  function createRoute(containerId) {
    if (instances[containerId]) return instances[containerId];
    const f = frame(containerId, 'route');
    if (!f) return null;
    const { lines, pins } = f;

    const api = {
      mode: 'route', embed: false,
      setRoute(route) {
        if (!route) return;
        lines.replaceChildren();
        pins.replaceChildren();
        const items = route.stops.map((s, i) => {
          const m = STOP_POS[s.name] || [[], shortName(s.name), i % 2 ? 'bottom' : 'top'];
          return { name: m[1], pos: m[0], dir: m[2] || (i % 2 ? 'bottom' : 'top') };
        }).filter(x => x.pos && x.pos.length === 2);
        polyline(lines, items.map(x => x.pos), route.color, 7, '16 10', .95);
        items.forEach((x, i) => {
          const pin = node('div', 'g-pin g-stop', '');
          Object.assign(pin.style, pct(x.pos));
          const dot = node('span', 'g-dot', String(i + 1));
          dot.style.setProperty('--c', route.color);
          const label = node('span', 'g-label dir-' + x.dir, x.name);
          pin.append(dot, label);
          pins.append(pin);
        });
        [['南门', 'bottom'], ['北门', 'top'], ['东门', 'right']].forEach(([name, dir]) => {
          const gate = node('div', 'g-gate dir-' + dir, name);
          Object.assign(gate.style, pct(POS[name]));
          pins.append(gate);
        });
      }
    };
    api.setRoute(window.RouteAPI ? window.RouteAPI.getRoute() : BEST_ROUTES[0]);
    instances[containerId] = api;
    return api;
  }

  function clear() {
    Object.keys(instances).forEach(k => {
      const el = document.getElementById(k);
      if (el) el.replaceChildren();
      delete instances[k];
    });
  }

  window.RealMap = { createSites, createRoute, clear, available: () => true };
})();

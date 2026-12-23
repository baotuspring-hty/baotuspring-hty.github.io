(() => {
  const { ZONES, CHRONICLE } = window.DATA;
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const RAMP = ['#e7f0ee','#c5e2df','#8fc5c9','#e0a4a3','#c2455a','#8f2438'];
  const color = t => RAMP[Math.min(5, Math.floor(Math.max(0, t) * 5.999))];

  const PEOPLE = {
    core: { literati:'曾巩 · 晁补之 · 元好问 · 胡祇遹 · 王恽 · 赵孟頫 · 张养浩 · 晏璧 · 王守仁 · 王士禛 · 蒲松龄 · 施闰章 · 田雯 · 蒋士铨 · 何绍基 · 魏源 · 刘鹗', imperial:'鲁桓公 · 齐襄公 · 康熙帝 · 雍正帝 · 乾隆帝' },
    ciyun: { literati:'李清照 · 郑潜 · 郭沫若（纪念堂题匾）', imperial:'—（李清照纪念堂为现代纪念建筑，无帝王题咏）' },
    garden: { literati:'宋褧 · 李攀龙 · 王苹 · 施闰章 · 翁方纲 · 李苦禅 · 王雪涛', imperial:'—' },
    shuijie: { literati:'石韫玉 · 郑孝胥 · 郭沫若 · 武中奇 · 蒋维崧', imperial:'—' }
  };
  const ZONE_LABEL = { core:[350,265], ciyun:[650,265], garden:[420,460], shuijie:[420,142] };
  const DATA = {};
  ZONES.forEach(z => {
    const items = CHRONICLE.filter(d => d.zone === z.id);
    DATA[z.id] = {
      poem: items.filter(d => d.kind === 'poem').length,
      imperial: items.filter(d => d.kind === 'imperial').length,
      record: items.filter(d => d.kind === 'record').length,
      all: items.length
    };
  });
  const maxAll = Math.max(...ZONES.map(z => DATA[z.id].poem + DATA[z.id].imperial * 2.5 + DATA[z.id].record * 1.5));
  const maxPoem = Math.max(1, ...ZONES.map(z => DATA[z.id].poem));
  const maxImp = Math.max(1, ...ZONES.map(z => DATA[z.id].imperial));

  let mode = 'all';
  const norm = id => {
    const d = DATA[id];
    if (mode === 'literati') return d.poem / maxPoem;
    if (mode === 'imperial') return d.imperial / maxImp;
    return (d.poem + d.imperial * 2.5 + d.record * 1.5) / maxAll;
  };
  const countOf = id => mode === 'literati' ? DATA[id].poem : mode === 'imperial' ? DATA[id].imperial : DATA[id].all;

  $('#docN').textContent = CHRONICLE.length;
  $('#docN2').textContent = CHRONICLE.length;

  const modes = { all:'综合热力（文人 1× + 帝王 2.5× + 史籍 1.5×）', literati:'文人墨客题咏（诗词条数）', imperial:'历代帝王题咏（御制诗与御题）' };
  const sw = $('#modeSwitch');
  sw.querySelectorAll('button').forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });

  function render() {
    $('#mapCap').textContent = modes[mode];
    // 统计卡
    const totalPoem = ZONES.reduce((n, z) => n + DATA[z.id].poem, 0);
    const totalImp = ZONES.reduce((n, z) => n + DATA[z.id].imperial, 0);
    const totalRec = ZONES.reduce((n, z) => n + DATA[z.id].record, 0);
    const stats = $('#miniStats'); stats.replaceChildren();
    [['收录诗词', totalPoem], ['帝王题咏', totalImp], ['史籍记载', totalRec]].forEach(([label, v]) => {
      const d = el('div', 'card stat'); d.append(el('b', '', v), el('small', '', label)); stats.append(d);
    });

    // 热力地图
    const map = $('#heatMap'); map.replaceChildren();
    ZONES.forEach(z => {
      const t = norm(z.id);
      const dark = t > .52;
      const fg = dark ? '#fff' : '#25404a';
      const sub = dark ? 'rgba(255,255,255,.88)' : '#4b6369';
      const g = svg('g', { style:'cursor:pointer' });
      g.append(svg('path', { d:z.path, fill:color(t), 'fill-opacity':'.82', stroke:'#25404a', 'stroke-width':1.1, 'stroke-opacity':'.35' }));
      const [x, y] = ZONE_LABEL[z.id];
      const n1 = svg('text', { x, y:y - 8, 'text-anchor':'middle', 'font-size':15, 'font-weight':600, fill:fg });
      n1.textContent = z.name;
      const n2 = svg('text', { x, y:y + 18, 'text-anchor':'middle', 'font-size':22, 'font-weight':600, fill:fg });
      n2.textContent = Math.round(t * 100);
      const n3 = svg('text', { x, y:y + 38, 'text-anchor':'middle', 'font-size':11, fill:sub });
      n3.textContent = countOf(z.id) + ' 条 · 指数 ' + Math.round(t * 100);
      g.append(n1, n2, n3);
      g.addEventListener('click', () => location.href = 'index.html#zone=' + z.id);
      map.append(g);
    });
    const tip = svg('text', { x:420, y:34, 'text-anchor':'middle', 'font-size':12, fill:'#72868b' });
    tip.textContent = '↑ 北门   ·   示意分区，点击片区查看景点';
    map.append(tip);

    // 条形对比
    const bars = $('#bars'); bars.replaceChildren();
    ZONES.forEach(z => {
      const d = DATA[z.id], row = el('div', 'bar-row');
      const top = el('div', 'row-top');
      top.append(el('b', '', z.name), el('span', '', `诗 ${d.poem} · 帝王 ${d.imperial} · 记载 ${d.record}`));
      const track = el('div', 'bar-track'), fill = el('div', 'bar-fill');
      const t = norm(z.id);
      fill.style.width = Math.max(2, Math.round(t * 100)) + '%';
      fill.style.background = color(t);
      track.append(fill); row.append(top, track); bars.append(row);
    });

    // 代表名人
    const people = $('#people'); people.replaceChildren();
    ZONES.forEach(z => {
      const h = el('h3', '', z.name); h.style.marginTop = '14px';
      const list = el('div', 'people-list');
      const p = PEOPLE[z.id];
      if (mode === 'imperial') list.append(el('span', '', p.imperial));
      else if (mode === 'literati') list.append(el('span', '', p.literati));
      else { list.append(el('span', '', '帝王：' + p.imperial), el('span', '', '文人：' + p.literati)); }
      people.append(h, list);
    });

    // 明细表
    const tb = $('#matrix');
    tb.innerHTML = '<thead><tr><th>片区</th><th>主要景点</th><th>诗词</th><th>帝王题咏</th><th>史籍记载</th><th>综合指数</th></tr></thead>';
    const tbody = el('tbody');
    ZONES.forEach(z => {
      const d = DATA[z.id], idx = Math.round((d.poem + d.imperial * 2.5 + d.record * 1.5) / maxAll * 100);
      const tr = el('tr');
      const a = el('a', '', z.name); a.href = 'index.html#zone=' + z.id; a.style.color = 'var(--red-dark)';
      const td0 = el('td'); td0.append(a);
      const names = window.DATA.SITES.filter(s => s.zone === z.id).map(s => s.name).join('、');
      [td0, el('td', '', names), el('td', '', d.poem), el('td', '', d.imperial), el('td', '', d.record)].forEach(td => tr.append(td));
      const td = el('td'); td.innerHTML = `<b style="color:${color(idx / 100)}">${idx}</b>`;
      tr.append(td); tbody.append(tr);
    });
    tb.append(tbody);
  }
  render();
})();

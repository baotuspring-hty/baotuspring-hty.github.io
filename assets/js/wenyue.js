(() => {
  const { CHRONICLE, kindLabel } = window.DATA;
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const ERAS = ['全部', '先秦', '北魏', '北宋', '金', '元', '明', '明末清初', '清', '近现代'];
  const KINDS = ['全部', '历史记载', '诗词', '帝王题咏'];
  const ERA_DY = { '先秦':1, '北魏':5, '北宋':8, '金':11, '元':11, '明':12, '明末清初':13, '清':13, '近现代':14 };
  const SY_SEARCH = (key, dy = 0) =>
    'https://sou-yun.cn/QueryPoem.aspx?key=' + encodeURIComponent(key) +
    '&au=&dy=' + dy + '&pt=All&sic=0&sc=0&pm=False&smo=False';
  let era = '全部', kind = '全部';

  $('#statTotal').textContent = `收录 ${CHRONICLE.length} 条文献与诗词`;
  if ($('#statMore')) $('#statMore').textContent = CHRONICLE.length;
  $('#statPoem').textContent = `诗词 ${CHRONICLE.filter(d => d.kind === 'poem').length} 首`;
  $('#statImperial').textContent = `帝王题咏 ${CHRONICLE.filter(d => d.kind === 'imperial').length} 首`;

  const kindBar = $('#kindFilters');
  KINDS.forEach(k => {
    const b = el('button', 'chip', k);
    b.setAttribute('aria-pressed', String(k === kind));
    b.onclick = () => { kind = k; [...kindBar.querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', String(x.textContent === k))); render(); };
    kindBar.append(b);
  });
  const eraBar = $('#eraNav');
  ERAS.forEach(e => {
    const b = el('button', '', e);
    b.setAttribute('aria-pressed', String(e === era));
    b.onclick = () => { era = e; [...eraBar.querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', String(x.textContent === e))); render(); };
    eraBar.append(b);
  });

  const pillClass = { record:'pill green', poem:'pill blue', imperial:'' };
  function docCard(d) {
    const c = el('article', 'card doc');
    const top = el('div', 'doc-top');
    top.append(el('span', 'who', d.figure), el('span', pillClass[d.kind], kindLabel[d.kind]));
    c.append(top, el('h3', '', d.title));
    c.append(el('div', '', ''));
    const body = d.kind === 'record'
      ? el('p', 'prose', d.text)
      : el('div', 'verse', d.text);
    c.append(body);
    if (d.note) c.append(el('p', 'prose', '按：' + d.note));
    const src = el('div', 'src');
    src.append(el('span', '', d.year + ' · ' + d.src));
    if (d.sy) {
      const a = el('a', '', '搜韵原文 ↗');
      a.href = 'https://sou-yun.cn/Query.aspx?type=poem1&id=' + d.sy;
      a.target = '_blank'; a.rel = 'noopener';
      src.append(a);
    }
    c.append(src);
    return c;
  }

  function render() {
    const box = $('#chronicle');
    box.replaceChildren();
    const list = CHRONICLE.filter(d => (era === '全部' || d.era === era) && (kind === '全部' || kindLabel[d.kind] === kind));
    let count = 0;
    ERAS.filter(e => e !== '全部').forEach(e => {
      const items = list.filter(d => d.era === e);
      if (!items.length) return;
      count += items.length;
      const block = el('section', 'era-block');
      const head = el('div', 'era-head');
      head.append(el('b', '', e), el('div', 'bar'), el('small', '', items.length + ' 条'));
      const more = el('a', 'era-more', '更多' + e + '题咏 ↗');
      more.href = SY_SEARCH('趵突泉', ERA_DY[e] || 0);
      more.target = '_blank'; more.rel = 'noopener';
      head.append(more);
      block.append(head);
      const grid = el('div', 'doc-grid');
      items.forEach(d => grid.append(docCard(d)));
      block.append(grid);
      box.append(block);
    });
    if (!count) box.append(el('p', 'note', '当前筛选条件下暂无条目，请切换朝代或类型。'));
  }
  render();
})();

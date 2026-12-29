/* ------------------------------------------------------------
   화면을 그리는 코드. 숫자는 data.js, 지도 모양은 map.js에 있다.
   ------------------------------------------------------------ */
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- 숫자 표기 ---------- */
  const num = (v, d = 0) => v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const small = (v) => num(v, v < 10 ? 1 : 0);
  const pct = (v) => small(v) + '%';
  // 1억 kWh = 100,000MWh
  const eok = (mwh) => { const v = Math.abs(mwh) / 1e5; return num(v, v < 100 ? 1 : 0) + '억'; };
  const kw = (mw) => mw >= 10 ? num(mw / 10, mw < 100 ? 1 : 0) + '만\u00a0kW' : num(mw * 1000) + 'kW';
  // 받침에 맞춰 조사를 고른다
  const josa = (word, withFinal, without) => {
    const c = word.charCodeAt(word.length - 1) - 0xAC00;
    return word + (c >= 0 && c % 28 ? withFinal : without);
  };

  /* ---------- 지역별 값 ---------- */
  const names = Object.keys(REGIONS);
  const FIRST = 2016, LAST = 2025;
  const rate = (r) => REGIONS[r].made / REGIONS[r].used * 100;
  const rateIn = (r, year) => year === LAST ? rate(r) : REGIONS[r].ratio[year - FIRST];
  const gap = (r) => REGIONS[r].made - REGIONS[r].used;
  const nukeCoal = (r) => (REGIONS[r].mix.원자력 || 0) + (REGIONS[r].mix.석탄 || 0);
  const level = (v) => v < 30 ? 0 : v < 100 ? 1 : v < 150 ? 2 : v < 200 ? 3 : 4;
  const byRate = [...names].sort((a, b) => rate(b) - rate(a));
  const nation = names.reduce((s, r) => ({ made: s.made + REGIONS[r].made, used: s.used + REGIONS[r].used }), { made: 0, used: 0 });
  const LABEL = { 신재생: '신재생에너지', 집단에너지: '열병합' };
  const label = (k) => LABEL[k] || k;

  let picked = '';      // 고른 지역, 없으면 전국
  let year = LAST;      // 지도에 보이는 해
  let byAmount = false; // 비교 그래프 기준

  /* ---------- 지도 ---------- */
  const JEJU = 'translate(0 -38)'; // 제주를 육지 쪽으로 옮긴다
  const shift = (r) => r === '제주' ? ` transform="${JEJU}"` : '';
  // 작은 지역이 큰 지역 위에 오도록 그리는 순서
  const LAYERS = ['경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주', '서울', '인천', '세종', '대전', '광주', '대구', '울산', '부산'];
  const LABEL_AT = {
    서울: [152, 123], 인천: [88, 152], 경기: [190, 166], 강원: [272, 104], 충북: [214, 232], 충남: [132, 236],
    세종: [174, 240], 대전: [193, 270], 전북: [172, 340], 광주: [141, 402], 전남: [178, 428], 경북: [302, 256],
    대구: [301, 330], 울산: [364, 364], 부산: [347, 398], 경남: [264, 382], 제주: [113, 570],
  };
  // 손가락으로 누르기 쉽게 작은 지역에 덧댄 투명한 원
  const TOUCH = [
    ['인천', 88, 152, 17], ['서울', 152, 127, 19], ['인천', 112, 134, 21], ['세종', 176, 247, 14], ['대전', 193, 274, 15],
    ['광주', 141, 408, 18], ['대구', 303, 337, 22], ['울산', 363, 366, 23], ['부산', 348, 400, 21],
  ];

  function drawMap() {
    const land = LAYERS.map((r) => `<path data-r="${r}" d="${SHAPES[r]}"${shift(r)}/>`).join('');
    const islands = `<rect class="inset" x="340" y="24" width="68" height="50"/>
      <path data-r="경북" d="${ULLEUNG}" transform="translate(351 34)"/><circle data-r="경북" cx="391" cy="42" r="2"/>
      <text class="s" x="357" y="62">울릉도</text><text class="s" x="391" y="62">독도</text>`;
    const touch = TOUCH.map(([r, x, y, k]) => `<circle class="hit" data-r="${r}" cx="${x}" cy="${y}" r="${k}"/>`).join('');
    const text = names.map((r) => {
      const [x, y] = LABEL_AT[r];
      return `<text data-l="${r}" x="${x}" y="${y + 4}">${r}</text><text class="v" data-l="${r}" data-v x="${x}" y="${y + 17}"></text>`;
    }).join('');
    $('#map').innerHTML = land + islands + touch + '<path class="sel" d=""/>' + text;
    $('#map').addEventListener('click', (e) => { if (e.target.dataset.r) pick(e.target.dataset.r); });
  }

  function paintMap() {
    for (const r of names) {
      const v = rateIn(r, year), c = 'b' + level(v);
      $$(`#map [data-r="${r}"]:not(.hit)`).forEach((el) => el.setAttribute('class', c));
      $$(`#map [data-l="${r}"]`).forEach((el) => {
        el.setAttribute('class', (r === '인천' ? 'out' : c) + ('v' in el.dataset ? ' v' : ''));
        if ('v' in el.dataset) el.textContent = pct(v);
      });
    }
  }

  /* ---------- 연도 막대와 재생 ---------- */
  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; $('#play').textContent = '재생'; };
  function setYear(y) {
    year = y;
    $('#year').value = y;
    $('#yearNow').textContent = y + '년';
    paintMap();
    showResult();
  }
  function setupYear() {
    $('#year').addEventListener('input', (e) => { stop(); setYear(+e.target.value); });
    $('#play').addEventListener('click', () => {
      if (timer) return stop();
      $('#play').textContent = '멈춤';
      setYear(year >= LAST ? FIRST : year + 1);
      timer = setInterval(() => { if (year >= LAST) return stop(); setYear(year + 1); if (year >= LAST) stop(); }, 1000);
    });
    $('#res').addEventListener('click', (e) => { if (e.target.id === 'back') { stop(); setYear(LAST); } });
  }

  /* ---------- 고른 지역의 결과 ---------- */
  function twoBars(made, used, colors) {
    const max = Math.max(made, used), same = Math.min(made, used) / max * 100, rest = 100 - same;
    const bar = (extra, color) => {
      const all = same + extra;
      return `<span class="track" style="width:${all * .55}%"><i class="c-ink" style="width:${same / all * 100}%"></i>${extra ? `<i class="${color}" style="width:${extra / all * 100}%"></i>` : ''}</span>`;
    };
    return `<span>만든 전기</span><div class="bar">${bar(made > used ? rest : 0, colors[0])}<b>${eok(made)}\u00a0kWh</b></div>`
      + `<span>쓴 전기</span><div class="bar">${bar(made > used ? 0 : rest, colors[1])}<b>${eok(used)}\u00a0kWh</b></div>`;
  }

  function showResult() {
    const now = year === LAST, r = picked, say = $('#say'), more = $('#more');
    $('#mk').hidden = !now;
    $('#shareRow').hidden = !r;

    if (!r) { // 전국
      const plus = names.filter((n) => rateIn(n, year) >= 100).length;
      $('#who').textContent = '전국';
      $('#pctLabel').textContent = now ? '자급률' : `${year}년 남는 지역`;
      $('#pct').textContent = now ? pct(nation.made / nation.used * 100) : plus + '곳';
      say.textContent = now ? '지역마다 3%부터 252%까지 다릅니다' : `모자란 지역은 ${names.length - plus}곳입니다`;
      if (now) $('#mk').innerHTML = twoBars(nation.made, nation.used, ['c-gray', 'c-gray']);
      more.innerHTML = now
        ? '전국을 합치면 쓴 만큼 만들고 있습니다. 두 값의 차이는 주로 발전소가 스스로 쓴 전기와 보내는 동안의 손실입니다.'
        : `${year}년에 자급률이 100%를 넘은 지역은 ${plus}곳입니다. <button class="btn" id="back" type="button" style="margin-top:12px">2025년으로 돌아가기</button>`;
      return;
    }

    const d = REGIONS[r], v = rateIn(r, year), up = v >= 100;
    $('#who').textContent = d.name;
    $('#pctLabel').textContent = now ? '자급률' : `${year}년 자급률`;
    $('#pct').textContent = pct(v);
    say.innerHTML = up ? '<b class="more">전기가 남는 지역</b>' : '<b class="less">전기가 모자란 지역</b>';
    if (now) {
      const k = byRate.indexOf(r) + 1;
      const place = k === 1 || k === names.length ? '가장' : (up ? k : names.length + 1 - k) + '번째로';
      $('#mk').innerHTML = twoBars(d.made, d.used, ['c-more', 'c-less']);
      more.innerHTML = `만든 전기가 쓴 전기보다 <b class="${up ? 'more' : 'less'}">${eok(gap(r))}\u00a0kWh ${up ? '많습니다' : '적습니다'}</b>. 자급률은 17개 시\u2060·\u2060도 가운데 ${place} ${up ? '높습니다' : '낮습니다'}.`;
    } else {
      more.innerHTML = `${year}년 자급률은 ${pct(v)}, 2025년은 ${pct(rate(r))}입니다. <button class="btn" id="back" type="button" style="margin-top:12px">2025년으로 돌아가기</button>`;
    }
  }

  function bars(el, rows) {
    const max = Math.max(...rows.map((x) => x[1]));
    el.innerHTML = rows.map(([name, v]) => `<div>${name}<span><i style="width:${Math.max(v / max * 64, .8)}%"></i><em>${num(v)}%</em></span></div>`).join('');
  }

  function showDetail() {
    const r = picked;
    $('#detail').hidden = !r;
    if (!r) return;
    const d = REGIONS[r], a = d.ratio[0], z = d.ratio[9];
    $('#dTitle').textContent = d.name + ' 자세히 보기';

    const same = Math.abs(z - a) < .05 * Math.max(a, z);
    $('#dYear').textContent = `2016년 ${pct(a)}에서 2025년 ${pct(z)}로 ${same ? '큰 변화가 없습니다' : z > a ? '높아졌습니다' : '낮아졌습니다'}.`;
    const top = Math.max(118, ...d.ratio), H = $('#cols').clientHeight * .78;
    $('#cols').innerHTML = d.ratio.map((v, i) => `<div><span>${small(v)}</span><i style="height:${Math.max(v / top * 78, .6)}%;background:var(--${v >= 100 ? 'more' : 'less'})"></i><small>${i % 3 ? `'${16 + i}` : FIRST + i}</small></div>`).join('')
      + `<i class="ref" style="bottom:${22 + 100 / top * H}px"></i>`;

    $('#dCap').textContent = `2025년 말 설비용량은 모두 ${kw(d.capacity)}입니다.`;
    bars($('#dMix'), Object.entries(d.mix).map(([k, v]) => [label(k), v]));
    $('#dPlants').innerHTML = d.plants.map(([n, kind, where, mw]) => `<li><span>${n}<small>${label(kind)}, ${where}</small></span><b>${kw(mw)}</b></li>`).join('');

    const use = Object.entries(d.use).map(([k, v]) => [k === '기타' ? '공공, 농업 등' : k, v]).sort((x, y) => y[1] - x[1]);
    $('#dUse').textContent = `${josa(use[0][0], '이', '가')} ${use[0][1]}%로 가장 많이 씁니다. 전국에서는 제조업 46%, 서비스업 30%, 주거용 16%입니다.`;
    bars($('#dUseBars'), use);
  }

  function pick(r) {
    picked = REGIONS[r] ? r : '';
    $('#pick').value = picked;
    const sel = $('#map .sel');
    sel.setAttribute('d', picked ? SHAPES[picked] : '');
    sel.setAttribute('transform', picked === '제주' ? JEJU : '');
    showResult(); showDetail(); drawRank();
    try { // 고른 지역을 주소에 남겨 링크로 나눌 수 있게 한다
      const u = new URL(location); picked ? u.searchParams.set('r', REGIONS[picked].id) : u.searchParams.delete('r');
      history.replaceState(null, '', u);
    } catch (e) { /* 주소를 바꿀 수 없는 환경이면 그냥 둔다 */ }
  }

  function setupPick() {
    $('#pick').innerHTML = '<option value="">전국</option>' + names.map((r) => `<option value="${r}">${REGIONS[r].name}</option>`).join('');
    $('#pick').addEventListener('change', (e) => pick(e.target.value));
    $('#share').addEventListener('click', async () => {
      const btn = $('#share'), url = location.href.split('#')[0];
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = '복사했습니다';
      } catch (e) { btn.textContent = '주소창의 주소를 복사해 주세요'; }
      setTimeout(() => { btn.textContent = '이 지역 링크 복사'; }, 2200);
    });
  }

  /* ---------- 17개 시·도 비교 ---------- */
  function drawRank() {
    const max = Math.max(...names.map(gap)), min = -Math.min(...names.map(gap)), best = rate(byRate[0]);
    const zero = byAmount ? min / (max + min) * 100 : 100 / best * 100; // 기준선 위치
    const list = byAmount ? [...names].sort((a, b) => gap(b) - gap(a)) : byRate;
    const head = byAmount
      ? `<em style="right:${101.5 - zero}%">모자람</em><em style="left:${zero + 1.5}%">남음</em>`
      : `<em style="left:${zero}%;transform:translateX(-50%)">100%</em>`;
    const row = (r) => {
      const v = byAmount ? gap(r) : rate(r), up = byAmount ? v > 0 : v >= 100;
      const w = byAmount ? Math.abs(v) / (max + min) * 100 : v / best * 100;
      const left = !byAmount ? 0 : up ? zero : zero - w;
      const text = byAmount ? (up ? '+' : '−') + eok(v) : pct(v);
      return `<button type="button" data-r="${r}" aria-pressed="${r === picked}"><span>${r}</span><span class="t"><i style="left:${left}%;width:${w}%;background:var(--${up ? 'more' : 'less'})"></i></span><b>${text}</b></button>`;
    };
    $('#ranking').style.setProperty('--z', zero + '%');
    $('#ranking').innerHTML = `<div class="cap"><span></span><span>${head}</span><span></span></div>` + list.map(row).join('');
  }
  function setupRank() {
    const set = (v) => { byAmount = v; $('#byRate').setAttribute('aria-pressed', !v); $('#byGap').setAttribute('aria-pressed', v); drawRank(); };
    $('#byRate').addEventListener('click', () => set(false));
    $('#byGap').addEventListener('click', () => set(true));
    $('#ranking').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      stop(); setYear(LAST); pick(b.dataset.r);
      $('#find').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 왜 다를까 ---------- */
  function drawWhy() {
    const have = byRate.filter(nukeCoal), none = byRate.filter((r) => !nukeCoal(r));
    const mark = (r) => `<b class="${rate(r) >= 100 ? 'more' : 'less'}">${pct(rate(r))}</b>`;
    $('#withNC').innerHTML = '<div class="h"><span>지역</span><span>전체 설비에서 차지하는 비율</span><span>자급률</span></div>' + have.map((r) => {
      const n = REGIONS[r].mix.원자력 || 0, c = REGIONS[r].mix.석탄 || 0;
      return `<div><span>${r}</span><span class="st">${n ? `<i class="c-ink" style="width:${n}%"></i>` : ''}${c ? `<i class="c-gray" style="width:${c}%"></i>` : ''}<em>${n + c}%</em></span>${mark(r)}</div>`;
    }).join('');
    $('#withoutNC').innerHTML = '<div class="h"><span>지역</span><span>가장 큰 설비</span><span>자급률</span></div>' + none.map((r) => {
      const [k, v] = Object.entries(REGIONS[r].mix)[0];
      return `<div><span>${r}</span><span>${label(k)} ${v}%</span>${mark(r)}</div>`;
    }).join('');

    const land = LAYERS.map((r) => `<path class="${rate(r) >= 100 ? 'up' : 'down'}" d="${SHAPES[r]}"${shift(r)}/>`).join('');
    const dots = [...BIG_PLANTS].sort((a, b) => b[2] - a[2]).map(([name, kind, gw, lon, lat, side, dy]) => {
      const [x, y] = toMap(lon, lat), k = Math.sqrt(gw) * 4.6; // 원의 넓이가 용량에 비례한다
      const at = side === 'l' ? [x - k - 5, y + 5 + dy, 'end'] : side === 'r' ? [x + k + 5, y + 5 + dy, 'start'] : [x, y + k + 15 + dy, 'middle'];
      return [`<circle class="${kind}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.toFixed(1)}"><title>${name} (${kind}) ${num(gw * 100)}만 kW</title></circle>`,
        `<text x="${at[0].toFixed(1)}" y="${at[1].toFixed(1)}" text-anchor="${at[2]}">${name}</text>`];
    });
    $('#plantMap').innerHTML = land + dots.map((d) => d[0]).join('') + dots.map((d) => d[1]).join('');
  }

  function drawFares() {
    const scale = 64 / 16.4;
    $('#fares').innerHTML = FARES.map(([name, lo, hi, text]) => `<div>${name}<span class="t"><i style="left:${lo * scale}%;width:${(hi - lo) * scale}%"></i><em style="left:${hi * scale}%">${text || `${lo}~${hi}원`}</em></span></div>`).join('');
  }

  /* ---------- 선 그래프: 손가락, 마우스, 좌우 화살표 키로 값을 볼 수 있다 ---------- */
  function lineChart(box, data, max, step) {
    const svg = box.querySelector('svg'), tip = box.querySelector('.tip');
    let at = -1, g;
    const draw = () => {
      const W = svg.clientWidth, H = svg.clientHeight;
      if (!W) return;
      const L = 34, R = W < 500 ? 14 : 20, T = 26, B = 30, x0 = data[0][0], x1 = data.at(-1)[0];
      const X = (y) => L + (y - x0) / (x1 - x0) * (W - L - R), Y = (v) => T + (1 - v / max) * (H - T - B);
      g = { W, L, R, X, Y };
      let s = '';
      for (let v = 0; v <= max; v += step) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
      const every = W < 500 ? 20 : 10;
      for (let y = Math.ceil(x0 / every) * every; y <= x1; y += every) s += `<text x="${X(y)}" y="${H - 8}" text-anchor="middle">${y}</text>`;
      const pts = data.map(([y, v]) => `${X(y)} ${Y(v)}`).join('L');
      s += `<path d="M${pts}L${X(x1)} ${Y(0)}L${X(x0)} ${Y(0)}Z" fill="var(--ink)" opacity=".1"/><path d="M${pts}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>`;
      s += [data[0], data.at(-1)].map(([y, v], i) => `<circle cx="${X(y)}" cy="${Y(v)}" r="5" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/><text class="lab" x="${X(y) + (i ? 0 : 12)}" y="${Y(v) + (i ? -14 : 2)}" text-anchor="${i ? 'end' : 'start'}">${y}년 ${v}%</text>`).join('');
      svg.innerHTML = s + '<g class="cur"></g>';
      if (at >= 0) show(at);
    };
    const show = (i) => {
      at = Math.min(data.length - 1, Math.max(0, i));
      const [y, v] = data[at], x = g.X(y), yy = g.Y(v);
      svg.querySelector('.cur').innerHTML = `<line x1="${x}" x2="${x}" y1="${g.Y(max)}" y2="${g.Y(0)}" stroke="var(--mute)"/><circle cx="${x}" cy="${yy}" r="5" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>`;
      tip.textContent = `${y}년 ${v.toFixed(2)}%`;
      tip.style.opacity = 1;
      tip.style.left = Math.min(g.W - tip.offsetWidth, Math.max(0, x - tip.offsetWidth / 2)) + 'px';
      tip.style.top = svg.offsetTop + Math.max(0, yy - 48) + 'px';
    };
    const hide = () => { at = -1; tip.style.opacity = 0; const c = svg.querySelector('.cur'); if (c) c.innerHTML = ''; };
    const move = (e) => { const b = svg.getBoundingClientRect(); show(Math.round((e.clientX - b.left - g.L) / (g.W - g.L - g.R) * (data.length - 1))); };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); show((at < 0 ? data.length - 1 : at) + d); }
    });
    new ResizeObserver(draw).observe(svg);
  }

  /* ---------- 데이터 보고서 ---------- */
  function drawReport() {
    const g = (mwh) => num(mwh / 1e3), sign = (v) => (v > 0 ? '+' : '−') + g(Math.abs(v));
    const cells = (a) => a.map((x, i) => i ? `<td class="n">${x}</td>` : `<td>${x}</td>`).join('');
    $('#t1 tbody').innerHTML = byRate.map((r) => `<tr>${cells([r, g(REGIONS[r].made), g(REGIONS[r].used), sign(gap(r)), num(rate(r), 1), nukeCoal(r)])}</tr>`).join('')
      + `<tr style="font-weight:700">${cells(['전국', g(nation.made), g(nation.used), sign(nation.made - nation.used), num(nation.made / nation.used * 100, 1), '–'])}</tr>`;
    $('#t2').innerHTML = `<thead><tr><th>지역</th>${REGIONS.서울.ratio.map((_, i) => `<th class="n">${FIRST + i}</th>`).join('')}</tr></thead><tbody>${byRate.map((r) => `<tr>${cells([r, ...REGIONS[r].ratio])}</tr>`).join('')}</tbody>`;
    $('#t3 tbody').innerHTML = BIG_LIST.map(([n, k, r, gw]) => `<tr><td>${n}</td><td>${k}</td><td>${r}</td><td class="n">${gw.toFixed(2)}</td></tr>`).join('');

    const change = (r) => REGIONS[r].ratio[9] - REGIONS[r].ratio[0], X = (v) => v / 2.8; // 0~280%
    $('#dumb').style.setProperty('--z', X(100) + '%');
    $('#dumb').innerHTML = [...names].sort((a, b) => change(b) - change(a)).map((r) => {
      const a = REGIONS[r].ratio[0], z = REGIONS[r].ratio[9];
      return `<div><span>${r}</span><span class="t"><i class="ln" style="left:${X(Math.min(a, z))}%;width:${X(Math.abs(a - z))}%"></i><i style="left:${X(a)}%"></i><i class="now" style="left:${X(z)}%"></i></span><span>${small(a)} → <b>${small(z)}</b></span></div>`;
    }).join('');
    // 인쇄할 때는 접어 둔 표를 모두 편다
    const openAll = () => $$('#report details').forEach((d) => { d.open = true; });
    addEventListener('beforeprint', openAll);
    $('#print').addEventListener('click', () => { openAll(); print(); });
  }

  /* ---------- 화면 전환: #report이면 보고서, 아니면 사이트 ---------- */
  function route() {
    const h = location.hash.slice(1), report = h === 'report' || h.startsWith('r-');
    $('#site').hidden = report;
    $('#report').hidden = !report;
    document.title = report ? '시·도별 전력 자급률 비교 보고서' : '우리 지역 전기, 남을까 모자랄까';
    const target = h && h !== 'report' && document.getElementById(h);
    if (target && !target.hidden) target.scrollIntoView();
    else if (h === 'report') scrollTo(0, 0);
  }

  /* ---------- 시작 ---------- */
  if (self.claude || /claude/.test(location.hostname)) document.documentElement.classList.add('in-claude');
  drawMap(); setupYear(); setupPick(); setupRank();
  drawWhy(); drawFares(); drawReport();
  lineChart($('#loss'), LOSS.map((v, i) => [LOSS_FROM + i, v]), 30, 10);
  setYear(LAST);
  let asked = '';
  try { asked = new URL(location).searchParams.get('r') || ''; } catch (e) { /* 무시 */ }
  pick(names.find((r) => REGIONS[r].id === asked) || '');
  addEventListener('hashchange', route);
  addEventListener('resize', () => picked && showDetail());
  route();
})();

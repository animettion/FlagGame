/*
 * World Flags Quiz - núcleo das bandeiras.
 * Contém helpers para desenhar SVG, a lista de países e a renderização das bandeiras.
 * As artes de cada bandeira ficam em art-1.js ... art-4.js (todas locais, sem requisições externas).
 */
const FlagKit = (() => {
  'use strict';

  /* Todas as bandeiras são desenhadas em uma tela 900x600 (3:2), salvo exceções em VIEWS. */
  const VIEWS = {
    ch: '0 0 600 600',
    va: '0 0 600 600',
    np: '0 0 500 600',
    qa: '0 0 840 330'
  };
  const DEFAULT_VIEW = '0 0 900 600';

  const r2 = (v) => Math.round(v * 100) / 100;
  const all = (...parts) => parts.join('');
  const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  /* ---------- Primitivas ---------- */
  const rc = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${o}/>`;
  const ci = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o}/>`;
  const el = (x, y, rx, ry, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${o}/>`;
  const pg = (pts, f, o = '') => `<polygon points="${pts}" fill="${f}"${o}/>`;
  const pa = (d, f, o = '') => `<path d="${d}" fill="${f}"${o}/>`;
  const ln = (d, s, w, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${o}/>`;
  const grp = (t, inner) => `<g transform="${t}">${inner}</g>`;

  /* Estrela de n pontas; rot em graus (sentido horário, 0 = ponta para cima). */
  const starPoints = (x, y, r, n, rot, k) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = ((-90 + rot + (i * 180) / n) * Math.PI) / 180;
      const rr = i % 2 ? r * k : r;
      pts.push(`${r2(x + rr * Math.cos(a))},${r2(y + rr * Math.sin(a))}`);
    }
    return pts.join(' ');
  };
  const st = (x, y, r, f, rot = 0, n = 5, k = 0.382, o = '') => pg(starPoints(x, y, r, n, rot, k), f, o);

  /* Estrela de cinco pontas com uma ponta voltada para (tx, ty). */
  const starTo = (x, y, r, f, tx, ty) => {
    const deg = (Math.atan2(ty - y, tx - x) * 180) / Math.PI;
    return st(x, y, r, f, deg + 90);
  };

  /* Listras horizontais/verticais; cada listra vai até o fim da área para evitar frestas. */
  const stripes = (cols, ws, horizontal, x = 0, y = 0, w = 900, h = 600) => {
    const weights = ws || cols.map(() => 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    return cols
      .map((c, i) => {
        const start = acc / total;
        acc += weights[i];
        if (horizontal) {
          const y0 = y + start * h;
          return rc(x, r2(y0), w, r2(y + h - y0), c);
        }
        const x0 = x + start * w;
        return rc(r2(x0), y, r2(x + w - x0), h, c);
      })
      .join('');
  };
  const hs = (cols, ws, x, y, w, h) => stripes(cols, ws, true, x, y, w, h);
  const vs = (cols, ws, x, y, w, h) => stripes(cols, ws, false, x, y, w, h);

  /* Crescente: círculo externo R menos círculo interno r2 deslocado de off (abre para a direita). */
  const crescent = (cx, cy, R, rIn, off, f, rot = 0, o = '') => {
    const a = (off * off + R * R - rIn * rIn) / (2 * off);
    const h = Math.sqrt(R * R - a * a);
    const large = a > off ? 1 : 0;
    const d = `M${r2(cx + a)} ${r2(cy - h)}A${R} ${R} 0 1 0 ${r2(cx + a)} ${r2(cy + h)}A${rIn} ${rIn} 0 ${large} 1 ${r2(cx + a)} ${r2(cy - h)}Z`;
    return `<path d="${d}" fill="${f}" transform="rotate(${rot} ${cx} ${cy})"${o}/>`;
  };

  /* Sol com raios triangulares. Sem a0/a1: n raios em 360°. Com a0/a1: n raios entre esses ângulos (0 = cima). */
  const sun = (x, y, r, R2, n, f, a0, a1) => {
    const full = a0 === undefined;
    const step = full ? 360 / n : (a1 - a0) / (n - 1);
    const hw = (step * 0.3 * Math.PI) / 180;
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (((full ? 0 : a0) + i * step - 90) * Math.PI) / 180;
      const p = (rad, ang) => `${r2(x + rad * Math.cos(ang))} ${r2(y + rad * Math.sin(ang))}`;
      d += `M${p(r * 0.9, a - hw)}L${p(R2, a)}L${p(r * 0.9, a + hw)}Z`;
    }
    return pa(d, f) + ci(x, y, r, f);
  };

  /* Águia de duas cabeças estilizada (centro em x,y; escala s). */
  const eagle2 = (x, y, s, f) =>
    grp(
      `translate(${x} ${y}) scale(${s})`,
      all(
        pa('M-26-22C-10-40 10-40 26-22C34 10 24 40 14 56L-14 56C-24 40-34 10-26-22Z', f),
        pa('M-22-14L-70-58L-122-52L-104-30L-132-20L-106-2L-124 20L-92 30L-78 52L-30 30Z', f),
        pa('M22-14L70-58L122-52L104-30L132-20L106-2L124 20L92 30L78 52L30 30Z', f),
        pa('M-14 56L-30 100L-8 88L0 106L8 88L30 100L14 56Z', f),
        pa('M-34-50L-18-20L-4-30L-24-58Z', f),
        pa('M34-50L18-20L4-30L24-58Z', f),
        ci(-30, -62, 15, f),
        ci(30, -62, 15, f),
        pg('-42,-70 -66,-62 -42,-54', f),
        pg('42,-70 66,-62 42,-54', f)
      )
    );

  /* Águia de uma cabeça estilizada. */
  const eagle1 = (x, y, s, f) =>
    grp(
      `translate(${x} ${y}) scale(${s})`,
      all(
        pa('M-26-22C-10-40 10-40 26-22C34 10 24 40 14 56L-14 56C-24 40-34 10-26-22Z', f),
        pa('M-22-14L-70-58L-122-52L-104-30L-132-20L-106-2L-124 20L-92 30L-78 52L-30 30Z', f),
        pa('M22-14L70-58L122-52L104-30L132-20L106-2L124 20L92 30L78 52L30 30Z', f),
        pa('M-14 56L-30 100L-8 88L0 106L8 88L30 100L14 56Z', f),
        ci(0, -50, 17, f),
        pg('14,-56 40,-48 14,-42', f)
      )
    );

  /* Union Jack encaixado na área x,y,w,h. */
  const uj = (x, y, w, h) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 60 30" preserveAspectRatio="none">` +
    '<clipPath id="ujs"><path d="M0,0v30h60v-30z"/></clipPath>' +
    '<clipPath id="ujt"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>' +
    '<g clip-path="url(#ujs)"><path d="M0,0v30h60v-30z" fill="#012169"/>' +
    '<path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>' +
    '<path d="M0,0L60,30M60,0L0,30" clip-path="url(#ujt)" stroke="#C8102E" stroke-width="4"/>' +
    '<path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/>' +
    '<path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>';

  /* Cruz nórdica deslocada para o lado da haste. */
  const nordic = (bg, c1, c2, w1 = 110, w2 = 55, cx = 330) =>
    all(
      rc(0, 0, 900, 600, bg),
      rc(cx - w1 / 2, 0, w1, 600, c1),
      rc(0, 300 - w1 / 2, 900, w1, c1),
      c2 ? all(rc(cx - w2 / 2, 0, w2, 600, c2), rc(0, 300 - w2 / 2, 900, w2, c2)) : ''
    );

  /* Eixos de faixas diagonais (de canto a canto). */
  const DIAG_BLTR = 'M-60 640L960-40';
  const DIAG_TLBR = 'M-60-40L960 640';

  /* ---------- Países (código ISO 3166-1 alfa-2, nome em português) ---------- */
  const COUNTRY_LIST = [
    ['af', 'Afeganistão'], ['za', 'África do Sul'], ['al', 'Albânia'], ['de', 'Alemanha'], ['ad', 'Andorra'],
    ['ao', 'Angola'], ['ag', 'Antígua e Barbuda'], ['sa', 'Arábia Saudita'], ['dz', 'Argélia'], ['ar', 'Argentina'],
    ['am', 'Armênia'], ['au', 'Austrália'], ['at', 'Áustria'], ['az', 'Azerbaijão'], ['bs', 'Bahamas'],
    ['bd', 'Bangladesh'], ['bb', 'Barbados'], ['bh', 'Bahrein'], ['be', 'Bélgica'], ['bz', 'Belize'],
    ['bj', 'Benin'], ['by', 'Bielorrússia'], ['bo', 'Bolívia'], ['ba', 'Bósnia e Herzegovina'], ['bw', 'Botsuana'],
    ['br', 'Brasil'], ['bn', 'Brunei'], ['bg', 'Bulgária'], ['bf', 'Burkina Faso'], ['bi', 'Burundi'],
    ['bt', 'Butão'], ['cv', 'Cabo Verde'], ['cm', 'Camarões'], ['kh', 'Camboja'], ['ca', 'Canadá'],
    ['qa', 'Catar'], ['kz', 'Cazaquistão'], ['td', 'Chade'], ['cl', 'Chile'], ['cn', 'China'],
    ['cy', 'Chipre'], ['co', 'Colômbia'], ['km', 'Comores'], ['cg', 'Congo'], ['cd', 'República Democrática do Congo'],
    ['kp', 'Coreia do Norte'], ['kr', 'Coreia do Sul'], ['ci', 'Costa do Marfim'], ['cr', 'Costa Rica'], ['hr', 'Croácia'],
    ['cu', 'Cuba'], ['dk', 'Dinamarca'], ['dj', 'Djibuti'], ['dm', 'Dominica'], ['eg', 'Egito'],
    ['sv', 'El Salvador'], ['ae', 'Emirados Árabes Unidos'], ['ec', 'Equador'], ['er', 'Eritreia'], ['sk', 'Eslováquia'],
    ['si', 'Eslovênia'], ['es', 'Espanha'], ['us', 'Estados Unidos'], ['ee', 'Estônia'], ['sz', 'Essuatíni'],
    ['et', 'Etiópia'], ['fj', 'Fiji'], ['ph', 'Filipinas'], ['fi', 'Finlândia'], ['fr', 'França'],
    ['ga', 'Gabão'], ['gm', 'Gâmbia'], ['gh', 'Gana'], ['ge', 'Geórgia'], ['gd', 'Granada'],
    ['gr', 'Grécia'], ['gt', 'Guatemala'], ['gy', 'Guiana'], ['gn', 'Guiné'], ['gq', 'Guiné Equatorial'],
    ['gw', 'Guiné-Bissau'], ['ht', 'Haiti'], ['hn', 'Honduras'], ['hu', 'Hungria'], ['ye', 'Iêmen'],
    ['mh', 'Ilhas Marshall'], ['sb', 'Ilhas Salomão'], ['in', 'Índia'], ['id', 'Indonésia'], ['ir', 'Irã'],
    ['iq', 'Iraque'], ['ie', 'Irlanda'], ['is', 'Islândia'], ['il', 'Israel'], ['it', 'Itália'],
    ['jm', 'Jamaica'], ['jp', 'Japão'], ['jo', 'Jordânia'], ['ki', 'Kiribati'], ['kw', 'Kuwait'],
    ['la', 'Laos'], ['ls', 'Lesoto'], ['lv', 'Letônia'], ['lb', 'Líbano'], ['lr', 'Libéria'],
    ['ly', 'Líbia'], ['li', 'Liechtenstein'], ['lt', 'Lituânia'], ['lu', 'Luxemburgo'], ['mk', 'Macedônia do Norte'],
    ['mg', 'Madagascar'], ['my', 'Malásia'], ['mw', 'Malawi'], ['mv', 'Maldivas'], ['ml', 'Mali'],
    ['mt', 'Malta'], ['ma', 'Marrocos'], ['mu', 'Maurício'], ['mr', 'Mauritânia'], ['mx', 'México'],
    ['mm', 'Mianmar'], ['fm', 'Micronésia'], ['mz', 'Moçambique'], ['md', 'Moldávia'], ['mc', 'Mônaco'],
    ['mn', 'Mongólia'], ['me', 'Montenegro'], ['na', 'Namíbia'], ['nr', 'Nauru'], ['np', 'Nepal'],
    ['ni', 'Nicarágua'], ['ne', 'Níger'], ['ng', 'Nigéria'], ['no', 'Noruega'], ['nz', 'Nova Zelândia'],
    ['om', 'Omã'], ['nl', 'Países Baixos'], ['pw', 'Palau'], ['ps', 'Palestina'], ['pa', 'Panamá'],
    ['pg', 'Papua-Nova Guiné'], ['pk', 'Paquistão'], ['py', 'Paraguai'], ['pe', 'Peru'], ['pl', 'Polônia'],
    ['pt', 'Portugal'], ['ke', 'Quênia'], ['kg', 'Quirguistão'], ['gb', 'Reino Unido'], ['cf', 'República Centro-Africana'],
    ['do', 'República Dominicana'], ['cz', 'Tchéquia'], ['ro', 'Romênia'], ['rw', 'Ruanda'], ['ru', 'Rússia'],
    ['ws', 'Samoa'], ['kn', 'São Cristóvão e Nevis'], ['sm', 'San Marino'], ['lc', 'Santa Lúcia'], ['st', 'São Tomé e Príncipe'],
    ['vc', 'São Vicente e Granadinas'], ['sn', 'Senegal'], ['sl', 'Serra Leoa'], ['rs', 'Sérvia'], ['sc', 'Seicheles'],
    ['sg', 'Singapura'], ['sy', 'Síria'], ['so', 'Somália'], ['lk', 'Sri Lanka'], ['sd', 'Sudão'],
    ['ss', 'Sudão do Sul'], ['se', 'Suécia'], ['ch', 'Suíça'], ['sr', 'Suriname'], ['th', 'Tailândia'],
    ['tj', 'Tadjiquistão'], ['tz', 'Tanzânia'], ['tl', 'Timor-Leste'], ['tg', 'Togo'], ['to', 'Tonga'],
    ['tt', 'Trinidad e Tobago'], ['tn', 'Tunísia'], ['tm', 'Turcomenistão'], ['tr', 'Turquia'], ['tv', 'Tuvalu'],
    ['ua', 'Ucrânia'], ['ug', 'Uganda'], ['uy', 'Uruguai'], ['uz', 'Uzbequistão'], ['vu', 'Vanuatu'],
    ['va', 'Vaticano'], ['ve', 'Venezuela'], ['vn', 'Vietnã'], ['zm', 'Zâmbia'], ['zw', 'Zimbábue']
  ];
  const COUNTRIES = COUNTRY_LIST.map(([code, name]) => ({ code, name }));

  /* ---------- Descrição acessível (cores principais, sem revelar o país) ---------- */
  const PALETTE = [
    ['branco', [255, 255, 255]], ['preto', [0, 0, 0]], ['vermelho', [210, 30, 40]], ['azul', [0, 56, 168]],
    ['azul-claro', [100, 175, 225]], ['verde', [0, 130, 70]], ['amarelo', [252, 209, 22]], ['laranja', [240, 120, 20]],
    ['marrom', [120, 75, 30]], ['cinza', [128, 128, 128]], ['bordô', [140, 20, 60]], ['roxo', [107, 44, 145]]
  ];
  const nearestColorName = (hex) => {
    let h = hex.slice(1);
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    const rgb = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
    let best = PALETTE[0][0];
    let bestDist = Infinity;
    PALETTE.forEach(([name, ref]) => {
      const dist = (rgb[0] - ref[0]) ** 2 + (rgb[1] - ref[1]) ** 2 + (rgb[2] - ref[2]) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = name;
      }
    });
    return best;
  };
  const describe = (art) => {
    const counts = {};
    (art.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || []).forEach((hex) => {
      const name = nearestColorName(hex);
      counts[name] = (counts[name] || 0) + 1;
    });
    const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 4);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : names[0];
    return `Bandeira a ser identificada. Cores principais: ${list}.`;
  };

  /* ---------- Renderização ---------- */
  const art = {};
  let clipCounter = 0;

  const render = (code, label) => {
    const draw = art[code];
    if (!draw) return '';
    const body = draw();
    const view = VIEWS[code] || DEFAULT_VIEW;
    const [, , w, h] = view.split(' ').map(Number);
    const rx = Math.round(Math.min(w, h) * 0.03);
    const text = label || describe(body);
    const clipId = `flag-clip-${++clipCounter}`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" role="img" aria-label="${text}" preserveAspectRatio="xMidYMid meet">` +
      `<defs><clipPath id="${clipId}"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath></defs>` +
      `<g clip-path="url(#${clipId})">${body}</g>` +
      `<rect width="${w}" height="${h}" rx="${rx}" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="4"/></svg>`
    );
  };

  return {
    art, render, describe, COUNTRIES,
    rc, ci, el, pg, pa, ln, grp, st, starTo, hs, vs, crescent, sun, eagle1, eagle2, uj, nordic,
    all, rep, r2, DIAG_BLTR, DIAG_TLBR
  };
})();

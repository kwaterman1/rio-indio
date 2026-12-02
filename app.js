// Río Indio: mapa social preliminar. Sitio estático (d3 v7), sin servidor.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f0 = d3.format(',.0f'), f1 = d3.format(',.1f');
  const fmt = (ind, v) => {
    if (v === null || v === undefined || Number.isNaN(v)) return 's/d';
    if (ind.u === '%') return f1(v) + '%';
    if (ind.u === 'B/.') return 'B/. ' + f0(v);
    if (ind.u === 'h') return f1(v) + ' h';
    return ind.dec ? f1(v) : f0(v);
  };

  // ---------- Catálogo de indicadores (mismas áreas que el mapa social) ----------
  const AREAS = [
    { k: 'pobreza', t: 'Pobreza e ingreso' },
    { k: 'vivienda', t: 'Vivienda' },
    { k: 'agua', t: 'Agua y saneamiento' },
    { k: 'educacion', t: 'Educación' },
    { k: 'salud', t: 'Salud' },
    { k: 'medios', t: 'Medios de vida' },
  ];
  const IND = [
    { k: 'ipm_2023', a: 'pobreza', t: 'Pobreza multidimensional (IPM 2023)', u: '%', w: 'pob', dir: 'bad', res: true, src: 'MEF, IPM por corregimiento 2023 (base de datos del MEF)' },
    { k: 'pgen_2023', a: 'pobreza', t: 'Pobreza general por ingreso 2023', u: '%', w: 'pob', dir: 'bad', res: true, src: 'MEF, mapa de pobreza por ingreso 2023 (base de datos del MEF)' },
    { k: 'pext_2023', a: 'pobreza', t: 'Pobreza extrema por ingreso 2023', u: '%', w: 'pob', dir: 'bad', res: true, src: 'MEF, mapa de pobreza por ingreso 2023 (base de datos del MEF)' },
    { k: 'pinf_gen', a: 'pobreza', t: 'Pobreza infantil 2023', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Mapa de pobreza infantil UNICEF 2023' },
    { k: 'ingreso_pc', a: 'pobreza', t: 'Ingreso per cápita promedio 2023', u: 'B/.', w: 'pob', dir: 'good', res: true, src: 'MEF, mapa de pobreza por ingreso 2023 (base de datos del MEF)' },
    { k: 'mides_x100', a: 'pobreza', t: 'Beneficiarios MIDES por 100 habitantes (2024)', u: '', dec: true, w: 'pob', dir: 'neu', src: 'MIDES, cuarto pago 2024 (base de datos del MEF)' },
    { k: 'pct_piso_tierra', a: 'vivienda', t: 'Viviendas con piso de tierra', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_paredes_precarias', a: 'vivienda', t: 'Paredes de quincha, adobe, palma u otros', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_techo_palma', a: 'vivienda', t: 'Techo de palma, paja o penca', u: '%', w: 'viv', dir: 'bad', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_sin_electricidad_red', a: 'vivienda', t: 'Sin electricidad de red', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_panel_solar', a: 'vivienda', t: 'Se alumbra con panel solar propio', u: '%', w: 'viv', dir: 'neu', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_lena', a: 'vivienda', t: 'Cocina con leña', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_vivienda_propia', a: 'vivienda', t: 'Vivienda propia', u: '%', w: 'viv', dir: 'good', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_acueducto', a: 'agua', t: 'Agua de acueducto (IDAAN, comunitario o particular)', u: '%', w: 'viv', dir: 'good', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_agua_no_mejorada', a: 'agua', t: 'Agua de pozo no protegido, ojo de agua, lluvia o río', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'horas_agua_seca', a: 'agua', t: 'Horas de agua al día en estación seca (con acueducto)', u: 'h', w: 'viv', dir: 'good', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_letrina', a: 'agua', t: 'Servicio sanitario de hueco o letrina', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_sin_sanitario', a: 'agua', t: 'Sin servicio sanitario', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_basura_quema', a: 'agua', t: 'Quema, entierra o bota la basura', u: '%', w: 'viv', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_analfabeta', a: 'educacion', t: 'No sabe leer ni escribir (4 años y más)', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_sin_titulo', a: 'educacion', t: 'Sin ningún título (10 años y más)', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_estudia', a: 'educacion', t: 'Estudia actualmente (4 años y más)', u: '%', w: 'pob', dir: 'good', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_universitario', a: 'educacion', t: 'Con título universitario (10 años y más)', u: '%', w: 'pob', dir: 'good', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'escuelas', a: 'educacion', t: 'Centros educativos', u: '', w: null, dir: 'neu', src: 'MEDUCA, matrícula 2026' },
    { k: 'matricula_x1000', a: 'educacion', t: 'Matrícula 2026 por 1,000 habitantes', u: '', dec: true, w: 'pob', dir: 'good', src: 'MEDUCA, matrícula 2026' },
    { k: 'pct_sin_seguro', a: 'salud', t: 'Sin seguro social', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_discapacidad', a: 'salud', t: 'Con alguna discapacidad', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'inst_salud', a: 'salud', t: 'Instalaciones de salud', u: '', w: null, dir: 'neu', src: 'MINSA 2024' },
    { k: 'pct_salud_funciona', a: 'salud', t: 'Instalaciones de salud que funcionan', u: '%', w: null, dir: 'good', src: 'MINSA 2024' },
    { k: 'pct_ocup_agro', a: 'medios', t: 'Ocupados en agricultura, ganadería y pesca', u: '%', w: 'pob', dir: 'neu', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_cuenta_propia', a: 'medios', t: 'Ocupados por cuenta propia', u: '%', w: 'pob', dir: 'neu', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_trab_familiar', a: 'medios', t: 'Trabajadores familiares', u: '%', w: 'pob', dir: 'bad', res: true, src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_sup_sin_titulo', a: 'medios', t: 'Superficie agropecuaria sin título de propiedad', u: '%', w: 'sup', dir: 'bad', res: true, src: 'Censo Agropecuario 2024 del INEC, procesado en la base de datos del MEF' },
    { k: 'explot_ganado', a: 'medios', t: 'Explotaciones con ganado vacuno', u: '', w: null, dir: 'neu', src: 'Censo Agropecuario 2024 del INEC, procesado en la base de datos del MEF' },
    { k: 'pct_nacio_mismo_lugar', a: 'medios', t: 'Su madre vivía en el mismo lugar poblado al nacer', u: '%', w: 'pob', dir: 'neu', src: 'Censo 2023 del INEC, procesado en la base de datos del MEF' },
  ];
  const INDK = Object.fromEntries(IND.map((i) => [i.k, i]));

  const AFECT = {
    1: { t: 'Inundación directa y reasentamiento', c: '#b2182b' },
    4: { t: 'Presa, inundación y reasentamiento', c: '#d6604d' },
    2: { t: 'Inundación parcial, trasvase y reasentamiento', c: '#f4a582' },
    3: { t: 'Túnel de trasvase', c: '#8e5cc4' },
    5: { t: 'Polígono de influencia, sin inundación', c: '#4fa3a5' },
    0: { t: 'Resto del distrito', c: null },
  };
  const GRUPOS = [
    { k: 'emb', t: 'Embalse', test: (c) => [1, 2, 4].includes(c.afectacion), color: 'var(--chart-6)' },
    { k: 'inf', t: 'Influencia', test: (c) => c.afectacion === 5, color: 'var(--chart-3)' },
    { k: 'res', t: 'Resto de los distritos', test: (c) => c.afectacion === 0, color: 'var(--cds-chart-muted)' },
  ];

  // Cifras del censo de la ACP (LBSD, ERM, enero 2025, datos al 11 dic 2024).
  const LBSD = {
    pobreza: { t: 'Ingreso de los hogares censados por la ACP', li: ['Ingreso mensual promedio del jefe de hogar: B/. 285.60 en el área del lago y B/. 191.86 en las áreas de obras conexas.', 'Las jefas de hogar ganan menos: B/. 178.03 y B/. 99.75.', 'La pobreza y el IPM los publica el MEF; para tener el IPM por hogar en el área del lago, el MEF necesita los microdatos de este censo.'] },
    vivienda: { t: 'Viviendas censadas por la ACP', li: ['1,073 viviendas identificadas y 671 censadas; 402 sin encuesta, 147 de ellas por rechazo.', '2.96 personas por hogar y 32% de hogares unipersonales.', 'Las tablas de materiales, alumbrado y combustible no están en el informe público.'] },
    agua: { t: 'Agua en los hogares censados por la ACP', li: ['Acueducto rural: 42.6% de los hogares en el área del lago y 30.5% en las obras conexas.', 'Pozos: 14.0% y 28.3%.', 'El 43.6% usa agua con poco o ningún tratamiento.'] },
    educacion: { t: 'Educación en el censo de la ACP', li: ['96% de alfabetismo en personas de 15 años y más; 24.3% estudia actualmente.', 'Solo el 46.4% de los estudiantes asiste a una escuela de su propia comunidad.', '21 escuelas con 922 estudiantes en el área censada.'] },
    salud: { t: 'Salud en el censo de la ACP', li: ['De 6 puestos de salud, solo 2 operan con regularidad (San Cristóbal y El Limón No. 1); los demás dependen de giras médicas.', 'Sin seguro social: 84.5% en el área del lago y 79.8% en las obras conexas.', '5.1% de las personas reporta alguna discapacidad.'] },
    medios: { t: 'Medios de vida en el censo de la ACP', li: ['36% de la población en edad de trabajar no reporta actividad principal; 27.9% se dedica a la agricultura.', '885 fincas identificadas: en el área del lago, 510 propietarios, 187 poseedores y 105 ocupantes.', 'La ACP reporta 1,200 títulos de propiedad en trámite en la cuenca.'] },
  };

  const state = { corte: 'actual', area: 'vivienda', ind: 'pct_piso_tierra', sel: 'PENONOME|RIO INDIO', zoom: true, lbl: false };

  Promise.all([
    d3.json('data/corregimientos.json'), d3.json('data/mapa.json'), d3.json('data/comunidades_acp.json'), d3.json('data/distritos.json'),
  ]).then(([corr, geo, com, dis]) => {
    const byId = new Map(corr.map((c) => [c.id, c]));
    const groupVal = (ind, test) => {
      const rows = corr.filter((c) => test(c) && c[ind.k] !== null && c[ind.k] !== undefined);
      if (!rows.length) return null;
      const wk = ind.w === 'viv' ? 'viviendas' : ind.w === 'sup' ? 'sup_agro_ha' : 'poblacion';
      const sw = d3.sum(rows, (r) => r[wk] || 0);
      return sw ? d3.sum(rows, (r) => r[ind.k] * (r[wk] || 0)) / sw : d3.mean(rows, (r) => r[ind.k]);
    };
    const G = Object.fromEntries(GRUPOS.map((g) => [g.k, Object.fromEntries(IND.map((i) => [i.k, groupVal(i, g.test)]))]));

    renderResumen(corr, G, dis, com);
    renderMapa(corr, byId, geo, com, G);
    renderComunidades(com);
    renderDatos();
    tabs();
  }).catch((e) => {
    document.querySelector('#dash-root').insertAdjacentHTML('afterbegin', `<p class="banner">No se pudieron cargar los datos (${esc(e.message)}). Abre el sitio desde un servidor web, no como archivo local.</p>`);
  });

  // ---------- Resumen ----------
  function renderResumen(corr, G, dis, com) {
    const emb = corr.filter(GRUPOS[0].test);
    const pobEmb = d3.sum(emb, (c) => c.poblacion);
    const nac = dis.nacional;
    const lpCod = new Set(com.filter((c) => c.censo_codigo && c.impacto === 'Permanente').map((c) => c.censo_codigo));
    const pobPerm = d3.sum(com.filter((c) => c.censo_codigo && c.impacto === 'Permanente' && lpCod.delete(c.censo_codigo)), (c) => c.poblacion_2023);
    const tiles = [
      { l: 'Habitantes de los 8 corregimientos del embalse (Censo 2023)', v: f0(pobEmb), d: `${emb.length} corregimientos en Penonomé, Capira, Donoso y Chagres` },
      { l: 'Pobreza multidimensional en el embalse (IPM 2023)', v: f1(G.emb.ipm_2023) + '%', d: `${f1(G.res.ipm_2023)}% en el resto de los cuatro distritos`, cls: 'bad' },
      { l: 'Pobreza general por ingreso en el embalse (2023)', v: f1(G.emb.pgen_2023) + '%', d: `Promedio nacional: ${f1(nac.pgen)}%`, cls: 'bad' },
      { l: 'Hogares censados por la ACP (2024)', v: '765', d: '2,328 personas; 576 hogares residentes' },
      { l: 'Habitantes 2023 de los lugares con impacto permanente que se ubicaron en el Censo', v: f0(pobPerm), d: 'Cruce por nombre; faltan los no ubicados' },
    ];
    $('#kpis').innerHTML = tiles.map((t) => `<div class="card tile"><div class="lbl">${esc(t.l)}</div><div class="val">${t.v}</div><div class="dlt ${t.cls || 'flat'}">${esc(t.d)}</div></div>`).join('');

    const ord = { pobreza: 'b-pobreza', vivienda: 'b-vivienda', agua: 'b-agua', educacion: 'b-educacion', salud: 'b-salud', medios: 'b-medios' };
    Object.entries(ord).forEach(([a, id]) => {
      const inds = IND.filter((i) => i.a === a && i.res);
      $('#' + id).innerHTML = inds.map((i) => {
        const vals = GRUPOS.map((g) => G[g.k][i.k]);
        const max = i.u === '%' ? 100 : (d3.max(vals) || 1) * 1.1;
        const rows = GRUPOS.map((g, j) => `<div class="bar-row"><span>${esc(g.t)}</span><div class="bar-track"><div class="bar-fill" style="width:${vals[j] === null ? 0 : (100 * vals[j]) / max}%;background:${g.color}"></div></div><span class="v">${fmt(i, vals[j])}</span></div>`).join('');
        const top = corr.filter((c) => c[i.k] !== null && c[i.k] !== undefined && c.afectacion !== 0).sort((x, y) => (i.dir === 'good' ? x[i.k] - y[i.k] : y[i.k] - x[i.k]))[0];
        const note = top ? `<div class="muted" style="margin-top:2px">${i.dir === 'good' ? 'Más bajo' : 'Más alto'} del área del proyecto: ${esc(top.corregimiento)} (${esc(top.distrito)}), ${fmt(i, top[i.k])}</div>` : '';
        return `<div class="bar-ind"><div class="t">${esc(i.t)}</div>${rows}${note}</div>`;
      }).join('');
      const srcs = [...new Set(inds.map((i) => i.src))];
      if (srcs.length) $('#' + id).insertAdjacentHTML('beforeend', `<div class="muted fuente" style="margin-top:6px">Fuente: ${srcs.map(esc).join('; ')}.</div>`);
      const L = LBSD[a];
      $('#t-' + id.slice(2)).innerHTML = `<div class="acp"><b>${esc(L.t)}</b><ul>${L.li.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="muted" style="margin-top:6px">Fuente: LBSD del tramo medio, ACP/ERM (enero 2025).</div></div>`;
    });

    const conc = [
      'Número de familias: la ACP habla de unas 550 familias en 38 comunidades (2025); su censo registra 765 hogares en 75 lugares poblados (576 residentes); la prensa reporta 1,779 personas a reubicar. Hay que acordar una sola cifra de referencia y su fecha de corte.',
      'Cobertura del censo de la ACP: 402 de 1,073 viviendas identificadas quedaron sin encuesta. Sin la fase complementaria, la línea base subestima a las familias que rechazaron el censo.',
      'Corregimientos: el Excel base habla de doce corregimientos y lista once. La Encantada aparece con presa, inundación y reasentamiento, mientras el texto dice que Chagres no tendrá reasentamientos obligatorios; la ACP sí reporta comunidades de La Encantada con impacto permanente.',
      'Límites: el decreto del MIVIOT separa Río Indio Norte y Río Indio Sur; la capa de límites usada aquí (2024) todavía no los distingue.',
      `Comunidades: ${com.filter((c) => !c.censo_id).length} de ${com.length} lugares de la lista de la ACP no se ubicaron por nombre en el Censo 2023 (sobre todo en Capira). Con los códigos de lugar poblado de la ACP el cruce sería exacto.`,
    ];
    $('#conciliar').innerHTML = conc.map((c) => `<li>${esc(c)}</li>`).join('');
  }

  // ---------- Mapa ----------
  function renderMapa(corr, byId, geo, com, G) {
    const box = $('#mapbox');
    const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; box.appendChild(tip);
    const selA = $('#f-area'), selI = $('#f-ind');
    selA.innerHTML = AREAS.map((a) => `<option value="${a.k}">${esc(a.t)}</option>`).join('');
    const fillInd = () => {
      selI.innerHTML = IND.filter((i) => i.a === state.area).map((i) => `<option value="${i.k}">${esc(i.t)}</option>`).join('');
      if (INDK[state.ind]?.a !== state.area) state.ind = IND.find((i) => i.a === state.area).k;
      selI.value = state.ind;
    };
    selA.value = state.area; fillInd();
    selA.addEventListener('change', () => { state.area = selA.value; fillInd(); draw(); ficha(); });
    selI.addEventListener('change', () => { state.ind = selI.value; draw(); });
    $('#ck-zoom').addEventListener('change', (e) => { state.zoom = e.target.checked; draw(); });
    $('#ck-lbl').addEventListener('change', (e) => { state.lbl = e.target.checked; draw(); });
    document.querySelectorAll('[data-corte]').forEach((b) => b.addEventListener('click', () => {
      state.corte = b.dataset.corte;
      document.querySelectorAll('[data-corte]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('#lbl-area').hidden = $('#lbl-ind').hidden = state.corte !== 'actual';
      draw(); ficha();
    }));

    const study = geo.features.filter((f) => f.properties.unidad && byId.has(f.properties.unidad));
    const ctx = geo.features.filter((f) => !f.properties.unidad);
    const proj = study.filter((f) => byId.get(f.properties.unidad).afectacion > 0);

    function scale(ind) {
      const vals = corr.map((c) => c[ind.k]).filter((v) => v !== null && v !== undefined);
      let ext = d3.extent(vals); if (ext[0] === ext[1]) ext = [ext[0], ext[0] + 1];
      const interp = ind.dir === 'bad' ? d3.interpolateOrRd : ind.dir === 'good' ? d3.interpolateGnBu : d3.interpolatePuBu;
      return { s: d3.scaleSequential((t) => interp(0.12 + 0.85 * t)).domain(ext), ext, interp };
    }

    function draw() {
      const W = Math.max(320, box.clientWidth), H = Math.round(Math.min(640, Math.max(420, W * 0.8)));
      box.querySelectorAll('svg').forEach((s) => s.remove());
      const fitTo = { type: 'FeatureCollection', features: state.zoom ? proj : study };
      const projn = d3.geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], fitTo);
      const path = d3.geoPath(projn);
      const svg = d3.select(box).insert('svg', ':first-child').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
      svg.append('g').selectAll('path').data(ctx).join('path').attr('d', path)
        .style('fill', 'var(--color-panel)').style('stroke', 'var(--color-border-line)').style('stroke-width', 0.5);
      const ind = INDK[state.ind];
      const sc = state.corte === 'actual' ? scale(ind) : null;
      const color = (c) => {
        if (state.corte === 'actual') { const v = c[ind.k]; return v === null || v === undefined ? 'var(--color-panel)' : sc.s(v); }
        if (state.corte === 'prevista') return AFECT[c.afectacion].c || 'var(--color-panel)';
        return c.afectacion > 0 ? 'url(#hatch)' : 'var(--color-panel)';
      };
      const defs = svg.append('defs');
      const pat = defs.append('pattern').attr('id', 'hatch').attr('patternUnits', 'userSpaceOnUse').attr('width', 6).attr('height', 6).attr('patternTransform', 'rotate(45)');
      pat.append('rect').attr('width', 6).attr('height', 6).style('fill', 'var(--color-panel)');
      pat.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).style('stroke', 'var(--cds-chart-muted)').style('stroke-width', 2);
      svg.append('g').selectAll('path').data(study).join('path').attr('d', path)
        .style('fill', (f) => color(byId.get(f.properties.unidad)))
        .style('stroke', (f) => (f.properties.unidad === state.sel ? 'var(--color-fg)' : 'var(--color-bg)'))
        .style('stroke-width', (f) => (f.properties.unidad === state.sel ? 2.5 : 1))
        .style('cursor', 'pointer')
        .on('pointermove', (ev, f) => {
          const c = byId.get(f.properties.unidad); const [mx, my] = d3.pointer(ev, box);
          let body;
          if (state.corte === 'actual') body = `${esc(ind.t)}: <b>${fmt(ind, c[ind.k])}</b>`;
          else if (state.corte === 'prevista') body = `${esc(AFECT[c.afectacion].t)}${c.acp_permanente || c.acp_parcial ? `<br>Comunidades ACP: ${c.acp_permanente} permanentes, ${c.acp_parcial} parciales o conexas` : ''}`;
          else body = c.afectacion > 0 ? 'Por verificar después de la reubicación o las intervenciones' : 'Fuera del área del proyecto';
          tip.innerHTML = `<b>${esc(c.corregimiento)}</b> <span class="s">${esc(c.distrito)}, ${esc(c.provincia)} · ${c.poblacion ? f0(c.poblacion) + ' hab.' : ''}</span><br>${body}`;
          tip.hidden = false;
          tip.style.left = Math.min(mx + 14, box.clientWidth - 290) + 'px'; tip.style.top = (my + 14) + 'px';
        })
        .on('pointerleave', () => { tip.hidden = true; })
        .on('click', (ev, f) => { state.sel = f.properties.unidad; draw(); ficha(); });
      // Contorno del área del proyecto
      svg.append('g').selectAll('path').data(proj).join('path').attr('d', path)
        .style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', 1.2).style('stroke-dasharray', '3 2').style('pointer-events', 'none');
      if (state.lbl) {
        svg.append('g').selectAll('text').data(state.zoom ? proj : study).join('text')
          .attr('transform', (f) => `translate(${path.centroid(f)})`).attr('text-anchor', 'middle')
          .style('font-size', '10px').style('fill', 'var(--color-fg)').style('paint-order', 'stroke').style('stroke', 'var(--color-bg)').style('stroke-width', 3)
          .style('pointer-events', 'none').text((f) => byId.get(f.properties.unidad).corregimiento);
      }
      // Leyenda y nota
      const lg = $('#leyenda'), nota = $('#nota-mapa');
      if (state.corte === 'actual') {
        const stops = d3.range(0, 1.01, 0.1).map((t) => sc.interp(0.12 + 0.85 * t)).join(',');
        lg.innerHTML = `<span>${esc(ind.t)}</span><span>${fmt(ind, sc.ext[0])}<span class="gradient" style="background:linear-gradient(90deg,${stops})"></span>${fmt(ind, sc.ext[1])}</span><span><span class="sw" style="border:1.5px dashed var(--color-fg);background:none"></span>Área del proyecto</span>`;
        nota.textContent = `Fuente: ${ind.src}. Colores relativos a los ${corr.length} corregimientos de los cuatro distritos y Ciricito. Ciricito solo tiene población e IPM (LBSD de la ACP).`;
      } else if (state.corte === 'prevista') {
        lg.innerHTML = [1, 4, 2, 3, 5].map((k) => `<span><span class="sw" style="background:${AFECT[k].c}"></span>${esc(AFECT[k].t)}</span>`).join('');
        nota.textContent = 'Clasificación del Excel base según el polígono de influencia aprobado por el MIVIOT. La huella del lago, las obras conexas y los sitios de reasentamiento se agregarán cuando la ACP comparta sus capas.';
      } else {
        lg.innerHTML = '<span><span class="sw" style="background:repeating-linear-gradient(45deg,var(--cds-chart-muted) 0 2px,var(--color-panel) 2px 5px)"></span>Corregimientos a verificar</span>';
        nota.textContent = 'Este corte se llenará con el seguimiento conjunto con la ACP después de la reubicación o de las intervenciones.';
      }
    }

    function ficha() {
      const c = byId.get(state.sel); const el = $('#ficha');
      if (!c) { el.innerHTML = '<p class="muted">Haz clic en un corregimiento.</p>'; return; }
      const coms = com.filter((x) => x.censo_id === c.id);
      const comHtml = coms.length ? `<h4>Comunidades con impacto según la ACP</h4><table>${coms.map((x) => `<tr><td>${esc(x.lugar)}</td><td><span class="pill" style="background:${x.impacto === 'Permanente' ? '#f4a582' : '#d9e6f2'}">${esc(x.impacto)}</span></td><td class="n">${x.poblacion_2023 ?? ''} hab.</td><td class="n">${x.pgen ?? ''}%</td></tr>`).join('')}</table><div class="cmp">Población 2023 y pobreza general por lugar poblado.</div>` : '';
      const head = `<h3>${esc(c.corregimiento)}</h3><div class="muted">${esc(c.distrito)}, ${esc(c.provincia)} · ${c.poblacion ? f0(c.poblacion) + ' habitantes' : ''}${c.hogares ? ' · ' + f0(c.hogares) + ' hogares' : ''}</div><div style="margin-top:6px"><span class="pill" style="background:${AFECT[c.afectacion].c || 'var(--color-border-line)'};color:${[1, 4, 3].includes(c.afectacion) ? '#fff' : '#1f1e1c'}">${esc(c.afectacion_txt)}</span></div>${c.nota ? `<p class="cmp" style="margin-top:6px">${esc(c.nota)}</p>` : ''}`;
      if (state.corte === 'prevista') {
        el.innerHTML = head + `<h4>Lo que se sabe</h4><ul style="padding-left:1.1em;margin:0">
          <li>Lago de unas 4,600 ha; obras de presa y túnel previstas desde 2027–2028, unos cuatro años de construcción.</li>
          <li>Sitios de reasentamiento en evaluación en Colón, Coclé y Panamá Oeste; primeras reubicaciones previstas a finales de 2027.</li>
          <li>Las familias podrán quedarse en la cuenca (modelo local) o trasladarse a otro lugar con condiciones similares.</li>
          <li>Caminos previstos (27 km): Las Claras Abajo–Las Marías (10 km), Piedrota–Santa Rosa (6 km), El Congo–Cirí de los Sotos (11 km).</li>
          ${c.acp_permanente || c.acp_parcial ? `<li>En este corregimiento: ${c.acp_permanente} comunidades con impacto permanente y ${c.acp_parcial} parcial o por obras conexas (cruce con el Censo 2023).</li>` : ''}
        </ul><h4>Lo que falta de la ACP</h4><ul style="padding-left:1.1em;margin:0">
          <li>Huella del lago, áreas de obras conexas y polígono de influencia (capas SIG).</li>
          <li>Sitio previsto y opción elegida por cada hogar; servicios del sitio de destino (escuela, salud, agua, electricidad).</li>
          <li>Tierra productiva por familia y plan de restablecimiento de medios de vida.</li>
        </ul>` + comHtml;
        return;
      }
      if (state.corte === 'verificada') {
        el.innerHTML = head + `<h4>Qué se verificará</h4><table>
          <tr><td>Vivienda</td><td>Materiales y dormitorios de la vivienda entregada</td></tr>
          <tr><td>Agua y saneamiento</td><td>Fuente de agua, calidad (SIASAR/MINSA) y servicio sanitario en uso</td></tr>
          <tr><td>Electricidad</td><td>Conexión a la red y continuidad del servicio</td></tr>
          <tr><td>Educación</td><td>Asistencia de los menores, distancia y transporte a la escuela</td></tr>
          <tr><td>Salud</td><td>Funcionamiento y personal de la instalación de salud del destino</td></tr>
          <tr><td>Medios de vida</td><td>Tierra en producción, empleo e ingreso del hogar a 12 y 24 meses</td></tr>
        </table><p class="cmp" style="margin-top:8px">Línea de comparación: el corte actual de este mismo hogar. Requiere el identificador de hogar de la LBSD.</p>` + comHtml;
        return;
      }
      const secs = AREAS.map((a) => {
        const rows = IND.filter((i) => i.a === a.k).map((i) => `<tr${i.k === state.ind ? ' class="sel"' : ''}><td>${esc(i.t)}</td><td class="n">${fmt(i, c[i.k])}</td><td class="n cmp">${G.emb[i.k] !== null && i.w ? fmt(i, G.emb[i.k]) : ''}</td></tr>`).join('');
        return `<h4>${esc(a.t)}</h4><table>${rows}</table>`;
      }).join('');
      el.innerHTML = head + `<div class="cmp" style="margin-top:8px">Columna derecha: promedio de los corregimientos del embalse.</div>` + secs + comHtml;
    }

    draw(); ficha();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
    window.__redrawMapa = draw;
  }

  function renderComunidades(com) {
    const tbl = $('#tbl-com'), sel = $('#f-imp');
    const draw = () => {
      const rows = com.filter((c) => !sel.value || c.impacto === sel.value);
      const seen = new Set(); let pob = 0, pp = 0;
      rows.forEach((c) => { if (c.censo_codigo && !seen.has(c.censo_codigo)) { seen.add(c.censo_codigo); pob += c.poblacion_2023 || 0; pp += (c.poblacion_2023 || 0) * (c.pgen || 0); } });
      $('#resumen-com').textContent = `${rows.length} lugares; ${rows.filter((c) => c.censo_id).length} ubicados en el Censo 2023 con ${f0(pob)} habitantes y ${pob ? f1(pp / pob) : 's/d'}% de pobreza general.`;
      tbl.innerHTML = `<thead><tr><th>Lugar (ACP)</th><th>Impacto</th><th>Distrito</th><th>Corregimiento (ACP)</th><th>Lugar en el Censo 2023</th><th class="n">Habitantes 2023</th><th class="n">Pobreza general</th><th class="n">Pobreza extrema</th></tr></thead><tbody>${rows.map((c) => `<tr><td>${esc(c.lugar)}</td><td>${esc(c.impacto)}</td><td>${esc(c.distrito)}</td><td>${esc(c.corregimiento_acp)}</td><td>${c.censo_lugar ? esc(c.censo_lugar) : `<span class="muted">${c.coincidencias > 1 ? 'Varios lugares con ese nombre' : 'Sin coincidencia por nombre'}</span>`}</td><td class="n">${c.poblacion_2023 ?? ''}</td><td class="n">${c.pgen != null ? f1(c.pgen) + '%' : ''}</td><td class="n">${c.pext != null ? f1(c.pext) + '%' : ''}</td></tr>`).join('')}</tbody>`;
    };
    sel.addEventListener('change', draw); draw();
  }

  // ---------- Datos para la ACP ----------
  function renderDatos() {
    const REQ = [
      ['Microdatos de la LBSD (hogar y persona) con código de lugar poblado y sector', 'Actual', 'Alta', 'Calcular las carencias del IPM por hogar y la línea base del piloto', 'Seudónimos; sin nombres, cédulas ni teléfonos'],
      ['Diccionario de variables y los cuatro instrumentos (hogares, lugares poblados, inventario de bienes, infraestructura comunitaria)', 'Actual', 'Alta', 'Relacionar cada pregunta con un indicador del IPM', 'Ninguna'],
      ['Tablas de vivienda y servicios: materiales, alumbrado, agua y saneamiento (SIASAR), combustible, basura, tenencia', 'Actual', 'Alta', 'Completar las carencias que hoy faltan', 'Igual que los microdatos'],
      ['Coordenadas de viviendas y estructuras', 'Actual', 'Alta', 'Ubicar hogares y comunidades en el mapa', 'Procesar solo en el servidor del MEF; publicar agregado por lugar poblado'],
      ['Estado de la fase complementaria: 402 viviendas sin encuesta, 147 rechazos, fecha de corte', 'Actual', 'Alta', 'Saber qué tan completa es la base', 'Ninguna (agregado)'],
      ['Capas SIG: huella del lago, obras conexas, polígono de influencia, presa, diques y caminos', 'Prevista', 'Alta', 'Clasificar comunidades y hogares por tipo de afectación', 'Ninguna'],
      ['Clasificación de cada hogar: desplazamiento físico o económico, permanente o parcial, residente o no', 'Prevista', 'Alta', 'Separar a quienes se reubican de quienes pierden tierra o ingresos', 'Igual que los microdatos'],
      ['Sitios candidatos: ubicación, servicios previstos y tierra productiva por familia', 'Prevista', 'Alta', 'Construir el corte de situación prevista', 'Reservado mientras esté en negociación'],
      ['Opción de reasentamiento elegida y sitio previsto por hogar', 'Prevista', 'Media', 'Proyectar las condiciones después del traslado', 'Igual que los microdatos'],
      ['Plan de restablecimiento de medios de vida: tierra, apoyo productivo y duración', 'Prevista', 'Media', 'Estimar la recuperación del ingreso y el empleo', 'Agregado'],
      ['Cronograma de reubicación por comunidad', 'Prevista', 'Media', 'Secuenciar el piloto y las mediciones', 'Ninguna'],
      ['Catastro y titulación: títulos entregados y en trámite', 'Actual', 'Media', 'Medir la carencia de tenencia y cruzarla con el Censo Agropecuario', 'Agregado por lugar poblado'],
      ['Inventario de infraestructura comunitaria con coordenadas (escuelas, puestos, iglesias, cementerios)', 'Actual', 'Media', 'Capa del mapa y servicios a reponer', 'Ninguna'],
      ['Programas en ejecución con beneficiarios por comunidad (agua, saneamiento, paneles solares, internet, producción)', 'Intervención', 'Media', 'Atribuir las reducciones de carencias', 'Agregado'],
      ['Plan de monitoreo posterior al reasentamiento: indicadores, frecuencia y responsables', 'Verificada', 'Media', 'Construir el corte de situación verificada', 'Igual que los microdatos'],
      ['Línea base de la población de los sitios de destino', 'Prevista', 'Baja', 'Evitar que el traslado presione los servicios del destino', 'Agregado'],
    ];
    $('#tbl-req').innerHTML = `<thead><tr><th>#</th><th>Dato</th><th>Corte</th><th>Prioridad</th><th>Para qué</th><th>Protección sugerida</th></tr></thead><tbody>${REQ.map((r, i) => `<tr><td class="n">${i + 1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="prio-${r[2]}"><b>${esc(r[2])}</b></td><td>${esc(r[3])}</td><td>${esc(r[4])}</td></tr>`).join('')}</tbody>`;
    const PIL = [
      ['Opción A · Boca de Uracillo (Penonomé)', '49 viviendas y 51 hogares en el censo de la ACP; impacto permanente; puesto de salud que solo opera con giras. Escala manejable.'],
      ['Opción B · Tres Hermanas (Capira)', '178 viviendas y 227 hogares, el sector más grande del censo. Más cobertura, pero más trabajo de validación.'],
      ['Opción C · El Congo (Chagres)', '78 viviendas y 89 hogares en el área de obras conexas. Sirve para medir el desplazamiento económico.'],
    ];
    $('#piloto').innerHTML = PIL.map(([t, d]) => `<div style="margin-bottom:12px"><b>${esc(t)}</b><p class="muted" style="font-size:var(--cds-font-size-body)">${esc(d)}</p></div>`).join('');
    const CONV = [
      ['Qué se comparte', 'La ACP: los datos de la lista, empezando por los de prioridad alta. El MEF: IPM por corregimiento, capas de MEDUCA, MINSA, MIDES y Censo Agropecuario, el cálculo de carencias y el mapa.'],
      ['Cómo se protege', 'Ley 81 de 2019 de protección de datos personales; seudónimos; procesamiento solo en el servidor del MEF; publicación solo de cifras agregadas con un mínimo de hogares por celda.'],
      ['Quién actualiza', 'La ACP actualiza el estado del reasentamiento por hogar; el MEF actualiza las capas oficiales cuando se publiquen. Frecuencia y formato por acordar (por ejemplo, trimestral).'],
      ['Responsables', 'Un punto focal de la gerencia socioambiental de Río Indio en la ACP y uno de la UCGP en el MEF, con suplentes.'],
      ['Vigencia', 'Duración del proyecto, con revisión anual y cláusula de cierre y destrucción de microdatos.'],
    ];
    $('#convenio').innerHTML = `<table>${CONV.map(([a, b]) => `<tr><td style="vertical-align:top;white-space:nowrap"><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table>`;
    const FU = [
      ['Base de datos del MEF: datos de los distritos alrededor de Río Indio (mapa de pobreza por ingreso 2023, IPM por corregimiento 2023, Censo 2023, MEDUCA 2026, MINSA 2024, MIDES 2024, Censo Agropecuario 2024)', null],
      ['ACP/ERM, Actualización de la Línea Base Socioeconómica Detallada del tramo medio (enero 2025)', 'https://pancanal.com/wp-content/uploads/2025/05/Censo-Socioeconomico-detallado-al-11-de-diciembre-2024.pdf'],
      ['ACP, presentación del proyecto Río Indio (agosto 2025): comunidades con impacto, caminos y programas', 'https://pancanal.com/wp-content/uploads/2025/08/Rev-NCayuco_Agosto2025.pdf'],
      ['MEF, Índice de Pobreza Multidimensional por corregimiento 2023 (con MIDES, INEC y PNUD)', 'https://www.undp.org/sites/g/files/zskgke326/files/2024-05/undp-pa-correginf.pdf'],
      ['MEF, Índice de Pobreza Multidimensional de Panamá 2025', 'https://www.mef.gob.pa/wp-content/uploads/2026/08/Informe-del-Indice-de-Pobreza-Multidimensional-de-Panama2025.pdf'],
      ['TVN, polígono de influencia (Decreto Ejecutivo No. 4 del MIVIOT, agosto 2025)', 'https://www.tvn-2.com/nacionales/rio-indio-area-poligono-influencia-ministerio-de-vivienda-canal-de-panama_1_2203010.html'],
      ['La Estrella de Panamá, sitios de reasentamiento y primeras reubicaciones (agosto 2026)', 'https://www.laestrella.com.pa/panama/nacional/la-acp-preve-primeras-reubicaciones-por-rio-indio-a-finales-de-2027-GF24657706'],
      ['Límites de corregimientos 2024 (repositorio público rcastroz/mapas)', 'https://github.com/rcastroz/mapas'],
    ];
    $('#fuentes').innerHTML = FU.map(([t, u]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}</li>`).join('');
  }

  function tabs() {
    const btns = [...document.querySelectorAll('.vw-tabs [data-tab]')];
    const secs = { resumen: $('#resumen'), mapa: $('#mapa'), datos: $('#datos') };
    const open = (k, push) => {
      Object.entries(secs).forEach(([n, s]) => { s.hidden = n !== k; });
      btns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
      if (push) history.replaceState(null, '', '#' + k);
      if (k === 'mapa' && window.__redrawMapa) window.__redrawMapa();
    };
    btns.forEach((b) => b.addEventListener('click', () => open(b.dataset.tab, true)));
    const fromHash = () => { const h = location.hash.slice(1); open(secs[h] ? h : 'resumen', false); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
})();

'use strict';
/* MapBiomas Venezuela · Fuego — explorador por secciones.
   Todo se arma a partir de window.CATALOG (assets/catalog.js):
   - CATALOG.regions: divisiones territoriales (estados, municipios, cuencas, biomas…).
   - CATALOG.products: productos; cada uno tiene su propia pestaña.
   SECTION_UI define la presentación de cada producto conocido. Un producto
   nuevo sin entrada en SECTION_UI recibe una sección genérica. */

const CAT = window.CATALOG;
const PRODUCTS = CAT.products;
const REGIONS = CAT.regions;
const FIRST = CAT.period.from, LAST = CAT.period.to;
const YEARS = Array.from({length: LAST - FIRST + 1}, (_, i) => FIRST + i);

const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('es-VE', {maximumFractionDigits: 2});
const whole = new Intl.NumberFormat('es-VE', {maximumFractionDigits: 0});
const one = new Intl.NumberFormat('es-VE', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const compact = new Intl.NumberFormat('es-VE', {notation: 'compact', maximumFractionDigits: 1});
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// Non-breaking space: a figure never wraps away from its unit.
const ha = v => `${v >= 100 ? whole.format(v) : fmt.format(v)}\u00a0ha`;
const pct = v => `${one.format(v)}\u00a0%`;
const sum = rows => rows.reduce((a, r) => a + r._a, 0);
const grouped = (rows, key) => { const m = new Map(); for (const r of rows) { const k = key(r); m.set(k, (m.get(k) || 0) + r._a); } return m; };
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);

// Single-series data color (ember) and sequential ramp for magnitudes (heatmap).
// The ramps run from the background color toward high contrast, so they invert in dark mode.
const DATA = '#d9581f';
const PALETTES = {
    light: {heat: ['#fbf2ea', '#f6dcc6', '#efb894', '#e48b5a', '#d0612f', '#a8400f', '#6b2507'], noData: '#f1ede6', last: null},
    dark: {heat: ['#2b211b', '#4a2a18', '#773613', '#ab4916', '#dd6620', '#f49a50', '#fdd3a8'], noData: '#2a2522',
        last: ['#4a3428', '#5b3a26', '#6e4024', '#844723', '#9b4f22', '#b35a22', '#c96826', '#dc7a2f', '#ea9145', '#f4ad66', '#fbcd94']},
};
let HEAT = PALETTES.light.heat, NO_DATA = PALETTES.light.noData;
// The CSV legends keep their official colors; the dashboard may show an adapted ramp (dark mode).
for (const p of CAT.products) for (const x of p.legend) x.official = x.color;

/* ---------- Presentación de cada producto ---------- */
const SECTION_UI = {
    coverage: {icon: 'leaf', slug: 'cobertura', tab: 'Cobertura', question: '¿Qué tipo de cobertura se quema?', chart: 'stacked', scale: 'ha', grouping: true, sortByArea: true, listTitle: 'Coberturas', classLabel: 'Cobertura'},
    monthly: {icon: 'calendar', slug: 'estacionalidad', tab: 'Estacionalidad', question: '¿En qué meses se quema?', chart: 'heatmap', listTitle: 'Perfil mensual', classLabel: 'Mes', plainList: true},
    severity: {icon: 'gauge', slug: 'severidad', tab: 'Severidad', question: '¿Con qué severidad se quema?', chart: 'stacked', scale: 'pct', listTitle: 'Clases de severidad', classLabel: 'Severidad', highFrom: 4},
    scar: {icon: 'shape', slug: 'cicatrices', tab: 'Cicatrices', question: '¿Las quemas forman cicatrices pequeñas o grandes?', chart: 'stacked', scale: 'pct', listTitle: 'Tamaño de cicatriz', classLabel: 'Tamaño de cicatriz', highFrom: 5},
    last: {icon: 'history', slug: 'ultima-quema', tab: 'Última quema', question: '¿Hace cuánto se quemó por última vez?', chart: 'snapshot', classLabel: 'Año de última quema'},
};
const SECTIONS = PRODUCTS.map(p => ({
    slug: p.key, tab: p.name, question: p.name, chart: p.snapshot ? 'snapshot' : 'stacked', scale: 'ha', listTitle: 'Clases', classLabel: 'Clase',
    ...SECTION_UI[p.key], product: p,
}));
const VIEWS = [{slug: 'resumen', tab: 'Resumen'}, ...SECTIONS, {slug: 'descargas', tab: 'Descargas'}];
const sectionBySlug = slug => SECTIONS.find(s => s.slug === slug);
const regionInfo = key => REGIONS.find(r => r.key === key);

/* ---------- Estado y URL ---------- */
const DEFAULTS = {from: FIRST, to: LAST, cls: '', group: 'parent', scale: ''};
const state = {view: 'resumen', region: REGIONS[0].key, unit: '', ...DEFAULTS};

function parseHash() {
    const [view, query = ''] = location.hash.slice(1).split('?');
    const q = new URLSearchParams(query);
    state.view = VIEWS.some(v => v.slug === view) ? view : 'resumen';  // '#panorama' (nombre anterior) también lleva al resumen
    state.region = regionInfo(q.get('region')) ? q.get('region') : REGIONS[0].key;
    state.unit = q.get('unidad') || '';
    const from = Number(q.get('desde')), to = Number(q.get('hasta'));
    state.from = YEARS.includes(from) ? from : FIRST;
    state.to = YEARS.includes(to) ? to : LAST;
    if (state.from > state.to) [state.from, state.to] = [state.to, state.from];
    state.cls = q.get('clase') || '';
    state.group = q.get('nivel') === 'detalle' ? 'detail' : 'parent';
    state.scale = ['ha', 'pct'].includes(q.get('escala')) ? q.get('escala') : '';
}

function hashFor(view, s = state) {
    const q = new URLSearchParams();
    if (s.region !== REGIONS[0].key) q.set('region', s.region);
    if (s.unit) q.set('unidad', s.unit);
    if (s.from !== FIRST) q.set('desde', s.from);
    if (s.to !== LAST) q.set('hasta', s.to);
    if (view === s.view) {
        if (s.cls) q.set('clase', s.cls);
        if (s.group === 'detail') q.set('nivel', 'detalle');
        if (s.scale) q.set('escala', s.scale);
    }
    const query = q.toString();
    return '#' + view + (query ? '?' + query : '');
}

/** Applies a state change: updates the URL (without a new history entry) and re-renders. */
function update(changes = {}) {
    Object.assign(state, changes);
    history.replaceState(null, '', hashFor(state.view));
    route();
}

/** Navigates to another view, adding a history entry. */
function go(view, changes = {}) {
    Object.assign(state, {cls: '', group: 'parent', scale: ''}, changes, {view});
    location.hash = hashFor(view);
    window.scrollTo({top: 0});
}

/* ---------- Datos ---------- */
const cache = new Map();
function loadData(product, region) {
    const file = product.files[region];
    if (!file) return Promise.resolve(null);
    const key = `${product.key}-${region}`;
    if (!cache.has(key)) {
        const promise = fetch('data/' + file.json)
            .then(res => { if (!res.ok) throw Error(`HTTP ${res.status}`); return res.json(); })
            .then(raw => {
                const rows = raw.rows.map(values => {
                    const r = Object.fromEntries(raw.fields.map((f, i) => [f, values[i]]));
                    r._y = Number(r.year); r._c = Number(r.class); r._a = Number(r.area_ha);
                    r._p = r.parent_class ? Number(r.parent_class) : r._c;
                    r._u = `${r.unit_id}|${r.unit_name}`;
                    return r;
                });
                registerUnits(region, rows);
                return {fields: raw.fields, rows};
            })
            .catch(error => { cache.delete(key); throw error; });
        cache.set(key, promise);
    }
    return cache.get(key);
}

// Territorial units seen per region: key -> [id, name]
const unitStore = new Map(REGIONS.map(r => [r.key, new Map()]));
let unitLabels = new Map();
function registerUnits(region, rows) {
    const store = unitStore.get(region);
    for (const r of rows) if (!store.has(r._u)) store.set(r._u, [r.unit_id, r.unit_name]);
}
function refreshUnitLabels() {
    const info = regionInfo(state.region), store = unitStore.get(state.region);
    const base = new Map([...store].map(([k, [id, name]]) => [k, info.unitLabel === 'name_id' ? `${name} · ${id}` : name]));
    const counts = new Map();
    for (const label of base.values()) counts.set(label, (counts.get(label) || 0) + 1);
    // Some units share names (e.g. hydrographic basins); add their ID to tell them apart.
    unitLabels = new Map([...base].map(([k, label]) => [k, counts.get(label) > 1 ? `${label} · ${store.get(k)[0]}` : label]));
}
const unitLabel = key => unitLabels.get(key) || key.split('|').slice(1).join('|') || key;

/* ---------- Utilidades ---------- */
function options(el, items, current) {
    el.replaceChildren(...items.map(([v, l]) => new Option(l, v)));
    if (items.some(([v]) => String(v) === String(current))) el.value = String(current);
}
const isSnapshot = sec => sec.product.snapshot;
const periodShort = snap => snap ? `Corte ${LAST}` : state.from === state.to ? String(state.from) : `${state.from}–${state.to}`;
const periodPhrase = snap => snap ? `al cierre de ${LAST}` : state.from === state.to ? `en ${state.from}` : `entre ${state.from} y ${state.to}`;
const wherePhrase = () => state.unit ? `En ${esc(unitLabel(state.unit))}` : state.region === 'cuencas' ? 'En el conjunto de cuencas hidrográficas' : 'En Venezuela';
function legendClasses(sec) {
    const p = sec.product;
    if (!sec.grouping) return p.legend;
    return p.legend.filter(x => state.group === 'parent' ? x.parent === null : x.parent !== null);
}
function classInfo(sec, id) {
    return sec.product.legend.find(x => x.id === Number(id)) || {id: Number(id), label: `Clase ${id}`, color: '#9a9288'};
}
const classOf = sec => (sec.grouping && state.group === 'parent') ? r => r._p : r => r._c;

/** Round axis: a tick step of 1, 2, 2.5 or 5 × 10ⁿ giving about five intervals. */
function niceScale(max) {
    if (!(max > 0)) return {limit: 1, step: .25};
    const raw = max / 5, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
    return {limit: step * Math.ceil(max / step - 1e-9), step};
}
function barPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
/** Shortens year labels (2015 -> '15) when columns are too narrow for the full year. */
const axisLabel = (label, step) => step < 38 && /^\d{4}$/.test(String(label)) ? `'${String(label).slice(2)}` : String(label);
const chartWidth = el => Math.max(300, Math.round(el.clientWidth || 800));
/** Height that makes a chart end where the list beside it ends, so the panel has no empty band. */
function fitHeight(chartEl, fallback, min = 280, max = 480) {
    const grid = chartEl.closest('.main-grid'), side = grid?.querySelector('.side');
    if (!side || grid.classList.contains('single') || grid.classList.contains('wide-list')) return fallback;
    const c = chartEl.getBoundingClientRect(), sb = side.getBoundingClientRect();
    if (sb.top > c.top + 40) return fallback;  // the list is below the chart (narrow screens)
    return Math.round(Math.max(min, Math.min(max, sb.bottom - c.top)));
}
function heatColor(t) {
    t = Math.max(0, Math.min(1, t)) * (HEAT.length - 1);
    const i = Math.min(HEAT.length - 2, Math.floor(t)), f = t - i;
    const a = HEAT[i].match(/\w\w/g).map(h => parseInt(h, 16)), b = HEAT[i + 1].match(/\w\w/g).map(h => parseInt(h, 16));
    return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('');
}

/* Tooltip */
function hideTip() { $('tooltip').hidden = true; }
function showTip(el, x, y) {
    const t = $('tooltip');
    t.textContent = el.dataset.tooltip; t.hidden = false;
    t.style.left = Math.max(8, Math.min(x + 14, window.innerWidth - t.offsetWidth - 8)) + 'px';
    t.style.top = Math.max(8, y - t.offsetHeight - 12) + 'px';
}
function bindInteractive(root, selector, onActivate) {
    root.querySelectorAll(selector).forEach(el => {
        const activate = () => { hideTip(); onActivate(el); };
        el.addEventListener('click', activate);
        if (el.tagName !== 'BUTTON') el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
        if (el.dataset.tooltip) {
            el.addEventListener('pointermove', e => showTip(el, e.clientX, e.clientY));
            el.addEventListener('pointerleave', hideTip);
            el.addEventListener('focus', () => { const b = el.getBoundingClientRect(); showTip(el, b.left + b.width / 2, b.top); });
            el.addEventListener('blur', hideTip);
        }
    });
}

function downloadCsv(filename, fields, rows) {
    const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const body = [fields.map(cell).join(','), ...rows.map(r => fields.map(f => cell(r[f])).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿', body], {type: 'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Gráficos (SVG) ---------- */
function yAxis({limit, step}, {left, right, top, plotH, W, format}) {
    let s = '';
    const n = Math.round(limit / step);
    for (let i = 0; i <= n; i++) {
        const y = top + plotH * (1 - i / n);
        s += `<line x1="${left}" x2="${W - right}" y1="${y}" y2="${y}" class="${i ? 'grid' : 'base'}"/><text x="${left - 10}" y="${y + 4}" text-anchor="end">${esc(format(step * i))}</text>`;
    }
    return s;
}
const svgOpen = (W, H, label) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${esc(label)}">`;

/** Stacked columns by year. series: [{id,label,color}], values: Map(year -> Map(id -> area)), totals: Map(year -> area). */
const EMPTY_CHART = '<p class="empty chart-empty">No hay registros para esta selección.</p>';
function stackedChart(el, {series, values, totals, scale, isActive, label, height = 320}) {
    if (!totals.size) { el.innerHTML = EMPTY_CHART; return; }
    const W = chartWidth(el), H = height, left = 52, right = 4, top = 12, bottom = 30;
    const plotW = W - left - right, plotH = H - top - bottom, step = plotW / YEARS.length, barW = Math.min(step * .68, 46);
    const shown = y => series.reduce((a, s) => a + (values.get(y)?.get(s.id) || 0), 0);
    const toPct = (v, y) => totals.get(y) ? 100 * v / totals.get(y) : 0;
    const max = Math.max(...YEARS.map(y => scale === 'pct' ? toPct(shown(y), y) : shown(y)));
    if (!(max > 0)) { el.innerHTML = EMPTY_CHART; return; }
    const axis = niceScale(scale === 'pct' ? Math.min(100, max) : max), limit = axis.limit;
    let svg = svgOpen(W, H, label) + yAxis(axis, {left, right, top, plotH, W, format: v => scale === 'pct' ? `${(axis.step < 1 ? fmt : whole).format(v)} %` : (axis.step < 1 ? fmt : compact).format(v)});
    YEARS.forEach((year, i) => {
        const x = left + i * step + (step - barW) / 2, active = isActive(year);
        const parts = series.map(s => ({...s, v: values.get(year)?.get(s.id) || 0})).filter(s => s.v > 0);
        const tip = totals.has(year)
            ? [`${year} · ${ha(totals.get(year))}`, ...[...parts].sort((a, b) => b.v - a.v).slice(0, 8).map(s => `${s.label}: ${pct(toPct(s.v, year))} · ${ha(s.v)}`)].join('\n')
            : `${year}\nSin registros`;
        svg += `<g class="chart-bar" tabindex="0" role="button" data-year="${year}" aria-label="${esc(tip.replace(/\n/g, '. '))}" data-tooltip="${esc(tip)}" opacity="${active ? 1 : .28}">`;
        svg += `<rect class="hit" x="${left + i * step + 2}" y="${top}" width="${step - 4}" height="${plotH}" fill="transparent"/>`;
        if (!parts.length) svg += `<text x="${x + barW / 2}" y="${top + plotH - 6}" text-anchor="middle">–</text>`;
        let y0 = top + plotH;
        parts.forEach((s, k) => {
            const h = (scale === 'pct' ? toPct(s.v, year) : s.v) / limit * plotH;
            if (k === parts.length - 1) svg += `<path class="mark" d="${barPath(x, y0 - Math.max(h, 1), barW, Math.max(h, 1), 4)}" fill="${s.color}"/>`;
            else { const d = h > 3 ? h - 2 : h * .5; svg += `<rect class="mark" x="${x}" y="${y0 - d}" width="${barW}" height="${d}" fill="${s.color}"/>`; }
            y0 -= h;
        });
        svg += `<text x="${x + barW / 2}" y="${H - 9}" text-anchor="middle">${axisLabel(year, step)}</text></g>`;
    });
    el.innerHTML = svg + '</svg>';
}

/** Simple columns. items: [{key,label,value,color,active,tooltip}]. Labels the tallest column. */
function columnChart(el, {items, label, height = 300, labelKeys = null, reference = null}) {
    const W = chartWidth(el), H = height, left = 52, right = 4, top = 22, bottom = 30;
    const plotW = W - left - right, plotH = H - top - bottom, step = plotW / items.length, barW = Math.min(step * .68, 46);
    const maxV = Math.max(0, ...items.map(d => d.value || 0)), axis = niceScale(maxV), limit = axis.limit;
    if (!maxV) { el.innerHTML = EMPTY_CHART; return; }
    let svg = svgOpen(W, H, label) + yAxis(axis, {left, right, top, plotH, W, format: v => (axis.step < 1 ? fmt : compact).format(v)});
    let labelled = false;
    const yOf = v => top + plotH - v / limit * plotH;
    items.forEach((d, i) => {
        const x = left + i * step + (step - barW) / 2, h = d.value ? Math.max(1, d.value / limit * plotH) : 0;
        svg += `<g class="chart-bar" tabindex="0" role="button" data-key="${esc(d.key)}" aria-label="${esc(d.tooltip.replace(/\n/g, '. '))}" data-tooltip="${esc(d.tooltip)}" opacity="${d.active ? 1 : .28}">`;
        svg += `<rect class="hit" x="${left + i * step + 2}" y="${top}" width="${step - 4}" height="${plotH}" fill="transparent"/>`;
        svg += d.value ? `<path class="mark" d="${barPath(x, top + plotH - h, barW, h, 4)}" fill="${d.color}"/>` : `<text x="${x + barW / 2}" y="${top + plotH - 6}" text-anchor="middle">–</text>`;
        if (labelKeys ? labelKeys.includes(d.key) && d.value : !labelled && d.value === maxV) { labelled = true; svg += `<text class="value" x="${x + barW / 2}" y="${top + plotH - h - 7}" text-anchor="middle">${esc(compact.format(d.value))}</text>`; }
        svg += `<text x="${x + barW / 2}" y="${H - 9}" text-anchor="middle">${esc(axisLabel(d.label, step))}</text></g>`;
    });
    if (reference && reference.value > 0) {
        const y = yOf(reference.value);
        svg += `<g class="ref" aria-hidden="true"><line x1="${left}" x2="${W - right}" y1="${y}" y2="${y}"/></g>`;
    }
    el.innerHTML = svg + '</svg>';
}

function heatmapChart(el, {months, values, max, isActiveYear, selected, label}) {
    if (!values.size) { el.innerHTML = EMPTY_CHART; return; }
    const W = chartWidth(el), left = 84, right = 4, top = 2, bottom = 26, cellH = 26;
    const H = top + months.length * cellH + bottom, step = (W - left - right) / YEARS.length;
    let svg = svgOpen(W, H, label);
    months.forEach((m, r) => {
        const y = top + r * cellH, dimRow = selected !== null && selected !== m.id;
        svg += `<g class="chart-bar row-label" tabindex="0" role="button" data-class="${m.id}" aria-label="Filtrar ${esc(m.label)}" aria-pressed="${selected === m.id}"><rect class="hit" x="0" y="${y + 2}" width="${left - 6}" height="${cellH - 4}" fill="transparent"/><text x="${left - 12}" y="${y + cellH / 2 + 4}" text-anchor="end" class="${selected === m.id ? 'strong' : ''}">${esc(m.label)}</text></g>`;
        YEARS.forEach((year, c) => {
            const v = values.get(`${year}-${m.id}`), dim = dimRow || !isActiveYear(year);
            const tip = `${m.label} ${year}\n${v ? ha(v) : 'Sin registros'}`;
            svg += `<g class="chart-bar cell" data-class="${m.id}" data-tooltip="${esc(tip)}" opacity="${dim ? .25 : 1}"><rect class="mark" x="${left + c * step + 1}" y="${y + 1}" width="${step - 2}" height="${cellH - 2}" rx="3" fill="${v ? heatColor(v / max) : NO_DATA}"/></g>`;
        });
    });
    YEARS.forEach((year, c) => { svg += `<text x="${left + c * step + step / 2}" y="${H - 8}" text-anchor="middle">${axisLabel(year, step)}</text>`; });
    el.innerHTML = svg + '</svg>';
}

/* ---------- Listas ---------- */
/** Class list next to the chart: legend + distribution in one. */
function classList(el, items, {selected, plain, onPick}) {
    if (!items.length) { el.innerHTML = '<p class="empty">No hay clases con registros.</p>'; return; }
    const max = Math.max(...items.map(d => d.share));
    el.innerHTML = items.map(d => `<button class="cls-row" data-key="${d.id}" data-tooltip="${esc(`${d.label}\n${pct(d.share)} · ${ha(d.area)}`)}" aria-pressed="${d.id === selected}" aria-label="${esc(`${d.label}: ${pct(d.share)}, ${ha(d.area)}. Filtrar`)}">` +
        `${plain ? '<span></span>' : `<span class="swatch" style="background:${d.color}"></span>`}<span class="cls-name">${esc(d.label)}</span><span class="cls-pct">${pct(d.share)}</span>` +
        `<span class="cls-bar"><span style="width:${max ? Math.max(1, 100 * d.share / max) : 0}%;background:${plain ? DATA : d.color}"></span></span><span class="cls-ha">${ha(d.area)}</span></button>`).join('');
    bindInteractive(el, 'button', b => onPick(b.dataset.key));
    // The list always shows every class (no inner scroll); long lists use tighter rows.
    el.classList.toggle('dense', items.length > 10);
}

/** Territory ranking: top 10, plus the selected territory when it falls outside. */
function renderRanking(el, rows, onPick) {
    const totals = [...grouped(rows, r => r._u)].sort((a, b) => b[1] - a[1]);
    if (!totals.length) { el.innerHTML = '<p class="empty">No hay territorios con registros para esta selección.</p>'; return 0; }
    const max = totals[0][1];
    const row = ([k, v], i) => `<button class="rank-row" data-key="${esc(k)}" aria-pressed="${k === state.unit}" aria-label="${esc(`${i + 1}. ${unitLabel(k)}: ${ha(v)}. Filtrar territorio`)}">` +
        `<span class="rank-n">${i + 1}</span><span class="rank-name">${esc(unitLabel(k))}</span><span class="rank-bar"><span style="width:${Math.max(.6, 100 * v / max)}%"></span></span><span class="rank-val">${ha(v)}</span></button>`;
    let html = totals.slice(0, 10).map(row).join('');
    const pos = totals.findIndex(([k]) => k === state.unit);
    if (pos >= 10) html += '<div class="rank-gap" aria-hidden="true">···</div>' + row(totals[pos], pos);
    el.innerHTML = html;
    el.classList.toggle('one-col', el.classList.contains('compact') || totals.length <= 4);
    bindInteractive(el, 'button', b => onPick(b.dataset.key));
    return totals.length;
}

/* ---------- Cifras por producto ---------- */
function bestSeason(byMonth) {
    let best = null;
    for (let m = 1; m <= 12; m++) {
        const ms = [m, m % 12 + 1, (m + 1) % 12 + 1], v = ms.reduce((a, k) => a + (byMonth.get(k) || 0), 0);
        if (!best || v > best.v) best = {ms, v};
    }
    return best;
}

/** Key figures for a product over (unit and period) filtered rows, all classes. */
function figures(sec, rows) {
    const p = sec.product, total = sum(rows), share = v => total ? 100 * v / total : 0;
    const byClass = grouped(rows, classOf(sec));
    const byYear = grouped(rows, r => r._y), peak = [...byYear].sort((a, b) => b[1] - a[1])[0];
    const ranked = [...byClass].sort((a, b) => b[1] - a[1]).map(([id, v]) => ({...classInfo(sec, id), area: v, share: share(v)}));
    const out = {total, byClass, share, ranked, top: ranked[0], peak: peak && {year: peak[0], area: peak[1]}};
    if (p.key === 'monthly') {
        const season = bestSeason(byClass);
        out.season = {months: season.ms.map(m => classInfo(sec, m).label), share: share(season.v)};
        let acc = 0; out.months90 = 0;
        for (const [, v] of [...byClass].sort((a, b) => b[1] - a[1])) { if (acc >= .9 * total) break; acc += v; out.months90++; }
    }
    // «Fuego reciente»: última quema en los dos últimos años. Same figure in the highlight, the card, the text and «En cifras».
    if (p.key === 'last') { out.recent = share(rows.filter(r => r._c >= LAST - 1).reduce((a, r) => a + r._a, 0)); out.old = share(rows.filter(r => r._c <= LAST - 5).reduce((a, r) => a + r._a, 0)); }
    if (sec.highFrom) {
        out.high = share(rows.filter(r => r._c >= sec.highFrom).reduce((a, r) => a + r._a, 0));
        out.veryHigh = share(rows.filter(r => r._c >= 5).reduce((a, r) => a + r._a, 0));
        out.small = share(rows.filter(r => r._c <= 2).reduce((a, r) => a + r._a, 0));
    }
    return out;
}

/** One-sentence answer to the section's question (HTML). It complements the highlight figure beside it. */
function answerSentence(sec, f, selected) {
    const p = sec.product, W = wherePhrase(), P = periodPhrase(p.snapshot), b = s => `<strong>${esc(s)}</strong>`;
    if (!f.total) return 'No hay registros para esta selección. Prueba con otro período o territorio.';
    const sel = selected !== null ? classInfo(sec, selected) : null;
    const selArea = sel ? f.byClass.get(selected) || 0 : 0;
    const rank = sel ? f.ranked.findIndex(x => x.id === selected) + 1 : 0;
    const place = !sel || !rank ? '' : rank === 1 ? '; es la clase con más superficie' : `; ocupa el puesto ${rank} de ${f.ranked.length}`;
    const second = f.ranked[1];
    switch (p.key) {
        case 'coverage': return sel
            ? `${W}, la cobertura ${b(sel.label)} suma ${b(ha(selArea))} de superficie quemada ${P}${place}.`
            : `${W}, la cobertura con más superficie quemada ${P} es ${b(f.top.label)}${second ? `, seguida de ${b(second.label)} (${pct(second.share)})` : ''}.`;
        case 'monthly': return sel
            ? `${W}, en ${b(lower(sel.label))} se quemaron ${b(ha(selArea))} ${P}${rank ? `; es el mes número ${rank} en superficie` : ''}.`
            : `${W}, la temporada de fuego ${P} se concentra entre ${b(`${lower(f.season.months[0])} y ${lower(f.season.months[2])}`)}; el mes con más superficie es ${b(lower(f.top.label))}, con el ${pct(f.top.share)}.`;
        case 'severity': return sel
            ? `${W}, ${b(ha(selArea))} de superficie quemada ${P} tuvo severidad ${b(lower(sel.label))}${place}.`
            : `${W}, la severidad con más superficie ${P} es ${b(lower(f.top.label))} (${pct(f.top.share)}); el ${b(pct(f.veryHigh))} alcanzó severidad ${b('muy alta o extrema')}.`;
        case 'scar': return sel
            ? `${W}, ${b(ha(selArea))} de superficie quemada ${P} corresponde a cicatrices de ${b(lower(sel.label))}${place}.`
            : `${W}, el intervalo con más superficie ${P} es ${b(lower(f.top.label))} (${pct(f.top.share)}); las cicatrices de menos de 250 ha suman el ${b(pct(f.small))}.`;
        case 'last': return sel
            ? `${W}, ${b(ha(selArea))} se quemaron por última vez en ${b(sel.label)}.`
            : `${W}, el ${b(pct(f.old))} de las áreas afectadas por el fuego lleva ${b('cinco años o más')} sin quemarse: su última quema fue en ${LAST - 5} o antes.`;
        default: return `${W}, se registraron ${b(ha(f.total))} ${P}.`;
    }
}

/** The section's key figure: the direct answer to its question. share (0–100) draws a meter. */
function heroHighlight(sec, f, selected) {
    const p = sec.product, snap = p.snapshot, icon = sec.icon;
    if (!f.total) return null;
    const of = snap ? `de ${ha(f.total)} con alguna quema entre ${FIRST} y ${LAST}` : `de ${ha(f.total)} quemadas ${periodPhrase(false)}`;
    if (selected !== null) {
        const sel = classInfo(sec, selected), area = f.byClass.get(selected) || 0, share = f.share(area);
        return {icon, label: p.key === 'last' ? `Última quema en ${sel.label}` : sel.label, fig: pct(share), share, note: `${ha(area)} ${of}`};
    }
    switch (p.key) {
        case 'coverage': return {icon, label: f.top.label, fig: pct(f.top.share), share: f.top.share, note: of};
        case 'monthly': return {icon, label: 'Temporada principal', fig: `${f.season.months[0].slice(0, 3)}–${f.season.months[2].slice(0, 3)}`, share: f.season.share,
            note: `${pct(f.season.share)} de la superficie quemada, de ${lower(f.season.months[0])} a ${lower(f.season.months[2])}`};
        case 'severity': return {icon, label: 'Severidad alta o superior', fig: pct(f.high), share: f.high, note: of};
        case 'scar': return {icon, label: 'Cicatrices de 5.000 ha o más', fig: pct(f.high), share: f.high, note: of};
        case 'last': return {icon, label: `Fuego reciente: última quema en ${LAST - 1} o ${LAST}`, fig: pct(f.recent), share: f.recent, note: of};
        default: return {icon, label: 'Superficie quemada', fig: ha(f.total), note: periodPhrase(snap)};
    }
}

/* Line icons (20×20, stroke) for the highlight cards. */
const ICONS = {
    peak: '<path d="M3 15.5 7.2 10l3 2.8L16.5 5"/><path d="M12.5 5h4v4"/>',
    leaf: '<path d="M4.5 15.5C4.5 8.6 8.6 4.4 16 4c-.4 7.4-4.6 11.5-11.5 11.5Z"/><path d="M4.5 15.5 10.5 9.5"/>',
    calendar: '<rect x="3" y="4.5" width="14" height="12" rx="2.2"/><path d="M3 8.5h14M7 2.8v3.4M13 2.8v3.4"/><path d="M6.5 12h2M11.5 12h2"/>',
    gauge: '<path d="M3.2 14.5a6.8 6.8 0 1 1 13.6 0"/><path d="M10 14.5 13.2 9.8"/><circle cx="10" cy="14.5" r=".9"/>',
    shape: '<path d="M4 7 9 3.6l6.6 2.7-.8 7.6-5.9 2.9L3.3 13Z"/><path d="M8.6 8.4 11 10.6" stroke-dasharray="1.5 2"/>',
    history: '<path d="M3.6 10a6.4 6.4 0 1 0 1.9-4.6"/><path d="M3.3 3.6v3.2h3.2"/><path d="M10 6.6V10l2.4 1.6"/>',
    files: '<path d="M5 2.8h6.2L15 6.6v10.6H5Z"/><path d="M11 2.8v4h4"/><path d="M10 9.2v5M7.8 12.2 10 14.4l2.2-2.2"/>',
    flame: '<path d="M10.3 2.6c.4 2.7 2.5 4 3.8 6 1 1.6 1.6 3 1.6 4.5A5.7 5.7 0 0 1 10 18.8a5.7 5.7 0 0 1-5.7-5.7c0-2.2 1-3.8 2.3-5.2.1 1.3.6 2.3 1.6 2.9-.3-3 .8-5.7 2.1-8.2Z"/>',
};
const icon = name => `<svg viewBox="0 0 20 20" aria-hidden="true">${ICONS[name] || ICONS.flame}</svg>`;

/** Highlight card: icon, label, big figure, optional meter (share 0–100) and a note. */
function kpiHtml(k) {
    if (!k) return '';
    const meter = k.share !== undefined
        ? `<div class="kpi-meter" role="img" aria-label="${esc(pct(k.share))}"><span style="width:${Math.max(.8, Math.min(100, k.share))}%"></span></div>` : '';
    return `<div class="kpi"><div class="kpi-head"><span class="kpi-ico">${icon(k.icon)}</span><span class="kpi-label">${esc(k.label)}</span></div>` +
        `<div class="kpi-fig">${esc(k.fig)}</div>${meter}${k.note ? `<p class="kpi-note">${esc(k.note)}</p>` : ''}</div>`;
}

/* ---------- Vistas ---------- */
let built = '';
let requestId = 0;
let lastRender = null;

function buildTabs() {
    const tabIcon = v => v.slug === 'resumen' ? 'peak' : v.slug === 'descargas' ? 'files' : v.icon;
    $('tabs').innerHTML = VIEWS.map(v => `<a href="${hashFor(v.slug)}" data-view="${v.slug}"${v.slug === 'descargas' ? ' class="tab-end"' : ''}>${icon(tabIcon(v))}<span>${esc(v.tab)}</span></a>`).join('');
}
function updateTabs() {
    for (const a of $('tabs').children) {
        a.href = hashFor(a.dataset.view);
        if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
}
/** Below 1200 px the sidebar (sections + filters) slides in from the hamburger button. */
function setMenu(open) {
    const head = document.querySelector('.masthead'), btn = $('menu-toggle');
    head.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}

/** One-line summary of the active filters, shown above the content when the sidebar is collapsed. */
function updateFilterSummary(sec) {
    const picked = id => $(id)?.selectedOptions[0]?.text;
    const parts = [picked('region'), state.unit ? unitLabel(state.unit) : 'Todos los territorios'];
    if (sec && !sec.product.snapshot) parts.push(state.from === state.to ? String(state.from) : `${state.from}–${state.to}`);
    if (sec && state.cls && $('class-filter')?.value === state.cls) parts.push(picked('class-filter'));
    $('filter-summary-text').replaceChildren(...parts.filter(Boolean).flatMap((t, i) => {
        const span = document.createElement('span'); span.className = 'fs-part'; span.textContent = t;
        return i ? [' · ', span] : [span];
    }));
    $('filter-summary').setAttribute('aria-label', `Filtros: ${parts.filter(Boolean).join(', ')}. Editar filtros`);
}

async function route() {
    const id = ++requestId;
    updateTabs();
    hideTip();
    options($('region'), REGIONS.map(r => [r.key, r.label]), state.region);
    $('about').hidden = !['resumen', 'descargas'].includes(state.view);
    $('toolbar').hidden = state.view === 'descargas';
    $('filter-summary').hidden = state.view === 'descargas';
    if (state.view === 'descargas') { if (built !== 'descargas') buildDownloads(); $('status').textContent = ''; lastRender = null; return; }
    const sec = sectionBySlug(state.view);
    closeDl();
    // A resize while the new view loads must not redraw the previous one into the new markup.
    if (built !== state.view) { lastRender = null; dlSets.clear(); sec ? buildSection(sec) : buildSummary(); built = state.view; }
    $('reset').hidden = !sec || ['from', 'to', 'cls', 'group', 'scale'].every(k => state[k] === DEFAULTS[k]);
    updateFilterSummary(sec);
    $('status').textContent = '';
    $('view').classList.add('loading');
    let datasets;
    try {
        datasets = await Promise.all((sec ? [sec.product] : PRODUCTS).map(p => loadData(p, state.region)));
    } catch (error) {
        if (id !== requestId) return;
        console.error(error);
        $('view').classList.remove('loading');
        $('status').replaceChildren(document.createTextNode('No se pudieron cargar los datos. Si abriste el HTML directamente, utiliza el servidor local indicado en README.'));
        const retry = document.createElement('button'); retry.className = 'btn'; retry.textContent = 'Reintentar'; retry.onclick = route;
        $('status').append(retry);
        return;
    }
    if (id !== requestId) return;
    $('view').classList.remove('loading');
    refreshUnitLabels();
    const units = [...unitLabels].sort((a, b) => a[1].localeCompare(b[1], 'es'));
    if (state.unit && !unitLabels.has(state.unit)) units.unshift([state.unit, unitLabel(state.unit)]);
    options($('unit'), [['', 'Todos los territorios'], ...units], state.unit);
    lastRender = sec ? () => renderSection(sec, datasets[0]) : () => renderSummary(datasets);
    lastRender();
    updateFilterSummary(sec);
}

/* ----- Resumen ----- */
function buildSummary() {
    $('section-filters').innerHTML = '';
    $('view').innerHTML = `
<section class="hero">
  <div><div class="eyebrow">Colección 1 · ${FIRST}–${LAST}</div><h1>El fuego en Venezuela</h1><p class="answer" id="pano-answer"></p></div>
  <div class="hero-kpi" id="pano-stats"></div>
</section>
<section class="panel">
  <div class="main-grid">
    <div><div class="panel-head"><div><h2>Superficie quemada por año</h2><p>Cobertura quemada · hectáreas · selecciona un año para explorarlo</p></div><div class="panel-actions"><span class="ref-key" id="pano-ref"></span>${dlButton('chart', 'Descargar', 'Descargar el gráfico (datos o imagen)')}</div></div><div id="pano-chart" class="chart" style="margin-top:24px"></div></div>
    <aside class="side"><div class="side-head"><h3 id="pano-rank-title"></h3>${dlButton('rank', 'CSV', 'Descargar el ranking de territorios (CSV)')}</div><div id="pano-ranking" class="ranking compact one-col"></div></aside>
  </div>
</section>
<div class="section-label"><h2>Cinco preguntas</h2><span>Cada producto se calcula de forma independiente: sus cifras no se suman entre sí.</span></div>
<div id="cards" class="cards"></div>
${ANALYSIS_PANEL('pano-analysis-desc', 'pano-analysis')}`;
}

function segBar(parts) {
    const total = parts.reduce((a, x) => a + x.v, 0);
    return `<div class="seg">${parts.filter(x => x.v > 0).map(x => `<span style="flex:${x.v / total};background:${x.color}" title="${esc(`${x.label}: ${pct(100 * x.v / total)}`)}"></span>`).join('')}</div>`;
}
function miniBars(parts) {
    const max = Math.max(...parts.map(x => x.v));
    return `<div class="mini">${parts.map(x => `<span style="height:${max ? Math.max(3, 100 * x.v / max) : 3}%;background:${x.color}" title="${esc(`${x.label}: ${ha(x.v)}`)}"></span>`).join('')}</div>`;
}

function cardContent(sec, rows) {
    const p = sec.product, f = figures(sec, rows);
    if (!f.total) return {fig: '—', detail: 'Sin registros para este territorio.', viz: ''};
    const parts = legend => legend.map(x => ({label: x.label, color: x.color, v: f.byClass.get(x.id) || 0}));
    switch (p.key) {
        case 'coverage': {
            const groups = parts(p.legend.filter(x => x.parent === null)).sort((a, b) => b.v - a.v);
            return {fig: pct(f.top.share), detail: `${f.top.label}: la cobertura con más superficie quemada`, viz: segBar(groups), vizLabel: 'Composición por grupo de cobertura'};
        }
        case 'monthly': return {fig: `${f.season.months[0].slice(0, 3)}–${f.season.months[2].slice(0, 3)}`, detail: `${pct(f.season.share)} de la superficie quemada, de ${lower(f.season.months[0])} a ${lower(f.season.months[2])}`,
            viz: miniBars(parts(p.legend).map(x => ({...x, color: DATA}))), vizLabel: 'Superficie por mes, de enero a diciembre'};
        case 'severity': return {fig: pct(f.high), detail: 'de la superficie quemada alcanzó severidad alta o superior', viz: segBar(parts(p.legend)), vizLabel: 'De muy baja a extrema'};
        case 'scar': return {fig: pct(f.high), detail: 'de la superficie quemada está en cicatrices de 5.000 ha o más', viz: segBar(parts(p.legend)), vizLabel: 'De menos de 10 ha a más de 100.000 ha'};
        case 'last': return {fig: pct(f.recent), detail: `de las áreas afectadas por el fuego desde ${FIRST} tuvo su última quema en ${LAST - 1} o ${LAST}`, viz: miniBars(parts(p.legend)), vizLabel: `Por año de última quema, ${FIRST}–${LAST}`};
        default: return {fig: ha(f.total), detail: 'Superficie acumulada', viz: ''};
    }
}

function renderSummary(datasets) {
    const region = regionInfo(state.region);
    const covIndex = SECTIONS.findIndex(s => s.product.key === 'coverage' || !s.product.snapshot);
    const cov = datasets[covIndex], covSec = SECTIONS[covIndex];
    const covRows = cov ? cov.rows.filter(r => !state.unit || r._u === state.unit) : [];
    const byYear = grouped(covRows, r => r._y), total = sum(covRows);
    const peak = [...byYear].sort((a, b) => b[1] - a[1])[0];

    const mean = total / YEARS.length;
    $('pano-answer').innerHTML = total
        ? `${wherePhrase()} se quemaron <strong>${ha(total)}</strong> entre ${FIRST} y ${LAST}, sumando la superficie de cada año: en promedio, <strong>${ha(mean)}</strong> por año. Explora cada pregunta más abajo; el territorio que elijas se mantiene en todas las secciones.`
        : 'No hay registros de cobertura quemada para este territorio.';
    const vsMean = peak && mean ? 100 * (peak[1] / mean - 1) : 0;
    $('pano-stats').innerHTML = peak ? kpiHtml({icon: 'peak', label: 'Año con más superficie quemada', fig: String(peak[0]),
        note: `${ha(peak[1])}${vsMean >= .05 ? `, ${pct(vsMean)} por encima del promedio anual` : ''}`}) : '';

    $('pano-ref').textContent = total ? `Promedio anual: ${ha(mean)}` : '';
    if (cov) {
        $('pano-rank-title').textContent = `${region.label} con más superficie`;
        renderRanking($('pano-ranking'), cov.rows, key => update({unit: state.unit === key ? '' : key}));
        const args = {
            label: 'Superficie quemada por año', height: fitHeight($('pano-chart'), 300),
            reference: {value: mean},
            items: YEARS.map(y => ({key: y, label: y, value: byYear.get(y) || 0, color: DATA, active: true, tooltip: `${y}\n${byYear.has(y) ? ha(byYear.get(y)) : 'Sin registros'}`})),
        };
        columnChart($('pano-chart'), args);
        const spec = $('pano-chart').querySelector('svg') && {draw: el => columnChart(el, args), name: 'superficie-anual', title: 'Superficie quemada por año',
            subtitle: `${placeName()} · ${FIRST}–${LAST} · hectáreas de cobertura quemada`,
            legend: total ? [{type: 'dash', label: `Promedio anual: ${ha(mean)}`}] : []};
        setDl('chart', [
            csvItem(`Superficie por año, ${FIRST}–${LAST}`, 'superficie-anual', ['territory', 'year', 'area_ha'],
                total ? YEARS.map(y => ({territory: territoryName(), year: y, area_ha: byYear.get(y) || 0})) : []),
            pngItem(spec),
        ]);
        bindInteractive($('pano-chart'), '.chart-bar', b => go(covSec.slug, {from: Number(b.dataset.key), to: Number(b.dataset.key)}));
        const ranks = [...grouped(cov.rows, r => r._u)].sort((a, b) => b[1] - a[1]), all = sum(cov.rows);
        setDl('rank', [{icon: 'table', title: 'Ranking', meta: 'CSV', disabled: !ranks.length,
            run: () => downloadCsv(`${['fuego', 'ranking', state.region].join('_')}.csv`, ['rank', 'territory_id', 'territory', 'area_ha', 'share_pct'],
                ranks.map(([k, v], i) => ({rank: i + 1, territory_id: k.split('|')[0], territory: unitLabel(k), area_ha: v, share_pct: 100 * v / all})))}]);
    } else {
        $('pano-chart').innerHTML = $('pano-ranking').innerHTML = `<p class="empty">No disponible para ${esc(region.label.toLowerCase())}.</p>`;
        setDl('chart', []); setDl('rank', []);
    }
    $('pano-analysis-desc').textContent = `${territoryName()} · ${FIRST}–${LAST}`;
    $('pano-analysis').innerHTML = analysisHtml(summaryAnalysis(datasets));

    $('cards').innerHTML = SECTIONS.map((sec, i) => {
        const ds = datasets[i], head = `<span class="card-n">${String(i + 1).padStart(2, '0')} · ${esc(sec.tab)}</span><h3>${esc(sec.question)}</h3>`;
        if (!ds) return `<div class="card disabled">${head}<p class="card-detail">No disponible para ${esc(region.label.toLowerCase())}.</p></div>`;
        const c = cardContent(sec, ds.rows.filter(r => !state.unit || r._u === state.unit));
        return `<a class="card" href="${hashFor(sec.slug)}">${head}<span class="card-fig">${esc(c.fig)}</span><p class="card-detail">${esc(c.detail)}</p>` +
            `<div class="card-viz">${c.viz}${c.vizLabel ? `<span class="viz-label">${esc(c.vizLabel)}</span>` : ''}<div class="card-link">Explorar →</div></div></a>`;
    }).join('');
}

/* ----- Secciones por producto ----- */
function buildSection(sec) {
    const p = sec.product, yearOpts = YEARS.map(y => `<option value="${y}">${y}</option>`).join('');
    $('section-filters').innerHTML =
        (p.snapshot ? '' : `<label class="field field-year">Desde<select id="from">${yearOpts}</select></label><label class="field field-year">Hasta<select id="to">${yearOpts}</select></label>`) +
        (sec.grouping ? '<label class="field field-group">Nivel<select id="group"><option value="parent">Grupos de cobertura</option><option value="detail">Clases detalladas</option></select></label>' : '') +
        `<label class="field field-class">${esc(sec.classLabel)}<select id="class-filter"></select></label>`;
    const side = sec.chart !== 'snapshot';
    $('view').innerHTML = `
<section class="hero">
  <div><div class="eyebrow">${esc(p.name)} · ${esc(p.version)}</div><h1>${esc(sec.question)}</h1><p class="answer" id="answer"></p></div>
  <div class="hero-kpi" id="stats"></div>
</section>
<section class="panel">
  <div class="panel-head"><div><h2 id="chart-title"></h2><p id="chart-desc"></p></div><div class="panel-actions"><button id="clear-year" class="chip" hidden></button>${sec.chart === 'stacked' ? '<div class="segmented" role="group" aria-label="Escala del gráfico"><button data-scale="ha">Hectáreas</button><button data-scale="pct">Proporción</button></div>' : ''}${dlButton('chart', 'Descargar', 'Descargar el gráfico (datos o imagen)')}</div></div>
  <div class="main-grid${side ? '' : ' single'}">
    <div><div id="chart" class="chart"></div><div id="chart-foot"></div></div>
    ${side ? `<aside class="side"><div class="side-head"><h3>${esc(sec.listTitle)}</h3>${dlButton('list', 'CSV', `Descargar ${sec.listTitle.toLowerCase()} (CSV)`)}</div><div id="class-list" class="cls-list${sec.plainList ? ' compact' : ''}"></div></aside>` : ''}
  </div>
</section>
${ANALYSIS_PANEL('analysis-desc', 'analysis')}`;

    if (!p.snapshot) {
        $('from').onchange = () => { const v = Number($('from').value); update({from: v, to: Math.max(v, state.to)}); };
        $('to').onchange = () => { const v = Number($('to').value); update({to: v, from: Math.min(v, state.from)}); };
        $('clear-year').onclick = () => update({from: FIRST, to: LAST});
    }
    if (sec.grouping) $('group').onchange = () => update({group: $('group').value, cls: ''});
    $('class-filter').onchange = () => update({cls: $('class-filter').value});
    $('view').querySelectorAll('[data-scale]').forEach(b => { b.onclick = () => update({scale: b.dataset.scale === sec.scale ? '' : b.dataset.scale}); });
}

function renderSection(sec, ds) {
    const p = sec.product, region = regionInfo(state.region);
    if (!ds) {
        $('answer').textContent = `${p.name} no está disponible para ${region.label.toLowerCase()}. Elige otra división territorial.`;
        ['stats', 'chart', 'chart-foot', 'class-list', 'analysis'].forEach(id => { if ($(id)) $(id).innerHTML = ''; });
        setDl('chart', []); setDl('list', []);
        return;
    }
    const cls = classOf(sec), snap = p.snapshot, selected = state.cls ? Number(state.cls) : null;
    const scale = state.scale || sec.scale;
    const inPeriod = r => snap || (r._y >= state.from && r._y <= state.to);
    const unitRows = ds.rows.filter(r => !state.unit || r._u === state.unit);
    const periodRows = unitRows.filter(inPeriod);
    const selection = selected === null ? periodRows : periodRows.filter(r => cls(r) === selected);
    const period = periodShort(snap), classes = legendClasses(sec);
    const selInfo = selected !== null ? classInfo(sec, selected) : null;

    // Toolbar controls
    if (!snap) { $('from').value = state.from; $('to').value = state.to; }
    if (sec.grouping) $('group').value = state.group;
    options($('class-filter'), [['', sec.chart === 'heatmap' ? 'Todos los meses' : snap ? 'Todos los años' : 'Todas'],
        ...classes.map(x => [x.id, x.label])], state.cls);
    $('view').querySelectorAll('[data-scale]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scale === scale)));

    // Hero: answer + figures
    const f = figures(sec, periodRows);
    $('answer').innerHTML = answerSentence(sec, f, selected);
    $('stats').innerHTML = kpiHtml(heroHighlight(sec, f, selected));

    // Main chart + class list. Long lists (e.g. detailed coverage classes) go below the chart in
    // columns, so the panel does not grow a tall empty column; set before drawing so the chart takes the full width.
    $('class-list')?.closest('.main-grid').classList.toggle('wide-list', f.byClass.size > 12);
    const summary = [...f.byClass].map(([id, area]) => ({...classInfo(sec, id), area, share: f.share(area)}));
    summary.sort(sec.sortByArea ? (a, b) => b.area - a.area : (a, b) => a.id - b.id);
    if ($('class-list')) classList($('class-list'), summary, {selected, plain: sec.plainList, onPick: k => update({cls: String(selected) === k ? '' : k})});
    renderMainChart(sec, {unitRows, periodRows, cls, selected, scale, classes});
    const yearSelected = !snap && !(state.from === FIRST && state.to === LAST);
    $('clear-year').hidden = !yearSelected;
    if (yearSelected) $('clear-year').textContent = `${period}  ✕`;
    if (yearSelected) $('clear-year').setAttribute('aria-label', `Quitar el filtro de período ${period}`);

    // Class list download: the table as shown (period, territory and level).
    setDl('list', [{icon: 'table', title: sec.listTitle, meta: 'CSV', disabled: !summary.length,
        run: () => downloadCsv(`${fileBase(sec.slug + '-clases')}.csv`, ['territory', 'period', 'class', 'class_label', 'area_ha', 'share_pct'],
            summary.map(x => ({territory: territoryName(), period, class: x.id, class_label: x.label, area_ha: x.area, share_pct: x.share})))}]);

    // Written analysis (territory and period; independent of the class filter).
    $('analysis-desc').textContent = `${territoryName()} · ${snap ? `corte ${LAST}` : periodShort(false)}`;
    $('analysis').innerHTML = analysisHtml(analysisFor(sec, {periodRows, unitRows, regionRows: ds.rows.filter(inPeriod)}));
}

function renderMainChart(sec, {unitRows, periodRows, cls, selected, scale, classes}) {
    const p = sec.product, chart = $('chart'), foot = $('chart-foot');
    const pickYear = y => update(state.from === y && state.to === y ? {from: FIRST, to: LAST} : {from: y, to: y});
    const pickClass = k => update({cls: String(selected) === String(k) ? '' : String(k)});
    foot.innerHTML = '';

    if (sec.chart === 'heatmap') {
        $('chart-title').textContent = 'Calendario de quemas';
        $('chart-desc').textContent = 'Hectáreas por mes y año · selecciona un mes para filtrarlo';
        const values = grouped(unitRows, r => `${r._y}-${r._c}`), max = Math.max(1, ...values.values());
        const args = {months: p.legend, values, max, selected, isActiveYear: y => y >= state.from && y <= state.to, label: 'Superficie quemada por mes y año'};
        heatmapChart(chart, args);
        setDl('chart', [
            csvItem(`Hectáreas por mes y año, ${FIRST}–${LAST}`, `${sec.slug}-calendario`, ['territory', 'year', 'month', 'month_label', 'area_ha'],
                YEARS.flatMap(y => p.legend.filter(m => values.has(`${y}-${m.id}`)).map(m => ({territory: territoryName(), year: y, month: m.id, month_label: m.label, area_ha: values.get(`${y}-${m.id}`)})))),
            pngItem(chart.querySelector('svg') && {draw: el => heatmapChart(el, args), name: sec.slug, title: `${sec.tab}: calendario de quemas`,
                subtitle: `${placeName()} · ${FIRST}–${LAST} · hectáreas por mes y año`,
                legend: [{type: 'ramp', colors: HEAT, from: '0', to: ha(max)}, {type: 'box', color: NO_DATA, label: 'Sin registros'}]}),
        ]);
        foot.innerHTML = `<div class="heat-legend"><span>0</span><span class="ramp" style="background:linear-gradient(90deg,${HEAT.join(',')})"></span><span>${esc(ha(max))}</span><span class="none"><span class="swatch" style="background:${NO_DATA}"></span>Sin registros</span></div>`;
        bindInteractive(chart, '.chart-bar', el => pickClass(el.dataset.class));
        return;
    }

    if (sec.chart === 'snapshot') {
        $('chart-title').textContent = 'Año de la última quema';
        $('chart-desc').textContent = `Hectáreas según el año en que se quemaron por última vez · corte ${LAST} · selecciona un año para filtrarlo`;
        const by = grouped(periodRows, cls);
        const args = {
            label: 'Superficie por año de última quema', height: 320,
            items: p.legend.map(x => ({key: x.id, label: x.label, value: by.get(x.id) || 0, color: x.color, active: selected === null || selected === x.id,
                tooltip: `Última quema en ${x.label}\n${by.has(x.id) ? ha(by.get(x.id)) : 'Sin registros'}`})),
        };
        columnChart(chart, args);
        const total = sum(periodRows);
        setDl('chart', [
            csvItem(`Hectáreas por año de última quema, corte ${LAST}`, `${sec.slug}-por-ano`, ['territory', 'last_burn_year', 'area_ha', 'share_pct'],
                p.legend.filter(x => by.has(x.id)).map(x => ({territory: territoryName(), last_burn_year: x.label, area_ha: by.get(x.id), share_pct: 100 * by.get(x.id) / total}))),
            pngItem(chart.querySelector('svg') && {draw: el => columnChart(el, args), name: sec.slug, title: `${sec.tab}: año de la última quema`,
                subtitle: `${placeName()} · corte ${LAST} · hectáreas según el año en que se quemaron por última vez`, legend: []}),
        ]);
        bindInteractive(chart, '.chart-bar', el => pickClass(el.dataset.key));
        return;
    }

    // Stacked columns by year; the class list beside the chart is its legend.
    $('chart-title').textContent = 'Evolución anual';
    $('chart-desc').textContent = `${scale === 'pct' ? 'Proporción de cada clase en la superficie del año' : 'Hectáreas por año y clase'} · selecciona un año para filtrarlo`;
    const totalsByClass = grouped(unitRows, cls);
    let ids = classes.map(x => x.id).filter(id => totalsByClass.has(id));
    if (sec.sortByArea) ids.sort((a, b) => totalsByClass.get(b) - totalsByClass.get(a));
    if (selected !== null) ids = [selected];
    const values = new Map(), totals = grouped(unitRows, r => r._y);
    for (const r of unitRows) {
        const id = cls(r);
        if (!ids.includes(id)) continue;
        if (!values.has(r._y)) values.set(r._y, new Map());
        const m = values.get(r._y); m.set(id, (m.get(id) || 0) + r._a);
    }
    const args = {series: ids.map(id => classInfo(sec, id)), values, totals, scale, isActive: y => y >= state.from && y <= state.to, label: 'Evolución anual por clase', height: fitHeight(chart, 320)};
    stackedChart(chart, args);
    setDl('chart', [
        csvItem(`Hectáreas y proporción por año y clase, ${FIRST}–${LAST}`, `${sec.slug}-anual`, ['territory', 'year', 'class', 'class_label', 'area_ha', 'share_of_year_pct'],
            YEARS.flatMap(y => args.series.filter(x => values.get(y)?.get(x.id)).map(x => ({territory: territoryName(), year: y, class: x.id, class_label: x.label,
                area_ha: values.get(y).get(x.id), share_of_year_pct: 100 * values.get(y).get(x.id) / totals.get(y)})))),
        pngItem(chart.querySelector('svg') && {draw: el => stackedChart(el, args), name: sec.slug, title: `${sec.tab}: evolución anual`,
            subtitle: `${placeName()} · ${FIRST}–${LAST}${state.from !== FIRST || state.to !== LAST ? ` (resaltado ${periodShort(false)})` : ''} · ${scale === 'pct' ? 'proporción de la superficie quemada de cada año' : 'hectáreas'}`,
            legend: args.series.map(x => ({type: 'box', color: x.color, label: x.label}))}),
    ]);
    bindInteractive(chart, '.chart-bar', el => pickYear(Number(el.dataset.year)));
}

/* ----- Descargas ----- */
function buildDownloads() {
    built = 'descargas';
    $('section-filters').innerHTML = '';
    const files = PRODUCTS.reduce((a, p) => a + Object.keys(p.files).length, 0);
    $('view').innerHTML = `
<section class="hero">
  <div><div class="eyebrow">Datos abiertos</div><h1>Descarga de datos</h1>
  <p class="answer">Estadísticas completas, sin filtros, por producto y división territorial. Se conservan los códigos, las etiquetas y las superficies de los archivos originales.</p></div>
  <div class="hero-kpi">${kpiHtml({icon: 'files', label: 'Archivos disponibles', fig: `${files} CSV`, note: `${PRODUCTS.length} productos × ${REGIONS.length} divisiones territoriales`})}</div>
</section>
<section class="panel"><div class="table-wrap"><table>
  <thead><tr><th>Producto</th>${REGIONS.map(r => `<th>${esc(r.label)}</th>`).join('')}<th>Leyenda</th></tr></thead>
  <tbody>${PRODUCTS.map(p => `<tr><td><b>${esc(p.name)}</b><span class="meta">Versión ${esc(p.version)}</span></td>${REGIONS.map(r => {
        const f = p.files[r.key];
        return f ? `<td><a class="dl-link" href="data/${esc(f.csv)}" download>↓ CSV</a><span class="meta">${whole.format(f.rows)} filas · ${Math.ceil(f.size / 1024)} KB</span></td>` : '<td><span class="meta">No disponible</span></td>';
    }).join('')}<td><a class="dl-link" href="data/legend-${esc(p.key)}.csv" download>↓ CSV</a></td></tr>`).join('')}</tbody>
</table></div></section>
<section class="panel">
  <div class="panel-head"><div><h2>Leyendas de clasificación</h2><p>Códigos, categorías y colores de cada producto</p></div><label class="field legend-select">Producto<select id="legend-product"></select></label></div>
  <p id="legend-note" class="panel-note"></p>
  <div id="legend-list" class="legend-grid"></div>
</section>`;
    options($('legend-product'), PRODUCTS.map(p => [p.key, p.name]), PRODUCTS[0].key);
    const renderLegend = () => {
        const p = PRODUCTS.find(x => x.key === $('legend-product').value);
        $('legend-note').textContent = p.legendSource + (p.key === 'coverage' ? ' · Incluye grupos superiores y clases detalladas.' : '');
        $('legend-list').innerHTML = p.legend.map(x => `<div class="legend-entry"><span class="swatch" style="background:${x.official}"></span><div><b>${esc(x.label)}</b><small>Código ${x.id}${x.parent !== null ? ' · Grupo ' + x.parent : p.key === 'coverage' ? ' · Grupo superior' : ''}</small></div></div>`).join('');
    };
    $('legend-product').onchange = renderLegend;
    renderLegend();
}

/* ---------- Análisis escrito ----------
   Two or three paragraphs per tab, computed from the current filters (territory and period), so the
   text always matches what the charts show. Each generator returns {paras: [html], note: text}.
   Writing rules: one idea per sentence, rounded figures in prose (exact ones stay in charts, tooltips
   and CSV), shares also told in words («casi 6 de cada 10 hectáreas»), and every concept explained
   the first time it appears. */
const REGION_FEM = new Set(['cuencas']);
const strong = s => `<strong>${esc(s)}</strong>`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const listJoin = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
const span = ys => ys.length > 1 ? `${ys[0]}–${ys[ys.length - 1]}` : String(ys[0]);
const shareOf = (rows, pred) => { const t = sum(rows); return t ? 100 * rows.reduce((a, r) => a + (pred(r) ? r._a : 0), 0) / t : 0; };
const periodYears = () => YEARS.filter(y => y >= state.from && y <= state.to);
const NUM_WORDS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const numWord = n => NUM_WORDS[n] || String(n);
/** First and last windows of up to three years, to compare the start and the end of a period. */
function windows(years) {
    const k = Math.min(3, Math.floor(years.length / 2));
    return k ? [years.slice(0, k), years.slice(-k)] : null;
}
/** «los tres primeros años (2015–2017)»; short form «los tres primeros (2015–2017)» for the second mention. */
const winName = (ys, last, short) => ys.length === 1 ? `${last ? 'el último año' : 'el primer año'} (${ys[0]})`
    : `los ${numWord(ys.length)} ${last ? 'últimos' : 'primeros'}${short ? '' : ' años'} (${span(ys)})`;
const inYears = (rows, ys) => rows.filter(r => ys.includes(r._y));
/** The whole being compared against, as a noun phrase: «Venezuela en su conjunto». */
const wholeRef = () => state.region === 'cuencas' ? 'el conjunto de cuencas hidrográficas' : 'Venezuela en su conjunto';
const singularOf = key => { const r = regionInfo(key); return r.singular || r.label.toLowerCase().split(' ').map(w => w.replace(/ones$/, 'ón').replace(/s$/, '')).join(' '); };
const ORDINALS = ['', '', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
const ordinal = (n, fem) => fem ? ORDINALS[n].replace(/o$|er$/, m => m === 'o' ? 'a' : 'era') : ORDINALS[n];

/** Rounded figure for prose: «2,6 millones de hectáreas», «894.000 hectáreas». */
function haR(v) {
    const short = new Intl.NumberFormat('es-VE', {maximumFractionDigits: 1});
    if (v >= 1e6) { const m = short.format(v / 1e6); return `${m} ${m === '1' ? 'millón' : 'millones'} de hectáreas`; }
    const k = v >= 1000 ? 10 ** (Math.floor(Math.log10(v)) - 2) : 1;
    return `${whole.format(Math.round(v / k) * k)} hectáreas`;
}
/** A share told in words, to read next to the exact percentage: «casi 6 de cada 10 hectáreas», «la mitad». */
function approx(p) {
    const near = (x, tol) => Math.abs(p - x) <= tol;
    if (p >= 97) return 'prácticamente toda';
    if (p >= 90) return 'casi toda';
    if (near(50, .5)) return 'la mitad';
    if (p > 50 && p < 56) return 'algo más de la mitad';
    if (p < 50 && p > 44) return 'casi la mitad';
    if (near(100 / 3, 1.5)) return 'cerca de un tercio';
    if (near(200 / 3, 1.5)) return 'cerca de dos tercios';
    if (near(25, 1.5)) return 'cerca de una cuarta parte';
    if (near(75, 1.5)) return 'cerca de tres cuartas partes';
    if (p < 6) return '';
    const n = Math.round(p / 10), d = p - 10 * n;
    return `${Math.abs(d) <= 1 ? '' : d < 0 ? 'casi ' : 'más de '}${n === 1 ? 'una' : n} de cada 10 hectáreas`;
}
/** «, casi la mitad» to append after a percentage (empty when no plain phrase fits). */
const aw = p => { const a = approx(p); return a ? `, ${a}` : ''; };
/** The same, as an aside in mid-sentence: «el 58,8 % de la superficie —casi 6 de cada 10 hectáreas— tuvo…». */
const ap = p => { const a = approx(p); return a ? ` —${a}\u2060—` : ''; };
/** «3,0 veces … (el triple)»: the ratio, plus its everyday name when it is close to one. */
function timesNick(r) {
    const n = Math.round(r), names = {2: 'el doble', 3: 'el triple', 4: 'el cuádruple'};
    return names[n] && Math.abs(r - n) <= .15 ? ` (${r < n - .05 ? 'casi ' : ''}${names[n]})` : '';
}
const cvOf = vals => { const m = vals.reduce((a, v) => a + v, 0) / vals.length; return m ? Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / vals.length) / m : 0; };

/** Territorial paragraph: concentration among territories, or the selected one against the whole.
    `metric` is the product's own yardstick: {fn: rows => share, subj: 'las formaciones boscosas' (optional),
    tail: v => clause with the share, lead: 'Donde más…'}. */
function territoryText(regionRows, metric) {
    const region = regionInfo(state.region), fem = REGION_FEM.has(state.region), plural = region.label.toLowerCase();
    const art = fem ? 'las' : 'los', one1 = singularOf(state.region);
    const all = sum(regionRows);
    const totals = [...grouped(regionRows, r => r._u)].sort((a, b) => b[1] - a[1]);
    if (!all || !totals.length) return '';
    const byUnit = new Map();
    for (const r of regionRows) { if (!byUnit.has(r._u)) byUnit.set(r._u, []); byUnit.get(r._u).push(r); }
    const overall = metric ? metric.fn(regionRows) : 0;
    if (state.unit) {
        const pos = totals.findIndex(([k]) => k === state.unit);
        if (pos < 0) return '';
        const name = esc(unitLabel(state.unit)), share = 100 * totals[pos][1] / all;
        const shareTxt = share < .05 ? `menos del ${pct(.1)}` : `el ${strong(pct(share))}`;
        let t = pos < 10
            ? `${name} es ${fem ? 'la' : 'el'}${pos ? ' ' + ordinal(pos + 1, fem) : ''} ${one1} donde más se quemó entre ${art} ${totals.length} con registros`
            : `Por superficie quemada, ${name} ocupa el puesto ${pos + 1} entre ${art} ${totals.length} ${plural} con registros`;
        t += `: concentra ${shareTxt} de toda la superficie quemada${aw(share)}.`;
        if (metric) {
            const own = metric.fn(byUnit.get(state.unit) || []), d = own - overall;
            t += ` En ${name}, ${metric.subj ? metric.subj + ' ' : ''}${metric.tail(strong(pct(own)))}, ${Math.abs(d) < 2 ? 'casi lo mismo que' : d > 0 ? 'más que' : 'menos que'} en ${wholeRef()} (${pct(overall)}).`;
        }
        return t;
    }
    let t = '';
    if (totals.length > 3) {
        const top = totals.slice(0, 3), share = 100 * top.reduce((a, [, v]) => a + v, 0) / all, names = listJoin(top.map(([k]) => esc(unitLabel(k))));
        t = share >= 50
            ? `La quema se concentra en ${fem ? 'pocas' : 'pocos'} ${plural}: solo tres de ${art} ${totals.length} con registros —${names}⁠— reúnen el ${strong(pct(share))} de la superficie quemada${aw(share)}.`
            : `La quema se reparte entre ${fem ? 'muchas' : 'muchos'} ${plural}: ${art} tres con más superficie —${names}⁠— reúnen solo el ${strong(pct(share))} del total.`;
    }
    if (metric) {
        const big = totals.filter(([, v]) => v / all >= .02).map(([k]) => [k, metric.fn(byUnit.get(k))]).sort((a, b) => b[1] - a[1]);
        if (big.length > 1 && big[0][1] - overall >= 2)
            t += ` ${metric.lead} es ${esc(unitLabel(big[0][0]))}: allí ${metric.tail(pct(big[0][1]))}, frente al ${pct(overall)} en ${wholeRef()}. Para esta comparación solo se consideran ${art} ${plural} con al menos el 2 % de la superficie quemada; así se evita destacar casos con muy poca área.`;
    }
    return t.trim();
}

/** Paragraph on annual magnitude: average, best and worst years, and the start of the period against its end. */
function annualText(rows, years, W, P, allRows) {
    const byYear = grouped(rows, r => r._y), total = sum(rows);
    if (years.length < 2) {
        // A single year: compare it with the average of the whole series.
        const mean = sum(allRows) / YEARS.length, d = mean ? 100 * (total / mean - 1) : 0;
        return `${cap(P)} se quemaron ${lower(W)} ${strong(haR(total))}` + (Math.abs(d) < 3 ? `, una cifra parecida a la de un año promedio del período ${FIRST}–${LAST} (${haR(mean)}).`
            : `: un ${strong(pct(Math.abs(d)))} ${d > 0 ? 'más' : 'menos'} que en un año promedio del período ${FIRST}–${LAST} (${haR(mean)}).`);
    }
    const vals = years.map(y => [y, byYear.get(y) || 0]), mean = total / years.length, cv = cvOf(vals.map(([, v]) => v));
    const max = vals.reduce((a, b) => b[1] > a[1] ? b : a), min = vals.reduce((a, b) => b[1] < a[1] ? b : a);
    let t = `${cap(P)}, ${lower(W)} se quemaron en promedio ${strong(haR(mean))} por año.`;
    t += ` ${cv > .25 ? 'Pero hubo mucha diferencia entre un año y otro: el' : 'El'} año de mayor quema fue ${strong(String(max[0]))}, con ${haR(max[1])}, y el de menor, ${min[0]}, con ${haR(min[1])}`;
    const r = min[1] > 0 ? max[1] / min[1] : 0;
    t += r >= 1.5 ? `. Es decir, en ${max[0]} se quemó ${one.format(r)} veces la superficie de ${min[0]}${timesNick(r)}.` : '.';
    const w = windows(years);
    if (w && years.length >= 6) {
        const avg = ys => ys.reduce((a, y) => a + (byYear.get(y) || 0), 0) / ys.length, a = avg(w[0]), b = avg(w[1]);
        const d = a ? 100 * (b / a - 1) : 0;
        t += Math.abs(d) < 3
            ? ` Si se compara el comienzo con el final del período, la quema se mantuvo en niveles parecidos: el promedio anual de ${winName(w[1], true)} fue similar al de ${winName(w[0], false, true)}.`
            : ` Si se compara el comienzo con el final del período, la quema ${d > 0 ? 'aumentó' : 'disminuyó'}: en ${winName(w[1], true)} se quemó en promedio un ${strong(pct(Math.abs(d)))} ${d > 0 ? 'más' : 'menos'} por año que en ${winName(w[0], false, true)}.`
              + (cv > .25 ? ' Como la serie sube y baja mucho, esta diferencia no indica por sí sola una tendencia sostenida.' : '');
    }
    return t;
}

const ANNUAL_NOTE = 'Al sumar varios años, un lugar que se quemó en más de un año se cuenta una vez por cada año en que se quemó.';
const BASIN_NOTE = () => state.region === 'cuencas' && !state.unit ? ' Las cuencas pueden solaparse o no cubrir todo el país, así que su suma no debe leerse como el total de Venezuela.' : '';

/* «En cifras»: up to four key figures beside the text, taken from the same calculations as the paragraphs.
   Each one is {fig, label, share?}; `share` (0–100) draws a small bar. */
const keyFig = (fig, label, share) => ({fig, label, share});
/** Hectares as a key figure: «2,6 millones» + «de hectáreas …», or «894.000» + «hectáreas …». */
function haKey(v, rest) {
    const r = haR(v), m = r.match(/^(.+?[\s\u00a0](?:millón|millones)) de hectáreas$/);
    return m ? keyFig(m[1], `de hectáreas ${rest}`) : keyFig(r.replace(/[\s\u00a0]hectáreas$/, ''), `hectáreas ${rest}`);
}
/** Average per year (or the single year's total) and the change between the first and last windows. */
function annualKeys(rows, years) {
    const byYear = grouped(rows, r => r._y), total = sum(rows);
    if (years.length < 2) return [haKey(total, `quemadas en ${years[0]}`)];
    const out = [haKey(total / years.length, 'quemadas por año, en promedio')], w = windows(years);
    if (w && years.length >= 6) {
        const avg = ys => ys.reduce((a, y) => a + (byYear.get(y) || 0), 0) / ys.length, a = avg(w[0]), b = avg(w[1]), d = a ? 100 * (b / a - 1) : 0;
        if (Math.abs(d) >= 3) out.push(keyFig(`${d > 0 ? '+' : '−'}${pct(Math.abs(d))}`, `de superficie quemada por año en ${span(w[1])} frente a ${span(w[0])}`));
    }
    return out;
}
/** Concentration among territories, or the selected territory's share of the total. */
function territoryKey(regionRows) {
    const region = regionInfo(state.region), art = REGION_FEM.has(state.region) ? 'las' : 'los', plural = region.label.toLowerCase();
    const all = sum(regionRows), totals = [...grouped(regionRows, r => r._u)].sort((a, b) => b[1] - a[1]);
    if (!all) return null;
    if (state.unit) {
        const own = totals.find(([k]) => k === state.unit);
        if (!own) return null;
        const share = 100 * own[1] / all;
        return keyFig(share < .05 ? `< ${pct(.1)}` : pct(share), `de toda la superficie quemada en ${art} ${totals.length} ${plural}`, share);
    }
    if (totals.length <= 3) return null;
    const top = totals.slice(0, 3), share = 100 * top.reduce((a, [, v]) => a + v, 0) / all;
    return keyFig(pct(share), `de la superficie quemada está en ${listJoin(top.map(([k]) => unitLabel(k)))}`, share);
}

function analysisFor(sec, {periodRows, unitRows, regionRows}) {
    const p = sec.product, W = wherePhrase(), P = periodPhrase(p.snapshot), years = periodYears(), w = windows(years);
    const total = sum(periodRows);
    if (!total) return null;
    const f = figures(sec, periodRows);
    const annualNote = years.length > 1 ? ANNUAL_NOTE : '';
    switch (p.key) {
        case 'coverage': {
            const groups = [...grouped(periodRows, r => r._p)].sort((a, b) => b[1] - a[1]).map(([id, v]) => ({...classInfo(sec, id), id, share: 100 * v / total, area: v}));
            let p2;
            if (groups.length > 1) {
                const [g0, g1] = groups, both = g0.share + g1.share;
                const lead = both >= 90 ? 'Casi toda la superficie quemada corresponde a dos tipos de cobertura'
                    : both >= 50 ? 'La mayor parte de la superficie quemada corresponde a dos tipos de cobertura' : 'Los dos tipos de cobertura con más superficie quemada son';
                p2 = `${lead}${both >= 50 ? ':' : ''} ${strong(g0.label)} (${pct(g0.share)}) y ${strong(g1.label)} (${pct(g1.share)})`
                    + (both >= 50 ? `, que juntos suman el ${pct(both)}.` : `; juntos suman solo el ${pct(both)}, así que la quema se reparte entre varias coberturas.`);
            } else p2 = `Toda la superficie quemada corresponde a ${strong(groups[0].label)}.`;
            if (w && groups.length > 1) {
                const share = (rows, id) => shareOf(rows, r => r._p === id), r0 = inYears(periodRows, w[0]), r1 = inYears(periodRows, w[1]);
                const moved = groups.map(g => ({...g, a: share(r0, g.id), b: share(r1, g.id)})).sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a))[0];
                p2 += Math.abs(moved.b - moved.a) >= 3
                    ? ` Esa mezcla cambió con el tiempo: el peso de ${strong(moved.label)} ${moved.b > moved.a ? 'subió' : 'bajó'} del ${pct(moved.a)} de la superficie quemada en ${winName(w[0])} al ${strong(pct(moved.b))} en ${winName(w[1], true, true)}.`
                    : ` Esa mezcla se mantuvo estable: entre ${winName(w[0])} y ${winName(w[1], true, true)}, el peso de cada tipo de cobertura cambió menos de 3 puntos porcentuales.`;
            }
            const forest = groups.find(g => g.id === 1);
            if (forest) {
                const fy = [...grouped(periodRows.filter(r => r._p === 1), r => r._y)].sort((a, b) => b[1] - a[1])[0];
                p2 += forest.share < 10
                    ? ` Las formaciones boscosas son una parte pequeña de lo quemado, el ${pct(forest.share)}, aunque eso equivale a ${haR(forest.area)}${years.length > 1 ? ' sumando todo el período' : ''}.`
                    : ` Las formaciones boscosas representan el ${pct(forest.share)} de la superficie quemada, unas ${haR(forest.area)}${years.length > 1 ? ' sumando todo el período' : ''}.`;
                if (years.length > 1 && fy) p2 += ` El año en que más se quemaron fue ${fy[0]}.`;
            }
            const metric = {fn: rows => shareOf(rows, r => r._p === 1), subj: 'las formaciones boscosas', tail: v => `representan el ${v} de la superficie quemada`,
                lead: 'Donde más pesan las formaciones boscosas'};
            const keys = [...annualKeys(periodRows, years)];
            if (groups.length > 1) keys.push(keyFig(pct(groups[0].share + groups[1].share), `de la superficie quemada era ${lower(groups[0].label)} o ${lower(groups[1].label)}`, groups[0].share + groups[1].share));
            keys.push(territoryKey(regionRows));
            return {keys, paras: [annualText(periodRows, years, W, P, unitRows), p2, territoryText(regionRows, metric)],
                note: annualNote + (state.group === 'parent' ? ' Cada tipo de cobertura es la suma de sus clases detalladas.' : '') + BASIN_NOTE()};
        }
        case 'monthly': {
            const s = (a, b) => shareOf(periodRows, r => r._c >= a && r._c <= b), early = s(1, 4);
            const how = early >= 70 ? 'tuvo una temporada muy marcada' : early >= 50 ? 'se concentró en la primera parte del año' : 'se repartió a lo largo del año';
            const p1 = `${cap(P)}, la quema ${lower(W)} ${how}: de ${strong('enero a abril')} se quemó el ${strong(pct(early))} de la superficie${aw(early)}.`
                + ` De mayo a octubre se quemó ${early >= 70 ? 'apenas ' : ''}el ${pct(s(5, 10))}, y en noviembre y diciembre, el ${pct(s(11, 12))}.`;
            let p2;
            const keys = [keyFig(pct(early), 'de la superficie se quemó entre enero y abril', early)];
            const peakOf = rows => { const m = [...grouped(rows, r => r._c)].sort((a, b) => b[1] - a[1])[0]; return m && m[0]; };
            const mName = m => lower(classInfo(sec, m).label);
            if (years.length > 1) {
                const peaks = years.map(y => [y, peakOf(periodRows.filter(r => r._y === y))]).filter(([, m]) => m);
                const counts = [...grouped(peaks.map(([y, m]) => ({_y: y, _c: m, _a: 1})), r => r._c)].sort((a, b) => b[1] - a[1]);
                const dom = counts[0][0], n = counts[0][1], exc = peaks.filter(([, m]) => m !== dom);
                if (!exc.length) p2 = `${cap(mName(dom))} fue el mes de mayor quema en todos los años del período.`;
                else if (n >= peaks.length / 2) {
                    p2 = `${strong(cap(mName(dom)))} suele ser el mes de mayor quema: lo fue en ${n} de los ${peaks.length} años.`;
                    const early = exc.every(([, m]) => m < dom), late = exc.every(([, m]) => m > dom);
                    const lead = `${exc.length === 1 ? 'En el otro año' : `En los otros ${numWord(exc.length)} años`}, el pico ${early ? 'se adelantó' : late ? 'se retrasó' : 'se adelantó o se retrasó'}`;
                    if (exc.length <= 4) {
                        const byMonth = new Map();
                        for (const [y, m] of exc) byMonth.set(m, [...(byMonth.get(m) || []), y]);
                        const parts = [...byMonth].sort((a, b) => a[0] - b[0]).map(([m, ys]) => `en ${listJoin(ys.map(String))}, ${mName(m)}`);
                        p2 += ` ${lead}: ${parts.length > 1 ? `${parts.slice(0, -1).join('; ')}; y ${parts[parts.length - 1]}` : parts[0]}.`;
                    } else p2 += ` ${lead}, así que el momento de mayor quema cambia bastante de un año a otro.`;
                } else p2 = `El mes de mayor quema cambia mucho de un año a otro: el que más se repite es ${strong(mName(dom))}, pero solo en ${n} de los ${peaks.length} años.`;
                const cells = [...grouped(periodRows, r => `${r._y}-${r._c}`)].sort((a, b) => b[1] - a[1]);
                const [cy, cm] = cells[0][0].split('-').map(Number);
                p2 += ` El mes con más superficie quemada de todo el período fue ${mName(cm)} de ${cy}: ${strong(haR(cells[0][1]))} en un solo mes.`;
                if (n >= peaks.length / 2) keys.push(keyFig(cap(mName(dom)), `mes de mayor quema en ${n} de los ${peaks.length} años`));
                keys.push(haKey(cells[0][1], `quemadas en ${mName(cm)} de ${cy}, el mes récord del período`));
            } else {
                const m = peakOf(periodRows);
                keys.push(keyFig(cap(mName(m)), `mes de mayor quema en ${years[0]}`, f.share(f.byClass.get(m))));
                p2 = `En ${years[0]}, el mes de mayor quema fue ${strong(mName(m))}, con ${haR(f.byClass.get(m))}, el ${pct(f.share(f.byClass.get(m)))} de lo quemado ese año.`;
            }
            const metric = {fn: rows => shareOf(rows, r => r._c <= 4), tail: v => `entre enero y abril se concentró el ${v} de la superficie quemada`,
                lead: 'Donde más pesa la temporada de enero a abril'};
            keys.push(territoryKey(regionRows));
            return {keys, paras: [p1, p2, territoryText(regionRows, metric)], note: annualNote + BASIN_NOTE()};
        }
        case 'severity': {
            const high = f.high, mod = shareOf(periodRows, r => r._c === 3), low = shareOf(periodRows, r => r._c <= 2);
            const p1 = `La severidad indica con qué intensidad afectó el fuego a la vegetación. ${cap(P)}, el ${strong(pct(high))} de la superficie quemada ${lower(W)}${ap(high)} tuvo severidad alta o superior.`
                + ` Otro ${pct(mod)} fue de severidad moderada, y ${low < 20 ? 'solo ' : ''}el ${pct(low)}, de severidad baja o muy baja.`
                + ` Los casos más intensos —severidad muy alta o extrema— suman el ${pct(f.veryHigh)} de la superficie quemada.`;
            let p2 = '';
            const keys = [keyFig(pct(high), 'de la superficie quemada tuvo severidad alta o superior', high)];
            if (years.length > 1) {
                const hs = rows => shareOf(rows, r => r._c >= 4);
                const byY = years.map(y => [y, hs(periodRows.filter(r => r._y === y))]).filter(([y]) => periodRows.some(r => r._y === y));
                const max = byY.reduce((a, b) => b[1] > a[1] ? b : a), min = byY.reduce((a, b) => b[1] < a[1] ? b : a);
                if (w) {
                    const a = hs(inYears(periodRows, w[0])), b = hs(inYears(periodRows, w[1])), d = b - a;
                    keys.push(keyFig(`${pct(a)} → ${pct(b)}`, `con severidad alta o superior en ${span(w[0])} y en ${span(w[1])}`));
                    p2 = Math.abs(d) < 3
                        ? `Con los años, esa proporción se mantuvo estable: fue del ${pct(a)} en ${winName(w[0])} y del ${pct(b)} en ${winName(w[1], true, true)}.`
                        : `Con los años, las quemas se volvieron ${d > 0 ? 'más' : 'menos'} severas: la parte con severidad alta o superior ${d > 0 ? 'subió' : 'bajó'} del ${pct(a)} en ${winName(w[0])} al ${strong(pct(b))} en ${winName(w[1], true, true)}.`;
                }
                keys.push(keyFig(String(max[0]), `año con quemas más severas: ${pct(max[1])} de severidad alta o superior`));
                p2 += ` El año con quemas más severas fue ${strong(String(max[0]))}, cuando el ${pct(max[1])} de lo quemado tuvo severidad alta o superior; el de quemas menos severas fue ${min[0]} (${pct(min[1])}).`;
            }
            const metric = {fn: rows => shareOf(rows, r => r._c >= 4), tail: v => `el ${v} de la superficie quemada tuvo severidad alta o superior`,
                lead: 'Donde más pesan las quemas de severidad alta'};
            keys.push(territoryKey(regionRows));
            return {keys, paras: [p1, p2.trim(), territoryText(regionRows, metric)].filter(Boolean),
                note: 'Los porcentajes se refieren a la superficie quemada del territorio y el período elegidos, no a la superficie total del territorio. ' + annualNote + BASIN_NOTE()};
        }
        case 'scar': {
            const small = f.small, large = f.high, mid = Math.max(0, 100 - small - large);
            let p1 = `Una cicatriz es el área continua que deja una quema; su tamaño permite distinguir las quemas pequeñas de los grandes incendios.`
                + ` ${cap(P)}, el ${strong(pct(small))} de la superficie quemada ${lower(W)}${ap(small)} estaba en cicatrices pequeñas, de menos de 250 ha.`
                + ` En el otro extremo, el ${strong(pct(large))} formó parte de grandes cicatrices, de 5.000 ha o más, y el ${pct(mid)} restante, de cicatrices de tamaño intermedio.`;
            p1 += small >= 2 * large ? ' Es decir, en superficie pesan más las quemas pequeñas y medianas que los grandes incendios.'
                : large > small ? ' Es decir, en superficie pesan más los grandes incendios que las quemas pequeñas.' : '';
            let p2 = '';
            const keys = [keyFig(pct(small), 'de la superficie quemada estaba en cicatrices de menos de 250 ha', small),
                keyFig(pct(large), 'formó parte de grandes cicatrices, de 5.000 ha o más', large)];
            if (years.length > 2) {
                const ls = rows => shareOf(rows, r => r._c >= 5), totals = grouped(periodRows, r => r._y);
                const byY = years.filter(y => totals.has(y)).map(y => [y, ls(periodRows.filter(r => r._y === y)), totals.get(y)]);
                const max = byY.reduce((a, b) => b[1] > a[1] ? b : a), min = byY.reduce((a, b) => b[1] < a[1] ? b : a);
                keys.push(keyFig(String(max[0]), `año en que más pesaron las grandes cicatrices: ${pct(max[1])}`));
                p2 = `El peso de las grandes cicatrices cambia de un año a otro: fue mínimo en ${min[0]}, con el ${pct(min[1])} de la superficie quemada, y máximo en ${strong(String(max[0]))}, con el ${strong(pct(max[1]))}.`;
                const n = byY.length, mx = byY.reduce((a, b) => a + b[2], 0) / n, my = byY.reduce((a, b) => a + b[1], 0) / n;
                const cov = byY.reduce((a, b) => a + (b[2] - mx) * (b[1] - my), 0);
                const sx = Math.sqrt(byY.reduce((a, b) => a + (b[2] - mx) ** 2, 0)), sy = Math.sqrt(byY.reduce((a, b) => a + (b[1] - my) ** 2, 0));
                const r = sx && sy ? cov / (sx * sy) : 0;
                if (r >= .5) {
                    const top = [...byY].sort((a, b) => b[2] - a[2]).slice(0, 2);
                    p2 += ` Además, suele ser mayor en los años en que más se quema, como ${listJoin(top.map(([y, s]) => `${y} (${pct(s)})`))}: cuando la quema es extensa, una parte mayor ocurre en grandes incendios.`;
                }
            }
            const metric = {fn: rows => shareOf(rows, r => r._c >= 5), tail: v => `el ${v} de la superficie quemada formó parte de cicatrices de 5.000 ha o más`,
                lead: 'Donde más pesan los grandes incendios'};
            keys.push(territoryKey(regionRows));
            return {keys, paras: [p1, p2, territoryText(regionRows, metric)].filter(Boolean),
                note: 'Los porcentajes miden superficie, no cantidad de cicatrices: unas pocas cicatrices grandes pueden sumar más hectáreas que muchas pequeñas. ' + annualNote + BASIN_NOTE()};
        }
        case 'last': {
            const recent = f.recent, first = Math.min(...f.byClass.keys());
            const p1 = `Esta sección muestra, para cada lugar que se quemó al menos una vez entre ${first} y ${LAST}, el último año en que se quemó. ${W}, esa superficie suma ${strong(haR(total))}.`
                + ` De ella, el ${strong(pct(recent))}${ap(recent)} se quemó por última vez en ${LAST - 1} o ${LAST}: son áreas con fuego reciente.`;
            const byY = [...f.byClass].sort((a, b) => a[0] - b[0]);
            let acc = 0, median = byY.length ? byY[byY.length - 1][0] : LAST;
            for (const [y, v] of byY) { acc += v; if (acc >= total / 2) { median = y; break; } }
            const p2 = `Dicho de otro modo, la mitad de esa superficie se quemó por última vez en ${strong(String(median))} o después.`
                + ` En el otro extremo, el ${pct(f.old)} lleva al menos cinco años sin quemarse: su última quema fue en ${LAST - 5} o antes.`;
            const metric = {fn: rows => shareOf(rows, r => r._c >= LAST - 1), tail: v => `el ${v} de las áreas afectadas por el fuego tuvo su última quema en ${LAST - 1} o ${LAST}`,
                lead: 'Donde más abunda el fuego reciente'};
            const keys = [haKey(total, `con alguna quema entre ${first} y ${LAST}`), keyFig(pct(recent), `de esas áreas tuvo su última quema en ${LAST - 1} o ${LAST}`, recent),
                keyFig(pct(f.old), `de esas áreas lleva cinco años o más sin quemarse`, f.old), territoryKey(regionRows)];
            return {keys, paras: [p1, p2, territoryText(regionRows, metric)].filter(Boolean),
                note: `Cada lugar se cuenta una sola vez, según el último año en que se quemó hasta ${LAST}. Por eso estas hectáreas no se suman ni se comparan con las de las otras secciones, que cuentan cada año por separado.` + BASIN_NOTE()};
        }
        default:
            return {keys: [...annualKeys(periodRows, years), territoryKey(regionRows)],
                paras: [annualText(periodRows, years, W, P, unitRows), territoryText(regionRows, null)].filter(Boolean), note: annualNote};
    }
}

/** Overview analysis for the Resumen tab: trend, territories and a synthesis across products. */
function summaryAnalysis(datasets) {
    const W = wherePhrase(), unitFilter = r => !state.unit || r._u === state.unit;
    const idx = key => SECTIONS.findIndex(s => s.product.key === key);
    const ci = idx('coverage') >= 0 ? idx('coverage') : SECTIONS.findIndex(s => !s.product.snapshot);
    const cov = datasets[ci];
    if (!cov) return null;
    const rows = cov.rows.filter(unitFilter);
    if (!sum(rows)) return null;
    const byYear = grouped(rows, r => r._y), vals = YEARS.map(y => [y, byYear.get(y) || 0]);
    const min = vals.reduce((a, b) => b[1] < a[1] ? b : a), max = vals.reduce((a, b) => b[1] > a[1] ? b : a);
    const w = windows(YEARS), avg = ys => ys.reduce((a, y) => a + (byYear.get(y) || 0), 0) / ys.length;
    let p1 = `${W}, la superficie quemada cada año varió entre ${haR(min[1])} en ${min[0]} y ${strong(haR(max[1]))} en ${max[0]}.`;
    if (w) {
        const a = avg(w[0]), b = avg(w[1]), d = a ? 100 * (b / a - 1) : 0, cv = cvOf(vals.map(([, v]) => v));
        p1 += Math.abs(d) < 3 ? ` Si se compara el comienzo con el final del período, la quema se mantuvo en niveles parecidos.`
            : ` Si se compara el comienzo con el final del período, la quema ${d > 0 ? 'aumentó' : 'disminuyó'}: en ${winName(w[1], true)} se quemó en promedio un ${strong(pct(Math.abs(d)))} ${d > 0 ? 'más' : 'menos'} por año que en ${winName(w[0], false, true)}.`;
        // Coefficient of variation: flag strong year-to-year swings.
        if (cv > .25) p1 += ` Pero la serie sube y baja mucho: alterna años de mucho fuego con otros de mucho menos${Math.abs(d) >= 3 ? ', así que esa diferencia no indica por sí sola una tendencia sostenida' : ''}.`;
    }
    const p2 = territoryText(cov.rows, null);
    const parts = [];
    const fig = key => { const i = idx(key); const ds = i >= 0 && datasets[i]; return ds ? figures(SECTIONS[i], ds.rows.filter(unitFilter)) : null; };
    const mo = fig('monthly'), se = fig('severity'), sc = fig('scar'), la = fig('last');
    if (mo?.total) parts.push(`${mo.season.share >= 50 ? 'La quema tiene una temporada corta' : 'La temporada principal de quema dura unos tres meses'}: entre ${lower(mo.season.months[0])} y ${lower(mo.season.months[2])} se quema el ${pct(mo.season.share)} de la superficie${aw(mo.season.share)}.`);
    if (se?.total) parts.push(`El ${pct(se.high)} de la superficie quemada${ap(se.high)} tuvo severidad alta o superior.`);
    if (sc?.total) parts.push(`El ${pct(sc.high)} formó parte de grandes cicatrices, de 5.000 ha o más.`);
    if (la?.total) {
        const recent = la.recent;
        parts.push(`${parts.length ? 'Y al' : 'Al'} cierre de ${LAST}, el ${strong(pct(recent))} de las áreas afectadas por el fuego desde ${FIRST}${ap(recent)} tuvo su última quema en ${LAST - 1} o ${LAST}: es fuego reciente.`);
    }
    const keys = [haKey(max[1], `quemadas en ${max[0]}, el año de mayor quema`), ...annualKeys(rows, YEARS).slice(1), territoryKey(cov.rows)];
    if (la?.total) keys.push(keyFig(pct(la.recent), `de las áreas afectadas por el fuego desde ${FIRST} tuvo su última quema en ${LAST - 1} o ${LAST}`, la.recent));
    const p3 = parts.length ? `Las demás secciones completan el cuadro${state.unit ? ` de ${esc(unitLabel(state.unit))}` : ''}. ${parts.join(' ')}` : '';
    // No note here: «Sobre los datos», at the end of this tab, already explains how to read the figures.
    return {keys, paras: [p1, p2, p3].filter(Boolean), note: BASIN_NOTE().trim()};
}

function analysisHtml(a) {
    if (!a) return '<p class="empty">No hay registros para esta selección.</p>';
    const keys = (a.keys || []).filter(Boolean).slice(0, 4);
    const keyHtml = k => `<li><span class="akey-fig">${esc(k.fig)}</span><span class="akey-label">${esc(k.label)}</span>`
        + (k.share != null ? `<span class="akey-meter" aria-hidden="true"><span style="width:${Math.min(100, Math.max(0, k.share)).toFixed(1)}%"></span></span>` : '') + '</li>';
    const side = keys.length || a.note ? `<aside class="analysis-side">`
        + (keys.length ? `<div><h3>En cifras</h3><ul class="analysis-keys">${keys.map(keyHtml).join('')}</ul></div>` : '')
        + (a.note ? `<div class="analysis-note"><h3>Cómo leer estas cifras</h3><p>${esc(a.note.trim())}</p></div>` : '') + '</aside>' : '';
    return `<div class="analysis-grid"><div class="analysis-text">${a.paras.map(p => `<p>${p}</p>`).join('')}</div>${side}</div>`;
}
const ANALYSIS_PANEL = (idDesc, idBody) => `
<section class="panel analysis">
  <div class="panel-head"><div><h2>Análisis</h2><p id="${idDesc}"></p></div></div>
  <div id="${idBody}" class="analysis-body"></div>
</section>`;

/* ---------- Botones de descarga por componente ---------- */
const DL_ICONS = {
    image: '<rect x="2.5" y="3" width="11" height="10" rx="1.6"/><path d="m2.8 11 3.2-3.2 2.4 2.4 1.6-1.6 3.2 3.2"/><circle cx="10.6" cy="6" r="1"/>',
    table: '<rect x="2.5" y="3" width="11" height="10" rx="1.6"/><path d="M2.5 6.6h11M2.5 9.8h11M6.4 6.6V13"/>',
};
const DL_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.2h10"/></svg>';
/** Download button for one component. With a single option it downloads directly; otherwise it opens a small menu. */
const dlButton = (key, label, title) => `<div class="dl-menu"><button class="icon-btn dl-btn" type="button" data-dl="${key}" title="${esc(title)}" aria-label="${esc(title)}" disabled>${DL_SVG}<span>${esc(label)}</span></button><div class="dl-panel" role="menu" aria-label="${esc(title)}" hidden></div></div>`;
const dlSets = new Map();
function setDl(key, items) {
    dlSets.set(key, items);
    const btn = document.querySelector(`.dl-btn[data-dl="${key}"]`);
    if (btn) btn.disabled = !items.some(it => !it.disabled);
}
function closeDl() {
    document.querySelectorAll('.dl-panel:not([hidden])').forEach(p => { p.hidden = true; p.previousElementSibling.setAttribute('aria-expanded', 'false'); });
}
function openDl(btn, focusFirst) {
    closeDl();
    const items = dlSets.get(btn.dataset.dl) || [], panel = btn.nextElementSibling;
    panel.innerHTML = items.map((it, i) => `<button type="button" class="dl-item" role="menuitem" data-i="${i}"${it.disabled ? ' aria-disabled="true" tabindex="-1"' : ''}>` +
        `<span class="dl-ico"><svg viewBox="0 0 16 16" aria-hidden="true">${DL_ICONS[it.icon] || DL_ICONS.table}</svg></span><span class="dl-text"><b>${esc(it.title)}</b><small>${esc(it.meta)}</small></span></button>`).join('');
    panel.querySelectorAll('.dl-item').forEach(el => {
        el.onclick = () => { const it = items[Number(el.dataset.i)]; if (it.disabled) return; closeDl(); btn.focus(); it.run(btn); };
    });
    panel.hidden = false;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'true');
    if (focusFirst) panel.querySelector('.dl-item:not([aria-disabled])')?.focus();
}
function onDlClick(e) {
    const btn = e.target.closest('.dl-btn');
    if (btn) {
        const items = (dlSets.get(btn.dataset.dl) || []).filter(it => !it.disabled);
        if (items.length === 1) { closeDl(); items[0].run(btn); }
        else if (btn.getAttribute('aria-expanded') === 'true') closeDl();
        else openDl(btn, e.detail === 0);
        return;
    }
    if (!e.target.closest('.dl-panel')) closeDl();
}
function onDlKeys(e) {
    const panel = e.target.closest && e.target.closest('.dl-panel');
    if (!panel) return;
    const items = [...panel.querySelectorAll('.dl-item:not([aria-disabled])')], i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { const btn = panel.previousElementSibling; closeDl(); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
}
/** Base name for downloaded files: product or chart, division and territory. */
const fileBase = name => ['fuego', name, state.region, state.unit && slugify(unitLabel(state.unit))].filter(Boolean).join('_');
const territoryName = () => state.unit ? unitLabel(state.unit) : state.region === 'cuencas' ? 'Conjunto de cuencas hidrográficas' : 'Venezuela';
const csvItem = (meta, name, fields, rows) => ({icon: 'table', title: 'Datos del gráfico', meta: `${meta} · CSV`, disabled: !rows.length, run: () => downloadCsv(`${fileBase(name)}.csv`, fields, rows)});
const pngItem = spec => ({icon: 'image', title: 'Imagen del gráfico', meta: 'Con título, leyenda y fuente · PNG', disabled: !spec, run: btn => exportChart(spec, btn)});

/* ---------- Tema claro / oscuro ---------- */
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function savedTheme() { try { return localStorage.getItem('theme'); } catch { return null; } }
function applyTheme(theme) {
    const dark = theme === 'dark', pal = PALETTES[dark ? 'dark' : 'light'];
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    HEAT = pal.heat; NO_DATA = pal.noData;
    for (const p of PRODUCTS) {
        if (p.key !== 'last') continue;
        const n = p.legend.length;
        p.legend.forEach((x, i) => { x.color = pal.last ? pal.last[Math.round(i * (pal.last.length - 1) / Math.max(1, n - 1))] : x.official; });
    }
    const btn = $('theme-toggle'), label = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    btn.setAttribute('aria-label', label); btn.title = label; btn.setAttribute('aria-pressed', String(dark));
    if (lastRender) lastRender();
}

/* ---------- Exportar gráficos (PNG) ---------- */
const placeName = () => state.unit ? `${unitLabel(state.unit)} (${regionInfo(state.region).label.toLowerCase()})`
    : state.region === 'cuencas' ? 'Conjunto de cuencas hidrográficas' : 'Venezuela';
const slugify = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let fontData = null;
/** The interface font as a data URL, so the exported SVG renders with it. */
function embeddedFont() {
    fontData ||= fetch('assets/fonts/inter-latin.woff2').then(r => r.arrayBuffer()).then(buf => {
        const bytes = new Uint8Array(buf); let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return `@font-face{font-family:'Inter';font-weight:400 700;src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2')}`;
    }).catch(() => '');
    return fontData;
}
const SVG_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'font-family', 'font-size', 'font-weight'];
/** Copies the computed styles into the SVG so it renders the same outside the page. */
function standaloneSvg(svg, fontCss) {
    const clone = svg.cloneNode(true), src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
    src.forEach((el, i) => { const cs = getComputedStyle(el); dst[i].setAttribute('style', SVG_PROPS.map(k => `${k}:${cs.getPropertyValue(k)}`).join(';')); });
    clone.querySelectorAll('.hit').forEach(n => n.remove());
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = fontCss; clone.prepend(style);
    return new XMLSerializer().serializeToString(clone);
}
function wrapText(ctx, text, max) {
    const lines = []; let line = '';
    for (const word of text.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
    }
    return line ? [...lines, line] : lines;
}

/** Draws title, subtitle, chart, legend and source on a canvas (2×) and downloads it as PNG. */
async function exportChart(spec, btn) {
    if (btn) btn.disabled = true;
    const stage = document.createElement('div');
    stage.className = 'chart export-stage';
    document.body.append(stage);
    try {
        spec.draw(stage);
        const svg = stage.querySelector('svg');
        if (!svg) return;
        const W = Number(svg.getAttribute('width')), H = Number(svg.getAttribute('height'));
        const url = URL.createObjectURL(new Blob([standaloneSvg(svg, await embeddedFont())], {type: 'image/svg+xml'}));
        const img = new Image();
        img.src = url;
        await img.decode();
        URL.revokeObjectURL(url);
        await Promise.all(['650 20px Inter', '400 13px Inter'].map(f => document.fonts.load(f)));

        const css = getComputedStyle(document.documentElement), color = k => css.getPropertyValue(k).trim();
        const pad = 36, width = W + pad * 2, scale = 2;
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
        ctx.font = '650 20px Inter';
        const titleLines = wrapText(ctx, spec.title, W);
        ctx.font = '400 13px Inter';
        const subLines = wrapText(ctx, spec.subtitle, W);
        ctx.font = '400 12px Inter';
        const items = (spec.legend || []).map(it => ({...it, w: it.type === 'ramp'
            ? ctx.measureText(it.from).width + ctx.measureText(it.to).width + 140
            : (it.type === 'dash' ? 24 : 18) + ctx.measureText(it.label).width}));
        const rows = [];
        let row = [], used = 0;
        for (const it of items) {
            if (row.length && used + it.w > W) { rows.push(row); row = []; used = 0; }
            row.push(it); used += it.w + 22;
        }
        if (row.length) rows.push(row);
        const chartTop = pad + 8 + titleLines.length * 26 + 4 + subLines.length * 19 + 18;
        const legendTop = chartTop + H + 14, sourceTop = legendTop + rows.length * 22 + (rows.length ? 16 : 4);
        const height = sourceTop + 16 + pad - 6;
        canvas.width = width * scale; canvas.height = height * scale;
        ctx.scale(scale, scale);
        ctx.fillStyle = color('--surface'); ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = color('--ember'); ctx.fillRect(0, 0, width, 4);
        ctx.fillStyle = color('--ink'); ctx.font = '650 20px Inter';
        titleLines.forEach((l, i) => ctx.fillText(l, pad, pad + 8 + 18 + i * 26));
        ctx.fillStyle = color('--muted'); ctx.font = '400 13px Inter';
        subLines.forEach((l, i) => ctx.fillText(l, pad, pad + 8 + titleLines.length * 26 + 4 + 13 + i * 19));
        ctx.drawImage(img, pad, chartTop, W, H);

        ctx.font = '400 12px Inter';
        rows.forEach((r, ri) => {
            let x = pad;
            const y = legendTop + ri * 22 + 11;
            for (const it of r) {
                ctx.fillStyle = color('--muted');
                if (it.type === 'box') {
                    ctx.fillStyle = it.color; ctx.beginPath(); ctx.roundRect(x, y - 6, 12, 12, 3); ctx.fill();
                    ctx.strokeStyle = color('--swatch-edge'); ctx.lineWidth = 1; ctx.stroke();
                    ctx.fillStyle = color('--muted'); ctx.fillText(it.label, x + 18, y + 4);
                } else if (it.type === 'dash') {
                    ctx.strokeStyle = color('--blue'); ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
                    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y); ctx.stroke(); ctx.setLineDash([]);
                    ctx.fillText(it.label, x + 24, y + 4);
                } else {
                    ctx.fillText(it.from, x, y + 4);
                    const rx = x + ctx.measureText(it.from).width + 8, grad = ctx.createLinearGradient(rx, 0, rx + 116, 0);
                    it.colors.forEach((col, k) => grad.addColorStop(k / (it.colors.length - 1), col));
                    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(rx, y - 4, 116, 8, 4); ctx.fill();
                    ctx.fillStyle = color('--muted'); ctx.fillText(it.to, rx + 124, y + 4);
                }
                x += it.w + 22;
            }
        });
        ctx.strokeStyle = color('--line'); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad, sourceTop - 2.5); ctx.lineTo(width - pad, sourceTop - 2.5); ctx.stroke();
        ctx.fillStyle = color('--axis'); ctx.font = '400 11px Inter';
        ctx.fillText(`Fuente: MapBiomas Venezuela · Fuego · Colección 1 (${FIRST}–${LAST}) · CC BY 4.0`, pad, sourceTop + 14);

        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const name = ['fuego', spec.name, state.region, state.unit && slugify(unitLabel(state.unit))].filter(Boolean).join('_');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `${name}.png`;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (error) {
        console.error('No se pudo exportar el gráfico', error);
    } finally {
        stage.remove();
        if (btn) btn.disabled = false;
    }
}

/* ---------- Inicio ---------- */
function init() {
    applyTheme(document.documentElement.dataset.theme || savedTheme() || (darkQuery.matches ? 'dark' : 'light'));
    $('theme-toggle').onclick = () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', next); } catch { /* sin almacenamiento: vale solo para esta visita */ }
        applyTheme(next);
    };
    darkQuery.addEventListener('change', e => { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); });
    document.querySelectorAll('.period-text').forEach(el => { el.textContent = `${FIRST}–${LAST}`; });
    // Cita recomendada por MapBiomas: fecha de consulta y enlace de esta página.
    const citeDate = document.getElementById('cite-date'), citeUrl = document.getElementById('cite-url');
    if (citeDate) citeDate.textContent = new Intl.DateTimeFormat('es-VE', {day: 'numeric', month: 'long', year: 'numeric'}).format(new Date());
    if (citeUrl) citeUrl.textContent = location.origin + location.pathname;
    buildTabs();
    $('region').onchange = () => update({region: $('region').value, unit: ''});
    $('unit').onchange = () => update({unit: $('unit').value});
    $('reset').onclick = () => update({...DEFAULTS});
    document.addEventListener('click', onDlClick);
    document.addEventListener('keydown', onDlKeys);
    $('menu-toggle').onclick = () => setMenu($('menu-toggle').getAttribute('aria-expanded') !== 'true');
    $('tabs').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    $('filter-summary').onclick = () => setMenu(true);
    matchMedia('(min-width: 1200px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
    document.addEventListener('click', e => { if (!e.target.closest('.masthead, .sidebar, .filter-summary')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('menu-toggle').getAttribute('aria-expanded') === 'true') { setMenu(false); $('menu-toggle').focus(); } });
    window.addEventListener('hashchange', () => { parseHash(); route(); });
    let frame = 0, width = 0;
    new ResizeObserver(entries => {
        const w = Math.round(entries[0].contentRect.width);
        if (w === width) return;
        width = w;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => lastRender && lastRender());
    }).observe($('view'));
    parseHash();
    route();
}
init();

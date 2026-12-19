// Gear-set icons (Build 14): one emblem per weapon set, drawn as flat SVG shapes in the set's colour like the canvas art.
// Each emblem fits a 64x64 box. A gear piece shows its slot's shape (one of eight) carrying its set's emblem.
const ICONS = (() => {
  const O = '#2a1440';           // outline ink
    // Flat shapes with no outline, like the game's own canvas drawings.
  const st = () => '';
  const star5 = (cx, cy, R, r, rot = -90) => { let p = ''; for (let i = 0; i < 10; i++) { const a = (rot + i * 36) * Math.PI / 180, q = i % 2 ? r : R; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return p + 'Z'; };
  const star4 = (cx, cy, R, r) => { let p = ''; for (let i = 0; i < 8; i++) { const a = (-90 + i * 45) * Math.PI / 180, q = i % 2 ? r : R; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return p + 'Z'; };
  const heart = (cx, cy, s) => `M${cx} ${cy + 9 * s}C${cx - 14 * s} ${cy - 1 * s} ${cx - 10 * s} ${cy - 13 * s} ${cx} ${cy - 6 * s}C${cx + 10 * s} ${cy - 13 * s} ${cx + 14 * s} ${cy - 1 * s} ${cx} ${cy + 9 * s}Z`;
  const cog = (cx, cy, R, r, n) => { let p = ''; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, q = (i % 4 < 2) ? R : r; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return p + 'Z'; };
  const petal5 = (cx, cy, R, rot = 0) => Array.from({ length: 5 }, (_, i) => { const a = rot + i * 72; return `<ellipse cx="${cx}" cy="${cy - R * .55}" rx="${R * .42}" ry="${R * .55}" transform="rotate(${a} ${cx} ${cy})"/>`; }).join('');
  const shine = (x, y, s = 1) => `<path d="${star4(x, y, 5 * s, 1.4 * s)}" fill="#fff"/>`;

  // c = the set's colour; d = a darker shade.
  const E = {
    arrows: (c) => `<path d="M8 52L30 30" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="M12 56L28 40M4 46L22 32" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity=".45"/>
      <path d="${star5(40, 24, 18, 7.5)}" fill="${c}" ${st()}/><path d="${star5(40, 24, 8, 3.4)}" fill="#fff" opacity=".7"/>`,
    vines: (c) => `<path d="M32 60C30 48 36 42 32 30" fill="none" stroke="#3f9a52" stroke-width="4" stroke-linecap="round"/><path d="M33 47l-7-3M31 39l7-2" stroke="#3f9a52" stroke-width="3" stroke-linecap="round"/>
      <path d="M22 50c-6-2-8-8-6-12 5 1 9 5 6 12zM42 44c6-2 8-8 6-12-5 1-9 5-6 12z" fill="${c}" ${st(1.6)}/>
      <circle cx="32" cy="20" r="14" fill="#ff6f8f" ${st()}/><path d="M32 12c-6 2-6 10 0 12 6-2 6-10 0-12zM24 18c2 6 10 8 14 2" fill="none" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`,
    grimoire: (c) => `<rect x="12" y="10" width="38" height="46" rx="4" fill="${c}" ${st()}/><rect x="46" y="12" width="6" height="42" rx="2" fill="#f4e6ff" ${st(1.6)}/>
      <circle cx="31" cy="33" r="11" fill="none" stroke="#fff" stroke-width="2.2"/><path d="${star5(31, 33, 10, 4)}" fill="none" stroke="#fff" stroke-width="1.6"/>
      <path d="M33 27a7 7 0 1 0 0 12a5.5 5.5 0 1 1 0-12z" fill="#ffe27a"/><rect x="8" y="28" width="8" height="10" rx="2" fill="#ffd27a" ${st(1.6)}/>`,
    drones: (c) => `<path d="${cog(30, 34, 20, 15, 8)}" fill="${c}" ${st()}/><circle cx="30" cy="34" r="7" fill="${O}"/><circle cx="30" cy="34" r="3.5" fill="#fff"/>
      <path d="M44 8l-4 7 4 4 7-4c1 5-3 10-9 9L28 38" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M44 8l-4 7 4 4 7-4c1 5-3 10-9 9L28 38" fill="none" stroke="#e6e6f0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    hammer: (c) => `<path d="M14 58l6-14M50 58l-6-14M32 62V50M6 50l10-4M58 50l-10-4" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
      <rect x="29" y="22" width="6" height="30" rx="2" fill="#c07a3a" ${st(1.8)}/><rect x="12" y="6" width="40" height="20" rx="5" fill="${c}" ${st()}/>
      <path d="${star5(32, 16, 7, 3)}" fill="#fff"/>`,
    ribbons: (c) => `<path d="M10 32c0-12 18-12 22 0s22 12 22 0-18-12-22 0-22 12-22 0z" fill="none" stroke="${O}" stroke-width="9"/><path d="M10 32c0-12 18-12 22 0s22 12 22 0-18-12-22 0-22 12-22 0z" fill="none" stroke="${c}" stroke-width="5.5"/>
      <path d="M26 44l-6 14 6-3 3 5 3-14z" fill="${c}" ${st(1.6)}/>${shine(48, 16)}`,
    shards: (c) => `<path d="M32 58L8 30 16 16h32l8 14z" fill="${c}" ${st()}/><path d="M8 30h48M16 16l8 14 8-14 8 14 8-14M24 30l8 28 8-28" fill="none" stroke="${O}" stroke-width="1.4" opacity=".6"/>
      <path d="M16 16l8 14H8z" fill="#fff" opacity=".55"/>${shine(50, 12)}`,
    heart: (c) => `<path d="M14 26c-10-6-12 4-6 8-6 2-4 10 4 8M50 26c10-6 12 4 6 8 6 2 4 10-4 8" fill="#fff" ${st(1.6)}/>
      <path d="${heart(32, 31, 2)}" fill="${c}" ${st()}/><ellipse cx="25" cy="24" rx="4" ry="2.6" fill="#fff" opacity=".7" transform="rotate(-30 25 24)"/>`,
    bubbles: (c) => `<circle cx="26" cy="36" r="17" fill="${c}" fill-opacity=".55" ${st()}/><circle cx="46" cy="20" r="10" fill="${c}" fill-opacity=".55" ${st()}/><circle cx="48" cy="46" r="6" fill="${c}" fill-opacity=".55" ${st(1.8)}/>
      <path d="M17 30a10 10 0 0 1 8-8M41 15a6 6 0 0 1 5-3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="14" cy="12" r="3" fill="#fff" opacity=".8"/>`,
    sakura: (c) => `<g fill="${c}" ${st(1.8)}>${petal5(32, 32, 26)}</g><circle cx="32" cy="32" r="6" fill="#ffe27a" ${st(1.6)}/>
      <path d="M32 32l0-10M32 32l9.5-3M32 32l6 8M32 32l-6 8M32 32l-9.5-3" stroke="#ff6fae" stroke-width="1.4"/>`,
    comets: (c) => `<path d="M14 58V36h36v22" fill="#8a6ac0" ${st()}/><path d="M10 36h44l-4-8H14z" fill="#b38ae0" ${st()}/><path d="M18 46h28M18 52h28" stroke="${O}" stroke-width="1.4" opacity=".5"/>
      <path d="M44 6L26 24" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="${star5(24, 22, 10, 4.2)}" fill="${c}" ${st(1.8)}/>`,
    bell: (c) => `<path d="M32 8c-11 0-15 9-15 20v12l-5 7h40l-5-7V28c0-11-4-20-15-20z" fill="${c}" ${st()}/><circle cx="32" cy="51" r="5" fill="#ffd27a" ${st(1.8)}/><circle cx="32" cy="7" r="3" fill="${c}" ${st(1.6)}/>
      <path d="M8 22c-3 6-3 12 0 18M56 22c3 6 3 12 0 18" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><path d="M24 18c-2 4-3 9-3 14" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
    prism: (c) => `<path d="M4 34l22-4" stroke="#fff" stroke-width="3"/><path d="M38 30l24-10M38 31l24-3M38 32l24 4M38 33l24 11" stroke-width="3" stroke-linecap="round" fill="none" stroke="#ff7a9c"/>
      <path d="M38 31l24-3" stroke="#ffe27a" stroke-width="3"/><path d="M38 32l24 4" stroke="#8df0a0" stroke-width="3"/><path d="M38 33l24 11" stroke="#7fb8ff" stroke-width="3"/>
      <path d="M32 8L52 48H12z" fill="${c}" fill-opacity=".85" ${st()}/><path d="M32 8L24 48" stroke="#fff" stroke-width="1.6" opacity=".7"/>`,
    geode: (c) => `<path d="M8 36c0-16 10-26 24-26s24 10 24 26-10 22-24 22S8 52 8 36z" fill="#8c7a6a" ${st()}/><path d="M14 36c0-12 8-20 18-20s18 8 18 20-8 16-18 16-18-4-18-16z" fill="#4a2a6a"/>
      <path d="M20 46l4-16 5 16zM27 48l5-22 5 22zM35 46l5-14 4 14z" fill="${c}" ${st(1.4)}/>${shine(32, 22, .8)}`,
    echo: (c) => `<circle cx="32" cy="32" r="26" fill="none" stroke="${c}" stroke-width="2.4" opacity=".45"/><circle cx="32" cy="32" r="19" fill="none" stroke="${c}" stroke-width="3" opacity=".7"/>
      <circle cx="32" cy="32" r="11" fill="${c}" ${st()}/><path d="M28 26v12M32 23v18M36 26v12" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`,
    spikes: (c) => `<path d="M10 56l8-30 8 30zM22 56l10-46 10 46zM38 56l8-28 8 28z" fill="${c}" ${st()}/><path d="M32 10v46M18 26v30M46 28v28" stroke="#fff" stroke-width="1.4" opacity=".6"/>
      <path d="${heart(32, 44, .8)}" fill="#ff6fae" ${st(1.4)}/>`,
    cane: (c) => `<circle cx="32" cy="30" r="22" fill="#fff" ${st()}/><path d="M32 30m-22 0a22 22 0 0 1 22-22c-4 8-4 14 0 22zM32 30a22 22 0 0 1 22 0c-8 4-14 4-22 0zM32 30a22 22 0 0 1-15.5 15.5c2-8 6-12 15.5-15.5zM32 30c3 8 3 14 0 22-6 0-10-2-12-5" fill="${c}"/>
      <circle cx="32" cy="30" r="22" fill="none" ${st()}/><path d="M6 30l-4-6v12zM58 30l4-6v12z" fill="${c}" ${st(1.4)}/>`,
    gumball: (c) => `<circle cx="32" cy="24" r="18" fill="#dff4ff" fill-opacity=".7" ${st()}/><circle cx="25" cy="22" r="5" fill="${c}"/><circle cx="37" cy="18" r="5" fill="#7fb8ff"/><circle cx="34" cy="30" r="5" fill="#ffe27a"/><circle cx="23" cy="32" r="4" fill="#8df0a0"/>
      <path d="M18 40h28l4 18H14z" fill="#ff5f7a" ${st()}/><rect x="28" y="46" width="8" height="6" rx="1.5" fill="#ffd27a" ${st(1.4)}/>`,
    cotton: (c) => `<path d="M32 40v22" stroke="#e8d8c0" stroke-width="4" stroke-linecap="round"/><path d="M14 30c-6-8 2-18 10-14 2-8 14-8 16 0 8-4 16 6 10 14 4 8-4 14-10 12-4 6-12 6-16 0-8 2-14-4-10-12z" fill="${c}" ${st()}/>
      <path d="M22 22c4-2 8-1 10 2M36 20c3 0 6 2 7 5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
    sprinkle: (c) => `<circle cx="32" cy="34" r="24" fill="#e0a870" ${st()}/><path d="M32 12c13 0 22 9 22 20 0 3-3 3-5 1-3 5-6 1-9 3-4 4-6-1-10 1-4 2-6-2-10 0-4 2-7-2-9-2-3 0-5 3-7 0 0-14 12-23 28-23z" fill="${c}"/>
      <circle cx="32" cy="34" r="7" fill="#2a1440"/><g stroke-width="3" stroke-linecap="round"><path d="M20 22l4-2" stroke="#ff7a9c"/><path d="M38 18l4 2" stroke="#ffe27a"/><path d="M46 28l1 4" stroke="#7fb8ff"/><path d="M16 32l3 2" stroke="#fff"/><path d="M28 22l-1 4" stroke="#c79bff"/></g>`,
    watch: (c) => `<rect x="28" y="2" width="8" height="8" rx="2" fill="${c}" ${st(1.6)}/><circle cx="32" cy="36" r="24" fill="${c}" ${st()}/><circle cx="32" cy="36" r="18" fill="#fff8e6" ${st(1.6)}/>
      <path d="M32 36V24M32 36l8 5" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><g fill="${O}"><circle cx="32" cy="21" r="1.4"/><circle cx="47" cy="36" r="1.4"/><circle cx="32" cy="51" r="1.4"/><circle cx="17" cy="36" r="1.4"/></g>`,
    saw: (c) => { let p = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, b = a + 0.38, R = 28, r = 19; p += `${i ? 'L' : 'M'}${(32 + Math.cos(a) * r).toFixed(1)} ${(32 + Math.sin(a) * r).toFixed(1)}L${(32 + Math.cos(b) * R).toFixed(1)} ${(32 + Math.sin(b) * R).toFixed(1)}`; }
      return `<path d="${p}Z" fill="${c}" ${st()}/><circle cx="32" cy="32" r="9" fill="#5a3a20" ${st(1.6)}/><circle cx="32" cy="32" r="3" fill="#fff"/><path d="M18 22a17 17 0 0 1 10-6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`; },
    steam: (c) => `<path d="M14 18c-4-4 0-10 5-8 2-5 10-4 10 1 5-1 7 6 2 8" fill="#fff" fill-opacity=".85" ${st(1.4)}/><path d="M42 12c-2-4 2-8 6-6 3-3 8 0 6 4" fill="#fff" fill-opacity=".7" ${st(1.4)}/>
      <circle cx="32" cy="40" r="18" fill="none" stroke="${O}" stroke-width="8"/><circle cx="32" cy="40" r="18" fill="none" stroke="${c}" stroke-width="5"/><path d="M32 22v36M14 40h36M19 27l26 26M45 27L19 53" stroke="${c}" stroke-width="4"/>
      <circle cx="32" cy="40" r="7" fill="#e05a5a" ${st(1.6)}/>`,
    punch: (c) => `<path d="M14 30c0-12 8-20 20-20s20 8 20 20v8c0 8-6 12-12 12H24c-6 0-10-4-10-10z" fill="${c}" ${st()}/><rect x="20" y="48" width="24" height="12" rx="3" fill="#fff" ${st(1.8)}/>
      <path d="M14 34c4-6 12-6 14 0 0 4-6 6-12 4" fill="${c}" ${st(1.8)}/><path d="M22 18c4-4 10-5 14-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><path d="M48 8l6-4M54 16l6-2" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    foxfire: (c) => `<path d="M10 8l10 18M54 8L44 26" stroke="${O}" stroke-width="2"/><path d="M8 6l16 14-12 10zM56 6L40 20l12 10z" fill="#fff" ${st()}/><path d="M12 12l7 8-5 4zM52 12l-7 8 5 4z" fill="${c}"/>
      <path d="M12 26c0-8 10-12 20-12s20 4 20 12c0 12-8 26-20 32C20 52 12 38 12 26z" fill="#fff" ${st()}/><path d="M18 30c4-4 8-2 10 0M36 30c2-2 6-4 10 0" stroke="#e05a5a" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M32 46l-3 4h6z" fill="${O}"/><path d="M14 38c4 0 6 2 8 4M50 38c-4 0-6 2-8 4" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    talisman: (c) => `<path d="M18 4h28v52l-4-3-5 4-5-4-5 4-5-4-4 3z" fill="${c}" ${st()}/><circle cx="32" cy="26" r="9" fill="none" stroke="#e05a5a" stroke-width="2.8"/><path d="M32 17v18M23 26h18" stroke="#e05a5a" stroke-width="2.4"/>
      <path d="M26 42h12M26 47h12" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity=".7"/><rect x="18" y="4" width="28" height="5" fill="#e05a5a" ${st(1.4)}/>`,
    lanternlight: (c) => `<path d="M32 2v6" stroke="${O}" stroke-width="2.4"/><rect x="22" y="7" width="20" height="5" rx="2" fill="#5a3a20" ${st(1.6)}/><ellipse cx="32" cy="32" rx="20" ry="20" fill="#ff8a5a" ${st()}/>
      <ellipse cx="32" cy="32" rx="10" ry="20" fill="none" stroke="${O}" stroke-width="1.4" opacity=".55"/><path d="M12 32h40" stroke="${O}" stroke-width="1.4" opacity=".55"/><ellipse cx="32" cy="34" rx="8" ry="9" fill="${c}" opacity=".9"/>
      <rect x="22" y="52" width="20" height="5" rx="2" fill="#5a3a20" ${st(1.6)}/><path d="M32 57v6" stroke="#e05a5a" stroke-width="3"/>`,
    moonblade: (c) => `<path d="M4 50c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0" fill="none" stroke="#7fb8ff" stroke-width="4" stroke-linecap="round"/><path d="M4 58c6-5 10-5 14 0s10 5 14 0 10-5 14 0 10 5 14 0" fill="none" stroke="#7fb8ff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <path d="M40 6a20 20 0 1 0 6 36A16 16 0 1 1 40 6z" fill="${c}" ${st()}/>${shine(48, 14, .8)}`,
    // Build 18: the three new girls' sets.
    threads: (c) => `<path d="M10 10h44" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/><path d="M32 4v14" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/>
      <path d="M12 10L20 44M52 10L44 44M32 18L32 34" stroke="#fff" stroke-width="1.6" opacity=".85"/><path d="M20 44C26 36 38 36 44 44" fill="none" stroke="${c}" stroke-width="3"/>
      <circle cx="20" cy="48" r="7" fill="${c}" ${st()}/><circle cx="44" cy="48" r="7" fill="${c}" ${st()}/><circle cx="32" cy="38" r="5" fill="#ffd27a"/>`,
    honey: (c) => { const hx = (x, y, r) => { let p = ''; for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * Math.PI / 180; p += (i ? 'L' : 'M') + (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1); } return p + 'Z'; };
      return `<path d="${hx(22, 22, 12)}" fill="${c}" ${st()}/><path d="${hx(42, 22, 12)}" fill="${c}" ${st()}/><path d="${hx(32, 40, 12)}" fill="${c}" ${st()}/>
      <path d="M30 52c0 6 4 8 4 8s4-2 4-8" fill="#ffb32a"/><ellipse cx="44" cy="44" rx="7" ry="5" fill="#ffcf4a"/><path d="M42 39v10M46 39v10" stroke="${O}" stroke-width="2"/>
      <ellipse cx="41" cy="37" rx="4" ry="2.6" fill="#e6f6ff" opacity=".9"/><ellipse cx="48" cy="37" rx="4" ry="2.6" fill="#e6f6ff" opacity=".9"/>`; },
    blocks: (c) => `<rect x="8" y="34" width="22" height="22" rx="3" fill="#ff7a9c" ${st()}/><rect x="34" y="34" width="22" height="22" rx="3" fill="${c}" ${st()}/>
      <rect x="21" y="8" width="22" height="22" rx="3" fill="#ffd27a" ${st()}/><path d="M28 14h8M32 14v12M15 40l4 10 4-10M41 40h8v6h-8v6h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  function emblem(set, size = 64) {
    const c = (WEAPONS[set] && WEAPONS[set].color) || '#fff';
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" class="emb" aria-hidden="true">${E[set] ? E[set](c) : ''}</svg>`;
  }
  // A gear piece: the slot's shape in the set's colour, carrying the set's emblem.
  function item(slot, set, size = 64) {
    const c = (WEAPONS[set] && WEAPONS[set].color) || '#fff', e = E[set] ? E[set](c) : '';
    const g = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${e}</g>`;
    let body = '';
    if (slot === 'wand') body = `<path d="M16 60L40 28" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M16 60L40 28" stroke="#fff4e0" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M22 52l4 3M27 45l4 3" stroke="${c}" stroke-width="3"/><path d="M30 40c-8-6-14 0-8 4M34 44c2 8 10 8 8 2" fill="${c}" ${st(1.4)}/>` + g(26, 0, .58);
    if (slot === 'outfit') body = `<path d="M24 8h16l4 8 10 4-4 12-6-2 8 30H12l8-30-6 2-4-12 10-4z" fill="${c}" fill-opacity=".9" ${st()}/><path d="M12 60c6-4 10 0 13-3s7 2 10-1 7 3 10 0 6 2 9 4" fill="#fff" fill-opacity=".85" ${st(1.4)}/>
      <path d="M24 8l8 8 8-8" fill="none" stroke="#fff" stroke-width="2"/>` + g(21, 20, .34);
    if (slot === 'ribbon') body = `<path d="M32 30L6 14c-4 6-4 26 0 32zM32 30l26-16c4 6 4 26 0 32z" fill="${c}" ${st()}/><path d="M28 34l-8 26 7-4 5 6 2-26zM36 34l8 26-7-4-5 6-2-26z" fill="${c}" fill-opacity=".8" ${st(1.6)}/>
      <circle cx="32" cy="31" r="10" fill="#fff" ${st()}/>` + g(23.5, 22.5, .27);
    if (slot === 'brooch') body = `<circle cx="32" cy="32" r="27" fill="#ffd27a" ${st()}/><circle cx="32" cy="32" r="21" fill="#2a1440"/><g fill="#ffd27a">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(32 + Math.cos(a) * 24.2).toFixed(1)}" cy="${(32 + Math.sin(a) * 24.2).toFixed(1)}" r="1.6" fill="#fff"/>`; }).join('')}</g>` + g(14, 14, .56);
    // Build 16 slots, drawn the same flat way: tiara, gloves, boots and earrings.
    if (slot === 'tiara') body = `<path d="M8 46L12 20l12 14 8-22 8 22 12-14 4 26z" fill="#ffd27a" ${st()}/><path d="M8 46h48v8H8z" fill="#ffd27a" ${st()}/>
      <circle cx="12" cy="20" r="4" fill="${c}"/><circle cx="52" cy="20" r="4" fill="${c}"/><circle cx="32" cy="12" r="4" fill="${c}"/>` + g(20, 30, .38);
    if (slot === 'gloves') body = `<path d="M18 60V34c-6-4-8-10-4-12 3-1 6 3 8 6V10c0-4 6-4 6 0v14V6c0-4 6-4 6 0v18V8c0-4 6-4 6 0v18-12c0-4 6-4 6 0v26c0 10-4 14-8 20z" fill="${c}" fill-opacity=".9" ${st()}/>
      <path d="M18 52h28" stroke="#fff" stroke-width="4" opacity=".85"/>` + g(20, 26, .36);
    if (slot === 'boots') body = `<path d="M18 6h18v34c8 2 18 6 20 14v4H12V40z" fill="${c}" fill-opacity=".9" ${st()}/><path d="M12 58h44" stroke="#fff" stroke-width="4" opacity=".85"/>
      <path d="M18 14h18" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M36 30l14-10-4 10 10 0" fill="none" stroke="#fff" stroke-width="2.4" opacity=".6"/>` + g(14, 20, .34);
    if (slot === 'earrings') body = `<path d="M18 4v10M46 4v10" stroke="#ffd27a" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="16" r="4" fill="#ffd27a"/><circle cx="46" cy="16" r="4" fill="#ffd27a"/>
      <path d="M18 20L6 40l12 18 12-18zM46 20L34 40l12 18 12-18z" fill="${c}" fill-opacity=".9" ${st()}/>` + g(10, 32, .25) + g(34, 32, .25);
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" class="itm" aria-hidden="true">${body}</svg>`;
  }
  return { emblem, item };
})();

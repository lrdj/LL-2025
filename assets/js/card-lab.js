// Card Lab: render 20 card styles with sample lectures
(function(){
  const U = window.__LL__ || {};
  const { onReady = (fn)=>document.addEventListener('DOMContentLoaded', fn), rel = (p)=> (window.__BASEURL__||'').replace(/\/$/,'') + p } = U;

  const STYLE_DEFS = [
    { id:1,  name:'Image cover + overlay', desc:'Full-bleed image with gradient overlay; hover darkens.' },
    { id:2,  name:'Glassmorphism',        desc:'Frosted glass caption over image with blur.' },
    { id:3,  name:'Duotone blend',        desc:'Monochrome image with blended gradient tint.' },
    { id:4,  name:'Gradient border',      desc:'Subtle animated-light gradient border frame.' },
    { id:5,  name:'Split layout',         desc:'Image left, content right (list-friendly).' },
    { id:6,  name:'Category stripe',      desc:'Top stripe colored by supercategory.' },
    { id:7,  name:'Parallax hover',       desc:'Slight zoom on the media layer.' },
    { id:8,  name:'Tilt hover',           desc:'Playful tilt and lift on hover.' },
    { id:9,  name:'Frosted footer',       desc:'Translucent frosted panel over image.' },
    { id:10, name:'Outline + lift',       desc:'Crisp outline; bigger shadow on hover.' },
    { id:11, name:'Noise overlay',        desc:'Fine noise texture for tactile feel.' },
    { id:12, name:'Soft neumorphism',     desc:'Soft gradients and subtle depth.' },
    { id:13, name:'Inset border',         desc:'Thicker border with roomy content.' },
    { id:14, name:'Muted image + chips',  desc:'Low-sat media, colorful chips pop.' },
    { id:15, name:'Animated border',      desc:'Conic gradient ring animates slowly.' },
    { id:16, name:'Ribbon date',          desc:'Diagonal date ribbon in category color.' },
    { id:17, name:'Elevated media',       desc:'Floating rounded media inside card.' },
    { id:18, name:'Blur header bar',      desc:'Sticky header bar blurs background.' },
    { id:19, name:'Polaroid',             desc:'Slight rotation; playful photo-card.' },
    { id:20, name:'Compact row',          desc:'List row with thumbnail and meta.' }
  ];

  // Map supercategory -> color CSS var name (fallback)
  const CAT_COLOR_VAR = (slug) => `var(--color-${slug||'science'})`;

  function pickSamples(all, n) {
    // Prefer lectures with images first
    const withImg = [], withoutImg = [];
    for (const l of all) (l && l.image_id ? withImg : withoutImg).push(l);
    const arr = withImg.slice(0, n);
    if (arr.length < n) arr.push(...withoutImg.slice(0, n - arr.length));
    return arr;
  }

  function getImg(l) {
    if (l && l.image_id != null) return rel(`/assets/images/sm/${l.image_id}.webp`);
    if (l && l.supercategory) return rel(`/assets/images/supercategories/${l.supercategory}.webp`);
    // Fallback tiny transparent data URI
    return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  }

  function fmtDate(d) {
    try {
      if (!d) return 'Date TBA';
      return new Date(d).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
    } catch { return 'Date'; }
  }

  function speakerText(l) {
    const sp = Array.isArray(l?.speakers) ? l.speakers : [];
    const names = sp.slice(0,2).map(s=>s.name).filter(Boolean).join(', ');
    return names + (sp.length > 2 ? ` +${sp.length-2}` : '')
  }

  function cardHTML(l, styleId) {
    const img = getImg(l);
    const date = fmtDate(l?.date || l?.added);
    const speakers = speakerText(l);
    const cat = l?.supercategory || 'science';
    const catColor = CAT_COLOR_VAR(cat);

    // Different extras by style id
    const extras = {
      2: `<div class="glass"><div class="card-title line-2">${esc(l.title)}</div><div class="card-meta">${esc(date)}</div></div>`,
      6: `<div class="cat-stripe" style="background:${catColor}"></div>`,
      9: `<div class="frost"><div class="card-title line-2">${esc(l.title)}</div></div>`,
      16:`<div class="ribbon">${esc(date)}</div>`,
      18:`<div class="header-bar">${esc(l.title)}</div>`,
      11:`<div class="noise"></div>`
    };

    const mediaStyle = `style="background-image:url('${img}')"`;
    const duo = (styleId===3) ? `style="--duo:linear-gradient(135deg, ${catColor}, #111)"` : '';
    const chipBG = (styleId===14) ? `style="--chip-bg:${catColor}1A"` : '';
    const wrapClass = [
      'card', `card--${styleId}`,
      styleId === 4 ? 'gradient-border' : '',
    ].filter(Boolean).join(' ');

    // Standard body
    const body = `
      <div class="card-body">
        ${![2,9,18].includes(styleId) ? `<div class="card-title line-2">${esc(l.title)}</div>` : ''}
        <div class="card-speakers">${esc(speakers)}</div>
        <div class="card-meta">
          <span class="chip" ${chipBG}>${esc(cat)}</span>
          <span>${esc(date)}</span>
          ${l?.venue?.name ? `<span>• ${esc(l.venue.name)}</span>` : ''}
        </div>
      </div>`;

    // Structure variants
    if (styleId === 5 || styleId === 20) {
      return `
        <article class="${wrapClass}" data-cat="${esc(cat)}" style="--cat-color:${catColor}">
          <div class="card-media" ${mediaStyle} ${duo}></div>
          ${body}
        </article>`;
    }

    if (styleId === 19) {
      return `
        <article class="${wrapClass}" data-cat="${esc(cat)}" style="--cat-color:${catColor}">
          <div class="card-inner">
            <div class="card-media" ${mediaStyle}></div>
            ${body}
          </div>
        </article>`;
    }

    return `
      <article class="${wrapClass}" data-cat="${esc(cat)}" style="--cat-color:${catColor}">
        <div class="card-media" ${mediaStyle} ${duo}>
          ${extras[6]||''}
          ${extras[16]||''}
          ${extras[18]||''}
          ${extras[11]||''}
          ${extras[2]||''}
          ${extras[9]||''}
        </div>
        <div class="date-badge">${esc(date)}</div>
        ${body}
      </article>`;
  }

  function esc(s){ return (s==null? '': String(s)).replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m])); }

  async function loadLectures() {
    // Prefer smaller files to avoid loading the full monolith for the demo
    try {
      const r = await fetch(rel('/assets/data/view_recents.json'));
      if (r.ok) return await r.json();
    } catch {}
    try {
      const r0 = await fetch(rel('/assets/data/lectures_0.json'));
      if (r0.ok) return await r0.json();
    } catch {}
    const r2 = await fetch(rel('/assets/data/lectures_list.json'));
    return await r2.json();
  }

  function applyTheme(mode) {
    const root = document.querySelector('main, body, .main-content') || document.body;
    root.classList.remove('theme-dark');
    if (mode === 'dark') root.classList.add('theme-dark');
    if (mode === 'auto') {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) root.classList.add('theme-dark');
    }
  }

  function sectionHTML(def, items) {
    const cards = items.map(l => cardHTML(l, def.id)).join('\n');
    return `
      <section class="style-section" id="style-${def.id}">
        <div class="style-head">
          <div class="style-title">${def.id}. ${esc(def.name)}</div>
          <div class="style-desc">${esc(def.desc)}</div>
        </div>
        <div class="style-grid">${cards}</div>
      </section>`;
  }

  onReady(async () => {
    applyTheme('auto');
    const root = document.getElementById('card-lab-root');
    const sampleSelect = document.getElementById('sample-size');
    const themeSelect  = document.getElementById('theme-mode');

    let all = [];
    try { all = await loadLectures(); } catch (e) { (root||{}).textContent = 'Failed to load data.'; return; }
    if (!Array.isArray(all) || all.length === 0) { root.textContent = 'No lecture data found.'; return; }

    function render() {
      const n = parseInt(sampleSelect?.value || '6', 10);
      const samples = pickSamples(all, n);
      const html = STYLE_DEFS.map(def => sectionHTML(def, samples)).join('\n');
      root.innerHTML = html;
    }

    sampleSelect?.addEventListener('change', render);
    themeSelect?.addEventListener('change', (e) => applyTheme(e.target.value));

    render();
  });
})();

// Editorial Layout Lab: render 10 non-uniform compositions
(function(){
  const U = window.__LL__ || {};
  const { onReady = (fn)=>document.addEventListener('DOMContentLoaded', fn), rel = (p)=> (window.__BASEURL__||'').replace(/\/$/,'') + p } = U;

  function esc(s){ return (s==null? '': String(s)).replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m])); }
  function fmtDate(d){ try{ if(!d) return 'Date TBA'; return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}catch{return 'Date';}}
  function speakerText(l){ const sp=Array.isArray(l?.speakers)?l.speakers:[]; const n=sp.slice(0,2).map(s=>s.name).filter(Boolean).join(', '); return n + (sp.length>2?` +${sp.length-2}`:''); }
  function imgFor(l){ if(l?.image_id!=null) return rel(`/assets/images/sm/${l.image_id}.webp`); if(l?.supercategory) return rel(`/assets/images/supercategories/${l.supercategory}.webp`); return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='; }

  async function loadLectures(){
    try{ const r=await fetch(rel('/assets/data/view_recents.json')); if(r.ok) return await r.json(); }catch{}
    try{ const r2=await fetch(rel('/assets/data/lectures_0.json')); if(r2.ok) return await r2.json(); }catch{}
    const r3=await fetch(rel('/assets/data/lectures_list.json')); return await r3.json();
  }

  function applyTheme(mode){
    const root=document.querySelector('main, body, .main-content')||document.body;
    root.classList.remove('theme-dark');
    if(mode==='dark') root.classList.add('theme-dark');
    if(mode==='auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) root.classList.add('theme-dark');
  }

  // Section 1: Hero + three sidekicks stacked
  function secHeroSidekicks(items){
    const [hero, ...rest]=items;
    const sides=rest.slice(0,3);
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">1. Hero + Sidekicks</div><div class="edl-desc">Large hero focus with three stacked supporting lectures</div></div>
      <div class="edl-hero-grid">
        ${hero? tile(hero,{cls:'hero'}):''}
        <div class="side-grid">
          ${sides.map(l=>tile(l,{cls:'side'})).join('')}
        </div>
      </div>
    </section>`;
  }

  // Section 2: Asymmetric grid areas
  function secAsymmetric(items){
    const a=items[0], b=items[1], c=items[2];
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">2. Asymmetric Grid</div><div class="edl-desc">Hero spans two rows with two asymmetrical supports</div></div>
      <div class="areas">
        ${tile(a,{cls:'A'})}
        ${tile(b,{cls:'B'})}
        ${tile(c,{cls:'C'})}
      </div>
    </section>`;
  }

  // Section 3: Masonry columns
  function secMasonry(items){
    // Mark some taller to diversify height
    const html = items.map((l,i)=>`<div class="m-item ${i%5===0?'tall':''}">${tile(l)}</div>`).join('');
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">3. Masonry Columns</div><div class="edl-desc">Variable-height cards flow as a masonry column layout</div></div>
      <div class="masonry">${html}</div>
    </section>`;
  }

  // Section 4: Horizontal scroller (snap)
  function secScroller(items){
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">4. Horizontal Scroller</div><div class="edl-desc">Large, cinematic cards in a scroll-snap track</div></div>
      <div class="scroller">${items.map(l=>tile(l,{cls:'snap'})).join('')}</div>
    </section>`;
  }

  // Section 5: Collage (overlap)
  function secCollage(items){
    const picks = items.slice(0,4);
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">5. Collage</div><div class="edl-desc">Overlapping feature cards for an editorial splash</div></div>
      <div class="collage">
        ${picks.map((l,i)=>tile(l,{cls:'col-card col-'+(i+1)})).join('')}
      </div>
    </section>`;
  }

  // Section 6: Magazine split
  function secMagazine(items){
    const lead = items[0], pair = items.slice(1,3);
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">6. Magazine Split</div><div class="edl-desc">Dominant lead with two stacked companions</div></div>
      <div class="mag">
        ${tile(lead,{cls:'lead'})}
        <div class="stack">${pair.map(l=>tile(l)).join('')}</div>
      </div>
    </section>`;
  }

  // Section 7: Zigzag band
  function secZigzag(items){
    const big=items[0], sub=items.slice(1,3);
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">7. Zigzag Band</div><div class="edl-desc">Wide banner hero with zigzag pair</div></div>
      <div class="zig">
        ${tile(big,{cls:'big'})}
        <div class="pair">${sub.map(l=>tile(l)).join('')}</div>
      </div>
    </section>`;
  }

  // Section 8: Timeline rail
  function secTimeline(items){
    const rows = items.slice(0,6).map(l=>`
      <div class="event">
        <div class="e-title">${esc(l.title)}</div>
        <div class="e-meta">${esc(fmtDate(l.date||l.added))}${l.venue?.name?` • ${esc(l.venue.name)}`:''}</div>
      </div>`).join('');
    // Plus a featured tile to punctuate the rail
    return `
    <section class="edl-section">
      <div class="edl-head"><div class="edl-title">8. Timeline Rail</div><div class="edl-desc">Chronological rail with a featured card accent</div></div>
      <div class="mag" style="align-items:start;">
        <div class="rail">${rows}</div>
        ${tile(items[0])}
      </div>
    </section>`;
  }

  // Helper: tile HTML
  function tile(l,opts={}){
    if(!l) return '';
    const cls = opts.cls? ` ${opts.cls}` : '';
    const img = imgFor(l);
    const date = fmtDate(l.date||l.added);
    const sp = speakerText(l);
    return `
      <article class="tile${cls}">
        <div class="tile-img" style="background-image:url('${img}')"></div>
        <div class="tile-content">
          <div class="tile-title">${esc(l.title)}</div>
          <div class="tile-meta">${esc(sp)}${l.venue?.name?` • ${esc(l.venue.name)}`:''} • ${esc(date)}</div>
        </div>
      </article>`;
  }

  function composeHTML(items){
    // Ensure we have enough items by cycling if necessary
    const take = (n)=>{ const out=[]; for(let i=0;i<n;i++){ out.push(items[i%items.length]); } return out; };
    const a = take(8), b = take(6), c = take(12), d = take(10), e = take(4), f = take(3), g = take(3), h = take(6);
    return [
      secHeroSidekicks(a),
      secAsymmetric(b),
      secMasonry(c),
      secScroller(d),
      secCollage(e),
      secMagazine(f),
      secZigzag(g),
      secTimeline(h)
    ].join('\n');
  }

  onReady(async ()=>{
    applyTheme('auto');
    const root = document.getElementById('edl-root');
    const themeSel = document.getElementById('edl-theme');
    const sizeSel  = document.getElementById('edl-size');
    let data = [];
    try { data = await loadLectures(); } catch (e) { root.textContent = 'Failed to load data.'; return; }
    if(!Array.isArray(data) || data.length===0){ root.textContent='No data.'; return; }

    function render(){
      const n = parseInt(sizeSel?.value || '12', 10);
      const items = data.slice(0, Math.max(8, n));
      root.innerHTML = composeHTML(items);
    }

    themeSel?.addEventListener('change', e => applyTheme(e.target.value));
    sizeSel?.addEventListener('change', render);

    render();
  });
})();


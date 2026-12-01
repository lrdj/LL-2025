// Shared utilities for LL pages (no build step required)
(function(){
  const base = (window.__BASEURL__ || '').replace(/\/$/, '');

  const U = {
    rel(path) { return base + path; },
    byId(id) { return document.getElementById(id); },
    setText(id, text) { const el = U.byId(id); if (el) el.textContent = text; },
    setHTML(id, html) { const el = U.byId(id); if (el) el.innerHTML = html; },
    onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
      else fn();
    },
    fetchJSON(path) { return fetch(U.rel(path)).then(r => { if (!r.ok) throw new Error('HTTP '+r.status); return r.json(); }); },
    // Title of a lecture for a list or heading. A cancelled lecture is struck
    // through, as the original site showed it, and says "Cancelled" in words
    // because a strike-through alone is not announced by screen readers.
    lectureTitle(lecture) {
      // Titles are shown as text: any tags typed into one are removed and the rest is escaped.
      const raw = (lecture && lecture.title) || '';
      const title = window.__LLTEXT__ ? window.__LLTEXT__.plain(raw) : raw;
      if (!lecture || !lecture.cancelled) return title;
      return `<s class="lecture-cancelled-title">${title}</s> <strong class="lecture-cancelled-tag">Cancelled</strong>`;
    },
    // A speaker's name, linked to their page. Placeholder speakers ("TBC",
    // "Museum curatorial staff") have no page, so they are plain text.
    speakerLink(speaker) {
      const name = (speaker && speaker.name) || '';
      if (!speaker || speaker.placeholder || !speaker.uid) return `<span class="speaker-text">${name}</span>`;
      return `<a href="${U.speakerUrl(speaker)}" class="speaker-link">${name}</a>`;
    },
    // Page addresses. Records are identified by UID (lec-nim-16341 and so on),
    // never by a slug made from the title or name.
    lectureUrl(lecture) { return U.rel('/lecture/') + '?id=' + encodeURIComponent((lecture && lecture.uid) || ''); },
    speakerUrl(speaker) { return U.rel('/speaker/') + '?id=' + encodeURIComponent((speaker && speaker.uid) || ''); },
    institutionUrl(institution) { return U.rel('/institution/') + '?id=' + encodeURIComponent((institution && institution.uid) || ''); },
    // Find the record a detail page was asked for and return it, or show a
    // message in the page and return null.
    //   loader      the DataLoader object
    //   type        'lectures', 'speakers' or 'institutions'
    //   noun        'lecture', 'speaker' or 'institution', for messages
    //   urlFor      one of the three functions above
    //   describe    record -> text for a list of choices
    // An old ?slug= link that only one record used is followed straight to
    // that record. If several records shared the slug, the page lists them.
    async openRecord({ loader, type, containerId, noun, urlFor, describe }) {
      const params = new URLSearchParams(window.location.search);
      const say = (text) => U.setHTML(containerId, `<div class="error">${text}</div>`);
      if (!params.get('id') && !params.get('slug')) { say(`No ${noun} specified`); return null; }
      const uids = await loader.resolveAddress(type, params);
      const records = await loader.loadManyByUid(type, uids);
      if (records.length === 0) { say(`${noun.charAt(0).toUpperCase() + noun.slice(1)} not found. It may have been removed from the archive.`); return null; }
      if (records.length > 1) {
        const items = records.map(r => `<li><a href="${urlFor(r)}">${describe(r)}</a></li>`).join('');
        U.setHTML(containerId, `<div class="container"><div class="record-choices"><h1>Which ${noun} did you mean?</h1><p>This address was used by ${records.length} ${noun}s. Each now has its own.</p><ul>${items}</ul></div></div>`);
        return null;
      }
      // Show the lasting address in place of an old one.
      if (params.get('id') !== records[0].uid && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', urlFor(records[0]));
      }
      return records[0];
    },
    loadScript(src) { return new Promise((resolve, reject) => { const s=document.createElement('script'); s.src = src; s.onload=resolve; s.onerror=reject; document.head.appendChild(s); }); }
  };

  window.__LL__ = U;
})();

// Lecture detail page logic
(function(){
  const { onReady, byId, setHTML, rel, loadScript } = window.__LL__ || {};
  if (!onReady) return;

  onReady(() => {
    const container = byId('lecture-container');
    if (!container) return;
    loadLecture();
  });

  async function ensureLoader() {
    if (typeof DataLoader === 'undefined') {
      await loadScript(rel('/assets/data/data-loader.js'));
    }
    if (typeof DataLoader !== 'undefined') {
      DataLoader.baseUrl = rel('/assets/data');
      return true;
    }
    return false;
  }

  async function loadLecture() {
    try {
      await ensureLoader();
      const lecture = await window.__LL__.openRecord({
        loader: DataLoader, type: 'lectures', containerId: 'lecture-container', noun: 'lecture',
        urlFor: window.__LL__.lectureUrl,
        describe: l => `${l.title}${l.date ? ' (' + l.date + ')' : ''}${l.venue ? ', ' + l.venue.name : ''}`
      });
      if (!lecture) return;
      renderLecture(lecture);
    } catch (err) {
      console.error('Error loading lecture:', err);
      setHTML('lecture-container', '<div class="error">Error loading lecture</div>');
    }
  }

  function renderLecture(lecture) {
    const container = byId('lecture-container');
    if (!container) return;
    const dateStr = lecture.date ? new Date(lecture.date).toLocaleDateString('en-GB', { weekday:'long', year:'numeric', month:'long', day:'numeric' }) : 'Date TBA';
    // Organisers' text is formatted by assets/js/format-text.js. Images they embedded are served from our own copies.
    const formatText = (text) => window.__LLTEXT__.format(text, { imageBase: rel('/assets/images/sm/'), skipImageId: lecture.image_id }).html;
    const speakersHTML = (lecture.speakers && lecture.speakers.length)
      ? lecture.speakers.map(s => window.__LL__.speakerLink(s)).join(', ')
      : 'Speaker TBA';
    const topicsHTML = (lecture.topics && lecture.topics.length)
      ? lecture.topics.map(t => `<a href="${rel('/topic/')}?id=${t.id}" class="topic-tag">${t.name}</a>`).join(' ')
      : '';
    const venueHTML = lecture.venue
      ? `<a href="${window.__LL__.institutionUrl(lecture.venue)}" class="venue-link">${lecture.venue.name}</a>${lecture.venue.city ? ', ' + lecture.venue.city : ''}`
      : 'Venue TBA';
    const organizerHTML = lecture.organizer
      ? `<a href="${window.__LL__.institutionUrl(lecture.organizer)}" class="organizer-link">${lecture.organizer.name}</a>`
      : '';

    let additionalDatesHTML = '';
    if (lecture.dates && lecture.dates.length > 1) {
      additionalDatesHTML = `
        <div class="additional-dates">
          <h3>Additional Dates</h3>
          <ul class="dates-list">
            ${lecture.dates.slice(1).map(d => {
              const dStr = new Date(d.from_date).toLocaleDateString('en-GB', { year:'numeric', month:'long', day:'numeric' });
              const timeStr = d.time !== '00:00:00' ? ` at ${d.time.substring(0,5)}` : '';
              const venueStr = d.venue ? ` - ${d.venue.name}` : '';
              return `<li>${dStr}${timeStr}${venueStr}</li>`;
            }).join('')}
          </ul>
        </div>`;
    }

    // Start time of the first date. A few archive records hold a faulty time, so only a plain HH:MM is shown.
    const firstTime = lecture.dates && lecture.dates[0] && lecture.dates[0].time;
    const timeStr = (typeof firstTime === 'string' && /^\d\d:\d\d/.test(firstTime) && !firstTime.startsWith('00:00')) ? firstTime.substring(0, 5) : '';

    // Current listings gathered from an organiser's website link back to it (see scripts/import_live_listings.js).
    let sourceHTML = '';
    if (typeof lecture.source_url === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(lecture.source_url)) {
      const gathered = lecture.source_retrieved ? new Date(lecture.source_retrieved).toLocaleDateString('en-GB', { year:'numeric', month:'long', day:'numeric' }) : '';
      sourceHTML = `<div class="info-item listing-source"><strong>Listing source:</strong><div><a href="${lecture.source_url}" target="_blank" rel="noopener">The organiser's own page</a>. ${gathered ? `Details were gathered on ${gathered}. ` : ''}Check with the organiser before you travel.</div></div>`;
    }

    const imageUrl = lecture.image_id ? rel('/assets/images/sm/') + lecture.image_id + '.webp' : rel('/assets/images/supercategories/') + lecture.supercategory + '.webp';

    container.innerHTML = `
      <div class="container">
        <div class="lecture-header">
          <div class="lecture-meta">
            <span class="supercategory-badge" data-category="${lecture.supercategory}">${lecture.supercategory}</span>
            <span class="lecture-date">${dateStr}</span>
          </div>
          <h1 class="lecture-title">${window.__LL__.lectureTitle(lecture)}</h1>
          ${lecture.cancelled ? `<p class="lecture-cancelled-notice">This lecture was cancelled. The listing is kept as part of the archive.</p>` : ''}
          <div class="lecture-speakers">${speakersHTML}</div>
          ${topicsHTML ? `<div class="lecture-topics">${topicsHTML}</div>` : ''}
        </div>
        <div class="lecture-content">
          <div class="lecture-main">
            ${lecture.image_id ? `<div class="lecture-image"><img src="${imageUrl}" alt="${window.__LLTEXT__.plain(lecture.title)}" onerror="this.style.display='none'"></div>` : ''}
            ${lecture.synopsis ? `<div class="lecture-synopsis"><h2>Synopsis</h2><div class="lecture-text">${formatText(lecture.synopsis)}</div></div>` : ''}
            ${lecture.body ? `<div class="lecture-body"><h2>Description</h2><div class="lecture-text">${formatText(lecture.body)}</div></div>` : ''}
            ${lecture.additional_info ? `<div class="lecture-additional"><h3>Additional Information</h3><div class="lecture-text">${formatText(lecture.additional_info)}</div></div>` : ''}
            ${lecture.keywords ? `<div class="lecture-keywords"><strong>Keywords:</strong> ${window.__LLTEXT__.plain(lecture.keywords)}</div>` : ''}
            ${additionalDatesHTML}
          </div>
          <aside class="lecture-sidebar">
            <div class="info-box">
              <h3>Event Details</h3>
              ${timeStr ? `<div class="info-item"><strong>Time:</strong><div>${timeStr}</div></div>` : ''}
              <div class="info-item"><strong>Venue:</strong><div>${venueHTML}</div></div>
              ${organizerHTML ? `<div class="info-item"><strong>Organized by:</strong><div>${organizerHTML}</div></div>` : ''}
              ${lecture.duration ? `<div class="info-item"><strong>Duration:</strong><div>${lecture.duration} minutes</div></div>` : ''}
              ${lecture.dates && lecture.dates[0] && lecture.dates[0].ticket_cost ? `<div class="info-item"><strong>Ticket Cost:</strong><div>${lecture.dates[0].ticket_cost}</div></div>` : ''}
              ${lecture.dates && lecture.dates[0] && lecture.dates[0].ticket_info ? `<div class="info-item"><strong>Tickets:</strong><div><a href="${lecture.dates[0].ticket_info}" target="_blank" rel="noopener">Book tickets</a></div></div>` : ''}
              ${lecture.dates && lecture.dates[0] && lecture.dates[0].members_only === 'Yes' ? `<div class="info-item members-only"><strong>Members Only</strong>${lecture.dates[0].members_info ? `<div>${lecture.dates[0].members_info}</div>` : ''}</div>` : ''}
              ${sourceHTML}
            </div>
            ${lecture.venue && lecture.venue.postcode ? (()=>{
              const parts = [lecture.venue.name, lecture.venue.city, lecture.venue.postcode].filter(Boolean);
              const q = encodeURIComponent(parts.join(', '));
              const mapSrc = `https://www.google.com/maps?q=${q}&output=embed`;
              const mapHref = `https://www.google.com/maps/search/?api=1&query=${q}`;
              return `<div class=\"info-box\"><h3>Location</h3><div class=\"location-info\">${lecture.venue.name}<br>${lecture.venue.city || ''}<br>${lecture.venue.postcode}</div><div class=\"map-embed\" aria-label=\"Map location\"><iframe title=\"Map preview\" src=\"${mapSrc}\" loading=\"lazy\" referrerpolicy=\"no-referrer-when-downgrade\" allowfullscreen></iframe><div class=\"map-actions\"><a href=\"${mapHref}\" target=\"_blank\" rel=\"noopener\">View larger map</a></div></div></div>`;
            })() : ''}
          </aside>
        </div>
      </div>`;
    document.title = `${window.__LLTEXT__.text(lecture.title)} - The Lecture List`;
  }
})();


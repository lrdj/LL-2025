// Turn the text organisers typed into clean, safe HTML.
//
// The stored text is never changed. Organisers wrote plain text, sometimes
// with the Textile markup the original site offered, sometimes with their own
// HTML. This file reads all of that and produces a small, fixed set of tags:
// p, br, ul, ol, li, h3, blockquote, strong, em, cite, a and img.
//
// Safety net: after formatting, the words in the result are compared with the
// words in the original. If any word has gone missing or been added, the
// result is thrown away and the text is shown as plain paragraphs instead.
//
// Works in the browser (window.__LLTEXT__) and in Node (require), so
// scripts/check_text_formatting.js can run it over the whole archive.
(function (root) {
  'use strict';

  var OPEN = '\uE000';     // start of a placeholder for finished HTML
  var CLOSE = '\uE001';    // end of a placeholder
  var HEADING = '\uE002';  // marks a line that came from an HTML heading tag

  var ENTITIES = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d',
    ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', bull: '\u2022', middot: '\u00b7',
    pound: '\u00a3', euro: '\u20ac', copy: '\u00a9', reg: '\u00ae', trade: '\u2122', deg: '\u00b0',
    frac12: '\u00bd', frac14: '\u00bc', times: '\u00d7', laquo: '\u00ab', raquo: '\u00bb',
    eacute: '\u00e9', egrave: '\u00e8', ecirc: '\u00ea', euml: '\u00eb',
    aacute: '\u00e1', agrave: '\u00e0', acirc: '\u00e2', auml: '\u00e4', aring: '\u00e5',
    iacute: '\u00ed', icirc: '\u00ee', iuml: '\u00ef',
    oacute: '\u00f3', ocirc: '\u00f4', ouml: '\u00f6', oslash: '\u00f8',
    uacute: '\u00fa', ucirc: '\u00fb', uuml: '\u00fc',
    ccedil: '\u00e7', ntilde: '\u00f1', szlig: '\u00df',
    Eacute: '\u00c9', Ouml: '\u00d6', Uuml: '\u00dc', Auml: '\u00c4', Aring: '\u00c5', Oslash: '\u00d8'
  };

  // Numbers 128 to 159 are not characters in HTML; old Windows software used
  // them for curly quotes and dashes.
  var WINDOWS_1252 = {
    130: '\u201a', 133: '\u2026', 145: '\u2018', 146: '\u2019', 147: '\u201c', 148: '\u201d',
    149: '\u2022', 150: '\u2013', 151: '\u2014', 153: '\u2122'
  };

  // Textile image: !address!. Before the address there may be < or > to sit it left or right, and a
  // class name in brackets. After it there may be a size such as 384x234 and alt text in brackets.
  //   !/assets/images/974.jpg!     !< /assets/images/974.jpg!     !(bodypicleft)http://… 144x145 (C Elegans)!
  var TEXTILE_IMAGE = /!([<>=]?) *(?:\(([\w -]{1,40})\))? *([^\s!()<>"]+\.(?:jpe?g|png|gif))(?: +\d{1,4}x\d{1,4})?(?: *\(([^)\n]*)\))?!/gi;
  // The redaction leaves this marker where contact details were. Where it replaced both halves of a
  // link, or several details in a row, one marker is enough.
  var MARKER = '\\[contact details removed\\]';
  var MARKER_LINK = new RegExp('"' + MARKER + '":' + MARKER, 'g');
  var MARKER_RUN = new RegExp('(' + MARKER + ')(?:[^\\p{L}\\p{N}\\n]{0,3}' + MARKER + ')+', 'gu');
  function tidyMarkers(s) { return s.replace(MARKER_LINK, '[contact details removed]').replace(MARKER_RUN, '$1'); }
  var TEXTILE_LINK = /"([^"\n]{1,200})":((?:https?:\/\/|www\.)[^\s<>"\uE000\uE001]+)/g;
  var KNOWN_TAGS = /<\/?(?:a|em|i|strong|b|cite|br|p|hr|ul|ol|li|div|span|h[1-6])\b[^>]*>/gi;
  var OWN_IMAGE = /^(?:https?:\/\/(?:www\.)?lecturelist\.org)?\/assets\/images\/(\d+)\.(?:jpe?g|png|gif)$/i;

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function decodeEntities(text) {
    return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/gi, function (whole, name) {
      if (name.charAt(0) === '#') {
        var hex = name.charAt(1) === 'x' || name.charAt(1) === 'X';
        var code = hex ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
        if (WINDOWS_1252[code]) return WINDOWS_1252[code];
        if (!isFinite(code) || code > 0x10ffff || (code < 32 && code !== 10) || (code >= 127 && code <= 159) || (code >= 0xe000 && code <= 0xf8ff)) return ' ';
        return String.fromCodePoint(code);
      }
      return Object.prototype.hasOwnProperty.call(ENTITIES, name) ? ENTITIES[name] : whole;
    });
  }

  // One kind of line break, no control characters, no characters this file uses as markers.
  function normalise(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n?/g, '\n')
      .replace(/[\uE000-\uF8FF]/g, '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
      .replace(/[\t\u00a0]/g, ' ');
  }

  // Letters and digits only, for comparing what went in with what came out.
  function wordsOnly(text) {
    return String(text).replace(/[^\p{L}\p{N}]+/gu, '');
  }

  // The words a reader should see, worked out from the original text by a
  // separate, simpler route than the formatter takes.
  function expectedWords(text) {
    var s = tidyMarkers(normalise(text));
    s = s.replace(/<img\b[^>]*>/gi, ' ').replace(TEXTILE_IMAGE, ' ');
    s = s.replace(KNOWN_TAGS, ' ');
    s = s.replace(TEXTILE_LINK, function (whole, label) { return label + ' '; });
    s = decodeEntities(s);
    s = s.replace(/(^|\n)[ ]*(?:h[1-6]|bq)\.[ ]+/g, '$1');
    return wordsOnly(s);
  }

  // The words a reader will see in a piece of HTML this file produced.
  function visibleWords(html) {
    var s = String(html)
      .replace(/<li value="(\d+)">/g, ' $1 ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    return wordsOnly(s);
  }

  function attribute(tag, name) {
    var m = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag);
    return m ? (m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]) : '';
  }

  // Punctuation at the end of a web address belongs to the sentence, not the address.
  function splitTrailing(url) {
    var m = /[.,;:!?'")\]\u2019\u201d]+$/.exec(url);
    if (!m) return [url, ''];
    var cut = m.index;
    // Keep a closing bracket that matches an opening one inside the address.
    var body = url.slice(0, cut), tail = m[0];
    while (tail.charAt(0) === ')' && (body.split('(').length > body.split(')').length)) { body += ')'; tail = tail.slice(1); }
    return [body, tail];
  }

  function webAddress(raw) {
    var url = decodeEntities(String(raw || '')).trim();
    if (/^www\./i.test(url)) url = 'http://' + url;
    return /^https?:\/\/[^\s]+\.[^\s]+/i.test(url) ? url : '';
  }

  // Bold and italics typed the Textile way, applied to text that is already escaped.
  function inlineMarks(escaped) {
    return escaped
      .replace(/(^|[\s(])\*(?=\S)([^*\n]{0,120}?\S)\*(?=$|[\s.,;:!?)])/g, '$1<strong>$2</strong>')
      .replace(/(^|[\s(])_(?=\S)([^_\n]{0,120}?\S)_(?=$|[\s.,;:!?)])/g, '$1<em>$2</em>');
  }

  function rich(text, options) {
    var tokens = [];
    function token(html) { tokens.push(html); return OPEN + (tokens.length - 1) + CLOSE; }

    function image(src, alt, side) {
      var own = OWN_IMAGE.exec(String(src || '').trim());
      if (!own) return ' ';                                           // images on other sites are left out
      if (options.skipImageId != null && String(options.skipImageId) === own[1]) return ' '; // already shown at the top of the page
      var cls = 'lecture-inline-image' + (side === '<' ? ' lecture-inline-image-left' : side === '>' ? ' lecture-inline-image-right' : '');
      return token('<img class="' + cls + '" src="' + escapeHtml((options.imageBase || '') + own[1] + '.webp') +
        '" alt="' + escapeHtml(decodeEntities(alt || '')) + '" loading="lazy" onerror="this.style.display=\'none\'">');
    }

    function link(rawUrl, label) {
      var url = webAddress(rawUrl);
      var shown = String(label || '').replace(/<[^>]*>/g, ' ');
      if (!url) return shown;                                         // not a web address: keep the words, drop the link
      if (!shown.replace(new RegExp('[\\s' + OPEN + CLOSE + '\\d]', 'g'), '')) return shown;  // a link around nothing to read, or around an image only
      return token('<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">') + shown + token('</a>');
    }

    var s = tidyMarkers(normalise(text));

    // Images, typed as HTML or as Textile.
    s = s.replace(/<img\b[^>]*>/gi, function (tag) { return image(attribute(tag, 'src'), attribute(tag, 'alt')); });
    s = s.replace(TEXTILE_IMAGE, function (whole, side, cls, src, alt) {
      if (!side && cls) side = /left/i.test(cls) ? '<' : /right/i.test(cls) ? '>' : '';
      return image(src, alt, side);
    });

    // HTML that shapes the text becomes the plain-text equivalent, and is then read like the rest.
    s = s.replace(/<br\b[^>]*>/gi, '\n')
         .replace(/<\/?(?:p|div|ul|ol)\b[^>]*>|<hr\b[^>]*>/gi, '\n\n')
         .replace(/<li\b[^>]*>/gi, '\n* ')
         .replace(/<\/li\b[^>]*>/gi, '\n')
         .replace(/<h[1-6]\b[^>]*>/gi, '\n\n' + HEADING)
         .replace(/<\/h[1-6]\b[^>]*>/gi, '\n\n')
         .replace(/<\/?span\b[^>]*>/gi, ' ');

    // Links, typed as HTML or as Textile.
    s = s.replace(/<a\b([^>]*)>((?:(?!\n\n)[\s\S])*?)<\/a\s*>/gi, function (whole, attrs, inner) { return link(attribute('<a ' + attrs + '>', 'href'), inner); });
    s = s.replace(TEXTILE_LINK, function (whole, label, address) {
      var parts = splitTrailing(address);
      return link(parts[0], label) + parts[1];
    });

    // Emphasis typed as HTML, where the opening and closing tags pair up inside one paragraph.
    [['em|i', 'em'], ['strong|b', 'strong'], ['cite', 'cite']].forEach(function (pair) {
      var re = new RegExp('<(?:' + pair[0] + ')\\b[^>]*>((?:(?!\\n\\n)[\\s\\S])*?)<\\/(?:' + pair[0] + ')\\s*>', 'gi');
      s = s.replace(re, function (whole, inner) { return token('<' + pair[1] + '>') + inner + token('</' + pair[1] + '>'); });
    });
    s = s.replace(KNOWN_TAGS, ' ');                                   // any of these left over had no partner

    s = decodeEntities(s);

    // Web addresses typed as plain text.
    s = s.replace(/(^|[\s(\[\uE001])((?:https?:\/\/|www\.)[^\s<>"\uE000\uE001]+)/gi, function (whole, before, address) {
      var parts = splitTrailing(address);
      var url = webAddress(parts[0]);
      if (!url) return whole;
      return before + token('<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">') + parts[0] + token('</a>') + parts[1];
    });

    // Blocks: a blank line separates them.
    var segments = [];
    s.split(/\n[ ]*(?:\n[ ]*)+/).forEach(function (block) {
      var lines = block.split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).filter(function (l) { return l.trim() !== ''; });
      var paragraph = null, list = null;
      function closeParagraph() { if (paragraph) { segments.push(paragraph); paragraph = null; } }
      function closeList() { if (list) { segments.push(list); list = null; } }

      lines.forEach(function (line) {
        var m;
        if (line.indexOf(HEADING) === 0 || (m = /^ *h[1-6]\. +(\S.*)$/.exec(line))) {
          closeParagraph(); closeList();
          segments.push({ type: 'heading', text: m ? m[1] : line.slice(1) });
          return;
        }
        if ((m = /^ *bq\. +(\S.*)$/.exec(line))) {
          closeParagraph(); closeList();
          segments.push({ type: 'quote', lines: [m[1]] });
          return;
        }
        if ((m = /^ *(?:\*{1,2}|[-\u2022\u00b7\u25aa\u25cf\u25e6\u25a0\u2023\u2043\u2013\u2014]) +(\S.*)$/.exec(line))) {
          closeParagraph();
          if (!list || list.type !== 'ul') { closeList(); list = { type: 'ul', items: [], raw: [] }; }
          list.items.push({ text: m[1] }); list.raw.push(line);
          return;
        }
        if ((m = /^ *(?:(\d{1,2})[.)]|#{1,2}) +(\S.*)$/.exec(line))) {
          closeParagraph();
          if (!list || list.type !== 'ol') { closeList(); list = { type: 'ol', items: [], raw: [] }; }
          list.items.push({ text: m[2], number: m[1] ? parseInt(m[1], 10) : null }); list.raw.push(line);
          return;
        }
        // A wrapped line belongs to the list item above it.
        if (list && (/^ /.test(line) || /^[a-z(]/.test(line))) {
          list.items[list.items.length - 1].text += ' ' + line.trim();
          list.raw[list.raw.length - 1] += '\n' + line;
          return;
        }
        closeList();
        if (!paragraph) paragraph = { type: 'p', lines: [] };
        paragraph.lines.push(line.trim());
      });
      closeParagraph(); closeList();
    });

    // List items separated by blank lines are still one list.
    var merged = [];
    segments.forEach(function (seg) {
      var last = merged[merged.length - 1];
      if (last && (seg.type === 'ul' || seg.type === 'ol') && last.type === seg.type) {
        last.items = last.items.concat(seg.items); last.raw = last.raw.concat(seg.raw);
      } else merged.push(seg);
    });

    // A lone dash or number is not a list. Numbered lists must count up by one.
    merged = merged.map(function (seg) {
      if (seg.type !== 'ul' && seg.type !== 'ol') return seg;
      var ok = seg.items.length >= 2;
      if (ok && seg.type === 'ol') {
        var numbered = seg.items.filter(function (i) { return i.number != null; });
        if (numbered.length && numbered.length !== seg.items.length) ok = false;
        for (var i = 1; ok && i < numbered.length; i++) if (numbered[i].number !== numbered[i - 1].number + 1) ok = false;
      }
      return ok ? seg : { type: 'p', lines: seg.raw.join('\n').split('\n').map(function (l) { return l.trim(); }) };
    });

    function inline(text) { return inlineMarks(escapeHtml(text)); }

    var html = merged.map(function (seg) {
      if (seg.type === 'heading') return '<h3 class="lecture-text-heading">' + inline(seg.text) + '</h3>';
      if (seg.type === 'quote') return '<blockquote>' + seg.lines.map(inline).join('<br>\n') + '</blockquote>';
      if (seg.type === 'ul') return '<ul>\n' + seg.items.map(function (i) { return '<li>' + inline(i.text) + '</li>'; }).join('\n') + '\n</ul>';
      if (seg.type === 'ol') return '<ol>\n' + seg.items.map(function (i) { return (i.number != null ? '<li value="' + i.number + '">' : '<li>') + inline(i.text) + '</li>'; }).join('\n') + '\n</ol>';
      return '<p>' + seg.lines.map(inline).join('<br>\n') + '</p>';
    }).join('\n');

    return html.replace(new RegExp(OPEN + '(\\d+)' + CLOSE, 'g'), function (whole, n) { return tokens[+n]; });
  }

  // Plain paragraphs and line breaks only. Everything is shown exactly as typed.
  function basic(text) {
    return normalise(text).split(/\n[ ]*(?:\n[ ]*)+/)
      .map(function (block) { return block.split('\n').map(function (l) { return escapeHtml(l.trim()); }).filter(Boolean).join('<br>\n'); })
      .filter(Boolean)
      .map(function (block) { return '<p>' + block + '</p>'; })
      .join('\n');
  }

  // Format a description or synopsis.
  //   options.imageBase     folder that holds the site's images, ending in "/"
  //   options.skipImageId   number of an image the page already shows
  // Returns { html, mode } where mode is 'rich', or 'basic' if the safety net caught a difference.
  function format(text, options) {
    if (text == null || String(text).trim() === '') return { html: '', mode: 'empty' };
    var html;
    try {
      html = rich(text, options || {});
      if (visibleWords(html) === expectedWords(text)) return { html: html, mode: 'rich' };
    } catch (e) { /* fall through to the plain version */ }
    return { html: basic(text), mode: 'basic' };
  }

  // One line of plain text with tags and markup removed: for titles, card
  // snippets and attributes. Not escaped; use plain() to put it in a page.
  function text(value, max) {
    var s = tidyMarkers(normalise(value)).replace(/<img\b[^>]*>/gi, ' ').replace(TEXTILE_IMAGE, ' ').replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
    s = decodeEntities(s).replace(/\s+/g, ' ').trim();
    if (max && s.length > max) s = s.slice(0, max).replace(/\s+\S*$/, '') + '\u2026';
    return s;
  }

  function plain(value, max) { return escapeHtml(text(value, max)); }

  var api = { format: format, plain: plain, text: text, escapeHtml: escapeHtml, decodeEntities: decodeEntities, basic: basic };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.__LLTEXT__ = api;
})(typeof window !== 'undefined' ? window : null);

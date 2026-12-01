// Data loader helper for chunked JSON files.
//
// Records are looked up by UID, such as lec-nim-16341, spk-nim-15758 or
// org-nim-704. Each *_index.json file maps a UID to the number of the chunk
// file that holds the record, so a page fetches one chunk, not the whole set.
const DataLoader = {
  baseUrl: '/assets/data',

  // type is 'lectures', 'speakers' or 'institutions'
  PREFIX: { lectures: 'lec', speakers: 'spk', institutions: 'org' },

  // Cache for loaded data
  _cache: {},

  async _fetchJson(name) {
    if (this._cache[name]) return this._cache[name];
    const response = await fetch(`${this.baseUrl}/${name}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${name}.json`);
    const data = await response.json();
    this._cache[name] = data;
    return data;
  },

  loadIndex(type) { return this._fetchJson(`${type}_index`); },
  loadChunk(type, chunkId) { return this._fetchJson(`${type}_${chunkId}`); },

  // One record by UID. Returns null if there is no such record.
  async loadByUid(type, uid) {
    const index = await this.loadIndex(type);
    const chunkId = index[uid];
    if (chunkId === undefined) return null;
    const chunk = await this.loadChunk(type, chunkId);
    return chunk.find(item => item.uid === uid) || null;
  },

  loadLecture(uid) { return this.loadByUid('lectures', uid); },
  loadSpeaker(uid) { return this.loadByUid('speakers', uid); },
  loadInstitution(uid) { return this.loadByUid('institutions', uid); },

  // Several records by UID, fetching only the chunks needed. Keeps the order asked for.
  async loadManyByUid(type, uids) {
    if (!Array.isArray(uids) || uids.length === 0) return [];
    const index = await this.loadIndex(type);
    const wanted = new Map(); // chunk number -> Set of UIDs
    for (const uid of uids) {
      const chunkId = index[uid];
      if (chunkId === undefined) continue;
      if (!wanted.has(chunkId)) wanted.set(chunkId, new Set());
      wanted.get(chunkId).add(uid);
    }
    const found = new Map();
    for (const [chunkId, set] of wanted.entries()) {
      const chunk = await this.loadChunk(type, chunkId);
      for (const item of chunk) if (set.has(item.uid)) found.set(item.uid, item);
    }
    return uids.map(uid => found.get(uid)).filter(Boolean);
  },

  loadLecturesByUids(uids) { return this.loadManyByUid('lectures', uids); },

  // Load all lectures (for browse/search - still large!)
  loadAllLectures() { return this._fetchJson('lectures'); },

  // Work out which record a page address is asking for.
  //
  //   ?id=lec-nim-16341        the lasting form
  //   ?id=704                  a bare number, as old institution links used
  //   ?slug=conway-hall        an old link; looked up in legacy_slugs_<type>.json
  //
  // Returns a list of UIDs: one in the normal case, several when an old slug
  // was shared by more than one record, none when nothing matches.
  async resolveAddress(type, params) {
    return this._followMerges(type, await this._addressToUids(type, params));
  },

  // Duplicate institutions were folded into one record. If an address names a
  // duplicate, open the record that was kept. merged_institutions.json is only
  // fetched when a UID is not in the index, so normal visits do not load it.
  async _followMerges(type, uids) {
    if (type !== 'institutions' || uids.length === 0) return uids;
    const index = await this.loadIndex(type);
    if (uids.every(uid => index[uid] !== undefined)) return uids;
    let merged;
    try { merged = await this._fetchJson('merged_institutions'); } catch (_) { return uids; }
    return [...new Set(uids.map(uid => (index[uid] === undefined && merged[uid]) || uid))];
  },

  async _addressToUids(type, params) {
    const id = (params.get('id') || '').trim();
    if (id) {
      if (/^\d+$/.test(id)) return [`${this.PREFIX[type]}-nim-${id}`];
      return [id];
    }
    const slug = (params.get('slug') || '').trim();
    if (!slug) return [];
    let lookup;
    try { lookup = await this._fetchJson(`legacy_slugs_${type}`); } catch (_) { return []; }
    const match = lookup[slug];
    if (!match) return [];
    return Array.isArray(match) ? match : [match];
  }
};

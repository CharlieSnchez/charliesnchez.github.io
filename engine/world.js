// Beast Runtime — World state & secrets
//
// vars: what this run has done (outcomes, health, dawn…) — drives branches and visuals.
// secrets: collectibles found across runs, persisted on the device (the original's "Secrets" screen).

export class World {
  constructor(slug, defaults = {}) {
    this.slug = slug;
    this.defaults = defaults;
    this.vars = { ...defaults };
    this.listeners = new Set();
    this.secrets = new Set(this._load());
  }

  get(k) { return this.vars[k]; }
  set(k, v) { if (this.vars[k] === v) return; this.vars[k] = v; this.listeners.forEach((f) => f(k, v)); }
  reset() { this.vars = { ...this.defaults }; this.listeners.forEach((f) => f('*', null)); }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }

  /** Unlock a collectible. Returns true if it's new. */
  unlock(id) {
    if (this.secrets.has(id)) return false;
    this.secrets.add(id); this._save(); return true;
  }
  has(id) { return this.secrets.has(id); }

  _key() { return `ba.secrets.${this.slug}`; }
  _load() { try { return JSON.parse(localStorage.getItem(this._key()) || '[]'); } catch (e) { return []; } }
  _save() { try { localStorage.setItem(this._key(), JSON.stringify([...this.secrets])); } catch (e) { /* storage unavailable */ } }
}

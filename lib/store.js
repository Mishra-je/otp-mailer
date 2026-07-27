/**
 * In-memory OTP store with automatic expiry cleanup.
 *
 * NOTE: This is memory-based, so it only works within a single process.
 * If you run multiple server instances/containers, replace this with a
 * shared store (Redis, DB, etc.) before using in production at scale.
 */
class OtpStore {
  constructor() {
    this.store = new Map();
  }

  /**
   * @param {string} key - usually the email address
   * @param {object} value - data to store (e.g. { otp, expiry })
   * @param {number} [ttlMs] - if provided, auto-deletes the key after ttlMs
   */
  set(key, value, ttlMs) {
    const existing = this.store.get(key);
    if (existing && existing.timer) {
      clearTimeout(existing.timer);
    }

    let timer = null;
    if (ttlMs) {
      timer = setTimeout(() => {
        this.store.delete(key);
      }, ttlMs);
      // Don't let this timer keep the Node process alive
      if (typeof timer.unref === "function") timer.unref();
    }

    this.store.set(key, { ...value, timer });
  }

  get(key) {
    return this.store.get(key);
  }

  delete(key) {
    const existing = this.store.get(key);
    if (existing && existing.timer) clearTimeout(existing.timer);
    return this.store.delete(key);
  }

  has(key) {
    return this.store.has(key);
  }

  size() {
    return this.store.size;
  }
}

module.exports = new OtpStore();

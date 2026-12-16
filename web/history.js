/* Bounded in-memory edit history shared by typing, clearing and rule actions. */
(function (root) {
  'use strict';
  class TextHistory {
    constructor(initial, { maxEntries = 100, maxChars = 6000000 } = {}) {
      this.items = [{ ...initial }]; this.index = 0;
      this.maxEntries = maxEntries; this.maxChars = maxChars;
      this.group = ''; this.time = 0;
    }
    get current() { return { ...this.items[this.index] }; }
    get canUndo() { return this.index > 0; }
    get canRedo() { return this.index + 1 < this.items.length; }
    updateView(view) {
      const item = this.items[this.index];
      if (view.text === item.text) Object.assign(item, view);
    }
    commit(view, group = '', now = Date.now()) {
      if (view.text === this.items[this.index].text) { this.updateView(view); this.group = ''; return false; }
      const merge = group && group === this.group && now - this.time < 750 && this.index > 0 && !this.canRedo;
      this.items = this.items.slice(0, this.index + 1);
      if (merge) this.items[this.index] = { ...view };
      else { this.items.push({ ...view }); this.index++; }
      this.group = group; this.time = now;
      let chars = this.items.reduce((n, item) => n + item.text.length, 0);
      while (this.items.length > 2 && (this.items.length > this.maxEntries || chars > this.maxChars)) {
        chars -= this.items[0].text.length; this.items.shift(); this.index--;
      }
      return true;
    }
    undo() { this.group = ''; if (this.canUndo) this.index--; return this.current; }
    redo() { this.group = ''; if (this.canRedo) this.index++; return this.current; }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = TextHistory;
  else root.TextHistory = TextHistory;
})(globalThis);

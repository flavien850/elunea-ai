'use strict';

(function attachEluneaPromptRefinementGuard(root) {
  const WORD_CHARACTER = /[\p{L}\p{N}_]/u;
  const PROTECTED_PATTERNS = [
    { kind: 'code', wholeWord: false, regex: /```[\s\S]*?```|`[^`\n]+`/g },
    { kind: 'url', wholeWord: false, regex: /https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+/giu },
    { kind: 'email', wholeWord: false, regex: /[\w.+-]+@[\w.-]+\.[A-Z]{2,}/giu },
    { kind: 'quoted text', wholeWord: false, regex: /«[^»\n]{1,500}»|“[^”\n]{1,500}”|„[^”\n]{1,500}”|"[^"\n]{1,500}"|'[^'\n]{1,500}'/g },
    { kind: 'UUID', wholeWord: true, regex: /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/giu },
    { kind: 'file path', wholeWord: false, regex: /(?:[\p{L}\d._-]+\/)*[\p{L}\d][\p{L}\d._-]*\.(?:ino|js|mjs|cjs|ts|tsx|jsx|py|html?|css|json|ya?ml|md|pdf|docx?|xlsx?|pptx?|zip|svg|csv|sql|txt)\b/giu },
    { kind: 'identifier', wholeWord: true, regex: /\b[A-Z][A-Z0-9_-]{1,}\b/g },
    { kind: 'number or measurement', wholeWord: true, regex: /(?<![\p{L}\d])[-+]?\d+(?:[.,:/-]\d+)*(?:\s*(?:%|€|\$|°[CF]|µ?[munpkMG]?A|V|kV|mV|kΩ|Ω|mm|cm|m|km|kg|g|Hz|kHz|MHz|GHz|ms|s|min|h|W|kW|Wh|kWh|Mo|Go|px|dpi))?(?![\p{L}\d])/giu }
  ];

  function extractProtectedFragments(value) {
    const source = String(value || '');
    const fragments = new Map();
    for (const descriptor of PROTECTED_PATTERNS) {
      descriptor.regex.lastIndex = 0;
      for (const match of source.matchAll(descriptor.regex)) {
        const fragment = match[0];
        if (!fragment) continue;
        const key = `${descriptor.kind}\u0000${fragment}`;
        const current = fragments.get(key);
        if (current) current.count += 1;
        else fragments.set(key, { kind: descriptor.kind, value: fragment, count: 1, wholeWord: descriptor.wholeWord });
      }
    }
    return Array.from(fragments.values());
  }

  function countOccurrences(text, fragment, wholeWord) {
    let count = 0;
    let index = text.indexOf(fragment);
    while (index !== -1) {
      const before = index > 0 ? text[index - 1] : '';
      const after = text[index + fragment.length] || '';
      const bounded = !wholeWord || (!WORD_CHARACTER.test(before) && !WORD_CHARACTER.test(after));
      if (bounded) count += 1;
      index = text.indexOf(fragment, index + Math.max(1, fragment.length));
    }
    return count;
  }

  function checkDetails(original, refined) {
    const source = String(original || '');
    const candidate = String(refined || '');
    if (!source.trim() || !candidate.trim()) return { ok: false, missing: [], reason: 'empty-prompt' };

    const missing = [];
    for (const fragment of extractProtectedFragments(source)) {
      const found = countOccurrences(candidate, fragment.value, fragment.wholeWord);
      if (found < fragment.count) missing.push({ kind: fragment.kind, value: fragment.value, required: fragment.count, found });
    }
    return { ok: missing.length === 0, missing, reason: missing.length ? 'protected-detail-missing' : null };
  }

  function preservesDetails(original, refined) {
    return checkDetails(original, refined).ok;
  }

  const api = Object.freeze({ checkDetails, extractProtectedFragments, preservesDetails });
  if (root) root.EluneaPromptRefinementGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

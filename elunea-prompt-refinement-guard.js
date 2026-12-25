'use strict';

(function attachEluneaPromptRefinementGuard(root) {
  function preservesDetails(original, refined) {
    const source = String(original || '');
    const candidate = String(refined || '');
    if (!source.trim() || !candidate.trim()) return false;

    const protectedPatterns = [
      /```[\s\S]*?```|`[^`\n]+`/g,
      /https?:\/\/[^\s<>"'`]+/giu,
      /«[^»\n]{1,300}»|“[^”\n]{1,300}”|„[^”\n]{1,300}”|"[^"\n]{1,300}"|'[^'\n]{1,300}'/g,
      /\b[A-Z][A-Z0-9_-]{1,}\b/g,
      /(?<![\p{L}\d])[-+]?\d+(?:[.,:/-]\d+)*(?:\s*(?:%|€|\$|°[CF]|V|mA|A|kΩ|Ω|mm|cm|m|kg|g|Hz|kHz|MHz|GHz|ms|s|W|kW|Wh|kWh|Mo|Go|px|dpi))?(?![\p{L}\d])/giu,
      /(?:[\p{L}\d._-]+\/)*[\p{L}\d][\p{L}\d._-]*\.(?:ino|js|mjs|cjs|ts|tsx|jsx|py|html?|css|json|ya?ml|md|pdf|docx?|xlsx?|pptx?|zip|svg|csv|sql|txt)\b/giu,
      /\b\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre|january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\b/giu,
      /\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre|january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+\d{4})?\b/giu
    ];

    const protectedFragments = new Map();
    for (const pattern of protectedPatterns) {
      for (const match of source.matchAll(pattern)) {
        if (match[0]) protectedFragments.set(match[0], (protectedFragments.get(match[0]) || 0) + 1);
      }
    }

    function countOccurrences(fragment) {
      let count = 0;
      let index = candidate.indexOf(fragment);
      while (index !== -1) {
        if (/^[-+]?\d+(?:[.,:/-]\d+)*$/.test(fragment)) {
          const before = index > 0 ? candidate[index - 1] : '';
          const after = candidate[index + fragment.length] || '';
          if (/[\p{L}\d]/u.test(before) || /[\p{L}\d]/u.test(after)) {
            index = candidate.indexOf(fragment, index + 1);
            continue;
          }
        }
        count += 1;
        index = candidate.indexOf(fragment, index + fragment.length);
      }
      return count;
    }

    return Array.from(protectedFragments).every(([fragment, requiredCount]) => countOccurrences(fragment) >= requiredCount);
  }

  const api = Object.freeze({ preservesDetails });
  if (root) root.EluneaPromptRefinementGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

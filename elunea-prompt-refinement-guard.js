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
      /(?:[\p{L}\d._-]+\/)*[\p{L}\d][\p{L}\d._-]*\.(?:ino|js|mjs|cjs|ts|tsx|jsx|py|html?|css|json|ya?ml|md|pdf|docx?|xlsx?|pptx?|zip|svg|csv|sql|txt)\b/giu
    ];

    const protectedFragments = new Set();
    for (const pattern of protectedPatterns) {
      for (const match of source.matchAll(pattern)) {
        if (match[0]) protectedFragments.add(match[0]);
      }
    }

    function containsProtectedFragment(fragment) {
      if (!/^[-+]?\d+(?:[.,:/-]\d+)*$/.test(fragment)) return candidate.includes(fragment);
      let index = candidate.indexOf(fragment);
      while (index !== -1) {
        const before = index > 0 ? candidate[index - 1] : '';
        const after = candidate[index + fragment.length] || '';
        if (!/[\p{L}\d]/u.test(before) && !/[\p{L}\d]/u.test(after)) return true;
        index = candidate.indexOf(fragment, index + 1);
      }
      return false;
    }

    return Array.from(protectedFragments).every(containsProtectedFragment);
  }

  const api = Object.freeze({ preservesDetails });
  if (root) root.EluneaPromptRefinementGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

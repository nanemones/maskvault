// MaskVault Core Engine — 100% local, zero-dependency reversible PII anonymizer.
// Supports English, Japanese, Traditional Chinese (Taiwan), and Spanish PII patterns,
// plus custom terms and CSV batch anonymization/restoration.

const BUILTIN_RULES = [
  { type: "API_KEY", regex: /\b(?:sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})\b/g },
  { type: "EMAIL", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: "CREDIT_CARD", regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g },
  { type: "IBAN", regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g },
  // Taiwan National ID (e.g., A123456789)
  { type: "TW_ID", regex: /\b[A-Z][1289]\d{8}\b/g },
  // Taiwan Mobile Phone (09XX-XXX-XXX or 09XXXXXXXX)
  { type: "TW_PHONE", regex: /\b09\d{2}[-\s]?\d{3}[-\s]?\d{3}\b/g },
  // Japanese Phone (090/080/070/03/06 etc.)
  { type: "JP_PHONE", regex: /\b0(?:[789]0|[1-9]\d{1,3})[-‐−]\d{2,4}[-‐−]\d{4}\b/g },
  // Japanese Postal Code (〒123-4567)
  { type: "JP_ZIP", regex: /〒\s?\d{3}-\d{4}/g },
  // Spanish DNI / NIE (12345678A or X1234567A)
  { type: "ES_DNI", regex: /\b(?:[XYZ]\d{7}|\d{8})[-\s]?[A-HJ-NP-TV-Z]\b/g },
  // US SSN (123-45-6789)
  { type: "US_SSN", regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  // International phone (+XX ...)
  { type: "INTL_PHONE", regex: /\+\d{1,3}[-\s.]?\(?\d{1,4}\)?[-\s.]?\d{2,4}[-\s.]?\d{3,4}/g },
  // IPv4 address
  { type: "IP", regex: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g },
]

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function maskText(input, options = {}) {
  const {
    customTerms = [],
    existingMap = null,
    enabledTypes = null, // null = all
  } = options

  let text = String(input ?? "")
  const valueToToken = new Map()
  const tokenToValue = {}
  const typeCounters = {}

  if (existingMap && typeof existingMap === "object") {
    for (const [token, val] of Object.entries(existingMap)) {
      tokenToValue[token] = val
      valueToToken.set(val, token)
      const m = token.match(/^\[([A-Z0-9_]+)_(\d+)\]$/)
      if (m) {
        typeCounters[m[1]] = Math.max(typeCounters[m[1]] || 0, Number(m[2]))
      }
    }
  }

  function getOrCreateToken(type, rawValue) {
    if (valueToToken.has(rawValue)) return valueToToken.get(rawValue)
    typeCounters[type] = (typeCounters[type] || 0) + 1
    const token = `[${type}_${typeCounters[type]}]`
    valueToToken.set(rawValue, token)
    tokenToValue[token] = rawValue
    return token
  }

  let matchCount = 0

  // 1. Custom terms first (longest first to avoid partial overlap)
  const cleanedCustom = customTerms
    .map((t) => String(t).trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)

  for (const term of cleanedCustom) {
    const rx = new RegExp(escapeRegex(term), "g")
    text = text.replace(rx, (m) => {
      matchCount++
      return getOrCreateToken("CUSTOM", m)
    })
  }

  // 2. Built-in multilingual PII rules
  for (const rule of BUILTIN_RULES) {
    if (enabledTypes && !enabledTypes.includes(rule.type)) continue
    text = text.replace(rule.regex, (m) => {
      // Avoid double-masking inside already created tokens
      if (m.startsWith("[") && m.endsWith("]")) return m
      matchCount++
      return getOrCreateToken(rule.type, m)
    })
  }

  return {
    maskedText: text,
    mapping: tokenToValue,
    uniqueCount: Object.keys(tokenToValue).length,
    matchCount,
  }
}

function restoreText(maskedInput, mapping) {
  let out = String(maskedInput ?? "")
  if (!mapping || typeof mapping !== "object") return { restoredText: out, restoredCount: 0 }

  let restoredCount = 0
  // Replace longest tokens first
  const entries = Object.entries(mapping).sort((a, b) => b[0].length - a[0].length)
  for (const [token, original] of entries) {
    if (!token) continue
    const rx = new RegExp(escapeRegex(token), "g")
    out = out.replace(rx, () => {
      restoredCount++
      return original
    })
  }
  return { restoredText: out, restoredCount }
}

function maskCsv(csvContent, options = {}) {
  // Preserves CSV structure while reversibly masking every cell value consistently
  const lines = String(csvContent ?? "").split(/\r?\n/)
  let sharedMap = options.existingMap ? { ...options.existingMap } : {}
  let totalMatches = 0
  const outLines = lines.map((line, idx) => {
    if (idx === 0 && options.preserveHeader !== false) return line
    const res = maskText(line, { ...options, existingMap: sharedMap })
    sharedMap = res.mapping
    totalMatches += res.matchCount
    return res.maskedText
  })
  return {
    maskedCsv: outLines.join("\n"),
    mapping: sharedMap,
    uniqueCount: Object.keys(sharedMap).length,
    matchCount: totalMatches,
  }
}

const MaskVault = { BUILTIN_RULES, maskText, restoreText, maskCsv }

if (typeof module !== "undefined" && module.exports) {
  module.exports = MaskVault
}
if (typeof window !== "undefined") {
  window.MaskVault = MaskVault
}

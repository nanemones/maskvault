#!/usr/bin/env node
const fs = require("fs")
const { maskText, restoreText, maskCsv } = require("../docs/mask-engine")

const args = process.argv.slice(2)
const cmd = args[0]

if (!cmd || cmd === "-h" || cmd === "--help") {
  console.log(`MaskVault CLI — Offline Reversible PII Anonymizer for AI Prompts

Usage:
  npx github:nanemones/maskvault mask <inputFile> [--map vault.json] [--custom "Acme,John"] [--csv]
  npx github:nanemones/maskvault restore <maskedFile> --map vault.json`)
  process.exit(0)
}

function getFlag(name) {
  const idx = args.indexOf(name)
  return idx >= 0 ? args[idx + 1] : null
}

const filePath = args[1]
if (!filePath || !fs.existsSync(filePath)) {
  console.error("Error: input file not found.")
  process.exit(1)
}

const mapPath = getFlag("--map") || "maskvault-map.json"
const content = fs.readFileSync(filePath, "utf8")

if (cmd === "mask") {
  const customTerms = (getFlag("--custom") || "").split(",").map((s) => s.trim()).filter(Boolean)
  const existingMap = fs.existsSync(mapPath) ? JSON.parse(fs.readFileSync(mapPath, "utf8")) : {}
  const isCsv = args.includes("--csv") || filePath.endsWith(".csv")
  const res = isCsv
    ? maskCsv(content, { customTerms, existingMap })
    : maskText(content, { customTerms, existingMap })
  fs.writeFileSync(mapPath, JSON.stringify(res.mapping, null, 2), "utf8")
  process.stdout.write((isCsv ? res.maskedCsv : res.maskedText) + "\n")
  console.error(`[MaskVault] Masked ${res.matchCount} occurrences. Vault saved to ${mapPath}`)
} else if (cmd === "restore") {
  if (!fs.existsSync(mapPath)) {
    console.error(`Error: mapping file not found: ${mapPath}`)
    process.exit(1)
  }
  const mapping = JSON.parse(fs.readFileSync(mapPath, "utf8"))
  const res = restoreText(content, mapping)
  process.stdout.write(res.restoredText + "\n")
  console.error(`[MaskVault] Restored ${res.restoredCount} placeholders.`)
}

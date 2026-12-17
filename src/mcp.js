#!/usr/bin/env node
// Zero-dependency MCP stdio server for MaskVault reversible PII anonymization.
const readline = require("readline")
const { maskText, restoreText } = require("../docs/mask-engine")

const sessionVault = {}
const TOOLS = [
  {
    name: "mask_pii",
    description: "Reversibly anonymize emails, phones (US/JP/TW/INTL), national IDs (TW ID, ES DNI, US SSN), credit cards, IBANs, API keys, and custom terms in text.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string" },
        customTerms: { type: "array", items: { type: "string" } },
      },
      required: ["text"],
    },
  },
  {
    name: "restore_pii",
    description: "Restore previously masked placeholders (e.g. [EMAIL_1], [TW_ID_1]) back to their original values from the local session vault.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string" },
      },
      required: ["text"],
    },
  },
]

function handleRequest(msg) {
  const { id, method, params } = msg || {}
  if (method === "initialize") {
    return { jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "maskvault", version: "1.0.0" } } }
  }
  if (method === "notifications/initialized") return null
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } }
  if (method === "tools/call") {
    const { name, arguments: args = {} } = params || {}
    if (name === "mask_pii") {
      const res = maskText(args.text || "", { customTerms: args.customTerms || [], existingMap: sessionVault })
      Object.assign(sessionVault, res.mapping)
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: res.maskedText }] } }
    }
    if (name === "restore_pii") {
      const res = restoreText(args.text || "", sessionVault)
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: res.restoredText }] } }
    }
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } }
  }
  if (id !== undefined) return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } }
  return null
}

if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false })
  rl.on("line", (line) => {
    const trimmed = line.trim()
    if (!trimmed) return
    try {
      const res = handleRequest(JSON.parse(trimmed))
      if (res) process.stdout.write(JSON.stringify(res) + "\n")
    } catch (e) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: e.message } }) + "\n")
    }
  })
}

module.exports = { handleRequest, TOOLS }

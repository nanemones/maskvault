const { describe, it, expect } = require("bun:test")
const { maskText, restoreText, maskCsv } = require("../docs/mask-engine")
const { verifyMaskVaultLicense } = require("../docs/license")
const { handleRequest } = require("../src/mcp")

describe("MaskVault Multilingual PII Engine", () => {
  it("masks and reversibly restores EN/TW/JP/ES PII and custom terms", () => {
    const sample =
      "Client Acme Corp: ming@company.com.tw, TW ID A123456789, TW phone 0912-345-678, " +
      "JP phone 090-1234-5678 〒150-0001, ES DNI 12345678A, US SSN 123-45-6789, " +
      "API sk-proj-abc12345678901234567890."
    const masked = maskText(sample, { customTerms: ["Acme Corp"] })

    expect(masked.maskedText).not.toContain("Acme Corp")
    expect(masked.maskedText).not.toContain("ming@company.com.tw")
    expect(masked.maskedText).not.toContain("A123456789")
    expect(masked.maskedText).not.toContain("0912-345-678")
    expect(masked.maskedText).not.toContain("090-1234-5678")
    expect(masked.maskedText).not.toContain("〒150-0001")
    expect(masked.maskedText).not.toContain("12345678A")
    expect(masked.maskedText).not.toContain("123-45-6789")
    expect(masked.maskedText).not.toContain("sk-proj-abc12345678901234567890")
    expect(masked.uniqueCount).toBe(9)

    const restored = restoreText(masked.maskedText, masked.mapping)
    expect(restored.restoredText).toBe(sample)
    expect(restored.restoredCount).toBe(9)
  })

  it("uses deterministic tokens for repeated values across CSV rows", () => {
    const csv = "name,email,phone\nAlice,alice@test.io,0912-345-678\nAlice,alice@test.io,0988-111-222"
    const res = maskCsv(csv, { customTerms: ["Alice"] })
    const lines = res.maskedCsv.split("\n")
    expect(lines[0]).toBe("name,email,phone")
    expect(lines[1]).toBe("[CUSTOM_1],[EMAIL_1],[TW_PHONE_1]")
    expect(lines[2]).toBe("[CUSTOM_1],[EMAIL_1],[TW_PHONE_2]")
    expect(restoreText(res.maskedCsv, res.mapping).restoredText).toBe(csv)
  })

  it("supports MCP initialize, tools/list, mask_pii, and restore_pii round-trip", () => {
    const init = handleRequest({ jsonrpc: "2.0", id: 1, method: "initialize" })
    expect(init.result.serverInfo.name).toBe("maskvault")

    const masked = handleRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "mask_pii", arguments: { text: "Contact bob@example.com about SecretProj", customTerms: ["SecretProj"] } },
    })
    const safeText = masked.result.content[0].text
    expect(safeText).toContain("[EMAIL_1]")
    expect(safeText).toContain("[CUSTOM_1]")

    const restored = handleRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "restore_pii", arguments: { text: `Reply to ${safeText}` } },
    })
    expect(restored.result.content[0].text).toBe("Reply to Contact bob@example.com about SecretProj")
  })

  it("verifies Gumroad Pro license and rejects refunded key", async () => {
    const okFetch = async () => ({ ok: true, json: async () => ({ success: true, purchase: { email: "u@test.io" } }) })
    const badFetch = async () => ({ ok: true, json: async () => ({ success: true, purchase: { refunded: true } }) })

    expect((await verifyMaskVaultLicense("VALID-KEY", okFetch)).valid).toBe(true)
    expect((await verifyMaskVaultLicense("REFUND-KEY", badFetch)).valid).toBe(false)
  })
})

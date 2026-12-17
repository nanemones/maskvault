# MaskVault — Offline Reversible PII Anonymizer for AI Prompts

**Anonymize emails, phone numbers (US/JP/TW/INTL), national IDs (TW ID, ES DNI/NIE, US SSN), credit cards, IBANs, API keys, and custom client names 100% locally before pasting into ChatGPT, Claude, or Gemini — then restore the AI reply in 1 click.**

- **Live Web App (Zero Upload, 4 Languages):**
  - English: https://nanemones.github.io/maskvault/
  - 日本語: https://nanemones.github.io/maskvault/ja.html
  - 繁體中文: https://nanemones.github.io/maskvault/zh-tw.html
  - Español: https://nanemones.github.io/maskvault/es.html
- **Zero-Install CLI:**
  ```bash
  npx github:nanemones/maskvault mask notes.txt --custom "Acme Corp,Jane Doe" --map vault.json > safe.txt
  npx github:nanemones/maskvault restore ai-reply.txt --map vault.json
  ```
- **MCP Server (Claude Desktop / Cursor / Windsurf):**
  ```json
  {
    "mcpServers": {
      "maskvault": {
        "command": "npx",
        "args": ["-y", "--package=github:nanemones/maskvault", "maskvault-mcp"]
      }
    }
  }
  ```

## Pro License ($9.99 One-Time Universal Key)
Unlocks unlimited character length, unlimited custom glossary, and Batch CSV Anonymizer (also activates ContextPack Pro CLI/MCP):
👉 **[Get Pro on Gumroad ($9.99 once)](https://nicolastic1642.gumroad.com/l/contextpack-pro)**

// MaskVault Browser UI Controller — 100% local in-memory state (never uploads anything)
(function () {
  const FREE_CHAR_LIMIT = 5000
  const FREE_CUSTOM_LIMIT = 5
  const STORAGE_KEY = "maskvault_pro_license"

  let currentMapping = {}
  let isPro = Boolean(localStorage.getItem(STORAGE_KEY))

  const $ = (id) => document.getElementById(id)

  function updateProUi() {
    const badge = $("proBadge")
    if (badge) {
      badge.textContent = isPro ? "PRO UNLOCKED" : "FREE MODE"
      badge.style.background = isPro ? "#10b981" : "#334155"
    }
  }

  function renderVaultTable() {
    const tbody = $("vaultBody")
    if (!tbody) return
    const entries = Object.entries(currentMapping)
    if (entries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" style="color:#64748b">—</td></tr>'
      return
    }
    tbody.innerHTML = entries
      .map(([tok, val]) => `<tr><td>${escapeHtml(tok)}</td><td>${escapeHtml(val)}</td></tr>`)
      .join("")
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  }

  function setTab(name) {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === name))
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("hidden", p.id !== `pane-${name}`))
  }

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => setTab(b.dataset.tab))
  })

  $("btnMask")?.addEventListener("click", () => {
    const raw = $("inputText").value || ""
    if (!isPro && raw.length > FREE_CHAR_LIMIT) {
      $("maskStatus").textContent = `Free limit: ${FREE_CHAR_LIMIT} chars (yours: ${raw.length}). Unlock Pro ($9.99) for unlimited text & CSV batch mode.`
      return
    }
    let customTerms = ($("customTerms").value || "")
      .split(/[,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!isPro && customTerms.length > FREE_CUSTOM_LIMIT) {
      customTerms = customTerms.slice(0, FREE_CUSTOM_LIMIT)
    }

    const res = window.MaskVault.maskText(raw, { customTerms, existingMap: currentMapping })
    currentMapping = res.mapping
    $("maskedOutput").value = res.maskedText
    $("maskStatus").textContent = `Masked ${res.matchCount} occurrences (${res.uniqueCount} unique items in local vault). 0 bytes sent to any server.`
    renderVaultTable()
  })

  $("btnCopyMasked")?.addEventListener("click", async () => {
    const val = $("maskedOutput").value
    if (!val) return
    await navigator.clipboard.writeText(val)
    $("maskStatus").textContent = "Copied anonymized prompt to clipboard! Safe to paste into ChatGPT / Claude / Gemini."
  })

  $("btnClearVault")?.addEventListener("click", () => {
    currentMapping = {}
    $("maskedOutput").value = ""
    $("restoredOutput").value = ""
    $("maskStatus").textContent = "Local mapping vault cleared."
    renderVaultTable()
  })

  $("btnRestore")?.addEventListener("click", () => {
    const reply = $("aiReplyInput").value || ""
    const res = window.MaskVault.restoreText(reply, currentMapping)
    $("restoredOutput").value = res.restoredText
    $("restoreStatus").textContent = `Restored ${res.restoredCount} placeholders back to original values locally.`
  })

  $("btnCopyRestored")?.addEventListener("click", async () => {
    const val = $("restoredOutput").value
    if (!val) return
    await navigator.clipboard.writeText(val)
    $("restoreStatus").textContent = "Copied restored result to clipboard."
  })

  $("btnMaskCsv")?.addEventListener("click", async () => {
    const file = $("csvFile")?.files?.[0]
    if (!file) {
      $("csvStatus").textContent = "Please choose a .csv file first."
      return
    }
    if (!isPro) {
      $("csvStatus").textContent = "Batch CSV Anonymizer requires MaskVault / ContextPack Pro ($9.99 one-time). Activate your Gumroad key below."
      return
    }
    const text = await file.text()
    const customTerms = ($("customTerms").value || "").split(/[,，\n]/).map((s) => s.trim()).filter(Boolean)
    const res = window.MaskVault.maskCsv(text, { customTerms, existingMap: currentMapping })
    currentMapping = res.mapping
    renderVaultTable()
    const blob = new Blob([res.maskedCsv], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = file.name.replace(/\.csv$/i, "") + "-anonymized.csv"
    a.click()
    $("csvStatus").textContent = `Done! Anonymized ${res.matchCount} values in ${file.name} locally.`
  })

  $("btnActivatePro")?.addEventListener("click", async () => {
    const key = ($("licenseInput").value || "").trim()
    $("licenseStatus").textContent = "Verifying Gumroad license key..."
    const res = await window.MaskVaultLicense.verifyMaskVaultLicense(key)
    if (res.valid) {
      isPro = true
      localStorage.setItem(STORAGE_KEY, res.licenseKey)
      $("licenseStatus").textContent = "Pro activated! Unlimited text length & CSV batch anonymizer unlocked."
      updateProUi()
    } else {
      $("licenseStatus").textContent = res.error || "Invalid license key."
    }
  })

  $("btnSample")?.addEventListener("click", () => {
    $("inputText").value = $("btnSample").dataset.sample || ""
  })

  updateProUi()
  renderVaultTable()
})()

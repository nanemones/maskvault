// Gumroad Pro License Verification for MaskVault Pro (shares ContextPack Pro universal license — $9.99 one-time)
const GUMROAD_PRODUCT_ID = "JeNIUi-F8rrQ-6CQUVPrEQ=="
const GUMROAD_CHECKOUT_URL = "https://nicolastic1642.gumroad.com/l/contextpack-pro"

async function verifyMaskVaultLicense(licenseKey, fetchImpl = fetch) {
  const trimmed = (licenseKey || "").trim()
  if (!trimmed) return { valid: false, error: "Please enter a license key." }
  const body = new URLSearchParams({
    product_id: GUMROAD_PRODUCT_ID,
    license_key: trimmed,
    increment_uses_count: "false",
  })
  const resp = await fetchImpl("https://api.gumroad.com/v2/licenses/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })
  const data = await resp.json().catch(() => null)
  if (!resp.ok || !data?.success) {
    return { valid: false, error: data?.message || "Invalid license key." }
  }
  if (data.purchase?.refunded || data.purchase?.chargebacked) {
    return { valid: false, error: "License key has been refunded." }
  }
  return { valid: true, licenseKey: trimmed, email: data.purchase?.email || "" }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { GUMROAD_PRODUCT_ID, GUMROAD_CHECKOUT_URL, verifyMaskVaultLicense }
}
if (typeof window !== "undefined") {
  window.MaskVaultLicense = { GUMROAD_PRODUCT_ID, GUMROAD_CHECKOUT_URL, verifyMaskVaultLicense }
}

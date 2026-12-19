export function isLoopback(url) {
  return ["127.0.0.1", "localhost"].includes(url.hostname);
}

export function hostedRef(url) {
  return url.hostname.match(/^([a-z0-9]{20})\.supabase\.co$/)?.[1];
}

function isPublishableKey(key) {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8")).role === "anon";
  } catch {
    return false;
  }
}

export function getKenpathTestTarget(env = process.env) {
  const local = env.KENPATH_E2E_LOCAL === "1";
  const hosted = env.KENPATH_E2E_HOSTED === "1";
  if (!local && !hosted) return null;
  if (local && hosted) throw new Error("Choose one Kenpath integration mode.");

  const url = new URL(env.KENPATH_TEST_SUPABASE_URL ?? "http://invalid");
  const publishableKey = env.KENPATH_TEST_PUBLISHABLE_KEY;
  const serviceKey = env.KENPATH_TEST_SERVICE_KEY;
  if (
    url.origin !== url.href.replace(/\/$/, "") ||
    !publishableKey ||
    !serviceKey ||
    publishableKey === serviceKey
  ) {
    throw new Error("Set the test API origin and separate test API keys.");
  }
  if (local && !isLoopback(url)) throw new Error("Local mode requires a loopback Supabase URL.");
  if (hosted) {
    const ref = hostedRef(url);
    if (
      !ref ||
      url.origin !== `https://${ref}.supabase.co` ||
      ref !== env.KENPATH_APPROVED_TEST_REF
    ) {
      throw new Error(
        "Hosted mode requires the exact approved test project ref and https://<ref>.supabase.co origin.",
      );
    }
    if (!isPublishableKey(publishableKey))
      throw new Error("The browser key must be a publishable or legacy anon key.");
  }
  return { url: url.origin, publishableKey, serviceKey };
}

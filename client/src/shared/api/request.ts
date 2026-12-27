/** Reads one of Forma's own route handlers from the browser. Failures carry a safe message. */
export async function request<T>(url: string, action: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", "X-Forma-Action": action },
    cache: "no-store",
  }).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (!response?.ok)
    throw new Error(body?.error ?? "Can’t reach the local API. Restart Forma and retry.");
  return body;
}

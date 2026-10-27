export type QueryValue = string | number | boolean | null | undefined;

export function safeDecodeURIComponent(value?: string | number | null) {
  const text = String(value ?? '');
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function stringifyQuery(data: Record<string, QueryValue>) {
  return Object.entries(data)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
}

export function appendQuery(url: string, data: Record<string, QueryValue>) {
  const query = stringifyQuery(data);
  if (!query) {
    return url;
  }
  return `${url}${url.includes('?') ? '&' : '?'}${query}`;
}

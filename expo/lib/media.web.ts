// Quick view has no file storage: media lives in memory until the page reloads.
const kept = new Map<string, string>();

export const mediaPersists = false;

export function mediaUri(name: string): string | null {
  return kept.get(name) ?? null;
}

export function saveBase64(name: string, base64: string, mimeType: string): string {
  const uri = `data:${mimeType};base64,${base64}`;
  kept.set(name, uri);
  return uri;
}

export function keepRecording(name: string, fromUri: string): string {
  kept.set(name, fromUri);
  return fromUri;
}

export function listMedia(prefix: string): string[] {
  return [...kept.keys()].filter((name) => name.startsWith(prefix));
}

export function removeMedia(prefix: string): void {
  for (const name of [...kept.keys()]) {
    if (name.startsWith(prefix)) kept.delete(name);
  }
}

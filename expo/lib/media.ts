import { Directory, File, Paths } from "expo-file-system";

// Files ToriKids keeps on this phone: covers, narration and the parent's own recordings.
function folder(): Directory {
  const dir = new Directory(Paths.document, "torikids");
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export const mediaPersists = true;

export function mediaUri(name: string): string | null {
  const file = new File(folder(), name);
  return file.exists ? file.uri : null;
}

export function saveBase64(name: string, base64: string, _mimeType: string): string {
  const file = new File(folder(), name);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: "base64" });
  return file.uri;
}

/** Keeps a finished recording under `name`, so it outlives the recorder's temporary file. */
export function keepRecording(name: string, fromUri: string): string {
  const target = new File(folder(), name);
  if (target.exists) target.delete();
  new File(fromUri).copy(target);
  return target.uri;
}

export function listMedia(prefix: string): string[] {
  return folder()
    .list()
    .flatMap((entry) => (entry instanceof File && entry.name.startsWith(prefix) ? [entry.name] : []));
}

export function removeMedia(prefix: string): void {
  for (const entry of folder().list()) {
    if (entry instanceof File && entry.name.startsWith(prefix)) entry.delete();
  }
}

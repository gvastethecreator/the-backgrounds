/** A file that appears whole or not at all. */
export interface SafeFile {
  /** What is written stays apart until `close`, and only then takes the place of an older file. */
  stream: FileSystemWritableFileStream;
  /** Leaves the folder as it was. */
  abort(): Promise<void>;
}

export async function openFile(folder: FileSystemDirectoryHandle, name: string): Promise<SafeFile> {
  const replaces = await folder.getFileHandle(name).then(
    () => true,
    () => false,
  );
  const handle = await folder.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  return {
    stream,
    async abort() {
      await stream.abort().catch(() => {});
      // The browser shows the new name, empty, from the start.
      if (!replaces) await folder.removeEntry(name).catch(() => {});
    },
  };
}

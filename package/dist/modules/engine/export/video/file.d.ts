/** A file that appears whole or not at all. */
export interface SafeFile {
    /** What is written stays apart until `close`, and only then takes the place of an older file. */
    stream: FileSystemWritableFileStream;
    /** Leaves the folder as it was. */
    abort(): Promise<void>;
}
export declare function openFile(folder: FileSystemDirectoryHandle, name: string): Promise<SafeFile>;

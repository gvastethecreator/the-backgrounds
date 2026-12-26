export async function openFile(folder, name) {
    const replaces = await folder.getFileHandle(name).then(() => true, () => false);
    const handle = await folder.getFileHandle(name, { create: true });
    const stream = await handle.createWritable();
    return {
        stream,
        async abort() {
            await stream.abort().catch(() => { });
            // The browser shows the new name, empty, from the start.
            if (!replaces)
                await folder.removeEntry(name).catch(() => { });
        },
    };
}

import { createServer } from "node:http";

const FIRST = 3350;
const LAST = 3404;

/** A page and its files at `http://localhost`, by parts as any server of videos. Gives its address and how to close it. */
export async function serve(files: Record<string, { type: string; body: Buffer | string }>) {
  const server = createServer(({ url = "/", headers }, answer) => {
    const file = files[url.slice(1)];
    if (!file) return answer.writeHead(404).end();
    const body = Buffer.from(file.body as Buffer);
    const [, from, to] = /bytes=(\d+)-(\d*)/.exec(headers.range ?? "") ?? [];
    const first = Number(from ?? 0);
    const last = to ? Number(to) : body.length - 1;
    answer
      .writeHead(from ? 206 : 200, {
        "content-type": file.type,
        "accept-ranges": "bytes",
        "content-length": last - first + 1,
        ...(from && { "content-range": `bytes ${first}-${last}/${body.length}` }),
      })
      .end(body.subarray(first, last + 1));
  });
  // The first free one of this project, because several of these can run at once. One that the system
  // chooses can be among those that a browser refuses to open.
  let port = FIRST;
  await new Promise<void>((done, fail) => {
    server.on("listening", done).on("error", (error: NodeJS.ErrnoException) => {
      if (port === LAST || !["EADDRINUSE", "EACCES"].includes(error.code!)) fail(error);
      else server.listen(++port, "localhost");
    });
    server.listen(port, "localhost");
  });
  return {
    address: `http://localhost:${port}`,
    close: () => new Promise((done) => (server.close(done), server.closeAllConnections())),
  };
}

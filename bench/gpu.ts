/**
 * One turn at a time on the graphics card, for every command that draws, whoever runs it on this computer.
 * The turn is a file with the number of the process that has it. Those who wait have a ticket each, and enter in the order they
 * came.
 *
 * Other tools can wait in the same queue: give all of them the same folder in `BENCH_DIR`.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** For the turn and the pictures: `BENCH_DIR`, or a folder among the temporary files of the system. */
export const SHARED = process.env.BENCH_DIR || join(tmpdir(), "the-backgrounds");
const LOCK = `${SHARED}/gpu.lock`;
/** A file for each one who waits, `<when it came>-<process>-<any number>`. In order, they are the queue. */
const QUEUE = `${SHARED}/gpu-queue`;

const BEAT = 5_000;
/** Without a sign of life for this long, whoever had the turn is gone, even if its number is in use again. */
const SILENCE = 120_000;
/** The same for a ticket, which is written at each look. One that was only slow writes it again and has its place back. */
const TICKET_SILENCE = 10_000;
/** The longest time between two looks. */
const LOOK = 700;

const sleep = (milliseconds: number) => new Promise((done) => setTimeout(done, milliseconds));

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
};

/** Who has the turn, or nothing if it is free or was left behind. */
function holder(): string | undefined {
  try {
    const owner = readFileSync(LOCK, "utf8");
    // Just created and not written yet.
    if (!owner) return "?";
    if (alive(Number(owner)) && Date.now() - statSync(LOCK).mtimeMs < SILENCE) return owner;
    // Looks again: somebody else may have cleared it and taken the turn meanwhile.
    if (readFileSync(LOCK, "utf8") === owner) unlinkSync(LOCK);
  } catch {
    // It went away while we looked.
  }
}

/** How many came before and still wait. Clears the tickets of those who are gone. */
function countAhead(ticket: string): number {
  return readdirSync(QUEUE).filter((other) => {
    if (other >= ticket) return false;
    try {
      const silence = Date.now() - statSync(`${QUEUE}/${other}`).mtimeMs;
      if (alive(Number(other.split("-")[1])) && silence < TICKET_SILENCE) return true;
      unlinkSync(`${QUEUE}/${other}`);
    } catch {
      // It went away while we looked.
    }
    return false;
  }).length;
}

/** When this process last let go. */
let released = 0;

/** Waits until it is the first of the queue and the turn is free, and takes it. */
async function takeTurn(mine: string): Promise<void> {
  mkdirSync(QUEUE, { recursive: true });
  const ticket = `${Date.now()}-${mine}-${Math.random().toString().slice(2)}`;
  let told: string | undefined;
  try {
    for (;;) {
      try {
        writeFileSync(`${QUEUE}/${ticket}`, mine);
      } catch {
        // Somebody is clearing it. The next look writes it again.
      }
      const ahead = countAhead(ticket);
      // Those without a ticket cannot be seen: after letting go, they get the time of one look.
      if (!ahead && Date.now() - released > LOOK) {
        try {
          return writeFileSync(LOCK, mine, { flag: "wx" });
        } catch (error) {
          if (!["EEXIST", "EPERM", "EBUSY"].includes((error as NodeJS.ErrnoException).code!)) throw error;
        }
      }
      const owner = holder();
      const news = `Waiting for the graphics card: ${ahead + 1} ahead, process ${owner} has it.`;
      if (owner && news !== told) console.error((told = news));
      await sleep(300 + Math.random() * (LOOK - 300));
    }
  } finally {
    try {
      unlinkSync(`${QUEUE}/${ticket}`);
    } catch {
      // Already cleared.
    }
  }
}

/** Waits for the turn, does `work` and lets go, also when it fails or the process is stopped. */
export async function withGpu<T>(work: () => Promise<T>): Promise<T> {
  const mine = String(process.pid);
  await takeTurn(mine);

  const free = () => {
    try {
      if (readFileSync(LOCK, "utf8") === mine) unlinkSync(LOCK);
    } catch {
      // Already gone.
    }
  };
  const stop = () => process.exit(130);
  const beat = setInterval(() => utimesSync(LOCK, new Date(), new Date()), BEAT);
  process.once("exit", free);
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    return await work();
  } finally {
    clearInterval(beat);
    process.off("exit", free);
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    free();
    released = Date.now();
  }
}

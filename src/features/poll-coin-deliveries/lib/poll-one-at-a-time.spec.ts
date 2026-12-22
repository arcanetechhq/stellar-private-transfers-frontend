import { pollOneAtATime } from "./poll-one-at-a-time";

const INTERVAL_MS = 1000;
const MANY_INTERVALS_MS = 5000;

describe("pollOneAtATime", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("starts the next poll only after the previous one ended", async () => {
    const finishes: (() => void)[] = [];
    const poll = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finishes.push(resolve);
        }),
    );
    const stop = pollOneAtATime(poll, INTERVAL_MS);
    await jest.advanceTimersByTimeAsync(MANY_INTERVALS_MS);
    expect(poll).toHaveBeenCalledTimes(1);
    finishes[0]?.();
    await jest.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(poll).toHaveBeenCalledTimes(2);
    stop();
  });

  it("continues after a failed poll and ends when stopped", async () => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
    const poll = jest.fn(() => Promise.reject(new Error("offline")));
    const stop = pollOneAtATime(poll, INTERVAL_MS);
    await jest.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(poll).toHaveBeenCalledTimes(2);
    stop();
    await jest.advanceTimersByTimeAsync(MANY_INTERVALS_MS);
    expect(poll).toHaveBeenCalledTimes(2);
  });
});

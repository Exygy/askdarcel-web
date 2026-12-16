import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { SFGovEvent, useAllSFGovEvents } from "./SFGovAPI";

const event = (id: string) => ({ id, event_name: `Event ${id}` } as SFGovEvent);

const respond = (body: unknown, ok = true) =>
  Promise.resolve({ ok, status: ok ? 200 : 500, json: async () => body });

const fetchMock = jest.fn();

// A fresh cache for each test, and no retries after an error.
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SWRConfig
    value={{
      provider: () => new Map(),
      dedupingInterval: 0,
      shouldRetryOnError: false,
    }}
  >
    {children}
  </SWRConfig>
);

// The query parameters of the nth request.
const requestParams = (n = 0) =>
  new URL(fetchMock.mock.calls[n][0]).searchParams;

beforeEach(() => {
  // Only the clock is faked, so SWR's own timers still run.
  jest.useFakeTimers({
    now: new Date(2026, 0, 12, 23, 30),
    doNotFake: [
      "hrtime",
      "nextTick",
      "performance",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
      "setImmediate",
      "clearImmediate",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
    ],
  });
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

afterEach(() => {
  jest.useRealTimers();
});

describe("useAllSFGovEvents", () => {
  it("requests events that ended a week ago or later, by the local date", async () => {
    fetchMock.mockReturnValue(respond([]));
    renderHook(() => useAllSFGovEvents(), { wrapper });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const params = requestParams();
    // 11:30 pm on January 12 is still January 12, so a week earlier is
    // January 5, zero-padded.
    expect(params.get("$where")).toBe(
      "event_end_date >= '2026-01-05' OR (event_end_date IS NULL AND event_start_date >= '2026-01-05')"
    );
    expect(params.get("$limit")).toBe("5000");
  });

  it("returns the events", async () => {
    fetchMock.mockReturnValue(respond([event("1"), event("2")]));
    const { result } = renderHook(() => useAllSFGovEvents(), { wrapper });

    await waitFor(() => expect(result.current.data).toHaveLength(2));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it("reports an error for an error status", async () => {
    fetchMock.mockReturnValue(respond({ message: "Bad query" }, false));
    const { result } = renderHook(() => useAllSFGovEvents(), { wrapper });

    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.data).toBeNull();
  });

  it("reports an error for a response that isn't a list", async () => {
    fetchMock.mockReturnValue(respond({ errorCode: "query.soql.error" }));
    const { result } = renderHook(() => useAllSFGovEvents(), { wrapper });

    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.data).toBeNull();
  });

  it("keeps the earlier events while the next day's request loads", async () => {
    fetchMock.mockReturnValueOnce(respond([event("1")]));
    const { result, rerender } = renderHook(() => useAllSFGovEvents(), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    let finish: (rows: SFGovEvent[]) => void = () => undefined;
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = (rows) =>
          resolve({ ok: true, status: 200, json: async () => rows });
      })
    );
    jest.setSystemTime(new Date(2026, 0, 13, 0, 5));
    rerender();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(requestParams(1).get("$where")).toContain("'2026-01-06'");
    expect(result.current.data).toEqual([event("1")]);
    expect(result.current.isLoading).toBe(false);

    await act(async () => finish([event("1"), event("3")]));
    await waitFor(() => expect(result.current.data).toHaveLength(2));
  });
});

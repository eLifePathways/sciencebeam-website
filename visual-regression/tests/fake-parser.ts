import { expect, type Page } from "@playwright/test";

/**
 * Replaces XMLHttpRequest in the page with a fake the test drives, so each
 * demo state can be held for as long as the test needs it.
 */
function installFakeParser() {
  class FakeRequest extends EventTarget {
    readonly upload = new EventTarget();
    readonly headers: Record<string, string> = {};
    readyState = 0;
    status = 0;
    responseType = "";
    response: Blob | null = null;
    url = "";
    aborted = false;

    constructor() {
      super();
      requests.push(this);
    }

    open(_method: string, url: string) {
      this.url = url;
      this.readyState = 1;
    }

    setRequestHeader(name: string, value: string) {
      this.headers[name] = value;
    }

    send() {}

    abort() {
      this.aborted = true;
      this.dispatchEvent(new Event("abort"));
    }

    finishUpload() {
      this.upload.dispatchEvent(new Event("load"));
    }

    respond(status: number, base64Body = "") {
      const body = Uint8Array.from(atob(base64Body), (c) => c.charCodeAt(0));
      this.readyState = 4;
      this.status = status;
      this.response = new Blob([body]);
      this.dispatchEvent(new Event("load"));
    }

    fail() {
      this.dispatchEvent(new Event("error"));
    }
  }

  const requests: FakeRequest[] = [];
  Object.assign(window, {
    XMLHttpRequest: FakeRequest,
    fakeParser: { requests, last: () => requests[requests.length - 1] },
  });
}

interface FakeRequestView {
  url: string;
  headers: Record<string, string>;
  aborted: boolean;
}

export async function useFakeParser(page: Page) {
  await page.addInitScript(installFakeParser);
  // The page checks the file is a PDF before it makes the request
  const requestMade = () =>
    expect
      .poll(() => page.evaluate(() => !!(window as any).fakeParser.last()))
      .toBe(true);
  const call = async (method: string, ...args: unknown[]) => {
    await requestMade();
    return page.evaluate(
      ([method, args]) => {
        const last = (window as any).fakeParser.last();
        return last[method as string](...(args as unknown[]));
      },
      [method, args] as const,
    );
  };
  return {
    finishUpload: () => call("finishUpload"),
    respond: (status: number, body?: Buffer) =>
      call("respond", status, body?.toString("base64") ?? ""),
    fail: () => call("fail"),
    requestCount: () =>
      page.evaluate(() => (window as any).fakeParser.requests.length),
    lastRequest: async () => {
      await requestMade();
      return page.evaluate((): FakeRequestView => {
        const { url, headers, aborted } = (window as any).fakeParser.last();
        return { url, headers, aborted };
      });
    },
  };
}

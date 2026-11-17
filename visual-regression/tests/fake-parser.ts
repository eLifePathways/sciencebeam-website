import type { Page } from "@playwright/test";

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

    respond(status: number) {
      this.readyState = 4;
      this.status = status;
      this.response = new Blob(["PK"]);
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
  const call = (method: string, ...args: unknown[]) =>
    page.evaluate(
      ([method, args]) => {
        const last = (window as any).fakeParser.last();
        return last[method as string](...(args as unknown[]));
      },
      [method, args] as const,
    );
  return {
    finishUpload: () => call("finishUpload"),
    respond: (status: number) => call("respond", status),
    fail: () => call("fail"),
    lastRequest: () =>
      page.evaluate((): FakeRequestView => {
        const { url, headers, aborted } = (window as any).fakeParser.last();
        return { url, headers, aborted };
      }),
  };
}

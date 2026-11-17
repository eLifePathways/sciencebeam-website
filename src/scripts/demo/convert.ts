export type ConvertErrorKind =
  | "unreadable"
  | "too-large"
  | "rate-limited"
  | "unavailable"
  | "timed-out"
  | "unknown";

export class ConvertError extends Error {
  readonly kind: ConvertErrorKind;

  constructor(kind: ConvertErrorKind, message: string) {
    super(message);
    this.name = "ConvertError";
    this.kind = kind;
  }
}

const ARCHIVE_MEDIA_TYPE = "application/vnd.jats+xml+zip";

function errorKindForStatus(status: number): ConvertErrorKind {
  switch (status) {
    case 400:
    case 415:
    case 422:
      return "unreadable";
    case 413:
      return "too-large";
    case 429:
      return "rate-limited";
    case 502:
    case 503:
      return "unavailable";
    case 408:
    case 504:
      return "timed-out";
    default:
      return "unknown";
  }
}

export interface ConvertOptions {
  url: string;
  file: File;
  signal: AbortSignal;
  onUploaded: () => void;
}

// XMLHttpRequest rather than fetch, because only it reports when the upload
// has finished.
export function convert({
  url,
  file,
  signal,
  onUploaded,
}: ConvertOptions): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open("POST", url);
    request.setRequestHeader("Accept", ARCHIVE_MEDIA_TYPE);
    request.responseType = "blob";
    request.upload.addEventListener("load", onUploaded);
    request.addEventListener("load", () => {
      if (request.status === 200) {
        resolve(request.response as Blob);
      } else {
        reject(
          new ConvertError(
            errorKindForStatus(request.status),
            `The parser responded with ${request.status}`,
          ),
        );
      }
    });
    request.addEventListener("error", () => {
      reject(new ConvertError("unknown", "The request failed"));
    });
    request.addEventListener("abort", () => {
      reject(new DOMException("The request was cancelled", "AbortError"));
    });
    signal.addEventListener("abort", () => request.abort(), { once: true });

    const body = new FormData();
    body.append("input", file);
    request.send(body);
  });
}

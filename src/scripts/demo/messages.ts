import type { ConvertErrorKind } from "./convert";

export type DemoErrorKind = ConvertErrorKind | "not-pdf";

export const STATUS_TEXT = {
  "loading-example": {
    label: "Loading the example…",
    action: "Cancel",
    announce: "Loading the example",
  },
  uploading: { label: "Uploading…", action: "Cancel", announce: "Uploading" },
  converting: {
    label: "Converting…",
    action: "Cancel",
    announce: "Converting",
  },
  error: { label: "Error.", action: "Try again" },
  done: {
    label: "Done.",
    action: "Try another file",
    detail: "Your extracted version is below.",
  },
};

export const ERROR_MESSAGES: Record<DemoErrorKind, string> = {
  "not-pdf": "Please only upload PDF files.",
  unreadable: "This PDF could not be read. Please try another file.",
  "too-large": "This file is too large for the demo. Please try a smaller one.",
  "rate-limited":
    "The demo has had too many files to convert. Please try again later.",
  unavailable:
    "ScienceBeam is not available at the moment. Please try again in a few minutes.",
  "timed-out": "The conversion took too long. Please try again.",
  unknown: "An unknown error occurred. Please try again.",
};

export const SECONDS_BEFORE_SLOW_NOTE = 15;

export const SLOW_NOTE =
  "The first upload can take a few minutes while the model is also uploaded.";

export function formatSeconds(seconds: number): string {
  return seconds === 1 ? "1 second." : `${seconds} seconds.`;
}

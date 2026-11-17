import {
  getGraphicHrefs,
  renderArticleViewModel,
} from "../reader/article-view.js";
import { parseJatsViewModel } from "../reader/jats-to-html.js";
import { getZipSourceForBlob, readZipEntries } from "../reader/read-zip.js";
import { addSvgViewBox } from "../reader/svg-view-box.js";

const JATS_ENTRY_NAME = "jats.xml";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const IMAGE_MEDIA_TYPE_BY_EXTENSION: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

interface ZipEntry {
  name: string;
  size: number;
  read(): Promise<ArrayBuffer>;
}

export interface Result {
  xml: string;
  article: HTMLElement;
  release(): void;
}

function getImageMediaType(name: string): string | undefined {
  const lowerName = name.toLowerCase();
  const extension = Object.keys(IMAGE_MEDIA_TYPE_BY_EXTENSION).find((ext) =>
    lowerName.endsWith(ext),
  );
  return extension && IMAGE_MEDIA_TYPE_BY_EXTENSION[extension];
}

async function getImageBlob(entry: ZipEntry, mediaType: string) {
  const data = await entry.read();
  if (mediaType !== "image/svg+xml") {
    return new Blob([data], { type: mediaType });
  }
  const svg = addSvgViewBox(new TextDecoder().decode(data));
  return new Blob([svg], { type: mediaType });
}

async function getImageUrls(entries: ZipEntry[], hrefs: string[]) {
  const urlByHref = new Map<string, string>();
  await Promise.all(
    entries.map(async (entry) => {
      const mediaType = getImageMediaType(entry.name);
      if (
        mediaType &&
        hrefs.includes(entry.name) &&
        entry.size <= MAX_IMAGE_BYTES
      ) {
        const blob = await getImageBlob(entry, mediaType);
        urlByHref.set(entry.name, URL.createObjectURL(blob));
      }
    }),
  );
  return urlByHref;
}

export async function readResult(archive: Blob): Promise<Result> {
  const entries: ZipEntry[] = await readZipEntries(
    getZipSourceForBlob(archive),
  );
  const xmlEntry = entries.find((entry) => entry.name === JATS_ENTRY_NAME);
  if (!xmlEntry) {
    throw new Error(`The archive has no ${JATS_ENTRY_NAME}`);
  }
  const xml = new TextDecoder().decode(await xmlEntry.read());
  const viewModel = parseJatsViewModel(xml);
  const imageUrls = await getImageUrls(entries, getGraphicHrefs(viewModel));
  const article = renderArticleViewModel(viewModel, document, {
    headingLevel: 2,
    getAssetUrl: (href: string) => imageUrls.get(href) ?? null,
  });
  return {
    xml,
    article,
    release: () => imageUrls.forEach((url) => URL.revokeObjectURL(url)),
  };
}

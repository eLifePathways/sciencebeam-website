import data from "./examples.json";
import results from "./example-results.json";

export interface Example {
  key: string;
  label: string;
  archiveUrl: string;
  credit: {
    title: string;
    lang: string;
    authors: string[];
    publisher: string;
    url: string;
    license: { name: string; url: string };
  };
}

export const EXAMPLES: Example[] = data.examples.map((example) => {
  const result = results[example.key as keyof typeof results];
  return {
    key: example.key,
    label: example.label,
    archiveUrl: `${import.meta.env.BASE_URL}${result.file}`,
    credit: example.credit,
  };
});

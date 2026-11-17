const PDF_SIGNATURE = "%PDF-";
const PDF_SIGNATURE_MAX_OFFSET = 1024;

export async function looksLikePdf(file: Blob): Promise<boolean> {
  const start = await file
    .slice(0, PDF_SIGNATURE_MAX_OFFSET + PDF_SIGNATURE.length)
    .arrayBuffer();
  return new TextDecoder("latin1").decode(start).includes(PDF_SIGNATURE);
}

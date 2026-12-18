import * as pdfjs from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/** Pull plain text out of an uploaded PDF, Word, or text file, entirely in the browser. */
export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return extractPdf(await file.arrayBuffer());
  if (name.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value.trim();
  }
  if (name.endsWith(".txt") || name.endsWith(".md")) return (await file.text()).trim();
  throw new Error("Unsupported file type. Upload a PDF, Word (.docx), or text file.");
}

async function extractPdf(data: ArrayBuffer): Promise<string> {
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
    }
    pages.push(text.replace(/[ \t]+\n/g, "\n").trim());
  }
  const text = pages.join("\n\n").trim();
  if (!text) throw new Error("No text found in this PDF. It may be a scanned image.");
  return text;
}

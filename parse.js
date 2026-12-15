import Papa from 'papaparse';
import { readSheet } from 'read-excel-file/browser';
/** يقرأ XLSX أو CSV ويرجع مصفوفة صفوف. (لا يدعم XLS القديم لأسباب أمنية) */
export async function readMatrix(file) {
  if (/\.csv$/i.test(file.name)) return Papa.parse(await file.text(), { skipEmptyLines: true }).data;
  return readSheet(file);
}

import { describe, it, expect } from 'vitest';
import fs from 'node:fs'; import path from 'node:path'; import esbuild from 'esbuild';
import { readSheet } from 'read-excel-file/node';
import { parseNum, parseDate, autoDetect, guessMonth, normalize, toTable, indexMap, checkFile, csvSafe, toCsv, passwordOk, emailOk, CURRENCIES, LIMITS } from '@/lib/logic';
describe('parsing', () => {
  it('numbers', () => { expect(parseNum('1,234.50')).toBe(1234.5); expect(parseNum('1.234,50')).toBe(1234.5); expect(parseNum('١٢٣٤٫٥٠')).toBe(1234.5); expect(parseNum('(500)')).toBe(-500); expect(parseNum('abc')).toBeNaN(); expect(parseNum(null)).toBe(0); });
  it('dates', () => { expect(parseDate(45000)).toBe('2023-03-15'); expect(parseDate('zzz')).toBeNull(); expect(parseDate('')).toBe(''); });
  it('month from filename', () => { expect(guessMonth('January_2026.xlsx')).toBe(1); expect(guessMonth('تقرير مارس.xlsx')).toBe(3); expect(guessMonth('data_07.csv')).toBe(7); });
  it('auto-detect Arabic and English headers', () => { const e = { account_code: 0, account_name: 1, debit: 2, credit: 3, balance: 4, transaction_date: 5, notes: 6 }; expect(autoDetect(['رقم الحساب', 'اسم الحساب', 'مدين', 'دائن', 'الرصيد', 'التاريخ', 'ملاحظات'])).toEqual(e); expect(autoDetect(['Account No', 'Account Title', 'Debit Amount', 'Credit Amount', 'Net Balance', 'Transaction Date', 'Description'])).toEqual(e); });
  it('SDG is a supported currency', () => expect(CURRENCIES).toContain('SDG'));
});
describe('real xlsx files through the pipeline', () => {
  for (const f of ['January_2026.xlsx', 'February_2026.xlsx', 'March_2026.xlsx']) it(f, async () => {
    const buf = fs.readFileSync(path.resolve('public/samples', f)), tb = toTable(await readSheet(buf)); expect(tb.err).toBeUndefined();
    const im = indexMap(tb.h, Object.fromEntries(Object.entries(autoDetect(tb.h)).map(([k, i]) => [k, tb.h[i]]))), r = normalize(tb.d, im.map, { y: 2026, m: 1 });
    expect(r.errors).toEqual([]); expect(r.out).toHaveLength(8); expect(r.out[0].transaction_date).toMatch(/^2026-/);
  });
  it('bad rows are reported, not dropped silently', () => {
    const r = normalize([{ r: ['1', 'x', 'abc', 0], n: 2 }, { r: ['', '', '', ''], n: 3 }, { r: ['2', 'y', 5, 0], n: 4 }], { account_code: 0, account_name: 1, debit: 2, credit: 3 }, { y: 2026, m: 2 });
    expect(r.out).toHaveLength(1); expect(r.errors.map((e) => e.why)).toEqual(['badNum', 'noAcc']);
  });
});
describe('limits and validation (A04, A07)', () => {
  it('file type and size', () => { expect(checkFile('a.xlsx', 100)).toBeNull(); expect(checkFile('a.xls', 100)).toBe('badType'); expect(checkFile('a.exe', 1)).toBe('badType'); expect(checkFile('a.csv', LIMITS.maxBytes + 1)).toBe('tooBig'); });
  it('row limit', () => expect(toTable([['a'], ...Array.from({ length: LIMITS.maxRows + 1 }, () => ['x'])]).err).toBe('tooMany'));
  it('long text is truncated', () => { const r = normalize([{ r: ['1', 'x'.repeat(5000)], n: 2 }], { account_code: 0, account_name: 1 }, { y: 2026, m: 1 }); expect(r.out[0].account_name.length).toBe(LIMITS.maxText); });
  it('password policy', () => { expect(passwordOk('abc12345')).toBe(true); expect(passwordOk('12345678')).toBe(false); expect(passwordOk('abcdefgh')).toBe(false); expect(passwordOk('a1')).toBe(false); expect(emailOk('a@b.co')).toBe(true); expect(emailOk('bad')).toBe(false); });
});
describe('CSV formula injection (A03)', () => {
  it('prefixes dangerous cells but keeps negative numbers', () => { expect(csvSafe('=HYPERLINK("http://evil")')).toBe('\'=HYPERLINK("http://evil")'); expect(csvSafe('+1')).toBe("'+1"); expect(csvSafe('@x')).toBe("'@x"); expect(csvSafe(-500)).toBe(-500); expect(toCsv(['a'], [['=1+1']])).toContain("\"'=1+1\""); });
});
describe('translations', () => {
  it('no duplicate keys and same keys in ar/en', async () => {
    const src = fs.readFileSync('lib/i18n.js', 'utf8'), w = esbuild.transformSync(src, { loader: 'js', logLevel: 'silent' }).warnings;
    expect(w.map((x) => x.text)).toEqual([]);
    const { T } = await import('@/lib/i18n'); expect(Object.keys(T.ar).sort()).toEqual(Object.keys(T.en).sort());
  });
});

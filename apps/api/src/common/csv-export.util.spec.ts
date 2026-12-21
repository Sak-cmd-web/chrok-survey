import { buildCsvDocument, escapeCsvCell } from './csv-export.util';

describe('csv-export.util', () => {
  it('neutralizes spreadsheet formula injection prefixes', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@SUM(1,2)')).toBe('"\'@SUM(1,2)"');
    expect(escapeCsvCell('@SUM')).toBe("'@SUM");
  });

  it('escapes quotes and commas per RFC 4180', () => {
    expect(escapeCsvCell('Street 271, "North"')).toBe('"Street 271, ""North"""');
  });

  it('builds CRLF-separated CSV document', () => {
    const csv = buildCsvDocument(['id', 'road'], [['1', 'Monivong']]);
    expect(csv).toBe('id,road\r\n1,Monivong');
  });
});

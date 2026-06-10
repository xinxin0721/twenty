import { utils } from 'xlsx-ugnis';

import { CSV_INJECTION_PREVENTION_ZWJ } from '@/spreadsheet-import/constants/CsvInjectionPreventionZwj';
import { mapWorkbook } from '@/spreadsheet-import/utils/mapWorkbook';

describe('mapWorkbook', () => {
  it('should map the workbook to a 2D array of strings', () => {
    const inputWorkbook = utils.book_new();
    const inputSheetData = [
      ['Name', 'Age'],
      ['John', '30'],
      ['Alice', '25'],
    ];
    const expectedOutput = inputSheetData;

    const worksheet = utils.aoa_to_sheet(inputSheetData);
    utils.book_append_sheet(inputWorkbook, worksheet, 'Sheet1');

    const result = mapWorkbook(inputWorkbook);

    expect(result).toEqual(expectedOutput);
  });

  it('should map the specified sheet of the workbook to a 2D array of strings', () => {
    const inputWorkbook = utils.book_new();
    const inputSheet1Data = [
      ['Name', 'Age'],
      ['John', '30'],
      ['Alice', '25'],
    ];
    const inputSheet2Data = [
      ['City', 'Population'],
      ['New York', '8500000'],
      ['Los Angeles', '4000000'],
    ];
    const expectedOutput = inputSheet2Data;

    const worksheet1 = utils.aoa_to_sheet(inputSheet1Data);
    const worksheet2 = utils.aoa_to_sheet(inputSheet2Data);
    utils.book_append_sheet(inputWorkbook, worksheet1, 'Sheet1');
    utils.book_append_sheet(inputWorkbook, worksheet2, 'Sheet2');

    const result = mapWorkbook(inputWorkbook, 'Sheet2');

    expect(result).toEqual(expectedOutput);
  });

  it('should strip ZWJ protection prefix from dangerous-character cells', () => {
    const ZWJ = CSV_INJECTION_PREVENTION_ZWJ;
    const inputWorkbook = utils.book_new();
    const inputSheetData = [
      ['Name', 'Formula', 'Phone'],
      ['John', `${ZWJ}=SUM(1,2)`, `${ZWJ}+1-555-1234`],
      ['Jane', 'Normal text', `${ZWJ}-100`],
    ];

    const worksheet = utils.aoa_to_sheet(inputSheetData);
    utils.book_append_sheet(inputWorkbook, worksheet, 'Sheet1');

    const result = mapWorkbook(inputWorkbook);

    expect(result).toEqual([
      ['Name', 'Formula', 'Phone'],
      ['John', '=SUM(1,2)', '+1-555-1234'],
      ['Jane', 'Normal text', '-100'],
    ]);
  });

  it('should preserve user-original ZWJ not followed by dangerous characters', () => {
    const ZWJ = CSV_INJECTION_PREVENTION_ZWJ;
    const inputWorkbook = utils.book_new();
    const inputSheetData = [
      ['Name', 'Note'],
      [`${ZWJ}hello`, `${ZWJ}world`],
    ];

    const worksheet = utils.aoa_to_sheet(inputSheetData);
    utils.book_append_sheet(inputWorkbook, worksheet, 'Sheet1');

    const result = mapWorkbook(inputWorkbook);

    expect(result).toEqual([
      ['Name', 'Note'],
      [`${ZWJ}hello`, `${ZWJ}world`],
    ]);
  });

  it('should handle mixed protection and non-protection ZWJ in same row', () => {
    const ZWJ = CSV_INJECTION_PREVENTION_ZWJ;
    const inputWorkbook = utils.book_new();
    const inputSheetData = [
      ['Protected', 'Original', 'Plain'],
      [`${ZWJ}=FORMULA()`, `${ZWJ}safe text`, 'no ZWJ'],
    ];

    const worksheet = utils.aoa_to_sheet(inputSheetData);
    utils.book_append_sheet(inputWorkbook, worksheet, 'Sheet1');

    const result = mapWorkbook(inputWorkbook);

    expect(result).toEqual([
      ['Protected', 'Original', 'Plain'],
      ['=FORMULA()', `${ZWJ}safe text`, 'no ZWJ'],
    ]);
  });
});

import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseQuarterlyInsurerDispute } from '@/domains/quarterlyInsurerDispute/parser';
import { quarterStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 金融消費評議中心「申訴案件及申訴率統計表」（data.gov.tw 11899）和「申請評議案件及比率統計表」（11903），平臺登記的下載網址。
// 壽險 211、221，產險 212、222，檔案都只有最新一季。
const csvOf = async (filetype: number) => (await fetchOpenDataCsv(`https://www.foi.org.tw/infoshare/opendata/foiopendata.aspx?filetype=${filetype}`)).content;
export const EXPORT_DATASET = 'v_quarterly_insurer_disputes'; // = export view 名

export const ingestQuarterlyInsurerDispute = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = [
      ...parseQuarterlyInsurerDispute('life', await csvOf(211), await csvOf(221)),
      ...parseQuarterlyInsurerDispute('non_life', await csvOf(212), await csvOf(222)),
    ];
    return {
      tables: [{ model: 'QuarterlyInsurerDispute', keys: ['year', 'quarter', 'insurerName'], rows }],
      dates: rows.map((p) => quarterStart(p.year, p.quarter)),
      sourceLastModified: null,
    };
  });

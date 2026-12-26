import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyCreditCardIssuerStatistic } from '@/domains/monthlyCreditCardIssuerStatistic/parser';
import { monthStart, requireRecentMonth } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 銀行局「信用卡重要業務與財務資訊」（data.gov.tw/dataset/45209），每月更新，每次都是 2015 年起整段。正式環境讀的是銅層那份，見 shared/bronze.ts 的 LOCAL_ONLY_HOSTS。
export const CSV_URL = 'https://www.banking.gov.tw/webdowndoc?file=/stat/opendata/banking66.csv';
export const EXPORT_DATASET = 'v_monthly_credit_card_issuer_statistics'; // = export view 名

export const ingestMonthlyCreditCardIssuerStatistic = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseMonthlyCreditCardIssuerStatistic(content);
    const dates = rows.map((p) => monthStart(p.year, p.month));
    requireRecentMonth(EXPORT_DATASET, dates);
    return {
      tables: [{ model: 'MonthlyCreditCardIssuerStatistic', keys: ['year', 'month', 'issuerName'], rows }],
      dates,
      sourceLastModified: lastModified,
    };
  });

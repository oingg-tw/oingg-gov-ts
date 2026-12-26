import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseBankAssetQualityHistory, parseMonthlyBankAssetQuality } from '@/domains/monthlyBankAssetQuality/parser';
import { readHistoryCsv } from '@/shared/historyFile';
import { monthStart, requireRecentMonth } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 銀行局「本國銀行逾放等財務資料」（data.gov.tw/dataset/10525），每月換檔、只留最新一個月。正式環境讀的是銅層那份，見 shared/bronze.ts 的 LOCAL_ONLY_HOSTS。
export const CSV_URL = 'https://www.banking.gov.tw/webdowndoc?file=/stat/itopendata/banking12.csv';
export const EXPORT_DATASET = 'v_monthly_bank_asset_qualities'; // = export view 名
const FIRST_LIVE_MONTH = { year: 2026, month: 10 }; // 歷史檔到前一個月為止

export const ingestMonthlyBankAssetQuality = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const latest = parseMonthlyBankAssetQuality(content);
    const dates = latest.map((p) => monthStart(p.year, p.month));
    requireRecentMonth(EXPORT_DATASET, dates);
    // 歷史不會變，資料庫裡已經齊了就不再寫
    const history = parseBankAssetQualityHistory(await readHistoryCsv('bank-asset-quality'));
    const { year, month } = FIRST_LIVE_MONTH;
    const stored = await prisma.monthlyBankAssetQuality.count({ where: { OR: [{ year: { lt: year } }, { year, month: { lt: month } }] } });
    return {
      tables: [{ model: 'MonthlyBankAssetQuality', keys: ['year', 'month', 'bankName'], rows: stored < history.length ? [...latest, ...history] : latest }],
      dates,
      sourceLastModified: lastModified,
    };
  });

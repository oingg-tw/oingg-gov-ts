import { fetchOpenDataCsv } from '@/adapters/openData/client';
import {
  assertSameTotals,
  parseCreditCardOnlineSpending,
  parseCreditCardSpendingByAge,
  parseCreditCardSpendingByIncome,
} from '@/domains/monthlyCreditCardSpending/parser';
import { latestDate, monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 聯合信用卡處理中心（data.gov.tw 38321 依年齡、38316 依年收入、62945 網路購物），平臺登記的下載網址，每份都是整段歷史，約晚兩個月。
// 收的是持卡人角度的「信用卡交易」。同一個單位還有「信用卡處理中心處理」的數字（171401 等），只算它經手的交易，2026-09 少了將近一半，不收。
const NCCC_FILES = 'https://www.nccc.com.tw/dataDownload';
// = export view 名。依年收入、網路購物兩個 view 同一次匯入寫，沒有自己的紀錄。
export const EXPORT_DATASET = 'v_monthly_credit_card_spending_by_age';

export const ingestMonthlyCreditCardSpending = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const age = await fetchOpenDataCsv(`${NCCC_FILES}/Age Group/BANK_TWN_ALL_AG.CSV`);
    const income = await fetchOpenDataCsv(`${NCCC_FILES}/Annual Income/BANK_TWN_ALL_AI.CSV`);
    const online = await fetchOpenDataCsv(`${NCCC_FILES}/EC/BANK_EC_ALL.CSV`);
    const byAge = parseCreditCardSpendingByAge(age.content);
    const byIncome = parseCreditCardSpendingByIncome(income.content);
    assertSameTotals(byAge, byIncome);
    return {
      tables: [
        { model: 'MonthlyCreditCardSpendingByAge', keys: ['year', 'month', 'spendingCategory', 'ageGroup'], rows: byAge },
        { model: 'MonthlyCreditCardSpendingByIncome', keys: ['year', 'month', 'spendingCategory', 'incomeGroup'], rows: byIncome },
        { model: 'MonthlyCreditCardOnlineSpending', keys: ['year', 'month', 'spendingCategory'], rows: parseCreditCardOnlineSpending(online.content) },
      ],
      dates: byAge.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: latestDate([age.lastModified, income.lastModified, online.lastModified]),
    };
  });

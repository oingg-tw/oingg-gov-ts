import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseInsuranceMarket, parseInsuranceMarketIndicator } from '@/domains/monthlyInsuranceMarket/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 保險事業發展中心在 data.gov.tw 登記的 CSV：人身保險保費 104113、給付 104127，財產保險保費 104086、賠款 104111，保險密度 13514、保單繼續率 13519。
// 每個檔都是整段歷史，約晚兩個半月。
const FILES = 'https://openapi.tii.org.tw/TIIOPENDATA/API/CSV_EXPORT?TableID=';
export const EXPORT_DATASET = 'v_monthly_insurance_market_totals'; // = export view 名；v_annual_insurance_market_indicators 同一次匯入寫

const load = async (table: string): Promise<string> => (await fetchOpenDataCsv(`${FILES}${table}`)).content;

export const ingestMonthlyInsuranceMarket = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = [
      ...parseInsuranceMarket(await load('I10'), 'life', 'premium'),
      ...parseInsuranceMarket(await load('I11'), 'life', 'claims'),
      ...parseInsuranceMarket(await load('I08'), 'non_life', 'premium'),
      ...parseInsuranceMarket(await load('I09'), 'non_life', 'claims'),
    ];
    return {
      tables: [
        { model: 'MonthlyInsuranceMarket', keys: ['year', 'month', 'insuranceType', 'measure', 'insuranceLine'], rows },
        { model: 'AnnualInsuranceMarketIndicator', keys: ['year'], rows: parseInsuranceMarketIndicator(await load('I03'), await load('I13')) },
      ],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });

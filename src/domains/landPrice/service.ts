import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseLandValueAdjustment, parseUrbanLandPriceIndex } from '@/domains/landPrice/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「都市地價指數─按區域別分」（data.gov.tw 14527，備註寫的查詢網址）、「歷年公告地價調幅統計」（24812）、「歷年公告土地現值調幅統計」（24814）。
const INDEX_URL = `${MOI_STATISTICS_URL.replace('cycle=41', 'cycle=3')}&funid=c0540401&rdm=qp3rinii&fldlst=1111&codspc0=0,2,3,2,6,1,9,1,12,1,15,16,&ym=9800&ymt=19912`;
const MOI_FILES = 'https://opdadm.moi.gov.tw/api/v1/no-auth/resource/api/dataset';
const LAND_VALUE_URL = `${MOI_FILES}/A1D45782-F511-4FAD-B544-170D2B801B56/resource/4E1F0F8D-DADB-481B-ABAA-EBECFE21F9FA/download`;
const CURRENT_LAND_VALUE_URL = `${MOI_FILES}/6AD589DB-BBC9-4793-AD3F-C9FB9D814BCA/resource/1D939815-D683-4607-98F0-59204C9D2675/download`;
export const EXPORT_DATASET = 'v_semiannual_urban_land_price_indices'; // = export view 名；v_annual_land_value_adjustments 同一次匯入寫

export const ingestLandPrice = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const indices = parseUrbanLandPriceIndex((await fetchOpenDataCsv(INDEX_URL)).content);
    const adjustments = [
      ...parseLandValueAdjustment((await fetchOpenDataCsv(LAND_VALUE_URL)).content, 'announced_land_value'),
      ...parseLandValueAdjustment((await fetchOpenDataCsv(CURRENT_LAND_VALUE_URL)).content, 'announced_current_land_value'),
    ];
    return {
      tables: [
        { model: 'SemiannualUrbanLandPriceIndex', keys: ['year', 'half', 'regionName'], rows: indices },
        { model: 'AnnualLandValueAdjustment', keys: ['year', 'valueType', 'regionName'], rows: adjustments },
      ],
      dates: indices.map((p) => monthStart(p.year, p.half * 6)),
      sourceLastModified: null,
    };
  });

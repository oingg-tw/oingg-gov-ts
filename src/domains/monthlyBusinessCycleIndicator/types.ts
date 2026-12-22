export interface MonthlyBusinessCycleIndicatorPoint {
  year: number; // 西元年
  month: number; // 1-12
  leadingIndexComposite: number | null; // 領先指標綜合指數
  leadingIndexDetrended: number | null; // 領先指標不含趨勢指數
  coincidentIndexComposite: number | null; // 同時指標綜合指數
  coincidentIndexDetrended: number | null; // 同時指標不含趨勢指數
  laggingIndexComposite: number | null; // 落後指標綜合指數
  laggingIndexDetrended: number | null; // 落後指標不含趨勢指數
  signalScore: number | null; // 景氣對策信號綜合分數
  signalLight: string | null; // 景氣對策信號燈號文字原文，例如 "紅"/"黃紅"/"綠"/"黃藍"/"藍"
}

// 三個指標的構成項目，原始值（沒有季節調整）。各欄起始年不同，還沒開始或還沒公布的月份是 null。
export interface MonthlyBusinessCycleComponentPoint {
  year: number;
  month: number;
  exportOrderDiffusionIndex: number | null; // 外銷訂單動向指數（以家數計）
  m1bAmountMillionNtd: number | null; // 貨幣總計數 M1B，新台幣百萬元
  avgTaiex: number | null; // 加權股價指數月平均
  netAccessionRatePercent: number | null; // 工業及服務業受僱員工淨進入率，%
  buildingStartsFloorAreaThousandSqm: number | null; // 建築物開工樓地板面積，千平方公尺
  semiconductorEquipmentImportsMillionNtd: number | null; // 名目半導體設備進口，新台幣百萬元
  industrialProductionIndex: number | null; // 工業生產指數
  electricityConsumptionBillionKwh: number | null; // 電力（企業）總用電量，十億度
  manufacturingSalesVolumeIndex: number | null; // 製造業銷售量指數
  wholesaleRetailFoodServicesSalesBillionNtd: number | null; // 批發、零售及餐飲業營業額，新台幣十億元
  overtimeHours: number | null; // 工業及服務業加班工時，小時
  exportsBillionNtd: number | null; // 海關出口值，新台幣十億元
  machineryElectricalImportsBillionNtd: number | null; // 機械及電機設備進口值，新台幣十億元
  unemploymentRatePercent: number | null; // 失業率，%
  manufacturingUnitLaborCostIndex: number | null; // 製造業單位產出勞動成本指數
  fiveMajorBankNewLoanRatePercent: number | null; // 五大銀行新承做放款平均利率，年息 %
  loansAndInvestmentsBillionNtd: number | null; // 全體金融機構放款與投資，新台幣十億元
  manufacturingInventoriesThousandNtd: number | null; // 製造業存貨價值，新台幣千元
}

export type NewLoanType = 'mortgage' | 'personal_loan';
// 寫法同失業率的 category。房貸來源的第一組是「20-30」，個人信貸是「<-30歲」，兩者不同所以分開。
export type BorrowerAgeGroup = 'age_20_30' | 'age_30_under' | 'age_30_40' | 'age_40_50' | 'age_50_60' | 'age_60_over';

interface NewLoanFigures {
  year: number; // 西元年
  month: number; // 1-12
  borrowerCount: number; // 人數
  loanAmountThousandNtd: number; // 當月新增授信金額，千元
  averageRatePct: number; // 平均利率，百分比
}

export interface MonthlyNewLoanByAgePoint extends NewLoanFigures {
  loanType: NewLoanType;
  ageGroup: BorrowerAgeGroup;
}

export interface MonthlyNewMortgageByCountyPoint extends NewLoanFigures {
  countyCode: string; // 來源的英文字母代碼（同身分證字號的縣市碼）；S 是舊高雄縣，Y 是跨區
  countyName: string;
}

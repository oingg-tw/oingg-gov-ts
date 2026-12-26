// 部署後自動比對（PRD 上線配套 6，2026-11-11 使用者定案；照數據中台 oingg-data-rust tools/post-deploy-compare.mjs 的同一套）。
// push main 前存一份每個 export view 的快照，第一輪排程跑完再抓一次（scripts/postDeployCompare.ts），逐個 view 比筆數、各欄空值率，
// 逐列分成「同一期改值、少了、多了」，超過門檻的列出來，就是這次部署的影響範圍。
// 跟範本不同的地方：gov 的 view 每個期別各一列，範本的「換到新期別」在這裡算「多了」、「退回舊期別」算「少了」；
// 雜湊每欄各一個，部署加了欄（先加新名）或刪了欄只比兩邊都有的欄，不會整個 view 都算改值，也看得出改到哪幾欄。

/** 每個 export view 的自然鍵（對應 prisma/schema.prisma 的 @id／@@unique）：period 是期別欄，key 是期別以外的鍵 */
// only：幾百萬列的 view 全部讀進來會撐爆記憶體，只比一小塊
const SMALL_COUNTIES = `county_code in ('W', 'X', 'Z')`; // 金門、澎湖、連江
export const VIEW_KEYS: Record<string, { period?: string[]; key?: string[]; only?: string }> = {
  v_bank_prepayment_penalties: { key: ['bank_name'] },
  v_business_cycle_reference_dates: { key: ['cycle_no'] },
  v_cbc_policy_rates: { period: ['effective_date'] },
  v_daily_futures_institutional_positions: { period: ['trade_date'], key: ['product_name', 'investor_type'] },
  v_daily_futures_large_trader_positions: { period: ['trade_date'], key: ['contract_code', 'expiry_scope', 'expiry_month', 'trader_type'] },
  v_daily_taiex_option_put_call_ratios: { period: ['trade_date'] },
  v_daily_taibir_rates: { period: ['trade_date'], key: ['market_type', 'term_days'] },
  v_daily_usd_twd_rates: { period: ['trade_date'] },
  v_daily_us_treasury_yields_10y: { period: ['trade_date'] },
  v_daily_wti_crude_oil_prices: { period: ['trade_date'] },
  v_ecb_policy_rates: { period: ['effective_date'] },
  v_financial_institution_posted_rates: {
    period: ['effective_date'],
    key: ['institution_code', 'rate_item_code', 'term_from_days', 'term_to_days', 'amount_tier_million_ntd'],
  },
  v_fund_daily_navs: { period: ['trade_date'], key: ['beneficiary_code'] },
  v_fund_distributions: { period: ['rights_record_date'], key: ['fund_tax_id'] },
  v_fund_profiles: { period: ['year_month'], key: ['isin_code'] },
  v_monthly_building_permits: { period: ['year_month'], key: ['permit_type', 'county_name', 'building_use'] },
  v_monthly_building_sale_registrations: { period: ['year_month'], key: ['county_name'] },
  v_monthly_business_cycle_components: { period: ['year_month'] },
  v_monthly_business_cycle_indicators: { period: ['year_month'] },
  v_monthly_capital_market_rates: { period: ['year_month'], key: ['category'] },
  v_monthly_construction_cost_indices: { period: ['year_month'], key: ['item_code'] },
  v_monthly_cpi_items: { period: ['year_month'], key: ['item_name'] },
  v_monthly_cpis: { period: ['year_month'], key: ['category'] },
  v_monthly_credit_card_online_spending: { period: ['year_month'], key: ['spending_category'] },
  v_monthly_credit_card_spending_by_age: { period: ['year_month'], key: ['spending_category', 'age_group'] },
  v_monthly_credit_card_spending_by_income: { period: ['year_month'], key: ['spending_category', 'income_group'] },
  v_monthly_effective_exchange_rates: { period: ['year_month'] },
  v_monthly_export_orders: { period: ['year_month'] },
  v_monthly_export_orders_by_product: { period: ['year_month'], key: ['product_code'] },
  v_monthly_export_orders_by_product_versions: { period: ['year_month'], key: ['product_code', 'first_seen_at'] },
  v_monthly_five_major_bank_new_loans: { period: ['year_month'], key: ['loan_type'] },
  v_monthly_five_major_bank_rates: { period: ['year_month'] },
  v_monthly_gov_bond_yields_10y: { period: ['year_month'] },
  v_monthly_labor_fund_sector_weights: { period: ['year_month'], key: ['category'] },
  v_monthly_labor_pension_fund_returns: { period: ['year_month'] },
  v_monthly_monetary_aggregate_components: { period: ['year_month'], key: ['category'] },
  v_monthly_monetary_aggregates: { period: ['year_month'] },
  v_monthly_money_market_rates: { period: ['year_month'], key: ['category'] },
  v_monthly_new_loans_by_age: { period: ['year_month'], key: ['loan_type', 'age_group'] },
  v_monthly_new_mortgages_by_county: { period: ['year_month'], key: ['county_code'] },
  v_monthly_purchasing_managers_indices: { period: ['year_month'] },
  v_monthly_stock_market_summaries: { period: ['year_month'] },
  v_bimonthly_business_sales_by_industry: { period: ['period_start'], key: ['tax_industry_level', 'tax_industry_code'] },
  v_monthly_einvoice_sales_by_county: { period: ['year_month'], key: ['county_code', 'einvoice_industry_name', 'uses_carrier'] },
  v_monthly_wholesale_retail_food_sales: { period: ['year_month'], key: ['standard_industry_code'] },
  v_annual_household_finances: { period: ['year'], key: ['group_type', 'group_key'] },
  v_annual_household_spending_shares: { period: ['year'], key: ['spending_category'] },
  v_monthly_national_pension_fund_returns: { period: ['year_month'], key: [] },
  v_labor_insurance_salary_grades: { period: [], key: ['effective_from', 'grade'] },
  v_labor_pension_contribution_grades: { period: [], key: ['effective_from', 'grade'] },
  v_mortgage_prepayment_penalty_tiers: { key: ['bank_name', 'plan_ordinal', 'from_month', 'penalty_trigger'] },
  v_national_pension_premiums: { period: [], key: ['effective_from'] },
  v_national_pension_supplements: { period: [], key: ['effective_from'] },
  v_monthly_labor_pension_guaranteed_returns: { period: ['year_month'], key: [] },
  v_annual_labor_pension_claims: { period: ['year'], key: ['amount_from_ntd'] },
  v_annual_labor_pension_wages_by_age: { period: ['year'], key: ['age_group'] },
  v_annual_life_expectancies: { period: ['year'], key: ['age'] },
  v_monthly_insurance_market_totals: { period: ['year_month'], key: ['insurance_type', 'measure', 'insurance_line'] },
  v_annual_insurance_market_indicators: { period: ['year'], key: [] },
  v_monthly_tax_revenues_by_county: { period: ['year_month'], key: ['region_name', 'tax_item'] },
  v_annual_village_incomes: { period: ['year'], key: ['county_code', 'township_name', 'village_name'] },
  v_annual_income_tax_by_group: { period: ['year'], key: ['group_type', 'group_order'] },
  v_estate_gift_tax_brackets: { period: [], key: ['tax_type', 'effective_from', 'bracket_order'] },
  v_property_tax_rates: { period: [], key: ['tax_type', 'effective_from', 'item_order'] },
  v_semiannual_urban_land_price_indices: { period: ['year', 'half'], key: ['region_name'] },
  v_annual_land_value_adjustments: { period: ['year'], key: ['value_type', 'region_name'] },
  v_monthly_loan_balances_by_age: { period: ['year_month'], key: ['loan_type', 'age_group'] },
  v_monthly_mortgage_balances_by_county: { period: ['year_month'], key: ['county_code'] },
  v_monthly_personal_loan_distributions: { period: ['year_month'], key: ['loan_type', 'loan_basis'] },
  v_monthly_construction_loans_by_region: { period: ['year_month'], key: ['region_name'] },
  v_monthly_credit_card_rate_distributions: { period: ['year_month'], key: ['rate_from_pct'] },
  v_annual_loan_delinquencies_by_age: { period: ['year'], key: ['sex', 'age_group', 'loan_type'] },
  v_monthly_fund_expenses: { period: ['year_month'], key: ['fund_tax_id'] },
  v_quarterly_insurer_financials: { period: ['year', 'quarter'], key: ['insurer_name'] },
  v_annual_insurer_business_overviews: { period: ['year'], key: ['insurer_name'] },
  v_monthly_ownership_registrations: { period: ['year_month'], key: ['property_type', 'county_code', 'registration_type'] },
  v_monthly_building_starts: { period: ['year_month'], key: ['county_name'] },
  v_monthly_taipei_housing_price_indices: { period: ['year_month'], key: ['housing_type'] },
  v_monthly_consumer_loan_balances: { period: ['year_month'], key: ['loan_type'] },
  v_monthly_youth_home_loans: { period: ['year_month'], key: ['bank_name'] },
  v_monthly_township_populations: { period: ['year_month'], key: ['township_code'] },
  v_medical_product_permits: { key: ['permit_no'] },
  v_invention_patents: { period: ['announcement_date'], key: ['application_no'] },
  v_invention_patent_transfers: { key: ['application_no', 'transfer_sequence'] },
  v_monthly_salaries_by_industry: { period: ['year_month'], key: ['group_type', 'group_name'] },
  v_annual_salaries_by_occupation: { period: ['year'], key: ['standard_industry_code', 'occupation_name'] },
  v_annual_starting_salaries: { period: ['year'], key: ['education_level', 'group_type', 'group_name'] },
  v_quarterly_home_contract_prices: { period: ['year', 'quarter'], key: ['county_code', 'building_type'] },
  v_home_contracts: {
    period: ['year', 'quarter'],
    key: ['county_code', 'township_name', 'building_type', 'price_per_ping', 'floor_area_from_ping', 'floor_area_to_ping', 'building_age_from_years', 'includes_parking', 'duplicate_ordinal'],
  },
  v_quarterly_deposit_loan_rates: { period: ['year', 'quarter'], key: ['institution_type'] },
  v_monthly_domestic_bank_overdue_loans: { period: ['year_month'] },
  v_monthly_bank_asset_qualities: { period: ['year_month'], key: ['bank_name'] },
  v_monthly_credit_card_issuer_statistics: { period: ['year_month'], key: ['issuer_name'] },
  v_credit_card_issuer_terms: { period: ['data_date'], key: ['issuer_name'] },
  v_credit_card_revolving_rate_tiers: { period: ['data_date'], key: ['issuer_name', 'card_type', 'tier_ordinal'] },
  v_monthly_trade_values_by_commodity: { period: ['year_month'], key: ['trade_flow', 'commodity_level', 'commodity_code'] },
  v_monthly_unemployment_rates: { period: ['year_month'], key: ['category'] },
  v_monthly_usd_exchange_rates: { period: ['year_month'], key: ['currency_code'] },
  v_quarterly_gdp_expenditures: { period: ['year', 'quarter'], key: ['category'] },
  v_quarterly_gdps: { period: ['year', 'quarter'], key: ['category'] },
  v_quarterly_insurer_disputes: { period: ['year', 'quarter'], key: ['insurer_name'] },
  v_quarterly_us_gnp_deflators: { period: ['year', 'quarter'] },
  v_us_policy_rates: { period: ['effective_date'] },
  v_real_estate_sales: { key: ['transaction_no'], only: SMALL_COUNTIES },
  v_real_estate_presales: { key: ['transaction_no'], only: SMALL_COUNTIES },
  v_real_estate_rentals: { key: ['transaction_no'], only: SMALL_COUNTIES },
};

/** 門檻：同一期改值、少了超過 max(5 列, 1%)；任一欄空值率多 2 個百分點以上 */
export const THRESHOLDS = { minRows: 5, share: 0.01, nullRatePoints: 2 };

/** 每欄的雜湊取 md5 前 6 碼，空值記成 NULL_CELL；一列就是各欄雜湊照 columns 的順序接起來 */
export const CELL = 6;
export const NULL_CELL = '-'.repeat(CELL);

/** 一個 view 的快照：columns 是算雜湊的欄（自然鍵和 updated_at 以外的全部），rows[鍵][期別] 是那列各欄的雜湊 */
export type ViewSnapshot = { columns: string[]; rows: Record<string, Record<string, string>> };
export type Snapshot = Record<string, ViewSnapshot>;

const EMPTY: ViewSnapshot = { columns: [], rows: {} };

/** 兩份快照逐個 view 比；flagged 是超過門檻的 view（依同一期改值、少了的列數排序） */
export const compareSnapshots = (before: Snapshot, after: Snapshot, t = THRESHOLDS) => {
  const results = [...new Set([...Object.keys(before), ...Object.keys(after)])].map((view) => {
    const b = before[view] ?? EMPTY;
    const a = after[view] ?? EMPTY;
    // 兩邊都有的欄：[欄名, 在部署前那列的位置, 在現在那列的位置]
    const shared = b.columns.filter((c) => a.columns.includes(c)).map((c) => [c, b.columns.indexOf(c) * CELL, a.columns.indexOf(c) * CELL] as const);
    const cell = (cells: string, at: number) => cells.slice(at, at + CELL);
    const count = (counts: Record<string, number>, column: string) => (counts[column] = (counts[column] ?? 0) + 1);
    const r = { view, before: 0, after: 0, changed: [] as [string, string][], changedColumns: {} as Record<string, number>, removed: [] as [string, string][], added: 0, reasons: [] as string[] };
    const nullsBefore: Record<string, number> = {};
    const nullsAfter: Record<string, number> = {};
    for (const [key, periods] of Object.entries(b.rows)) {
      for (const [period, cells] of Object.entries(periods)) {
        r.before += 1;
        for (const [column, at] of shared) if (cell(cells, at) === NULL_CELL) count(nullsBefore, column);
        const now = a.rows[key]?.[period];
        if (now === undefined) {
          r.removed.push([key, period]);
          continue;
        }
        const diff = shared.filter(([, at, nowAt]) => cell(cells, at) !== cell(now, nowAt));
        if (diff.length > 0) r.changed.push([key, period]);
        for (const [column] of diff) count(r.changedColumns, column);
      }
    }
    for (const [key, periods] of Object.entries(a.rows)) {
      for (const [period, cells] of Object.entries(periods)) {
        r.after += 1;
        for (const [column, , at] of shared) if (cell(cells, at) === NULL_CELL) count(nullsAfter, column);
        if (b.rows[key]?.[period] === undefined) r.added += 1;
      }
    }
    const limit = Math.max(t.minRows, Math.ceil(r.before * t.share));
    const rate = (n: number | undefined, total: number) => (total ? ((n ?? 0) / total) * 100 : 0);
    r.reasons = [
      r.changed.length > limit ? `同一期改值 ${r.changed.length} 列` : '',
      r.removed.length > limit ? `少了 ${r.removed.length} 列` : '',
      ...shared.map(([column]) => {
        const points = rate(nullsAfter[column], r.after) - rate(nullsBefore[column], r.before);
        return points >= t.nullRatePoints ? `${column} 空值率多 ${points.toFixed(1)} 個百分點` : '';
      }),
    ].filter(Boolean);
    return r;
  });
  const flagged = results
    .filter((r) => r.reasons.length > 0)
    .sort((x, y) => y.changed.length + y.removed.length - (x.changed.length + x.removed.length));
  return { results, flagged };
};

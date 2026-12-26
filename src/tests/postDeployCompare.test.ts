import { describe, it, expect } from 'vitest';
import { compareSnapshots, NULL_CELL, VIEW_KEYS, type ViewSnapshot } from '@/shared/postDeployCompare';
import { DATASET_BY_JOB } from '@/shared/ingestDatasets';

// 部署後自動比對：逐列分同一期改值、少了、多了，門檻 max(5 列, 1%)；各欄空值率多 2 個百分點以上要列；只比兩邊都有的欄。
/** n 個鍵、每個鍵一個期別，每列各欄的雜湊都是 cells */
const view = (n: number, columns = ['x', 'y'], cells = 'aaaaaabbbbbb'): ViewSnapshot => ({
  columns,
  rows: Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, { '2026-10-01': cells }])),
});

describe('post-deploy compare', () => {
  it('counts changed, removed and added rows separately, with the max(5 rows, 1%) threshold', () => {
    const before = { a: view(100) };
    const after = { a: view(100) };
    for (let i = 0; i < 6; i += 1) after.a.rows[`k${i}`] = { '2026-10-01': 'aaaaaacccccc' }; // y 同一期改值 6 列 > 5
    after.a.rows.k10 = { '2026-10-01': 'aaaaaabbbbbb', '2026-11-01': 'aaaaaabbbbbb' }; // 多了新期別：正常，不算
    delete after.a.rows.k11; // 少了 1 列，沒超過
    const { results, flagged } = compareSnapshots(before, after);
    expect(results[0]).toMatchObject({ before: 100, after: 100, added: 1, changedColumns: { y: 6 }, removed: [['k11', '2026-10-01']] });
    expect(results[0]!.changed).toHaveLength(6);
    expect(flagged.map((r) => r.reasons)).toEqual([['同一期改值 6 列']]);
  });

  it('flags a 2-point rise in a column null rate and ignores columns the deploy added or dropped', () => {
    const before = { a: view(100) };
    // 部署加了 z（先加新名，舊列都是空值）、拿掉了 x：只比 y
    const after = { a: view(100, ['y', 'z'], `bbbbbb${NULL_CELL}`) };
    for (let i = 0; i < 3; i += 1) after.a.rows[`k${i}`] = { '2026-10-01': NULL_CELL + NULL_CELL }; // y 變空值 3 列
    const { results, flagged } = compareSnapshots(before, after);
    expect(results[0]!.changedColumns).toEqual({ y: 3 });
    expect(flagged.map((r) => r.reasons)).toEqual([['y 空值率多 3.0 個百分點']]);
  });

  it('counts every row of a view that disappeared as removed', () => {
    const { flagged } = compareSnapshots({ gone: view(20) }, {});
    expect(flagged.map((r) => r.reasons)).toEqual([['少了 20 列']]);
  });

  it('has a natural key for every dataset', () => {
    // 跟主資料集同一次匯入寫的 view，沒有自己的 job（2026-11-23 起）
    const companionViews = [
      'v_monthly_new_mortgages_by_county',
      'v_monthly_capital_market_rates',
      'v_monthly_cpi_items',
      'v_monthly_monetary_aggregate_components',
      'v_monthly_business_cycle_components',
      'v_monthly_usd_exchange_rates',
      'v_monthly_export_orders_by_product',
      'v_monthly_export_orders_by_product_versions',
      'v_monthly_credit_card_spending_by_income',
      'v_monthly_credit_card_online_spending',
      'v_annual_household_spending_shares',
      'v_labor_insurance_salary_grades',
      'v_labor_pension_contribution_grades',
      'v_national_pension_premiums',
      'v_national_pension_supplements',
      'v_monthly_labor_pension_guaranteed_returns',
      'v_annual_labor_pension_claims',
      'v_annual_labor_pension_wages_by_age',
      'v_annual_insurance_market_indicators',
      'v_annual_income_tax_by_group',
      'v_estate_gift_tax_brackets',
      'v_property_tax_rates',
      'v_annual_land_value_adjustments',
      'v_monthly_mortgage_balances_by_county',
      'v_monthly_personal_loan_distributions',
      'v_monthly_construction_loans_by_region',
      'v_monthly_credit_card_rate_distributions',
      'v_annual_loan_delinquencies_by_age',
      'v_annual_insurer_business_overviews',
      'v_mortgage_prepayment_penalty_tiers',
      'v_quarterly_home_contract_prices',
      'v_real_estate_presales',
      'v_real_estate_rentals',
      'v_credit_card_revolving_rate_tiers',
    ];
    expect(Object.keys(VIEW_KEYS).sort()).toEqual([...Object.values(DATASET_BY_JOB), ...companionViews].sort());
  });
});

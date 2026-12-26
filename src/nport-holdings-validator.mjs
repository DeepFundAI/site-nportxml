// NPORTXML Local v1.0.1 — Part C (<invstOrSecs>) 5-XSD & BigInt pctVal Validator.
import {
  XSD_PATTERNS, UNIT_TYPES, PAYOFF_PROFILES, FAIR_VALUE_LEVELS,
  MVP_ASSET_SET, OUT_OF_MVP_ASSET_SET, ISSUER_CATEGORY_SET,
  LIQUIDITY_CIRCUMSTANCES, COUPON_CATEGORIES, YES_NO
} from './sec-nport-spec.mjs';
import { ACTIVE_ISO_COUNTRY_SET, OBSOLETE_COUNTRY_SET, NON_USD_CURRENCY_SET } from './sec-geo-currency.mjs';
import { SCALE8, absBigInt, computeExpectedPctValScaled8, formatScaled8 } from './nport-math-pii.mjs';
import { pushFinding, checkAsciiText, checkDecimalField, checkDateField } from './nport-validator-helpers.mjs';

export function validateHoldings(filing, findings, ro, netAssetsScaled8) {
  const rows = filing.holdings || [];
  let sumValUsdScaled8 = 0n;
  let sumPctValScaled8 = 0n;
  let numericPctCount = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const sc = `holding[${i + 1}]`;
    if (r.outOfMvpFlag) {
      pushFinding(findings, 'FATAL', 'OUT_OF_MVP_ROW', sc, 'outOfMvpFlag', `Row marked out-of-MVP (${r.outOfMvpFlag}): Part D / C.10 repos / C.11 derivatives / C.9 convertibles are unsupported in MVP v1.0.1.`, ro);
    }
    checkAsciiText(findings, ro, sc, 'name', r.name, { required: true, maxLen: 150, nonEntity: true });
    if (!XSD_PATTERNS.leiRssNa.test(String(r.lei ?? ''))) {
      pushFinding(findings, 'FATAL', 'INVALID_HOLDING_LEI', sc, 'lei', 'Issuer LEI must be a 20-char ISO 17442 LEI, 10-digit RSSD ID, or N/A.', ro);
    }
    checkAsciiText(findings, ro, sc, 'title', r.title, { required: true, maxLen: 150, nonEntity: true });
    if (!XSD_PATTERNS.cusipNa.test(String(r.cusip ?? ''))) {
      pushFinding(findings, 'FATAL', 'INVALID_CUSIP', sc, 'cusip', 'CUSIP must be 9 valid characters (check Excel-stripped leading zeros) or N/A.', ro);
    }
    // Identifiers: >= 1 of isin, ticker, other required by XSD
    const hasIsin = Boolean(String(r.isin ?? '').trim());
    const hasTicker = Boolean(String(r.ticker ?? '').trim());
    const hasOther = Boolean(String(r.otherId ?? '').trim() || String(r.otherIdDesc ?? '').trim());
    if (!hasIsin && !hasTicker && !hasOther) {
      pushFinding(findings, 'FATAL', 'MISSING_IDENTIFIER', sc, 'identifiers', 'At least one identifier (ISIN, Ticker, or Other + Description) is required by XSD.', ro);
    }
    if (hasIsin && !XSD_PATTERNS.isinNa.test(String(r.isin))) {
      pushFinding(findings, 'FATAL', 'INVALID_ISIN', sc, 'isin', 'ISIN must be 12 valid ISO 6166 characters or N/A.', ro);
    }
    if (hasTicker) checkAsciiText(findings, ro, sc, 'ticker', r.ticker, { required: true, maxLen: 40, entity: true });
    if (hasOther) {
      checkAsciiText(findings, ro, sc, 'otherId', r.otherId, { required: true, maxLen: 150, nonEntity: true });
      checkAsciiText(findings, ro, sc, 'otherIdDesc', r.otherIdDesc, { required: true, maxLen: 150, nonEntity: true });
    }

    checkDecimalField(findings, ro, sc, 'balance', r.balance, { required: true, allowNegative: true, allowNA: true });
    if (!UNIT_TYPES.includes(r.units)) {
      pushFinding(findings, 'FATAL', 'INVALID_UNITS', sc, 'units', `Units must be one of ${UNIT_TYPES.join(', ')}.`, ro);
    }
    if (r.units === 'OU') {
      checkAsciiText(findings, ro, sc, 'descOthUnits', r.descOthUnits, { required: true, maxLen: 150, nonEntity: true });
    } else if (String(r.descOthUnits ?? '').trim()) {
      pushFinding(findings, 'FATAL', 'UNEXPECTED_DESC_OTH_UNITS', sc, 'descOthUnits', 'descOthUnits is only permitted when units = OU.', ro);
    }

    const cur = String(r.curCd ?? '');
    if (cur === 'USD' || cur === 'N/A') {
      if (String(r.exchangeRt ?? '').trim()) {
        pushFinding(findings, 'FATAL', 'UNEXPECTED_EXCHANGE_RATE', sc, 'exchangeRt', 'exchangeRt must be omitted when currency is USD or N/A.', ro);
      }
    } else if (NON_USD_CURRENCY_SET.has(cur)) {
      checkDecimalField(findings, ro, sc, 'exchangeRt', r.exchangeRt, { required: true, allowNegative: true, allowNA: true });
    } else {
      pushFinding(findings, 'FATAL', 'INVALID_CURRENCY', sc, 'curCd', `Currency "${cur}" is not in SEC ISO_ALL_CURRENCY_NA_CODE.`, ro);
    }

    const pValUsd = checkDecimalField(findings, ro, sc, 'valUSD', r.valUSD, { required: true, allowNegative: true, allowNA: true });
    const pPctVal = checkDecimalField(findings, ro, sc, 'pctVal', r.pctVal, { required: true, allowNegative: true, allowNA: true });
    if (pValUsd && !pValUsd.isNA) sumValUsdScaled8 += pValUsd.scaled8;
    if (pPctVal && !pPctVal.isNA) {
      sumPctValScaled8 += pPctVal.scaled8;
      numericPctCount += 1;
      if (pValUsd && !pValUsd.isNA && netAssetsScaled8 !== null) {
        const exp = computeExpectedPctValScaled8(pValUsd.scaled8, netAssetsScaled8);
        if (exp.ok) {
          const diff = absBigInt(pPctVal.scaled8 - exp.scaled8);
          if (diff > 5000000n) { // > 0.05 percentage points
            pushFinding(findings, 'WARNING', 'PCTVAL_MISMATCH', sc, 'pctVal', `pctVal (${formatScaled8(pPctVal.scaled8, 2, 4)}%) differs from valUSD/netAssets*100 (${formatScaled8(exp.scaled8, 2, 4)}%). Verify percentage vs decimal scaling.`, ro);
          }
        }
      }
    }
    if (r.isIncluded80Pct && !YES_NO.includes(r.isIncluded80Pct)) {
      pushFinding(findings, 'FATAL', 'INVALID_80PCT_FLAG', sc, 'isIncluded80Pct', 'C.2.e isIncludedFunds80PercentBasket must be Y, N, or omitted.', ro);
    }

    if (!PAYOFF_PROFILES.includes(r.payoffProfile)) {
      pushFinding(findings, 'FATAL', 'INVALID_PAYOFF', sc, 'payoffProfile', `payoffProfile must be one of ${PAYOFF_PROFILES.join(', ')}.`, ro);
    }
    if (OUT_OF_MVP_ASSET_SET.has(r.assetCat)) {
      pushFinding(findings, 'FATAL', 'OUT_OF_MVP_DERIVATIVE', sc, 'assetCat', `Derivative asset category "${r.assetCat}" requires Item C.11 <derivativeInfo>, which is outside MVP v1.0.1 scope.`, ro);
    } else if (!MVP_ASSET_SET.has(r.assetCat)) {
      pushFinding(findings, 'FATAL', 'INVALID_ASSET_CAT', sc, 'assetCat', `Invalid asset category "${r.assetCat}".`, ro);
    } else if (r.assetCat === 'OTHER') {
      checkAsciiText(findings, ro, sc, 'assetDesc', r.assetDesc, { required: true, maxLen: 150, nonEntity: true });
    }
    if (!ISSUER_CATEGORY_SET.has(r.issuerCat)) {
      pushFinding(findings, 'FATAL', 'INVALID_ISSUER_CAT', sc, 'issuerCat', `Invalid issuer category "${r.issuerCat}".`, ro);
    } else if (r.issuerCat === 'OTHER') {
      checkAsciiText(findings, ro, sc, 'issuerDesc', r.issuerDesc, { required: true, maxLen: 150, nonEntity: true });
    }

    if (OBSOLETE_COUNTRY_SET.has(r.invCountry)) {
      pushFinding(findings, 'FATAL', 'OBSOLETE_COUNTRY_CODE', sc, 'invCountry', `Obsolete SEC country code "${r.invCountry}" is rejected; use active ISO 3166-1 alpha-2 code.`, ro);
    } else if (r.invCountry !== 'N/A' && !ACTIVE_ISO_COUNTRY_SET.has(r.invCountry)) {
      pushFinding(findings, 'FATAL', 'INVALID_INV_COUNTRY', sc, 'invCountry', `invCountry "${r.invCountry}" is not an active ISO country code or N/A.`, ro);
    }
    if (r.invOthCountry) {
      if (OBSOLETE_COUNTRY_SET.has(r.invOthCountry) || (r.invOthCountry !== 'N/A' && !ACTIVE_ISO_COUNTRY_SET.has(r.invOthCountry))) {
        pushFinding(findings, 'FATAL', 'INVALID_INV_OTH_COUNTRY', sc, 'invOthCountry', `invOthCountry "${r.invOthCountry}" is invalid or obsolete.`, ro);
      }
    }
    if (!YES_NO.includes(r.isRestrictedSec)) {
      pushFinding(findings, 'FATAL', 'INVALID_RESTRICTED', sc, 'isRestrictedSec', 'isRestrictedSec must be Y or N.', ro);
    }

    if (r.liquidityMode !== 'NA' && r.liquidityMode !== 'BUCKETS') {
      pushFinding(findings, 'FATAL', 'INVALID_LIQUIDITY_MODE', sc, 'liquidityMode', `Invalid C.7 liquidityMode "${r.liquidityMode}" (must be NA or BUCKETS).`, ro);
    } else if (r.liquidityMode === 'BUCKETS') {
      const pairs = [['HLI', r.liqHli], ['MLI', r.liqMli], ['LLI', r.liqLli], ['ILI', r.liqIli]].filter(([, v]) => String(v ?? '').trim() !== '');
      if (pairs.length === 0) {
        pushFinding(findings, 'FATAL', 'EMPTY_LIQUIDITY_BUCKETS', sc, 'fundCats', 'Select at least one C.7 liquidity bucket percentage (HLI/MLI/LLI/ILI) or switch C.7 mode to N/A.', ro);
      } else {
        let liqSum = 0n;
        for (const [cat, val] of pairs) {
          const p = checkDecimalField(findings, ro, sc, `liq${cat}`, val, { required: true, allowNegative: false, maxScaled8: 100n * SCALE8 });
          if (p) liqSum += p.scaled8;
        }
        if (absBigInt(liqSum - 100n * SCALE8) > 1000000n) {
          pushFinding(findings, 'WARNING', 'LIQUIDITY_PCT_SUM', sc, 'fundCats', `C.7 liquidity bucket percentages sum to ${formatScaled8(liqSum, 2, 2)}% (expected ~100.00%).`, ro);
        }
        if (r.liqCircumstance && !LIQUIDITY_CIRCUMSTANCES.includes(r.liqCircumstance)) {
          pushFinding(findings, 'FATAL', 'INVALID_LIQ_CIRCUMSTANCE', sc, 'liqCircumstance', 'Invalid C.7.b liquidity circumstance enum.', ro);
        }
      }
    }
    if (!FAIR_VALUE_LEVELS.includes(r.fairValLevel)) {
      pushFinding(findings, 'FATAL', 'INVALID_FAIR_VAL', sc, 'fairValLevel', 'fairValLevel must be 1, 2, 3, or N/A.', ro);
    }
    if (r.includeDebtSec) {
      checkDateField(findings, ro, sc, 'maturityDt', r.maturityDt, { required: true, minYear: 1980, maxYear: 9999, allowNA: true });
      if (!COUPON_CATEGORIES.includes(r.couponKind)) pushFinding(findings, 'FATAL', 'INVALID_COUPON_KIND', sc, 'couponKind', 'couponKind must be Fixed, Floating, Variable, or None.', ro);
      checkDecimalField(findings, ro, sc, 'annualizedRt', r.annualizedRt, { required: true, allowNegative: true, allowNA: true });
      for (const flag of ['isDefault', 'areIntrstPmntsInArrs', 'isPaidKind']) {
        if (!YES_NO.includes(r[flag])) pushFinding(findings, 'FATAL', 'INVALID_DEBT_FLAG', sc, flag, `${flag} must be Y or N.`, ro);
      }
    }
    if (r.isCashCollateral === 'Y') checkDecimalField(findings, ro, sc, 'cashCollateralVal', r.cashCollateralVal, { required: true, allowNegative: true });
    if (r.isNonCashCollateral === 'Y') checkDecimalField(findings, ro, sc, 'nonCashCollateralVal', r.nonCashCollateralVal, { required: true, allowNegative: true });
    if (r.isLoanByFund === 'Y') checkDecimalField(findings, ro, sc, 'loanVal', r.loanVal, { required: true, allowNegative: true });
  }
  return { holdingCount: rows.length, sumValUsdScaled8, sumPctValScaled8, numericPctCount };
}

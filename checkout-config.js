// NPORTXML Local v1.0.1 Free Preview configuration.
// Hard-locked to free_preview: checkoutEnabled/salesEnabled/paymentsEnabled = false, zero external network calls.
window.NPORTXML_CHECKOUT_CONFIG = Object.freeze({
  productSlug: 'nportxml-local',
  productName: 'NPORTXML Local',
  version: '1.0.1',
  specVersion: 'v1.13 (March 2025 · EDGAR Release 25.1)',
  launchPhase: 'free_preview',
  checkoutEnabled: false,
  salesEnabled: false,
  paymentsEnabled: false,
  checkoutUrl: '',
  domain: 'https://nportxml.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  relatedUtilities: Object.freeze([
    Object.freeze({
      slug: 'edgar24f2-local',
      name: 'EDGAR24F2 Local',
      url: 'https://edgar24f2.deepfundai.com/',
      summary: 'Offline SEC Form 24F-2NT & 24F-2NT/A multi-series XML v2.2 compiler & BigInt fee reconciler.'
    })
  ]),
  plans: Object.freeze([
    Object.freeze({
      id: 'solo',
      name: 'Solo Fund',
      priceUsd: 59,
      billing: 'one-time',
      checkoutUrl: '',
      anchorNote: 'One-time offline license vs. $149-$250+ per-filing EDGAR agent fees.',
      summary: 'One-time browser-local license for single registered mutual funds, boutique ETFs, or closed-end funds preparing monthly Form N-PORT XML v1.13 filings.',
      includes: Object.freeze([
        'All 4 SEC Form N-PORT submission types: NPORT-P, NPORT-P/A, NPORT-NP, NPORT-NP/A',
        '5-XSD schema checks (regLei strict 20-char, currencyConditional, C.7 fundCats, B.11 Names Rule)',
        'BigInt exact Decimal NAV balance (totAssets - totLiabs === netAssets) & pctVal check',
        'Zero external uploads enforced by CSP connect-src none + CCC-masked A4 Vector Audit PDF'
      ])
    }),
    Object.freeze({
      id: 'fund-admin-batch',
      name: 'Boutique Fund Admin Batch',
      priceUsd: 69,
      billing: 'one-time',
      seats: 'unlimited-series',
      checkoutUrl: '',
      anchorNote: 'Flat one-time offline license vs. $2,000-$5,000+ desktop licenses or enterprise suites.',
      summary: 'Unlimited fund series for boutique fund administrators, ETF issuers, and compliance teams compiling monthly N-PORT CSV schedules locally.',
      includes: Object.freeze([
        'Unlimited fund series & monthly reporting cycles across standard equity, debt & ETF portfolios',
        'Full CCC masking (********) + PII redaction across UI, Audit CSV & A4 Vector PDF',
        'Auditable Unicode Auto-Rescue ledger, 23 obsolete ISO code blocks & formula-safe CSV export',
        'Transparent Out-of-MVP guard blocking complex derivatives (C.11/DCO..DO) before EDGAR upload'
      ])
    })
  ]),
  inquiryTemplate:
    'Subject: NPORTXML Local v1.0.1 License Inquiry\n\nPlan Interest: [Solo Fund ($59 one-time) / Boutique Fund Admin Batch ($69 one-time)]\nTeam Role: [Fund Administrator / ETF Issuer / Mutual Fund Compliance / Legal Counsel]\nNumber of Fund Series: [e.g., 1-25 series]\nNotes: ',
  legalDisclaimer:
    'Independent offline utility — not affiliated with, endorsed by, or operated by the U.S. Securities and Exchange Commission (SEC) or EDGAR. MVP v1.0.1 covers standard non-derivative equity, debt, ETF, and short-term holdings (excludes C.11 derivatives, C.10 repos, convertible debt sub-blocks, B.3/B.8-B.10 risk matrices, and Part D). Always run an EDGAR TEST submission before LIVE filing.'
});

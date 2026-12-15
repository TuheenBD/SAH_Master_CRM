import type { ExpenseItem, JournalEntryItem, AccountBalance, PersonalAccount, PersonalTransaction } from '../types';

export const INITIAL_EXPENSES: ExpenseItem[] = [];

// 4. GENERAL LEDGER JOURNAL ENTRIES
export const INITIAL_JOURNAL_ENTRIES: JournalEntryItem[] = [];

// 5. OFFICIAL CHART OF ACCOUNTS (BALANCES INITIALIZED)
export const FINANCIAL_BALANCES: Record<'BIZMAN' | 'LINDA' | 'ARIELMC' | 'ARIEL_ENERGY', AccountBalance[]> = {
  BIZMAN: [
    { code: '1010', name: 'Petty Cash in Office Safe', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1020', name: 'Dutch-Bangla Bank Corporate A/C', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1200', name: 'Accounts Receivable (Clients)', type: 'ASSET', classification: 'ACCOUNTS_RECEIVABLE', currency: 'BDT', balance: 0 },
    { code: '1500', name: '18 Own Fixed LED Panels, 5 Mobile Vans & Unipoles', type: 'ASSET', classification: 'FIXED_ASSET_EQUIPMENT', currency: 'BDT', balance: 0 },
    { code: '2010', name: 'Accounts Payable (50+ Vendor Boards)', type: 'LIABILITY', classification: 'ACCOUNTS_PAYABLE', currency: 'BDT', balance: 0 },
    { code: '2100', name: 'VAT & AIT Withholding Payable', type: 'LIABILITY', classification: 'TAXES_PAYABLE', currency: 'BDT', balance: 0 },
    { code: '3010', name: "Owner's Paid-up Capital", type: 'EQUITY', classification: 'OWNER_CAPITAL', currency: 'BDT', balance: 0 },
    { code: '3020', name: 'Accumulated Retained Earnings', type: 'EQUITY', classification: 'RETAINED_EARNINGS', currency: 'BDT', balance: 0 },
    { code: '4010', name: 'DOOH Media Advertising Revenue', type: 'REVENUE', classification: 'DOOH_MEDIA_REVENUE', currency: 'BDT', balance: 0 },
    { code: '4020', name: 'Event Management & Activations Revenue', type: 'REVENUE', classification: 'EVENT_ACTIVATION_REVENUE', currency: 'BDT', balance: 0 },
    { code: '5010', name: 'Vendor Billboard Rental Wholesale Cost', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_VENDOR_BOARDS', currency: 'BDT', balance: 0 },
    { code: '5020', name: 'Production, Mounting & Flex Printing', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_MATERIALS', currency: 'BDT', balance: 0 },
    { code: '6010', name: 'Client Entertainment & Meeting Dinners', type: 'EXPENSE', classification: 'MARKETING_ENTERTAINMENT', currency: 'BDT', balance: 0 },
    { code: '6020', name: 'Conveyance, Fuel & Field Inspections', type: 'EXPENSE', classification: 'MARKETING_ENTERTAINMENT', currency: 'BDT', balance: 0 },
    { code: '6030', name: 'Staff Salaries & Field Engineers', type: 'EXPENSE', classification: 'SALARIES_AND_WAGES', currency: 'BDT', balance: 0 },
    { code: '6040', name: 'Office Rent & High-Speed Optical Fiber', type: 'EXPENSE', classification: 'OFFICE_RENT_UTILITIES', currency: 'BDT', balance: 0 },
  ],
  LINDA: [
    { code: '1010', name: 'Front Desk Cash & Petty Vault', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1020', name: 'Brac Bank Corporate Resort Operations A/C', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1200', name: 'Accounts Receivable (Corporate Retreats & Banquets)', type: 'ASSET', classification: 'ACCOUNTS_RECEIVABLE', currency: 'BDT', balance: 0 },
    { code: '1500', name: 'Resort Land, Private Pool Villas & Eco-Cottages', type: 'ASSET', classification: 'FIXED_ASSET_EQUIPMENT', currency: 'BDT', balance: 0 },
    { code: '2010', name: 'Accounts Payable (Architects, Landscape & F&B Vendors)', type: 'LIABILITY', classification: 'ACCOUNTS_PAYABLE', currency: 'BDT', balance: 0 },
    { code: '2100', name: 'Government VAT & Tourism Tax Payable', type: 'LIABILITY', classification: 'TAXES_PAYABLE', currency: 'BDT', balance: 0 },
    { code: '3010', name: "Sponsor Directors & Investor Timeshare Equity", type: 'EQUITY', classification: 'OWNER_CAPITAL', currency: 'BDT', balance: 0 },
    { code: '3020', name: 'Accumulated Retained Operating Surplus', type: 'EQUITY', classification: 'RETAINED_EARNINGS', currency: 'BDT', balance: 0 },
    { code: '4010', name: 'Private Pool Villa & Cottage Accommodation Revenue', type: 'REVENUE', classification: 'DOOH_MEDIA_REVENUE', currency: 'BDT', balance: 0 },
    { code: '4020', name: 'Corporate Retreats, Banquets & Organic Dining', type: 'REVENUE', classification: 'EVENT_ACTIVATION_REVENUE', currency: 'BDT', balance: 0 },
    { code: '5010', name: 'Resort Operations, Housekeeping & Pool Maintenance', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_VENDOR_BOARDS', currency: 'BDT', balance: 0 },
    { code: '5020', name: 'F&B Direct Supplies, Organic Sourcing & Kitchen Provisions', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_MATERIALS', currency: 'BDT', balance: 0 },
    { code: '6010', name: 'Digital Guest Acquisition & Timeshare Marketing', type: 'EXPENSE', classification: 'MARKETING_ENTERTAINMENT', currency: 'BDT', balance: 0 },
    { code: '6030', name: 'Resort Staff, Chefs, Life-Guards & Hospitality Team', type: 'EXPENSE', classification: 'SALARIES_AND_WAGES', currency: 'BDT', balance: 0 },
    { code: '6040', name: 'Property Landscaping, Solar Utilities & Optical Fiber', type: 'EXPENSE', classification: 'OFFICE_RENT_UTILITIES', currency: 'BDT', balance: 0 },
  ],
  ARIELMC: [
    { code: '1010', name: 'Petty Cash BDT (Converted Equiv)', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'USD', balance: 0 },
    { code: '1020', name: 'HSBC Corporate International USD A/C', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'USD', balance: 0 },
    { code: '1200', name: 'Accounts Receivable (UK, EU, US Importers)', type: 'ASSET', classification: 'ACCOUNTS_RECEIVABLE', currency: 'USD', balance: 0 },
    { code: '1300', name: 'Warehousing & Export Inventory (Jute, Leather, Ceramics)', type: 'ASSET', classification: 'INVENTORY_ASSET', currency: 'USD', balance: 0 },
    { code: '2010', name: 'Accounts Payable (Artisans & Ceramic Factories)', type: 'LIABILITY', classification: 'ACCOUNTS_PAYABLE', currency: 'USD', balance: 0 },
    { code: '2200', name: 'Freight Forwarding & Shipping Line Due', type: 'LIABILITY', classification: 'ACCRUED_EXPENSES', currency: 'USD', balance: 0 },
    { code: '3010', name: "Founder's Trade Capital", type: 'EQUITY', classification: 'OWNER_CAPITAL', currency: 'USD', balance: 0 },
    { code: '3020', name: 'Export Retained Surplus', type: 'EQUITY', classification: 'RETAINED_EARNINGS', currency: 'USD', balance: 0 },
    { code: '4010', name: 'Export Sales: UK, EU, US, Australia', type: 'REVENUE', classification: 'EXPORT_SALES_REVENUE', currency: 'USD', balance: 0 },
    { code: '5010', name: 'Raw Material Procurement (Jute, Leather, Clay)', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_MATERIALS', currency: 'USD', balance: 0 },
    { code: '5020', name: 'International Sea Freight & Port Handling', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_FREIGHT', currency: 'USD', balance: 0 },
    { code: '6010', name: 'International Trade Exhibitions & Samples', type: 'EXPENSE', classification: 'MARKETING_ENTERTAINMENT', currency: 'USD', balance: 0 },
    { code: '6030', name: 'QA Inspectors & Sourcing Team', type: 'EXPENSE', classification: 'SALARIES_AND_WAGES', currency: 'USD', balance: 0 },
    { code: '6040', name: 'Certifications (SEDEX, REACH, EU Food Contact)', type: 'EXPENSE', classification: 'OFFICE_RENT_UTILITIES', currency: 'USD', balance: 0 },
  ],
  ARIEL_ENERGY: [
    { code: '1010', name: 'Petty Cash Site Operations', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1020', name: 'BRAC Bank Green Escrow A/C', type: 'ASSET', classification: 'CASH_AND_BANK', currency: 'BDT', balance: 0 },
    { code: '1200', name: 'Accounts Receivable (Factory EPC Contracts)', type: 'ASSET', classification: 'ACCOUNTS_RECEIVABLE', currency: 'BDT', balance: 0 },
    { code: '1500', name: 'PV Module & Inverter Inventory (Tier-1)', type: 'ASSET', classification: 'INVENTORY_ASSET', currency: 'BDT', balance: 0 },
    { code: '2010', name: 'Accounts Payable (SREDA Subcontractors & EPC Crews)', type: 'LIABILITY', classification: 'ACCOUNTS_PAYABLE', currency: 'BDT', balance: 0 },
    { code: '2500', name: 'Bangladesh Bank 4.5% Green Refinancing Facility', type: 'LIABILITY', classification: 'LONG_TERM_DEBT', currency: 'BDT', balance: 0 },
    { code: '3010', name: "Owner's Equity Capital", type: 'EQUITY', classification: 'OWNER_CAPITAL', currency: 'BDT', balance: 0 },
    { code: '3020', name: 'Retained EPC Project Earnings', type: 'EQUITY', classification: 'RETAINED_EARNINGS', currency: 'BDT', balance: 0 },
    { code: '4010', name: 'Turnkey C&I Rooftop Solar EPC Revenue', type: 'REVENUE', classification: 'SOLAR_EPC_REVENUE', currency: 'BDT', balance: 0 },
    { code: '4020', name: 'SREDA Net-Metering & O&M Monitoring Retainers', type: 'REVENUE', classification: 'SOLAR_EPC_REVENUE', currency: 'BDT', balance: 0 },
    { code: '5010', name: 'BOM Hardware (Jinko/LONGi Panels, Huawei Inverters)', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_MATERIALS', currency: 'BDT', balance: 0 },
    { code: '5020', name: 'Subcontractor Installation, Rigging & Safety Walkways', type: 'EXPENSE', classification: 'COST_OF_GOODS_SOLD_SUBCONTRACTOR', currency: 'BDT', balance: 0 },
    { code: '6010', name: 'Engineering Surveys, Drone Flights & Bespoke Dossiers', type: 'EXPENSE', classification: 'MARKETING_ENTERTAINMENT', currency: 'BDT', balance: 0 },
    { code: '6030', name: 'Solar Electrical Engineers & SREDA Liaison Team', type: 'EXPENSE', classification: 'SALARIES_AND_WAGES', currency: 'BDT', balance: 0 },
    { code: '6040', name: 'Testing, Grid Sync Calibration & Statutory Fees', type: 'EXPENSE', classification: 'OFFICE_RENT_UTILITIES', currency: 'BDT', balance: 0 },
  ],
};

// 6. MASTER ROLODEX CONTACTS (CORPORATE EXECUTIVES & SOURCING MANAGERS)

export const INITIAL_PERSONAL_ACCOUNTS: PersonalAccount[] = [
  {
    "id": "pacc-brac-bank",
    "accountName": "BRAC Bank Limited - Dhanmondi Branch",
    "institution": "BRAC Bank Limited",
    "accountType": "BANK_SAVINGS",
    "currency": "BDT",
    "currentBalance": 0,
    "accountNumberMasked": "154-***-***7001",
    "branch": "Dhanmondi Branch",
    "accountNumberFull": "1547104750327001",
    "routingNo": "060261205",
    "swiftCode": "BRAKBDDH",
    "debitCardNumberMasked": "4777 9200 0013 9032 (Visa Dual Currency)",
    "debitCardExp": "04/2032",
    "debitCardCvr": "294",
    "notes": "Primary executive savings & dual currency debit card for international transactions."
  },
  {
    "id": "pacc-ibbl-gulshan",
    "accountName": "Islami Bank Bangladesh Limited - Gulshan 1",
    "institution": "Islami Bank Bangladesh Limited (IBBL)",
    "accountType": "BANK_CURRENT",
    "currency": "BDT",
    "currentBalance": 0,
    "accountNumberMasked": "205-***-***61303",
    "branch": "Gulshan 1 Circle Branch",
    "accountNumberFull": "20502767400061303",
    "routingNo": "125261753",
    "swiftCode": "IBBLBDDH276",
    "debitCardNumberMasked": "4170 3311 7076 7128 (IBBL Visa Debit)",
    "debitCardExp": "10/2028",
    "debitCardCvr": "007",
    "notes": "Corporate & personal Islamic banking account with debit facility."
  },
  {
    "id": "pacc-union-pay",
    "accountName": "UnionPay International Dual Currency Card",
    "institution": "UnionPay International",
    "accountType": "CREDIT_CARD",
    "currency": "USD",
    "currentBalance": 0,
    "accountNumberMasked": "6229 **** **** 9604",
    "accountNumberFull": "3581090217080",
    "debitCardNumberMasked": "6229 3498 4131 9604 (UnionPay Dual Currency)",
    "debitCardExp": "12/2029",
    "debitCardCvr": "361",
    "notes": "International dual currency card for overseas payments and travel."
  },
  {
    "id": "pacc-payoneer-gbp",
    "accountName": "Payoneer Multi-Currency - GBP Receiving",
    "institution": "Payoneer / Citibank London",
    "accountType": "BANK_CURRENT",
    "currency": "GBP",
    "currentBalance": 0,
    "accountNumberMasked": "5629**** (GBP)",
    "accountNumberFull": "56290175",
    "branch": "Canada Square, Canary Wharf London, E14 5LB UK",
    "sortCode": "185008",
    "iban": "GB33CITI18500856290175",
    "bic": "CITIGB2L",
    "swiftCode": "CITIGB2L",
    "notes": "Receiving account for ArielMC UK buyer remittances and export settlements."
  },
  {
    "id": "pacc-payoneer-usd",
    "accountName": "Payoneer Multi-Currency - USD Receiving",
    "institution": "Payoneer / Citibank New York",
    "accountType": "BANK_CURRENT",
    "currency": "USD",
    "currentBalance": 0,
    "accountNumberMasked": "7058**** (USD Checking)",
    "accountNumberFull": "70586340002591807",
    "branch": "111 Wall Street New York, NY 10043 USA",
    "routingNo": "031100209 (ABA)",
    "swiftCode": "CITIUS33",
    "notes": "Receiving account for USA & International buyer export payments and LC settlements."
  },
  {
    "id": "pacc-bkash-personal",
    "accountName": "bKash Personal MFS Wallet",
    "institution": "bKash Limited",
    "accountType": "MFS_BKASH_NAGAD",
    "currency": "BDT",
    "currentBalance": 0,
    "accountNumberMasked": "01755-***202",
    "accountNumberFull": "01755526202",
    "notes": "Mobile financial service wallet for immediate domestic conveyance & operational payments."
  },
  {
    "id": "pacc-nagad-personal",
    "accountName": "Nagad Personal MFS Wallet",
    "institution": "Nagad Limited",
    "accountType": "MFS_BKASH_NAGAD",
    "currency": "BDT",
    "currentBalance": 0,
    "accountNumberMasked": "01755-***202",
    "accountNumberFull": "01755526202",
    "notes": "Post office digital financial service wallet for domestic utility & mobile payments."
  },
  {
    "id": "pacc-cellfin-ibbl",
    "accountName": "CellFin Digital Smart Banking",
    "institution": "Islami Bank Bangladesh Limited",
    "accountType": "MFS_BKASH_NAGAD",
    "currency": "BDT",
    "currentBalance": 0,
    "accountNumberMasked": "01755-***202",
    "accountNumberFull": "01755526202",
    "notes": "Digital wallet & virtual card integration linked with IBBL Gulshan account."
  }
];

// 8. PERSONAL INFLOW / OUTFLOW TRANSACTIONS
export const INITIAL_PERSONAL_TRANSACTIONS: PersonalTransaction[] = [];

// 9. DOCUMENT CENTER VAULT

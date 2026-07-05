'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import AuthorizedReceiptImage from '../components/authorized-receipt-image';
import { DateTimeStack, formatDateOnly, formatDateTimeInline } from '../components/date-time';
import { logFrontendDebug } from '../components/frontend-debug';
import { clearStoredSession, readStoredToken, readStoredUser, writeStoredSession } from '../components/session';

type HealthResponse = {
  service: string;
  status: string;
  timestamp: string;
};

type SetupStatusResponse = {
  initialized: boolean;
  register_allowed: boolean;
  user_count: number;
};

type User = {
  id: number;
  username: string;
};

type AuthResponse = {
  token: string;
  user: User;
};

type Transaction = {
  id: number;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  occurred_at: string;
};

type CategoryTotal = {
  category: string;
  type: 'income' | 'expense';
  amount: number;
};

type MonthlyPoint = {
  month: string;
  income: number;
  expense: number;
};

type Summary = {
  total_income: number;
  total_expense: number;
  net_cashflow: number;
  transaction_count: number;
  category_totals: CategoryTotal[];
  monthly_trend: MonthlyPoint[];
};

type DashboardResponse = {
  user: User;
  summary: Summary;
  recent_transactions: Transaction[];
  line_receipts: LineReceipt[];
  ocr_status: {
    enabled: boolean;
    message: string;
  };
};

type LineReceipt = {
  id: number;
  line_message_id: string;
  image_path: string;
  image_mime_type: string;
  ocr_text: string;
  receipt_title: string;
  total_amount?: number;
  receipt_date?: string;
  vendor_name: string;
  currency_code: string;
  processing_status: string;
  processing_error: string;
  linked_transaction_id?: number;
  suggested_transaction?: ReceiptTransactionSuggestion;
  created_at: string;
  updated_at: string;
};

type ReceiptTransactionSuggestion = {
  type: 'income' | 'expense';
  category: string;
  description: string;
  occurred_at: string;
  confidence: 'low' | 'medium' | 'high';
};

type AuthMode = 'login' | 'register';
type Locale = 'th' | 'en';

type Tone = 'success' | 'error' | 'neutral';

function resolveNextPath(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/login')) {
    return '/dashboard';
  }

  return next;
}

type Copy = {
  languageLabel: string;
  productName: string;
  authBadge: string;
  authHeadline: string;
  authLede: string;
  firstRunBadge: string;
  firstRunTitle: string;
  firstRunSubtitle: string;
  firstRunSteps: string[];
  authCardTitle: string;
  authCardSubtitle: string;
  featureIntro: string;
  featureList: string[];
  previewTitle: string;
  previewCards: Array<{ title: string; detail: string }>;
  trustStrip: string[];
  secureAccess: string;
  backendAvailable: string;
  backendUnavailable: string;
  healthStatus: (service: string, status: string, timestamp: string) => string;
  checkingBackendHealth: string;
  login: string;
  register: string;
  username: string;
  password: string;
  usernamePlaceholder: string;
  passwordPlaceholder: string;
  passwordHint: string;
  usernameHint: string;
  usernameRequired: string;
  usernameTooShort: string;
  passwordTooShort: string;
  usernameTooLong: string;
  usernameInvalid: string;
  passwordEdgeSpaces: string;
  loginModeTitle: string;
  loginModeBody: string;
  registerModeTitle: string;
  registerModeBody: string;
  secondaryHintLogin: string;
  secondaryHintRegister: string;
  working: string;
  createAccount: string;
  signIn: string;
  registerSuccess: string;
  loginSuccess: string;
  authenticationFailed: string;
  duplicateUsername: string;
  switchedToLogin: string;
  invalidCredentials: string;
  setupAlreadyCompleted: string;
  setupNotCompleted: string;
  firstAccountTitle: string;
  firstAccountSubtitle: string;
  existingAccountTitle: string;
  existingAccountSubtitle: string;
  dashboardEyebrow: string;
  dashboardHeadline: (name: string) => string;
  dashboardLede: string;
  commandCenter: string;
  insightDeck: string;
  quickCapture: string;
  operationsDesk: string;
  latestEntry: string;
  noLatestEntry: string;
  topCategoryLabel: string;
  noTopCategory: string;
  systemSnapshot: string;
  activeCatalog: string;
  entriesLogged: string;
  byCategory: string;
  totalIncome: string;
  totalExpense: string;
  netCashflow: string;
  transactions: string;
  monthlyTrend: string;
  lastSixMonths: string;
  noMonthlyData: string;
  categoryMix: string;
  logOut: string;
  noCategories: string;
  ocrStatus: string;
  enabled: string;
  planned: string;
  ocrFallback: string;
  addTransaction: string;
  incomeOrExpense: string;
  type: string;
  amount: string;
  category: string;
  description: string;
  amountPlaceholder: string;
  categoryPlaceholder: string;
  descriptionPlaceholder: string;
  saving: string;
  saveTransaction: string;
  transactionSaved: string;
  saveFailed: string;
  amountMustBePositive: string;
  categoryRequired: string;
  occurredAt: string;
  occurredAtHint: string;
  sessionExpired: string;
  refreshDashboard: string;
  dashboardUpdated: string;
  pulseTitle: string;
  pulseHealthy: string;
  pulseWarning: string;
  pulseStarting: string;
  recentActivityTitle: string;
  recentActivityHint: string;
  basedOnRecentEntries: string;
  todayNet: string;
  last7DaysNet: string;
  activeRecentCategories: string;
  currentMonthSnapshot: string;
  latestEntryStatus: string;
  searchTransactions: string;
  searchTransactionsPlaceholder: string;
  fromDate: string;
  toDate: string;
  clearFilters: string;
  filteredVisible: (shown: number, total: number) => string;
  noFilteredTransactions: string;
  recentTransactions: string;
  refreshing: string;
  visible: (count: number) => string;
  firstTransactionTitle: string;
  firstTransactionBody: string;
  firstTransactionChecklistTitle: string;
  firstTransactionChecklist: string[];
  quickTemplateTitle: string;
  quickTemplateHint: string;
  quickTemplates: Array<{ label: string; type: 'income' | 'expense'; category: string; description: string }>;
  recentCategoriesTitle: string;
  recentCategoriesHint: string;
  receiptInbox: string;
  receiptInboxHint: string;
  receiptReviewTitle: string;
  receiptReviewHint: string;
  receiptImage: string;
  receiptTitleLabel: string;
  vendorLabel: string;
  receiptDateLabel: string;
  currencyLabel: string;
  ocrTextLabel: string;
  saveReceipt: string;
  receiptSaved: string;
  receiptSaveFailed: string;
  noReceipts: string;
  selectReceipt: string;
  receivedAt: string;
  processingStatus: string;
  pendingReview: string;
  receiptNeedsAttention: string;
  createTransactionFromReceipt: string;
  transactionDraftTitle: string;
  transactionDraftHint: string;
  suggestedCategory: string;
  suggestedDescription: string;
  autoConfidence: string;
  receiptAlreadyLinked: string;
  linkedTransaction: string;
  receiptTransactionCreated: string;
  date: string;
  noTransactions: string;
  income: string;
  expense: string;
};

const defaultSummary: Summary = {
  total_income: 0,
  total_expense: 0,
  net_cashflow: 0,
  transaction_count: 0,
  category_totals: [],
  monthly_trend: [],
};

function normalizeSummary(summary: DashboardResponse['summary'] | null | undefined): Summary {
  return {
    total_income: typeof summary?.total_income === 'number' ? summary.total_income : 0,
    total_expense: typeof summary?.total_expense === 'number' ? summary.total_expense : 0,
    net_cashflow: typeof summary?.net_cashflow === 'number' ? summary.net_cashflow : 0,
    transaction_count: typeof summary?.transaction_count === 'number' ? summary.transaction_count : 0,
    category_totals: Array.isArray(summary?.category_totals) ? summary.category_totals : [],
    monthly_trend: Array.isArray(summary?.monthly_trend) ? summary.monthly_trend : [],
  };
}

function normalizeDashboardResponse(data: DashboardResponse): DashboardResponse {
  return {
    ...data,
    summary: normalizeSummary(data.summary),
    recent_transactions: Array.isArray(data.recent_transactions) ? data.recent_transactions : [],
    line_receipts: Array.isArray(data.line_receipts) ? data.line_receipts : [],
    ocr_status: {
      enabled: Boolean(data.ocr_status?.enabled),
      message: typeof data.ocr_status?.message === 'string' ? data.ocr_status.message : '',
    },
  };
}

type TransactionForm = {
  type: 'income' | 'expense';
  amount: string;
  category: string;
  description: string;
  occurredAt: string;
};

type TransactionFilters = {
  query: string;
  fromDate: string;
  toDate: string;
};

type ReceiptForm = {
  receiptTitle: string;
  totalAmount: string;
  receiptDate: string;
  vendorName: string;
  currencyCode: string;
  ocrText: string;
};

type ReceiptTransactionDraft = {
  type: 'income' | 'expense';
  category: string;
  description: string;
  occurredAt: string;
};

const emptyTransactionForm = (): TransactionForm => ({
  type: 'income',
  amount: '',
  category: '',
  description: '',
  occurredAt: toDateTimeLocalValue(new Date()),
});

const emptyTransactionFilters: TransactionFilters = {
  query: '',
  fromDate: '',
  toDate: '',
};

const emptyReceiptForm = (): ReceiptForm => ({
  receiptTitle: '',
  totalAmount: '',
  receiptDate: '',
  vendorName: '',
  currencyCode: 'THB',
  ocrText: '',
});

const emptyReceiptTransactionDraft = (): ReceiptTransactionDraft => ({
  type: 'expense',
  category: '',
  description: '',
  occurredAt: toDateTimeLocalValue(new Date()),
});

function receiptToForm(receipt: LineReceipt | null): ReceiptForm {
  if (!receipt) {
    return emptyReceiptForm();
  }

  return {
    receiptTitle: receipt.receipt_title ?? '',
    totalAmount: typeof receipt.total_amount === 'number' ? String(receipt.total_amount) : '',
    receiptDate: receipt.receipt_date ? toDateTimeLocalValue(new Date(receipt.receipt_date)) : '',
    vendorName: receipt.vendor_name ?? '',
    currencyCode: receipt.currency_code || 'THB',
    ocrText: receipt.ocr_text ?? '',
  };
}

function receiptToTransactionDraft(receipt: LineReceipt | null): ReceiptTransactionDraft {
  const suggestion = receipt?.suggested_transaction;
  return {
    type: suggestion?.type ?? 'expense',
    category: suggestion?.category ?? '',
    description: suggestion?.description ?? '',
    occurredAt: suggestion?.occurred_at ? toDateTimeLocalValue(new Date(suggestion.occurred_at)) : toDateTimeLocalValue(new Date()),
  };
}

const localeStorageKey = 'shop-finance-locale';

const copy: Record<Locale, Copy> = {
  en: {
    languageLabel: 'Language',
    productName: 'Shop Finance Manager',
    authBadge: 'Operator access',
    authHeadline: 'Keep daily shop cashflow under control.',
    authLede: 'Sign in to record income, track expenses, and watch the monthly picture without wrestling with spreadsheets.',
    firstRunBadge: 'First-time setup',
    firstRunTitle: 'Start the workspace in three quick steps.',
    firstRunSubtitle: 'Everything below is designed for the first real day of use, not just a demo pass.',
    firstRunSteps: [
      'Create the first owner account if this shop has never signed in before.',
      'Use the quick capture form to record the first income or expense right after login.',
      'Watch summaries, monthly trend, and category mix fill in automatically from those entries.',
    ],
    authCardTitle: 'Sign in to your workspace',
    authCardSubtitle: 'Use your store account to continue. Create a new account only when setting up the shop for the first time.',
    featureIntro: 'What the workspace gives you',
    featureList: [
      'One place for income and expense logging',
      'Fast monthly summary and recent transaction visibility',
      'Thai and English interface for daily operations',
    ],
    previewTitle: 'After sign-in',
    previewCards: [
      { title: 'Cashflow snapshot', detail: 'Today, this week, and month-to-date totals in one glance.' },
      { title: 'Transaction journal', detail: 'Recent income and expense entries with category context.' },
      { title: 'OCR runway', detail: 'Receipt capture stays ready for the next product phase.' },
    ],
    trustStrip: ['Bilingual UI', 'Live summaries', 'Ready for OCR next phase'],
    secureAccess: 'Secure workspace access for owners and operators',
    backendAvailable: 'System available',
    backendUnavailable: 'System needs attention',
    healthStatus: (service: string, status: string, timestamp: string) => `${service} reported ${status} at ${timestamp}`,
    checkingBackendHealth: 'Checking system status...',
    login: 'Sign in',
    register: 'Create account',
    username: 'Username',
    password: 'Password',
    usernamePlaceholder: 'owner',
    passwordPlaceholder: 'Minimum 6 characters',
    passwordHint: 'Password must contain at least 6 characters.',
    usernameHint: 'Use the same store username every time to keep reports under one account.',
    usernameRequired: 'Enter a username before continuing.',
    usernameTooShort: 'Username must be at least 3 characters.',
    passwordTooShort: 'Password must be at least 6 characters.',
    usernameTooLong: 'Username must be 32 characters or fewer.',
    usernameInvalid: 'Username may use only letters, numbers, dots, underscores, and hyphens.',
    passwordEdgeSpaces: 'Password cannot start or end with spaces.',
    loginModeTitle: 'Sign in to continue daily operations',
    loginModeBody: 'Use the shop account that already owns the data for this workspace.',
    registerModeTitle: 'Create a store account',
    registerModeBody: 'Use this once for a brand-new shop, or when adding another approved operator.',
    secondaryHintLogin: 'New shop? Create the first account here.',
    secondaryHintRegister: 'Already have an account? Switch back to sign in.',
    working: 'Working...',
    createAccount: 'Create account',
    signIn: 'Sign in',
    registerSuccess: 'Account created and signed in.',
    loginSuccess: 'Signed in successfully.',
    authenticationFailed: 'Authentication failed',
    duplicateUsername: 'This username already exists.',
    switchedToLogin: 'That username is already in use. Try signing in instead.',
    invalidCredentials: 'Incorrect username or password.',
    setupAlreadyCompleted: 'The first account is already set up. Please sign in instead.',
    setupNotCompleted: 'This shop is not set up yet. Create the first account to begin.',
    firstAccountTitle: 'Create the first owner account',
    firstAccountSubtitle: 'Set up the first store account to unlock the workspace for real use.',
    existingAccountTitle: 'Sign in to your workspace',
    existingAccountSubtitle: 'This shop already has an account. Sign in to continue, or create another user if needed.',
    dashboardEyebrow: 'Live workspace',
    dashboardHeadline: (name: string) => `Welcome back, ${name}`,
    dashboardLede: 'This is the operating view for daily finance work: summary first, then transactions and reporting detail.',
    commandCenter: 'Command center',
    insightDeck: 'Insight deck',
    quickCapture: 'Quick capture',
    operationsDesk: 'Operations desk',
    latestEntry: 'Latest entry',
    noLatestEntry: 'No activity yet',
    topCategoryLabel: 'Top category',
    noTopCategory: 'No category signal yet',
    systemSnapshot: 'System snapshot',
    activeCatalog: 'Active categories',
    entriesLogged: 'Entries logged',
    byCategory: 'By category',
    totalIncome: 'Total income',
    totalExpense: 'Total expense',
    netCashflow: 'Net cashflow',
    transactions: 'Transactions',
    monthlyTrend: 'Monthly trend',
    lastSixMonths: 'Last 6 months',
    noMonthlyData: 'No monthly data yet. Add the first transaction to start the reporting rhythm.',
    categoryMix: 'Category mix',
    logOut: 'Log out',
    noCategories: 'No category distribution yet. Create a few transactions to reveal the mix.',
    ocrStatus: 'OCR status',
    enabled: 'Enabled',
    planned: 'Planned',
    ocrFallback: 'OCR integration remains reserved for the next product slice.',
    addTransaction: 'Add transaction',
    incomeOrExpense: 'Record income or expense',
    type: 'Type',
    amount: 'Amount',
    category: 'Category',
    description: 'Description',
    amountPlaceholder: '1200.00',
    categoryPlaceholder: 'sales, rent, utilities',
    descriptionPlaceholder: 'Optional note',
    saving: 'Saving...',
    saveTransaction: 'Save transaction',
    transactionSaved: 'Transaction saved.',
    saveFailed: 'Failed to save transaction',
    amountMustBePositive: 'Enter an amount greater than zero.',
    categoryRequired: 'Enter a category so reporting stays useful.',
    occurredAt: 'Occurred at',
    occurredAtHint: 'Pick the actual time of the income or expense.',
    sessionExpired: 'Your session expired. Please sign in again.',
    refreshDashboard: 'Refresh dashboard',
    dashboardUpdated: 'Dashboard refreshed.',
    pulseTitle: 'Business pulse',
    pulseHealthy: 'Cashflow is positive so far. Keep logging daily activity to maintain a reliable rhythm.',
    pulseWarning: 'Expenses are currently ahead of income. Capture the next sales and costs promptly to keep the picture honest.',
    pulseStarting: 'This workspace is still warming up. Add a few real entries and the reporting panels will start reading like a real shop.',
    recentActivityTitle: 'Recent activity lane',
    recentActivityHint: 'A fast read from the latest captured entries so the operator can react without opening reports first.',
    basedOnRecentEntries: 'Based on recent entries',
    todayNet: 'Today net',
    last7DaysNet: 'Last 7 days',
    activeRecentCategories: 'Recent categories',
    currentMonthSnapshot: 'Current month snapshot',
    latestEntryStatus: 'Latest captured movement',
    searchTransactions: 'Search transactions',
    searchTransactionsPlaceholder: 'Search category or note',
    fromDate: 'From date',
    toDate: 'To date',
    clearFilters: 'Clear filters',
    filteredVisible: (shown: number, total: number) => `${shown} of ${total} shown`,
    noFilteredTransactions: 'No transactions match the current filters.',
    recentTransactions: 'Recent transactions',
    refreshing: 'Refreshing...',
    visible: (count: number) => `${count} visible`,
    firstTransactionTitle: 'Your workspace is ready for the first entry.',
    firstTransactionBody: 'Add one real transaction to turn on the dashboard: totals, trend lines, and category reporting all appear from the same record.',
    firstTransactionChecklistTitle: 'Best first entries',
    firstTransactionChecklist: [
      'Record today’s opening sale or the latest expense you paid.',
      'Use a simple category name like sales, supplies, rent, or utilities.',
      'Add a short note only if it helps someone recognize the transaction later.',
    ],
    quickTemplateTitle: 'Quick templates',
    quickTemplateHint: 'Tap one to prefill a realistic category and note, then adjust the amount only.',
    quickTemplates: [
      { label: 'Opening sale', type: 'income', category: 'sales', description: 'Opening sale' },
      { label: 'Daily expense', type: 'expense', category: 'supplies', description: 'Daily shop supplies' },
      { label: 'Utility bill', type: 'expense', category: 'utilities', description: 'Utilities payment' },
      { label: 'Rent payment', type: 'expense', category: 'rent', description: 'Shop rent' },
    ],
    recentCategoriesTitle: 'Recent categories',
    recentCategoriesHint: 'Use one of the latest categories to keep naming consistent in reports.',
    receiptInbox: 'Receipt inbox',
    receiptInboxHint: 'Receipts received from LINE Official Account land here for review before they become clean finance records.',
    receiptReviewTitle: 'Receipt review',
    receiptReviewHint: 'Edit the extracted fields, then save them back into the receipt record.',
    receiptImage: 'Receipt image',
    receiptTitleLabel: 'Receipt title',
    vendorLabel: 'Vendor',
    receiptDateLabel: 'Receipt date',
    currencyLabel: 'Currency',
    ocrTextLabel: 'OCR text',
    saveReceipt: 'Save receipt',
    receiptSaved: 'Receipt updated.',
    receiptSaveFailed: 'Failed to update receipt',
    noReceipts: 'No receipts have arrived from LINE yet.',
    selectReceipt: 'Select a receipt to review its image and editable fields.',
    receivedAt: 'Received at',
    processingStatus: 'Processing status',
    pendingReview: 'Pending review',
    receiptNeedsAttention: 'This receipt needs a quick review before downstream use.',
    createTransactionFromReceipt: 'Create transaction from receipt',
    transactionDraftTitle: 'Transaction draft',
    transactionDraftHint: 'This draft is suggested from vendor name and OCR keywords. Edit it before creating the final transaction.',
    suggestedCategory: 'Suggested category',
    suggestedDescription: 'Suggested description',
    autoConfidence: 'Auto confidence',
    receiptAlreadyLinked: 'This receipt is already linked to a transaction.',
    linkedTransaction: 'Linked transaction',
    receiptTransactionCreated: 'Transaction created from receipt.',
    date: 'Date',
    noTransactions: 'No transactions yet. Add the first income or expense to unlock reports.',
    income: 'Income',
    expense: 'Expense',
  },
  th: {
    languageLabel: 'ภาษา',
    productName: 'ระบบการเงินร้านค้า',
    authBadge: 'จุดเข้าใช้งาน',
    authHeadline: 'คุมเงินสดของร้านให้ชัดในทุกวัน',
    authLede: 'เข้าสู่ระบบเพื่อบันทึกรายรับรายจ่าย ดูภาพรวมรายเดือน และเลิกไล่ตัวเลขกระจัดกระจายจากหลายที่',
    firstRunBadge: 'เริ่มใช้งานครั้งแรก',
    firstRunTitle: 'เริ่มใช้งานจริงได้ใน 3 ขั้นตอนสั้น ๆ',
    firstRunSubtitle: 'ทุกส่วนด้านล่างออกแบบมาสำหรับวันแรกที่เริ่มใช้จริง ไม่ใช่แค่หน้าทดลอง',
    firstRunSteps: [
      'ถ้าร้านนี้ยังไม่เคยเข้าใช้งาน ให้สร้างบัญชีเจ้าของร้านคนแรกก่อน',
      'หลังเข้าสู่ระบบ ใช้ฟอร์มบันทึกด่วนเพิ่มรายรับหรือรายจ่ายรายการแรกทันที',
      'จากนั้นสรุปยอด แนวโน้มรายเดือน และภาพตามหมวดหมู่จะเริ่มแสดงให้อัตโนมัติ',
    ],
    authCardTitle: 'เข้าสู่ workspace ของร้าน',
    authCardSubtitle: 'ใช้บัญชีของร้านเพื่อทำงานต่อ หากเป็นการตั้งค่าร้านครั้งแรกค่อยสร้างบัญชีใหม่',
    featureIntro: 'สิ่งที่ได้หลังเข้าใช้งาน',
    featureList: [
      'บันทึกรายรับรายจ่ายได้ในที่เดียว',
      'เห็นสรุปรายเดือนและรายการล่าสุดได้เร็ว',
      'สลับใช้งานได้ทั้งภาษาไทยและอังกฤษ',
    ],
    previewTitle: 'หลังเข้าสู่ระบบ',
    previewCards: [
      { title: 'ภาพรวมกระแสเงินสด', detail: 'ดูยอดวันนี้ สัปดาห์นี้ และเดือนนี้ได้จากมุมเดียว' },
      { title: 'สมุดรายการเคลื่อนไหว', detail: 'ย้อนดูรายรับรายจ่ายล่าสุดพร้อมหมวดหมู่ได้ทันที' },
      { title: 'ทางต่อสำหรับ OCR', detail: 'เว้นทางไว้ให้การอ่านบิลเข้ามาในเฟสถัดไป' },
    ],
    trustStrip: ['สองภาษา', 'สรุปสด', 'พร้อมต่อยอด OCR'],
    secureAccess: 'พื้นที่ทำงานสำหรับเจ้าของร้านและผู้ดูแล',
    backendAvailable: 'ระบบพร้อมใช้งาน',
    backendUnavailable: 'ระบบต้องตรวจสอบ',
    healthStatus: (service: string, status: string, timestamp: string) => `${service} ตอบกลับสถานะ ${status} เมื่อ ${timestamp}`,
    checkingBackendHealth: 'กำลังตรวจสอบสถานะระบบ...',
    login: 'เข้าสู่ระบบ',
    register: 'สร้างบัญชี',
    username: 'ชื่อผู้ใช้',
    password: 'รหัสผ่าน',
    usernamePlaceholder: 'owner',
    passwordPlaceholder: 'อย่างน้อย 6 ตัวอักษร',
    passwordHint: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    usernameHint: 'ใช้ชื่อผู้ใช้ของร้านเดิมทุกครั้ง เพื่อให้รายงานอยู่ในบัญชีเดียวกัน',
    usernameRequired: 'กรอกชื่อผู้ใช้ก่อนดำเนินการต่อ',
    usernameTooShort: 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร',
    passwordTooShort: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    usernameTooLong: 'ชื่อผู้ใช้ต้องยาวไม่เกิน 32 ตัวอักษร',
    usernameInvalid: 'ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข จุด ขีดล่าง และขีดกลาง',
    passwordEdgeSpaces: 'รหัสผ่านห้ามมีเว้นวรรคขึ้นต้นหรือท้าย',
    loginModeTitle: 'เข้าสู่ระบบเพื่อทำงานประจำวันต่อ',
    loginModeBody: 'ใช้บัญชีของร้านที่เป็นเจ้าของข้อมูลใน workspace นี้อยู่แล้ว',
    registerModeTitle: 'สร้างบัญชีของร้าน',
    registerModeBody: 'ใช้ตอนตั้งค่าร้านใหม่ หรือเมื่อต้องเพิ่มผู้ใช้งานที่ได้รับอนุญาต',
    secondaryHintLogin: 'ถ้ายังไม่เคยตั้งค่าร้าน ให้สร้างบัญชีแรกที่นี่',
    secondaryHintRegister: 'มีบัญชีอยู่แล้ว? กลับไปเข้าสู่ระบบได้เลย',
    working: 'กำลังทำงาน...',
    createAccount: 'สร้างบัญชี',
    signIn: 'เข้าสู่ระบบ',
    registerSuccess: 'สร้างบัญชีและเข้าสู่ระบบแล้ว',
    loginSuccess: 'เข้าสู่ระบบสำเร็จ',
    authenticationFailed: 'เข้าสู่ระบบไม่สำเร็จ',
    duplicateUsername: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว',
    switchedToLogin: 'ชื่อผู้ใช้นี้มีอยู่แล้ว ลองเข้าสู่ระบบแทนได้เลย',
    invalidCredentials: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
    setupAlreadyCompleted: 'ร้านนี้ตั้งค่าบัญชีแรกเรียบร้อยแล้ว กรุณาเข้าสู่ระบบแทน',
    setupNotCompleted: 'ร้านนี้ยังไม่ถูกตั้งค่า ให้สร้างบัญชีแรกก่อนเริ่มใช้งาน',
    firstAccountTitle: 'สร้างบัญชีเจ้าของร้านคนแรก',
    firstAccountSubtitle: 'ตั้งค่าบัญชีแรกของร้านเพื่อเริ่มใช้งานระบบจริง',
    existingAccountTitle: 'เข้าสู่ workspace ของร้าน',
    existingAccountSubtitle: 'ร้านนี้มีบัญชีอยู่แล้ว เข้าสู่ระบบเพื่อใช้งานต่อ หรือสร้างผู้ใช้เพิ่มหากจำเป็น',
    dashboardEyebrow: 'พื้นที่ทำงานจริง',
    dashboardHeadline: (name: string) => `ยินดีต้อนรับกลับ, ${name}`,
    dashboardLede: 'นี่คือมุมทำงานประจำวันของร้าน: เห็นภาพรวมก่อน แล้วค่อยไล่ลงไปถึงรายการและรายงาน',
    commandCenter: 'ภาพรวมการทำงาน',
    insightDeck: 'แผงอินไซต์',
    quickCapture: 'บันทึกด่วน',
    operationsDesk: 'โต๊ะทำงานหลัก',
    latestEntry: 'รายการล่าสุด',
    noLatestEntry: 'ยังไม่มีความเคลื่อนไหว',
    topCategoryLabel: 'หมวดหมู่เด่น',
    noTopCategory: 'ยังไม่มีสัญญาณจากหมวดหมู่',
    systemSnapshot: 'ภาพรวมระบบ',
    activeCatalog: 'จำนวนหมวดที่ใช้งาน',
    entriesLogged: 'รายการที่บันทึก',
    byCategory: 'ตามหมวดหมู่',
    totalIncome: 'รายรับรวม',
    totalExpense: 'รายจ่ายรวม',
    netCashflow: 'กระแสเงินสดสุทธิ',
    transactions: 'จำนวนรายการ',
    monthlyTrend: 'แนวโน้มรายเดือน',
    lastSixMonths: 'ย้อนหลัง 6 เดือน',
    noMonthlyData: 'ยังไม่มีข้อมูลรายเดือน เพิ่มรายการแรกเพื่อเริ่มสร้างจังหวะรายงานของร้าน',
    categoryMix: 'สัดส่วนตามหมวดหมู่',
    logOut: 'ออกจากระบบ',
    noCategories: 'ยังไม่มีสัดส่วนหมวดหมู่ เพิ่มรายการสักสองสามรายการแล้วภาพจะเริ่มชัดขึ้น',
    ocrStatus: 'สถานะ OCR',
    enabled: 'เปิดใช้งาน',
    planned: 'วางแผนไว้',
    ocrFallback: 'การเชื่อม OCR ยังถูกเก็บไว้สำหรับเฟสถัดไปของระบบ',
    addTransaction: 'เพิ่มรายการ',
    incomeOrExpense: 'บันทึกรายรับหรือรายจ่าย',
    type: 'ประเภท',
    amount: 'จำนวนเงิน',
    category: 'หมวดหมู่',
    description: 'รายละเอียด',
    amountPlaceholder: '1200.00',
    categoryPlaceholder: 'ยอดขาย, ค่าเช่า, ค่าสาธารณูปโภค',
    descriptionPlaceholder: 'โน้ตเพิ่มเติม (ถ้ามี)',
    saving: 'กำลังบันทึก...',
    saveTransaction: 'บันทึกรายการ',
    transactionSaved: 'บันทึกรายการแล้ว',
    saveFailed: 'บันทึกรายการไม่สำเร็จ',
    amountMustBePositive: 'กรอกจำนวนเงินที่มากกว่า 0',
    categoryRequired: 'กรอกหมวดหมู่เพื่อให้รายงานใช้งานต่อได้จริง',
    occurredAt: 'เกิดขึ้นเมื่อ',
    occurredAtHint: 'เลือกเวลาที่รายการนี้เกิดขึ้นจริง',
    sessionExpired: 'session หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่',
    refreshDashboard: 'รีเฟรช dashboard',
    dashboardUpdated: 'อัปเดต dashboard แล้ว',
    pulseTitle: 'สัญญาณธุรกิจ',
    pulseHealthy: 'ตอนนี้กระแสเงินสดยังเป็นบวกอยู่ บันทึกรายการต่อเนื่องทุกวันเพื่อให้ภาพรวมแม่นขึ้น',
    pulseWarning: 'ตอนนี้รายจ่ายนำรายรับอยู่ ควรบันทึกยอดขายและต้นทุนถัดไปให้ครบเพื่อเห็นภาพจริงของร้าน',
    pulseStarting: 'workspace นี้ยังเพิ่งเริ่มต้น เพิ่มรายการจริงอีกไม่กี่รายการแล้วแผงรายงานจะเริ่มอ่านภาพร้านได้ชัดขึ้น',
    recentActivityTitle: 'ภาพการเคลื่อนไหวล่าสุด',
    recentActivityHint: 'สรุปเร็วจากรายการล่าสุด เพื่อให้เจ้าของร้านตัดสินใจหน้างานได้โดยไม่ต้องเปิดรายงานลึกก่อน',
    basedOnRecentEntries: 'อิงจากรายการล่าสุด',
    todayNet: 'สุทธิวันนี้',
    last7DaysNet: 'ย้อนหลัง 7 วัน',
    activeRecentCategories: 'หมวดที่เพิ่งใช้งาน',
    currentMonthSnapshot: 'ภาพรวมเดือนปัจจุบัน',
    latestEntryStatus: 'ความเคลื่อนไหวล่าสุด',
    searchTransactions: 'ค้นหารายการ',
    searchTransactionsPlaceholder: 'ค้นหาจากหมวดหมู่หรือโน้ต',
    fromDate: 'ตั้งแต่วันที่',
    toDate: 'ถึงวันที่',
    clearFilters: 'ล้างตัวกรอง',
    filteredVisible: (shown: number, total: number) => `แสดง ${shown} จาก ${total} รายการ`,
    noFilteredTransactions: 'ไม่มีรายการที่ตรงกับตัวกรองตอนนี้',
    recentTransactions: 'รายการล่าสุด',
    refreshing: 'กำลังรีเฟรช...',
    visible: (count: number) => `แสดง ${count} รายการ`,
    firstTransactionTitle: 'workspace พร้อมรับรายการแรกแล้ว',
    firstTransactionBody: 'เพิ่มธุรกรรมจริง 1 รายการเพื่อเปิดการทำงานของ dashboard ทั้งยอดรวม กราฟแนวโน้ม และรายงานตามหมวดหมู่',
    firstTransactionChecklistTitle: 'รายการแรกที่แนะนำ',
    firstTransactionChecklist: [
      'บันทึกยอดขายเปิดวัน หรือรายจ่ายล่าสุดที่เพิ่งจ่ายไป',
      'ใช้ชื่อหมวดหมู่ตรงไปตรงมา เช่น ยอดขาย, ของใช้, ค่าเช่า, ค่าสาธารณูปโภค',
      'ใส่โน้ตสั้น ๆ เฉพาะเมื่อจะช่วยให้ย้อนมาดูแล้วเข้าใจรายการได้เร็วขึ้น',
    ],
    quickTemplateTitle: 'เทมเพลตด่วน',
    quickTemplateHint: 'แตะเพื่อใส่หมวดหมู่และโน้ตตัวอย่างให้ก่อน แล้วแก้แค่จำนวนเงินได้เลย',
    quickTemplates: [
      { label: 'ยอดขายเปิดวัน', type: 'income', category: 'ยอดขาย', description: 'ยอดขายเปิดวัน' },
      { label: 'ของใช้ประจำวัน', type: 'expense', category: 'ของใช้', description: 'ซื้อของใช้ประจำวัน' },
      { label: 'ค่าสาธารณูปโภค', type: 'expense', category: 'ค่าสาธารณูปโภค', description: 'จ่ายค่าน้ำค่าไฟหรืออินเทอร์เน็ต' },
      { label: 'ค่าเช่าร้าน', type: 'expense', category: 'ค่าเช่า', description: 'จ่ายค่าเช่าร้าน' },
    ],
    recentCategoriesTitle: 'หมวดล่าสุด',
    recentCategoriesHint: 'แตะใช้หมวดเดิมได้เลย เพื่อให้ชื่อหมวดในรายงานสม่ำเสมอ',
    receiptInbox: 'กล่องรับใบเสร็จ',
    receiptInboxHint: 'ใบเสร็จที่รับมาจาก LINE Official Account จะลงมาที่นี่เพื่อให้ตรวจและแก้ข้อมูลก่อนใช้ต่อในระบบการเงิน',
    receiptReviewTitle: 'ตรวจแก้ใบเสร็จ',
    receiptReviewHint: 'แก้ข้อมูลที่ OCR ดึงมา แล้วบันทึกกลับเข้า receipt record ได้จากหน้านี้เลย',
    receiptImage: 'รูปใบเสร็จ',
    receiptTitleLabel: 'หัวบิล',
    vendorLabel: 'ผู้ขาย',
    receiptDateLabel: 'วันที่ในบิล',
    currencyLabel: 'สกุลเงิน',
    ocrTextLabel: 'ข้อความ OCR',
    saveReceipt: 'บันทึกใบเสร็จ',
    receiptSaved: 'อัปเดตใบเสร็จแล้ว',
    receiptSaveFailed: 'อัปเดตใบเสร็จไม่สำเร็จ',
    noReceipts: 'ยังไม่มีใบเสร็จเข้ามาจาก LINE',
    selectReceipt: 'เลือกใบเสร็จด้านซ้ายเพื่อดูรูปและแก้ข้อมูลได้ทันที',
    receivedAt: 'รับเข้ามาเมื่อ',
    processingStatus: 'สถานะประมวลผล',
    pendingReview: 'รอตรวจแก้',
    receiptNeedsAttention: 'ใบเสร็จนี้ควรตรวจอีกครั้งก่อนเอาไปใช้ต่อปลายน้ำ',
    createTransactionFromReceipt: 'สร้างรายการจากใบเสร็จ',
    transactionDraftTitle: 'ร่างรายการบัญชี',
    transactionDraftHint: 'ร่างนี้เดาจากชื่อผู้ขายและคำสำคัญใน OCR ให้ก่อน แก้ได้ก่อนกดสร้างรายการจริง',
    suggestedCategory: 'หมวดที่แนะนำ',
    suggestedDescription: 'รายละเอียดที่แนะนำ',
    autoConfidence: 'ความมั่นใจของระบบ',
    receiptAlreadyLinked: 'ใบเสร็จนี้ถูกผูกกับ transaction แล้ว',
    linkedTransaction: 'transaction ที่ผูกไว้',
    receiptTransactionCreated: 'สร้าง transaction จากใบเสร็จแล้ว',
    date: 'วันที่',
    noTransactions: 'ยังไม่มีรายการ เพิ่มรายรับหรือรายจ่ายรายการแรกเพื่อเริ่มดูรายงาน',
    income: 'รายรับ',
    expense: 'รายจ่าย',
  },
};

export default function Dashboard() {
  const searchParams = useSearchParams();
  const [locale, setLocale] = useState<Locale>('th');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [setupStatus, setSetupStatus] = useState<SetupStatusResponse | null>(null);
  const [healthError, setHealthError] = useState('');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [authForm, setAuthForm] = useState({ username: '', password: '' });
  const [transactionForm, setTransactionForm] = useState<TransactionForm>(emptyTransactionForm);
  const [transactionFilters, setTransactionFilters] = useState<TransactionFilters>(emptyTransactionFilters);
  const [selectedReceiptId, setSelectedReceiptId] = useState<number | null>(null);
  const [receiptForm, setReceiptForm] = useState<ReceiptForm>(emptyReceiptForm);
  const [receiptTransactionDraft, setReceiptTransactionDraft] = useState<ReceiptTransactionDraft>(emptyReceiptTransactionDraft);
  const [authMessage, setAuthMessage] = useState('');
  const [authMessageTone, setAuthMessageTone] = useState<Tone>('neutral');
  const [transactionMessage, setTransactionMessage] = useState('');
  const [transactionMessageTone, setTransactionMessageTone] = useState<Tone>('neutral');
  const [receiptMessage, setReceiptMessage] = useState('');
  const [receiptMessageTone, setReceiptMessageTone] = useState<Tone>('neutral');
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [transactionSubmitting, setTransactionSubmitting] = useState(false);
  const [receiptSubmitting, setReceiptSubmitting] = useState(false);
  const [receiptTransactionSubmitting, setReceiptTransactionSubmitting] = useState(false);
  const t = copy[locale];

  const normalizedUsername = authForm.username.trim();
  const normalizedPassword = authForm.password;
  const parsedAmount = Number(transactionForm.amount);
  const normalizedCategory = transactionForm.category.trim();
  const normalizedDescription = transactionForm.description.trim();
  const authValidationMessage = !normalizedUsername
    ? t.usernameRequired
    : normalizedUsername.length < 3
      ? t.usernameTooShort
    : normalizedPassword.length < 6
      ? t.passwordTooShort
      : '';
  const transactionValidationMessage = !transactionForm.occurredAt
    ? t.occurredAtHint
    : !Number.isFinite(parsedAmount) || parsedAmount <= 0
      ? t.amountMustBePositive
      : !normalizedCategory
        ? t.categoryRequired
        : '';
  const authSubmitDisabled = authSubmitting || Boolean(authValidationMessage);
  const transactionSubmitDisabled = transactionSubmitting || loadingDashboard || Boolean(transactionValidationMessage);
  const isFirstAccountSetup = setupStatus ? setupStatus.register_allowed : false;
  const nextPath = resolveNextPath(searchParams?.get('next') ?? null);

  function clearSession(message?: string) {
    setToken('');
    setUser(null);
    setDashboard(null);
    setTransactionMessage('');
    clearStoredSession();
    if (message) {
      setAuthMessage(message);
      setAuthMessageTone('error');
    }
  }

  async function refreshDashboard(currentToken: string, options?: { announceSuccess?: boolean; preserveMessage?: boolean }) {
    setLoadingDashboard(true);
    if (!options?.preserveMessage) {
      setTransactionMessage('');
    }

    try {
      const response = await fetch('/api/dashboard', {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });
      const data = (await response.json()) as DashboardResponse & { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearSession(t.sessionExpired);
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const normalizedData = normalizeDashboardResponse(data);
      setDashboard(normalizedData);
      setUser(normalizedData.user);
      writeStoredSession(currentToken, normalizedData.user);
      if (options?.announceSuccess) {
        setTransactionMessage(t.dashboardUpdated);
        setTransactionMessageTone('success');
      }
    } catch (error) {
      setDashboard(null);
      setTransactionMessage(error instanceof Error ? error.message : t.saveFailed);
      setTransactionMessageTone('error');
    } finally {
      setLoadingDashboard(false);
    }
  }

  useEffect(() => {
    fetch('/api/health')
      .then(async (response) => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || `HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data: HealthResponse) => {
        setHealth(data);
        setHealthError('');
      })
      .catch((error: Error) => {
        setHealthError(error.message);
      });
  }, []);

  useEffect(() => {
    fetch('/api/setup/status')
      .then(async (response) => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || `HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data: SetupStatusResponse) => {
        setSetupStatus(data);
        setAuthMode(data.register_allowed ? 'register' : 'login');
      })
      .catch(() => {
        setSetupStatus(null);
      });
  }, []);

  useEffect(() => {
    const savedLocale = window.localStorage.getItem(localeStorageKey);
    const savedToken = readStoredToken();
    const savedUser = readStoredUser();
    logFrontendDebug('login_page_bootstrap', {
      nextPath,
      savedLocale: savedLocale ?? '',
      hasSavedToken: Boolean(savedToken),
      hasSavedUser: Boolean(savedUser),
    });

    if (savedLocale === 'th' || savedLocale === 'en') {
      setLocale(savedLocale);
    }

    if (savedUser) {
      setUser(savedUser as User);
    }

    if (!savedToken) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        logFrontendDebug('login_page_session_check_start', {
          nextPath,
          tokenLength: savedToken.length,
        });
        const response = await fetch('/api/auth/session', {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
          cache: 'no-store',
        });
        const data = (await response.json()) as { user?: User; error?: string };

        if (!response.ok || !data.user) {
          logFrontendDebug('login_page_session_check_failed', {
            status: response.status,
            error: data.error ?? '',
            nextPath,
          });
          clearStoredSession();
          if (cancelled) {
            return;
          }
          setToken('');
          setUser(null);
          setDashboard(null);
          setAuthMessage(t.sessionExpired);
          setAuthMessageTone('error');
          return;
        }

        if (cancelled) {
          return;
        }

        logFrontendDebug('login_page_session_check_ok', {
          nextPath,
          userId: data.user.id,
          username: data.user.username,
        });
        setUser(data.user);
        writeStoredSession(savedToken, data.user);
        window.location.replace(nextPath);
      } catch {
        logFrontendDebug('login_page_session_check_exception', {
          nextPath,
        });
        clearStoredSession();
        if (cancelled) {
          return;
        }
        setToken('');
        setUser(null);
        setDashboard(null);
        setAuthMessage(t.sessionExpired);
        setAuthMessageTone('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [nextPath, t.sessionExpired]);

  useEffect(() => {
    window.localStorage.setItem(localeStorageKey, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (!token) {
      setDashboard(null);
      return;
    }

    void refreshDashboard(token);
  }, [token, t.sessionExpired, t.saveFailed, t.dashboardUpdated]);

  useEffect(() => {
    if (!dashboard?.line_receipts?.length) {
      setSelectedReceiptId(null);
      setReceiptForm(emptyReceiptForm());
      setReceiptTransactionDraft(emptyReceiptTransactionDraft());
      return;
    }

    const stillExists = dashboard.line_receipts.some((receipt) => receipt.id === selectedReceiptId);
    const nextReceipt = stillExists
      ? dashboard.line_receipts.find((receipt) => receipt.id === selectedReceiptId) ?? dashboard.line_receipts[0]
      : dashboard.line_receipts[0];

    if (!stillExists) {
      setSelectedReceiptId(nextReceipt.id);
    }
    setReceiptForm(receiptToForm(nextReceipt));
    setReceiptTransactionDraft(receiptToTransactionDraft(nextReceipt));
  }, [dashboard?.line_receipts, selectedReceiptId]);

  const kpis = useMemo(() => {
    const summary = dashboard?.summary ?? defaultSummary;
    return [
      { label: t.totalIncome, value: formatCurrency(summary.total_income, locale), tone: 'positive' },
      { label: t.totalExpense, value: formatCurrency(summary.total_expense, locale), tone: 'negative' },
      { label: t.netCashflow, value: formatCurrency(summary.net_cashflow, locale), tone: summary.net_cashflow >= 0 ? 'positive' : 'negative' },
    ];
  }, [dashboard, locale, t]);

  function localizeAuthError(message: string, mode: AuthMode) {
    switch (message) {
      case 'username already exists':
        return mode === 'register' ? t.duplicateUsername : t.authenticationFailed;
      case 'invalid username or password':
        return t.invalidCredentials;
      case 'username must be at least 3 characters':
        return t.usernameTooShort;
      case 'password must be at least 6 characters':
        return t.passwordTooShort;
      case 'username must be 32 characters or fewer':
        return t.usernameTooLong;
      case 'username may only contain letters, numbers, dots, underscores, and hyphens':
        return t.usernameInvalid;
      case 'password cannot start or end with spaces':
        return t.passwordEdgeSpaces;
      case 'setup already completed; please sign in':
        return t.setupAlreadyCompleted;
      case 'setup not completed; register the first account':
        return t.setupNotCompleted;
      default:
        return message || t.authenticationFailed;
    }
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authValidationMessage) {
      setAuthMessage(authValidationMessage);
      setAuthMessageTone('error');
      return;
    }

    setAuthSubmitting(true);
    setAuthMessage('');

    try {
      logFrontendDebug('login_page_auth_submit', {
        authMode,
        username: normalizedUsername,
      });
      const response = await fetch(`/api/auth/${authMode}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: normalizedUsername,
          password: normalizedPassword,
        }),
      });

      const data = (await response.json()) as Partial<AuthResponse> & { error?: string };
      if (!response.ok || !data.token || !data.user) {
        const errorMessage = data.error || `HTTP ${response.status}`;
        logFrontendDebug('login_page_auth_submit_failed', {
          authMode,
          username: normalizedUsername,
          status: response.status,
          error: errorMessage,
        });
        if (authMode === 'register' && data.error === 'username already exists') {
          setAuthMode('login');
          setAuthForm((current) => ({ ...current, password: '' }));
          throw new Error(t.switchedToLogin);
        }
        throw new Error(localizeAuthError(errorMessage, authMode));
      }

      setToken(data.token);
      setUser(data.user);
      logFrontendDebug('login_page_auth_submit_ok', {
        authMode,
        userId: data.user.id,
        username: data.user.username,
        nextPath,
      });
      setSetupStatus({ initialized: true, register_allowed: false, user_count: Math.max(1, setupStatus?.user_count ?? 0) });
      writeStoredSession(data.token, data.user);
      setAuthMessage(authMode === 'register' ? t.registerSuccess : t.loginSuccess);
      setAuthMessageTone('success');
      setAuthForm({ username: '', password: '' });
      window.location.replace(nextPath);
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : t.authenticationFailed);
      setAuthMessageTone('error');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleTransactionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }
    if (transactionValidationMessage) {
      setTransactionMessage(transactionValidationMessage);
      setTransactionMessageTone('error');
      return;
    }

    setTransactionSubmitting(true);
    setTransactionMessage('');

    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: transactionForm.type,
          amount: parsedAmount,
          category: normalizedCategory,
          description: normalizedDescription,
          occurred_at: toIsoFromLocalValue(transactionForm.occurredAt),
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearSession(t.sessionExpired);
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setTransactionForm(emptyTransactionForm());
      setTransactionMessage(t.transactionSaved);
      setTransactionMessageTone('success');
      await refreshDashboard(token, { preserveMessage: true });
    } catch (error) {
      setTransactionMessage(error instanceof Error ? error.message : t.saveFailed);
      setTransactionMessageTone('error');
    } finally {
      setTransactionSubmitting(false);
    }
  }

  async function handleReceiptSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedReceipt) {
      return;
    }

    setReceiptSubmitting(true);
    setReceiptMessage('');

    try {
      const parsedReceiptAmount = receiptForm.totalAmount.trim() ? Number(receiptForm.totalAmount) : null;
      if (receiptForm.totalAmount.trim() && (!Number.isFinite(parsedReceiptAmount) || parsedReceiptAmount === null || parsedReceiptAmount < 0)) {
        throw new Error(t.amountMustBePositive);
      }

      const response = await fetch(`/api/line-receipts/${selectedReceipt.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receipt_title: receiptForm.receiptTitle.trim(),
          total_amount: parsedReceiptAmount,
          receipt_date: receiptForm.receiptDate ? toIsoFromLocalValue(receiptForm.receiptDate) : '',
          vendor_name: receiptForm.vendorName.trim(),
          currency_code: receiptForm.currencyCode.trim().toUpperCase() || 'THB',
          ocr_text: receiptForm.ocrText,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearSession(t.sessionExpired);
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setReceiptMessage(t.receiptSaved);
      setReceiptMessageTone('success');
      await refreshDashboard(token, { preserveMessage: true });
    } catch (error) {
      setReceiptMessage(error instanceof Error ? error.message : t.receiptSaveFailed);
      setReceiptMessageTone('error');
    } finally {
      setReceiptSubmitting(false);
    }
  }

  async function handleReceiptCreateTransaction() {
    if (!token || !selectedReceipt) {
      return;
    }

    setReceiptTransactionSubmitting(true);
    setReceiptMessage('');

    try {
      const parsedReceiptAmount = receiptForm.totalAmount.trim() ? Number(receiptForm.totalAmount) : null;
      if (receiptForm.totalAmount.trim() && (!Number.isFinite(parsedReceiptAmount) || parsedReceiptAmount === null || parsedReceiptAmount <= 0)) {
        throw new Error(t.amountMustBePositive);
      }

      const response = await fetch(`/api/line-receipts/${selectedReceipt.id}/create-transaction`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receipt_title: receiptForm.receiptTitle.trim(),
          total_amount: parsedReceiptAmount,
          receipt_date: receiptForm.receiptDate ? toIsoFromLocalValue(receiptForm.receiptDate) : '',
          vendor_name: receiptForm.vendorName.trim(),
          currency_code: receiptForm.currencyCode.trim().toUpperCase() || 'THB',
          ocr_text: receiptForm.ocrText,
          transaction_type: receiptTransactionDraft.type,
          transaction_category: receiptTransactionDraft.category.trim(),
          transaction_description: receiptTransactionDraft.description.trim(),
          occurred_at: receiptTransactionDraft.occurredAt ? toIsoFromLocalValue(receiptTransactionDraft.occurredAt) : '',
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearSession(t.sessionExpired);
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setReceiptMessage(t.receiptTransactionCreated);
      setReceiptMessageTone('success');
      await refreshDashboard(token, { preserveMessage: true });
    } catch (error) {
      setReceiptMessage(error instanceof Error ? error.message : t.saveFailed);
      setReceiptMessageTone('error');
    } finally {
      setReceiptTransactionSubmitting(false);
    }
  }

  function handleLogout() {
    setAuthMessage('');
    clearSession();
  }

  const healthSummary = healthError
    ? healthError
    : health
      ? t.healthStatus(health.service, health.status, formatDateTimeInline(health.timestamp))
      : t.checkingBackendHealth;
  const summary = dashboard?.summary ?? defaultSummary;
  const recentTransactions = dashboard?.recent_transactions ?? [];
  const lineReceipts = dashboard?.line_receipts ?? [];
  const selectedReceipt = lineReceipts.find((receipt) => receipt.id === selectedReceiptId) ?? lineReceipts[0] ?? null;
  const filteredTransactions = useMemo(() => {
    const query = transactionFilters.query.trim().toLowerCase();
    const fromTime = transactionFilters.fromDate ? new Date(`${transactionFilters.fromDate}T00:00:00`).getTime() : null;
    const toTime = transactionFilters.toDate ? new Date(`${transactionFilters.toDate}T23:59:59.999`).getTime() : null;

    return recentTransactions.filter((transaction) => {
      const occurredAt = new Date(transaction.occurred_at).getTime();
      const matchesQuery = !query
        || transaction.category.toLowerCase().includes(query)
        || transaction.description.toLowerCase().includes(query)
        || transaction.type.toLowerCase().includes(query);
      const matchesFrom = fromTime === null || occurredAt >= fromTime;
      const matchesTo = toTime === null || occurredAt <= toTime;
      return matchesQuery && matchesFrom && matchesTo;
    });
  }, [recentTransactions, transactionFilters]);
  const latestTransaction = recentTransactions[0] ?? null;
  const rankedCategories = [...summary.category_totals].sort((left, right) => right.amount - left.amount);
  const topCategory = rankedCategories[0] ?? null;
  const recentActivity = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOf7Days = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const categoryOrder = new Map<string, number>();
    let todayNet = 0;
    let last7DaysNet = 0;

    for (const transaction of recentTransactions) {
      const occurredAt = new Date(transaction.occurred_at).getTime();
      const signedAmount = transaction.type === 'income' ? transaction.amount : -transaction.amount;

      if (occurredAt >= startOfToday) {
        todayNet += signedAmount;
      }

      if (occurredAt >= startOf7Days) {
        last7DaysNet += signedAmount;
      }

      if (!categoryOrder.has(transaction.category)) {
        categoryOrder.set(transaction.category, categoryOrder.size);
      }
    }

    return {
      todayNet,
      last7DaysNet,
      categories: [...categoryOrder.keys()].slice(0, 6),
    };
  }, [recentTransactions]);
  const currentMonthPoint = summary.monthly_trend[summary.monthly_trend.length - 1] ?? null;
  const maxMonthlyValue = Math.max(1, ...summary.monthly_trend.flatMap((point) => [point.income, point.expense]));
  const maxCategoryValue = Math.max(1, ...rankedCategories.map((item) => item.amount));
  const authCardTitle = isFirstAccountSetup ? t.firstAccountTitle : t.existingAccountTitle;
  const authCardSubtitle = isFirstAccountSetup ? t.firstAccountSubtitle : t.existingAccountSubtitle;
  const hasTransactions = recentTransactions.length > 0;
  const hasReceipts = lineReceipts.length > 0;
  const authModeTitle = authMode === 'login' ? t.loginModeTitle : t.registerModeTitle;
  const authModeBody = authMode === 'login' ? t.loginModeBody : t.registerModeBody;
  const pulseMessage = !summary.transaction_count
    ? t.pulseStarting
    : summary.net_cashflow >= 0
      ? t.pulseHealthy
      : t.pulseWarning;

  function applyQuickTemplate(template: Copy['quickTemplates'][number]) {
    setTransactionForm((current) => ({
      ...current,
      type: template.type,
      category: template.category,
      description: current.description.trim() ? current.description : template.description,
    }));
  }

  return (
    <>
      {!token ? (
        <main className="auth-shell container-fluid px-0">
          <section className="auth-stage row g-4">
            <div className="auth-copy card border-0 col-12 col-xl-7 h-100">
              <div className="topbar">
                <div>
                  <p className="eyebrow">{t.productName}</p>
                  <h1>{t.authHeadline}</h1>
                </div>
                <div className="locale-toggle btn-group" aria-label={t.languageLabel}>
                  <button type="button" className={`btn btn-sm ${locale === 'th' ? 'btn-primary active' : 'btn-outline-secondary'}`} onClick={() => setLocale('th')}>
                    TH
                  </button>
                  <button type="button" className={`btn btn-sm ${locale === 'en' ? 'btn-primary active' : 'btn-outline-secondary'}`} onClick={() => setLocale('en')}>
                    EN
                  </button>
                </div>
              </div>

              <p className="lede">{t.authLede}</p>

              <section className="feature-panel card border-0">
                <div className="panel-heading">
                  <h2>{t.featureIntro}</h2>
                </div>
                <ul className="feature-list">
                  {t.featureList.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="first-run-panel card border-0">
                <div className="panel-heading first-run-heading">
                  <div>
                    <span className="panel-kicker">{t.firstRunBadge}</span>
                    <h2>{t.firstRunTitle}</h2>
                  </div>
                </div>
                <p className="muted compact-copy">{t.firstRunSubtitle}</p>
                <ol className="first-run-list">
                  {t.firstRunSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>

              <section className="preview-panel card border-0">
                <div className="panel-heading">
                  <h2>{t.previewTitle}</h2>
                  <span>{t.secureAccess}</span>
                </div>
                <div className="preview-grid row row-cols-1 row-cols-md-3 g-3">
                  {t.previewCards.map((item) => (
                    <article className="preview-card col h-100" key={item.title}>
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                    </article>
                  ))}
                </div>
              </section>
            </div>

            <aside className="auth-card card border-0 col-12 col-xl-5 h-100">
              <div className="auth-card-header">
                <span className="auth-badge">{t.authBadge}</span>
                <div className={`status-badge badge rounded-pill ${healthError ? 'text-bg-danger' : 'text-bg-success'}`}>
                  {healthError ? t.backendUnavailable : t.backendAvailable}
                </div>
              </div>

              <h2>{authCardTitle}</h2>
              <p className="muted">{authCardSubtitle}</p>

              <form className="auth-form" onSubmit={handleAuthSubmit}>
                <div className="segmented btn-group w-100">
                  <button type="button" className={`btn ${authMode === 'login' ? 'btn-primary active' : 'btn-outline-light'}`} onClick={() => setAuthMode('login')}>
                    {t.login}
                  </button>
                  <button type="button" className={`btn ${authMode === 'register' ? 'btn-primary active' : 'btn-outline-light'}`} onClick={() => setAuthMode('register')}>
                    {t.register}
                  </button>
                </div>

                <div className="mode-callout alert alert-secondary mb-0">
                  <strong>{authModeTitle}</strong>
                  <p>{authModeBody}</p>
                </div>

                <label>
                  {t.username}
                  <input
                    className="form-control"
                    autoComplete="username"
                    value={authForm.username}
                    onChange={(event) => setAuthForm((current) => ({ ...current, username: event.target.value }))}
                    placeholder={t.usernamePlaceholder}
                    required
                  />
                </label>
                <p className="field-hint">{t.usernameHint}</p>

                <label>
                  {t.password}
                  <input
                    className="form-control"
                    type="password"
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    value={authForm.password}
                    onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                    placeholder={t.passwordPlaceholder}
                    required
                    minLength={6}
                  />
                </label>

                <p className="field-hint">{authValidationMessage || t.passwordHint}</p>

                <button className="btn btn-primary primary-button" type="submit" disabled={authSubmitDisabled}>
                  {authSubmitting ? t.working : authMode === 'register' ? t.createAccount : t.signIn}
                </button>

                <p className="auth-secondary-copy">{authMode === 'login' ? t.secondaryHintLogin : t.secondaryHintRegister}</p>

                {authMessage ? <p className={`feedback alert ${authMessageTone === 'success' ? 'alert-success' : authMessageTone === 'error' ? 'alert-danger' : 'alert-secondary'} mb-0`}>{authMessage}</p> : null}
              </form>

              <div className="trust-strip">
                {t.trustStrip.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>

              <p className="status-footnote">{healthSummary}</p>
            </aside>
          </section>
        </main>
      ) : (
        <main className="app-shell container-fluid px-0">
          <header className="app-topbar card border-0 row g-3">
            <div className="app-heading col-12 col-lg-7">
              <p className="eyebrow">{t.dashboardEyebrow}</p>
              <h1>{t.dashboardHeadline(user?.username ?? '')}</h1>
              <p className="lede app-lede">{t.dashboardLede}</p>
            </div>

            <div className="app-actions col-12 col-lg-5">
              <div className="app-status-group">
                <div className={`status-badge badge rounded-pill ${healthError ? 'text-bg-danger' : 'text-bg-success'}`}>
                  {healthError ? t.backendUnavailable : t.backendAvailable}
                </div>
                <button type="button" className="btn btn-outline-secondary ghost-button" onClick={() => void refreshDashboard(token, { announceSuccess: true })} disabled={loadingDashboard}>
                  {loadingDashboard ? t.refreshing : t.refreshDashboard}
                </button>
              </div>

              <div className="app-control-group">
                <div className="locale-toggle btn-group" aria-label={t.languageLabel}>
                  <button type="button" className={`btn btn-sm ${locale === 'th' ? 'btn-primary active' : 'btn-outline-secondary'}`} onClick={() => setLocale('th')}>
                    TH
                  </button>
                  <button type="button" className={`btn btn-sm ${locale === 'en' ? 'btn-primary active' : 'btn-outline-secondary'}`} onClick={() => setLocale('en')}>
                    EN
                  </button>
                </div>
                <button type="button" className="btn btn-outline-secondary ghost-button" onClick={handleLogout}>
                  {t.logOut}
                </button>
              </div>
            </div>
          </header>

          <section className="kpi-strip row g-3">
            <div className="kpi-grid col-12 col-xl-9 row row-cols-1 row-cols-md-3 g-3">
              {kpis.map((kpi) => (
                <article className={`kpi-card tone-${kpi.tone} col h-100`} key={kpi.label}>
                  <span>{kpi.label}</span>
                  <strong>{kpi.value}</strong>
                </article>
              ))}
            </div>

            <article className="utility-card col-12 col-xl-3 h-100">
              <span>{t.systemSnapshot}</span>
              <strong>{summary.transaction_count}</strong>
              <p>{t.entriesLogged}</p>
              <div className="utility-meta">
                <div>
                  <small>{t.latestEntry}</small>
                  <b>{latestTransaction ? latestTransaction.category : t.noLatestEntry}</b>
                </div>
                <div>
                  <small>{t.topCategoryLabel}</small>
                  <b>{topCategory ? topCategory.category : t.noTopCategory}</b>
                </div>
              </div>
            </article>
          </section>

          <section className="analytics-grid row g-3">
            <div className="trend-panel trend-hero col-12 col-xl-8">
              <div className="panel-heading">
                <h2>{t.monthlyTrend}</h2>
                <span>{t.lastSixMonths}</span>
              </div>
              {dashboard?.summary.monthly_trend.length ? (
                <div className="trend-list">
                  {dashboard.summary.monthly_trend.map((point) => (
                    <div className="trend-row" key={point.month}>
                      <div className="trend-copy">
                        <span>{formatMonth(point.month, locale)}</span>
                        <div className="trend-bars" aria-hidden="true">
                          <div className="trend-bar trend-bar-income" style={{ width: `${(point.income / maxMonthlyValue) * 100}%` }} />
                          <div className="trend-bar trend-bar-expense" style={{ width: `${(point.expense / maxMonthlyValue) * 100}%` }} />
                        </div>
                      </div>
                      <div>
                        <b>+{formatCurrency(point.income, locale)}</b>
                        <i>-{formatCurrency(point.expense, locale)}</i>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">{t.noMonthlyData}</p>
              )}
            </div>

            <aside className="insight-rail col-12 col-xl-4 row row-cols-1 g-3">
              <section className="summary-panel compact-panel col">
                <div className="panel-heading">
                  <h3>{t.systemSnapshot}</h3>
                  <span className={`status-dot ${healthError ? 'status-dot-error' : 'status-dot-ok'}`} />
                </div>
                <div className="snapshot-grid">
                  <article>
                    <small>{t.transactions}</small>
                    <strong>{summary.transaction_count}</strong>
                  </article>
                  <article>
                    <small>{t.activeCatalog}</small>
                    <strong>{rankedCategories.length}</strong>
                  </article>
                </div>
                <p className="muted compact-copy">{healthSummary}</p>
              </section>

              <section className="summary-panel col">
                <div className="panel-heading">
                  <h3>{t.pulseTitle}</h3>
                  <span>{t.currentMonthSnapshot}</span>
                </div>
                <p className="muted compact-copy">{pulseMessage}</p>
                <div className="snapshot-grid pulse-grid">
                  <article>
                    <small>{t.currentMonthSnapshot}</small>
                    <strong>
                      {currentMonthPoint
                        ? `${formatCurrency(currentMonthPoint.income, locale)} / ${formatCurrency(currentMonthPoint.expense, locale)}`
                        : formatCurrency(summary.net_cashflow, locale)}
                    </strong>
                  </article>
                  <article>
                    <small>{t.latestEntryStatus}</small>
                    <strong>{latestTransaction ? latestTransaction.category : t.noLatestEntry}</strong>
                  </article>
                </div>
              </section>

              <section className="summary-panel col">
                <div className="panel-heading">
                  <h3>{t.recentActivityTitle}</h3>
                  <span>{t.basedOnRecentEntries}</span>
                </div>
                <p className="muted compact-copy">{t.recentActivityHint}</p>
                <div className="snapshot-grid activity-grid">
                  <article>
                    <small>{t.todayNet}</small>
                    <strong className={recentActivity.todayNet >= 0 ? 'metric-positive' : 'metric-negative'}>
                      {formatCurrency(recentActivity.todayNet, locale)}
                    </strong>
                  </article>
                  <article>
                    <small>{t.last7DaysNet}</small>
                    <strong className={recentActivity.last7DaysNet >= 0 ? 'metric-positive' : 'metric-negative'}>
                      {formatCurrency(recentActivity.last7DaysNet, locale)}
                    </strong>
                  </article>
                  <article className="snapshot-wide">
                    <small>{t.activeRecentCategories}</small>
                    <strong>{recentActivity.categories.length || 0}</strong>
                    <p className="muted compact-copy">
                      {recentActivity.categories.length ? recentActivity.categories.join(', ') : t.noTopCategory}
                    </p>
                  </article>
                </div>
              </section>

              <section className="summary-panel col">
                <div className="panel-heading">
                  <h3>{t.categoryMix}</h3>
                  <span>{t.byCategory}</span>
                </div>
                {rankedCategories.length ? (
                  <ul className="category-list">
                    {rankedCategories.slice(0, 5).map((item) => (
                      <li key={`${item.type}-${item.category}`}>
                        <span>
                          {item.category}
                          <small>{item.type === 'income' ? t.income : t.expense}</small>
                        </span>
                        <div className="category-value">
                          <div className="category-meter" aria-hidden="true">
                            <div
                              className={`category-meter-fill category-meter-${item.type}`}
                              style={{ width: `${(item.amount / maxCategoryValue) * 100}%` }}
                            />
                          </div>
                          <b>{formatCurrency(item.amount, locale)}</b>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-copy">{t.noCategories}</p>
                )}
              </section>

              <section className="summary-panel col">
                <div className="panel-heading">
                  <h3>{t.ocrStatus}</h3>
                  <span className="pill-muted badge rounded-pill text-bg-light border">{dashboard?.ocr_status.enabled ? t.enabled : t.planned}</span>
                </div>
                <p className="muted">{localizeOcrMessage(dashboard?.ocr_status.message, locale) ?? t.ocrFallback}</p>
              </section>
            </aside>
          </section>

          <section className="operations-grid row g-3">
            <section className="transactions-panel col-12 col-xl-8">
              <div className="panel-heading">
                <h2>{t.recentTransactions}</h2>
                <span>
                  {loadingDashboard
                    ? t.refreshing
                    : transactionFilters.query || transactionFilters.fromDate || transactionFilters.toDate
                      ? t.filteredVisible(filteredTransactions.length, recentTransactions.length)
                      : t.visible(recentTransactions.length)}
                </span>
              </div>
              <div className="table-filters row g-3">
                <label className="col-12 col-lg-5">
                  {t.searchTransactions}
                  <input
                    className="form-control"
                    value={transactionFilters.query}
                    onChange={(event) => setTransactionFilters((current) => ({ ...current, query: event.target.value }))}
                    placeholder={t.searchTransactionsPlaceholder}
                  />
                </label>
                <label className="col-12 col-md-3">
                  {t.fromDate}
                  <input
                    className="form-control"
                    type="date"
                    value={transactionFilters.fromDate}
                    onChange={(event) => setTransactionFilters((current) => ({ ...current, fromDate: event.target.value }))}
                  />
                </label>
                <label className="col-12 col-md-3">
                  {t.toDate}
                  <input
                    className="form-control"
                    type="date"
                    value={transactionFilters.toDate}
                    onChange={(event) => setTransactionFilters((current) => ({ ...current, toDate: event.target.value }))}
                  />
                </label>
                <button type="button" className="btn btn-outline-secondary ghost-button filter-reset col-12 col-md-auto" onClick={() => setTransactionFilters(emptyTransactionFilters)}>
                  {t.clearFilters}
                </button>
              </div>
              {!hasTransactions ? (
                <section className="empty-state-card card border bg-body-tertiary">
                  <div>
                    <span className="panel-kicker">{t.quickCapture}</span>
                    <h3>{t.firstTransactionTitle}</h3>
                  </div>
                  <p>{t.firstTransactionBody}</p>
                  <div className="empty-state-checklist">
                    <strong>{t.firstTransactionChecklistTitle}</strong>
                    <ul>
                      {t.firstTransactionChecklist.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              ) : null}
              {hasTransactions ? (
                <div className="table-shell table-responsive">
                  <table className="table table-sm table-hover table-striped align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t.date}</th>
                        <th>{t.type}</th>
                        <th>{t.category}</th>
                        <th>{t.description}</th>
                        <th>{t.amount}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td><DateTimeStack value={transaction.occurred_at} /></td>
                          <td>
                            <span className={`type-pill badge rounded-pill type-${transaction.type}`}>
                              {transaction.type === 'income' ? t.income : t.expense}
                            </span>
                          </td>
                          <td>{transaction.category}</td>
                          <td>{transaction.description || '—'}</td>
                          <td>{formatCurrency(transaction.amount, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="empty-copy">{t.noTransactions}</p>
              )}
              {recentTransactions.length > 0 && filteredTransactions.length === 0 ? <p className="empty-copy">{t.noFilteredTransactions}</p> : null}
            </section>

            <form className={`transaction-form transaction-dock card border-0 col-12 col-xl-4 ${loadingDashboard ? 'form-busy' : ''}`} onSubmit={handleTransactionSubmit}>
              <div className="panel-heading">
                <h2>{t.quickCapture}</h2>
                <span>{t.incomeOrExpense}</span>
              </div>
              <p className="muted compact-copy">{t.operationsDesk}</p>

              <div className="template-panel card border">
                <div>
                  <strong>{t.quickTemplateTitle}</strong>
                  <p className="muted compact-copy">{t.quickTemplateHint}</p>
                </div>
                <div className="template-grid">
                  {t.quickTemplates.map((template) => (
                    <button
                      key={template.label}
                      type="button"
                      className="btn btn-light template-chip"
                      onClick={() => applyQuickTemplate(template)}
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row row g-3">
                <label className="col-12 col-md-6">
                  {t.type}
                  <select
                    className="form-select"
                    value={transactionForm.type}
                    onChange={(event) => setTransactionForm((current) => ({ ...current, type: event.target.value as TransactionForm['type'] }))}
                  >
                    <option value="income">{t.income}</option>
                    <option value="expense">{t.expense}</option>
                  </select>
                </label>

                <label className="col-12 col-md-6">
                  {t.amount}
                  <input
                    className="form-control"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={transactionForm.amount}
                    onChange={(event) => setTransactionForm((current) => ({ ...current, amount: event.target.value }))}
                    placeholder={t.amountPlaceholder}
                    required
                  />
                </label>
              </div>

              <label>
                {t.category}
                <input
                  className="form-control"
                  value={transactionForm.category}
                  onChange={(event) => setTransactionForm((current) => ({ ...current, category: event.target.value }))}
                  placeholder={t.categoryPlaceholder}
                  required
                />
              </label>
              {recentActivity.categories.length ? (
                <div className="template-panel category-suggestion-panel card border">
                  <div>
                    <strong>{t.recentCategoriesTitle}</strong>
                    <p className="muted compact-copy">{t.recentCategoriesHint}</p>
                  </div>
                  <div className="template-grid">
                    {recentActivity.categories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        className="btn btn-light template-chip"
                        onClick={() => setTransactionForm((current) => ({ ...current, category }))}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <label>
                {t.occurredAt}
                <input
                  className="form-control"
                  type="datetime-local"
                  value={transactionForm.occurredAt}
                  onChange={(event) => setTransactionForm((current) => ({ ...current, occurredAt: event.target.value }))}
                  required
                />
              </label>
              <p className="field-hint">{transactionValidationMessage || t.occurredAtHint}</p>

              <label>
                {t.description}
                <textarea
                  className="form-control"
                  value={transactionForm.description}
                  onChange={(event) => setTransactionForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder={t.descriptionPlaceholder}
                />
              </label>

              <button className="btn btn-primary primary-button" type="submit" disabled={transactionSubmitDisabled}>
                {transactionSubmitting ? t.saving : t.saveTransaction}
              </button>
              {transactionMessage ? <p className={`feedback alert ${transactionMessageTone === 'success' ? 'alert-success' : transactionMessageTone === 'error' ? 'alert-danger' : 'alert-secondary'} mb-0`}>{transactionMessage}</p> : null}
            </form>
          </section>

          <section className="receipt-grid row g-3">
            <section className="receipt-list-panel col-12 col-xl-5">
              <div className="panel-heading">
                <div>
                  <h2>{t.receiptInbox}</h2>
                  <a className="mini-link" href="/receipts">{locale === 'th' ? 'เปิดหน้าอนุมัติแยก' : 'Open review page'}</a>
                </div>
                <span>{hasReceipts ? t.visible(lineReceipts.length) : t.pendingReview}</span>
              </div>
              <p className="muted compact-copy">{t.receiptInboxHint}</p>

              {!hasReceipts ? (
                <p className="empty-copy">{t.noReceipts}</p>
              ) : (
                <div className="receipt-list">
                  {lineReceipts.map((receipt) => (
                    <button
                      key={receipt.id}
                      type="button"
                      className={`receipt-card btn btn-light text-start ${selectedReceipt?.id === receipt.id ? 'receipt-card-active' : ''}`}
                      onClick={() => {
                        setSelectedReceiptId(receipt.id);
                        setReceiptForm(receiptToForm(receipt));
                        setReceiptTransactionDraft(receiptToTransactionDraft(receipt));
                        setReceiptMessage('');
                      }}
                    >
                      <div className="receipt-card-head">
                        <strong>{receipt.receipt_title || receipt.vendor_name || `${t.receiptInbox} #${receipt.id}`}</strong>
                        <span className="badge rounded-pill text-bg-light border">{receipt.processing_status || t.pendingReview}</span>
                      </div>
                      <div className="receipt-card-meta">
                        <span>{receipt.vendor_name || '—'}</span>
                        <span>{typeof receipt.total_amount === 'number' ? formatCurrency(receipt.total_amount, locale) : '—'}</span>
                      </div>
                      {receipt.linked_transaction_id ? <small className="muted">{t.linkedTransaction} #{receipt.linked_transaction_id}</small> : null}
                      <small className="muted d-inline-block">
                        {t.receivedAt}: <DateTimeStack value={receipt.created_at} />
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <form className="receipt-editor-panel card border-0 col-12 col-xl-7" onSubmit={handleReceiptSubmit}>
              <div className="panel-heading">
                <h2>{t.receiptReviewTitle}</h2>
                <span>{selectedReceipt ? t.processingStatus : t.selectReceipt}</span>
              </div>
              <p className="muted compact-copy">{t.receiptReviewHint}</p>

              {!selectedReceipt ? (
                <p className="empty-copy">{t.selectReceipt}</p>
              ) : (
                <>
                  <div className="receipt-editor-grid row g-3">
                    <div className="col-12 col-lg-5">
                      <div className="receipt-image-shell card border bg-body-tertiary">
                        <span className="panel-kicker">{t.receiptImage}</span>
                        <AuthorizedReceiptImage
                          className="receipt-image"
                          receiptId={selectedReceipt.id}
                          token={token}
                          alt={receiptForm.receiptTitle || t.receiptImage}
                        />
                      </div>
                    </div>

                    <div className="col-12 col-lg-7">
                      <div className="receipt-field-grid row g-3">
                        <label className="col-12">
                          {t.receiptTitleLabel}
                          <input
                            className="form-control"
                            value={receiptForm.receiptTitle}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, receiptTitle: event.target.value }))}
                          />
                        </label>

                        <label className="col-12 col-md-6">
                          {t.vendorLabel}
                          <input
                            className="form-control"
                            value={receiptForm.vendorName}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, vendorName: event.target.value }))}
                          />
                        </label>

                        <label className="col-12 col-md-6">
                          {t.amount}
                          <input
                            className="form-control"
                            type="number"
                            step="0.01"
                            min="0"
                            value={receiptForm.totalAmount}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, totalAmount: event.target.value }))}
                          />
                        </label>

                        <label className="col-12 col-md-6">
                          {t.receiptDateLabel}
                          <input
                            className="form-control"
                            type="datetime-local"
                            value={receiptForm.receiptDate}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, receiptDate: event.target.value }))}
                          />
                        </label>

                        <label className="col-12 col-md-6">
                          {t.currencyLabel}
                          <input
                            className="form-control"
                            value={receiptForm.currencyCode}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, currencyCode: event.target.value.toUpperCase() }))}
                            maxLength={8}
                          />
                        </label>

                        <div className="col-12">
                          <div className="receipt-status-strip">
                            <span className="badge rounded-pill text-bg-light border">{selectedReceipt.processing_status || t.pendingReview}</span>
                            <small className="muted">{t.receiptNeedsAttention}</small>
                          </div>
                        </div>

                        <label className="col-12">
                          {t.ocrTextLabel}
                          <textarea
                            className="form-control receipt-ocr-textarea"
                            value={receiptForm.ocrText}
                            onChange={(event) => setReceiptForm((current) => ({ ...current, ocrText: event.target.value }))}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <button className="btn btn-primary primary-button mt-3" type="submit" disabled={receiptSubmitting}>
                    {receiptSubmitting ? t.saving : t.saveReceipt}
                  </button>
                  <div className="template-panel card border mt-3">
                    <div>
                      <strong>{t.transactionDraftTitle}</strong>
                      <p className="muted compact-copy">{t.transactionDraftHint}</p>
                    </div>
                    <div className="receipt-field-grid row g-3">
                      <label className="col-12 col-md-4">
                        {t.type}
                        <select
                          className="form-select"
                          value={receiptTransactionDraft.type}
                          onChange={(event) => setReceiptTransactionDraft((current) => ({ ...current, type: event.target.value as ReceiptTransactionDraft['type'] }))}
                        >
                          <option value="income">{t.income}</option>
                          <option value="expense">{t.expense}</option>
                        </select>
                      </label>
                      <label className="col-12 col-md-4">
                        {t.suggestedCategory}
                        <input
                          className="form-control"
                          value={receiptTransactionDraft.category}
                          onChange={(event) => setReceiptTransactionDraft((current) => ({ ...current, category: event.target.value }))}
                        />
                      </label>
                      <label className="col-12 col-md-4">
                        {t.occurredAt}
                        <input
                          className="form-control"
                          type="datetime-local"
                          value={receiptTransactionDraft.occurredAt}
                          onChange={(event) => setReceiptTransactionDraft((current) => ({ ...current, occurredAt: event.target.value }))}
                        />
                      </label>
                      <label className="col-12">
                        {t.suggestedDescription}
                        <input
                          className="form-control"
                          value={receiptTransactionDraft.description}
                          onChange={(event) => setReceiptTransactionDraft((current) => ({ ...current, description: event.target.value }))}
                        />
                      </label>
                      <div className="col-12">
                        <small className="muted">
                          {t.autoConfidence}: {selectedReceipt.suggested_transaction?.confidence ?? 'low'}
                        </small>
                      </div>
                    </div>
                    {selectedReceipt.linked_transaction_id ? (
                      <p className="feedback alert alert-secondary mb-0">{t.receiptAlreadyLinked}</p>
                    ) : (
                      <button
                        className="btn btn-success primary-button"
                        type="button"
                        onClick={() => void handleReceiptCreateTransaction()}
                        disabled={receiptTransactionSubmitting}
                      >
                        {receiptTransactionSubmitting ? t.saving : t.createTransactionFromReceipt}
                      </button>
                    )}
                  </div>
                  {receiptMessage ? <p className={`feedback alert ${receiptMessageTone === 'success' ? 'alert-success' : receiptMessageTone === 'error' ? 'alert-danger' : 'alert-secondary'} mb-0 mt-3`}>{receiptMessage}</p> : null}
                </>
              )}
            </form>
          </section>
        </main>
      )}

      <style jsx>{`
        :global(:root) {
          --bg-ink: #18232f;
          --bg-soft: #f3f5f8;
          --bg-card: rgba(255, 255, 255, 0.96);
          --line: rgba(24, 35, 47, 0.1);
          --line-strong: rgba(24, 35, 47, 0.16);
          --text-main: #17212b;
          --text-muted: rgba(23, 33, 43, 0.68);
          --accent: #1565c0;
          --accent-strong: #127c67;
          --danger: #c24e42;
          --shadow: 0 16px 42px rgba(15, 23, 42, 0.08);
        }

        :global(body) {
          margin: 0;
          min-height: 100vh;
          background:
            radial-gradient(circle at top left, rgba(21, 101, 192, 0.08), transparent 26%),
            linear-gradient(180deg, #f7f9fc 0%, #eef2f7 100%);
          color: var(--text-main);
          font-family: var(--font-sans), sans-serif;
          font-size: 15px;
        }

        :global(*) {
          box-sizing: border-box;
        }

        :global(h1),
        :global(h2),
        :global(h3) {
          font-family: var(--font-sans), sans-serif;
          letter-spacing: -0.03em;
        }

        .auth-shell,
        .app-shell {
          min-height: 100vh;
          padding: 24px;
        }

        .auth-stage,
        .app-topbar,
        .kpi-strip,
        .analytics-grid,
        .operations-grid,
        .receipt-grid {
          width: min(1260px, 100%);
          margin: 0 auto;
        }

        .auth-stage {
          align-items: stretch;
        }

        .auth-copy,
        .auth-card,
        .transaction-form,
        .transactions-panel,
        .receipt-list-panel,
        .receipt-editor-panel,
        .summary-panel,
        .trend-panel,
        .utility-card {
          border: 1px solid var(--line);
          border-radius: 22px;
          box-shadow: var(--shadow);
          backdrop-filter: blur(10px);
        }

        .auth-copy {
          padding: 34px;
          background:
            linear-gradient(145deg, rgba(255, 252, 247, 0.92), rgba(240, 233, 220, 0.78)),
            linear-gradient(180deg, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0));
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .topbar,
        .app-topbar,
        .app-actions,
        .app-status-group,
        .app-control-group,
        .panel-heading,
        .auth-card-header,
        .status-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
        }

        .eyebrow {
          margin: 0 0 14px;
          color: #516273;
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }

        h1 {
          margin: 0;
          max-width: 15ch;
          font-size: clamp(2.2rem, 4.6vw, 3.6rem);
          line-height: 1.02;
        }

        .lede,
        .muted,
        .empty-copy,
        .preview-card p,
        .status-footnote,
        .auth-secondary-copy,
        .field-hint,
        .feedback {
          color: var(--text-muted);
          line-height: 1.65;
        }

        .lede {
          margin: 0;
          max-width: 46rem;
          font-size: 0.98rem;
        }

        .mini-link {
          display: inline-flex;
          margin-top: 6px;
          color: var(--accent);
          font-size: 0.82rem;
          text-decoration: none;
        }

        .feature-panel,
        .preview-panel,
        .first-run-panel,
        .mode-callout,
        .empty-state-card {
          padding: 20px;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(24, 35, 47, 0.08);
        }

        .panel-heading {
          margin-bottom: 16px;
        }

        .panel-heading h2,
        .panel-heading h3 {
          margin: 0;
          font-size: 1.24rem;
          line-height: 1.2;
        }

        .panel-heading span,
        .pill-muted,
        .auth-badge,
        .kpi-card span,
        th {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #667788;
        }

        .panel-kicker {
          display: inline-block;
          margin-bottom: 8px;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #667788;
        }

        .feature-list,
        .category-list,
        .first-run-list,
        .empty-state-checklist ul {
          margin: 0;
          padding: 0;
        }

        .feature-list {
          list-style: none;
          display: grid;
          gap: 12px;
        }

        .feature-list li {
          padding: 14px 16px 14px 46px;
          border-radius: 18px;
          background: rgba(24, 51, 47, 0.05);
          position: relative;
          font-weight: 600;
        }

        .feature-list li::before {
          content: '';
          position: absolute;
          left: 18px;
          top: 20px;
          width: 14px;
          height: 14px;
          border-radius: 999px;
          background: linear-gradient(135deg, #efb457, #0d7a63);
          box-shadow: 0 0 0 6px rgba(13, 122, 99, 0.08);
        }

        .first-run-heading {
          margin-bottom: 10px;
        }

        .first-run-list {
          padding-left: 20px;
          display: grid;
          gap: 12px;
          color: var(--text-main);
          line-height: 1.6;
          font-weight: 600;
        }

        .summary-stack,
        .snapshot-grid {
          display: grid;
          gap: 16px;
        }

        .preview-card,
        .kpi-card {
          padding: 16px;
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(24, 35, 47, 0.08);
        }

        .preview-card strong,
        .kpi-card strong {
          display: block;
        }

        .preview-card strong {
          margin-bottom: 10px;
          font-size: 1.04rem;
        }

        .preview-card p {
          margin: 0;
          font-size: 0.96rem;
        }

        .auth-card {
          padding: 24px;
          background: linear-gradient(180deg, rgba(24, 35, 47, 0.98), rgba(31, 46, 61, 0.96));
          color: #f7f9fc;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .auth-card .muted,
        .auth-card .status-footnote,
        .auth-card .auth-secondary-copy,
        .auth-card .field-hint,
        .auth-card .mode-callout p {
          color: rgba(247, 242, 232, 0.74);
        }

        .auth-card h2 {
          margin: 0;
          font-size: 2rem;
        }

        .status-badge {
          width: fit-content;
          padding: 9px 12px;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .auth-form,
        .transaction-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .mode-callout strong,
        .empty-state-checklist strong {
          display: block;
          margin-bottom: 8px;
        }

        .mode-callout p,
        .empty-state-card p {
          margin: 0;
          line-height: 1.6;
        }

        .segmented,
        .locale-toggle {
          gap: 8px;
        }

        .segmented {
          background: transparent;
        }

        .locale-toggle {
          background: transparent;
        }

        .segmented button,
        .locale-toggle button,
        .primary-button,
        .ghost-button {
          border: 0;
          cursor: pointer;
          font: inherit;
          transition: transform 140ms ease, opacity 140ms ease, background 140ms ease, color 140ms ease;
        }

        .segmented button,
        .locale-toggle button {
          font-size: 0.76rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .segmented button:disabled,
        .locale-toggle button:disabled,
        .primary-button:disabled,
        .ghost-button:disabled {
          cursor: not-allowed;
          opacity: 0.58;
          transform: none;
        }

        .primary-button,
        .ghost-button {
          border-radius: 14px;
          padding: 12px 15px;
          font-weight: 700;
        }

        .primary-button {
          background: linear-gradient(135deg, #1d7ce0, #1565c0);
          color: #f7f9fc;
        }

        .ghost-button {
          background: rgba(24, 35, 47, 0.06);
          color: var(--text-main);
          border: 1px solid rgba(24, 35, 47, 0.08);
        }

        .primary-button:hover,
        .ghost-button:hover,
        .segmented button:hover,
        .locale-toggle button:hover {
          transform: translateY(-1px);
        }

        .auth-form .primary-button {
          margin-top: 4px;
        }

        label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.95rem;
          font-weight: 600;
        }

        input,
        textarea,
        select {
          width: 100%;
          border: 1px solid rgba(24, 35, 47, 0.14);
          border-radius: 14px;
          padding: 12px 14px;
          background: rgba(255, 255, 255, 0.98);
          color: var(--text-main);
          font: inherit;
        }

        input:focus,
        textarea:focus,
        select:focus {
          outline: 2px solid rgba(13, 122, 99, 0.22);
          outline-offset: 2px;
          border-color: rgba(13, 122, 99, 0.48);
        }

        textarea {
          min-height: 112px;
          resize: vertical;
        }

        .field-hint,
        .auth-secondary-copy,
        .status-footnote,
        .feedback {
          margin: 0;
          font-size: 0.88rem;
        }

        .feedback {
          padding: 12px 14px;
          border-radius: 16px;
        }

        .form-busy {
          opacity: 0.84;
        }

        .trust-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: auto;
        }

        .trust-strip span,
        .pill-muted,
        .type-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 8px 12px;
          border-radius: 999px;
          font-size: 0.78rem;
          font-weight: 700;
        }

        .trust-strip span {
          background: rgba(255, 250, 244, 0.12);
          color: #f7f2e8;
        }

        .app-shell {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .app-topbar {
          padding: 22px 24px;
          border-radius: 24px;
          background: rgba(255, 255, 255, 0.88);
          border: 1px solid var(--line);
          box-shadow: var(--shadow);
          align-items: end;
        }

        .app-lede {
          max-width: 40rem;
          margin-top: 10px;
        }

        .app-actions {
          align-items: center;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 12px;
        }

        .app-heading {
          min-width: 0;
        }

        .app-status-group,
        .app-control-group {
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .kpi-strip {
          align-items: stretch;
        }

        .kpi-grid {
          align-content: start;
        }

        .utility-card {
          padding: 18px;
          background: linear-gradient(180deg, rgba(24, 35, 47, 0.98), rgba(31, 46, 61, 0.98));
          color: #f7f9fc;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .utility-card span,
        .utility-card p,
        .utility-card small {
          color: rgba(247, 242, 232, 0.72);
        }

        .utility-card strong {
          font-size: clamp(1.75rem, 3vw, 2.2rem);
          line-height: 1;
        }

        .utility-card p {
          margin: 0;
        }

        .utility-meta {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
          margin-top: auto;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 250, 244, 0.12);
        }

        .utility-meta div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .utility-meta b {
          color: #f7f2e8;
        }

        .analytics-grid {
          align-items: stretch;
        }

        .kpi-card strong {
          margin-top: 12px;
          font-size: clamp(1.3rem, 2.6vw, 1.75rem);
        }

        .tone-positive strong {
          color: #0d7a63;
        }

        .tone-negative strong {
          color: #ba4b44;
        }

        .tone-neutral strong {
          color: #2b5660;
        }

        .trend-panel,
        .summary-panel,
        .transaction-form,
        .transactions-panel,
        .receipt-list-panel,
        .receipt-editor-panel {
          padding: 18px;
          background: var(--bg-card);
        }

        .trend-hero {
          min-height: 100%;
        }

        .trend-list,
        .category-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .trend-copy {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .trend-bars {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .trend-bar {
          height: 8px;
          border-radius: 999px;
        }

        .trend-bar-income {
          background: linear-gradient(90deg, rgba(13, 122, 99, 0.3), #0d7a63);
        }

        .trend-bar-expense {
          background: linear-gradient(90deg, rgba(195, 75, 75, 0.3), #c34b4b);
        }

        .trend-row,
        .category-list li {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(24, 51, 47, 0.1);
        }

        .trend-row:last-child,
        .category-list li:last-child {
          padding-bottom: 0;
          border-bottom: 0;
        }

        .trend-row div,
        .category-list li span {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .category-value {
          min-width: 160px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          align-items: flex-end;
        }

        .category-meter {
          width: 100%;
          height: 8px;
          border-radius: 999px;
          overflow: hidden;
          background: rgba(24, 51, 47, 0.08);
        }

        .category-meter-fill {
          height: 100%;
          border-radius: 999px;
        }

        .category-meter-income {
          background: linear-gradient(90deg, rgba(13, 122, 99, 0.25), #0d7a63);
        }

        .category-meter-expense {
          background: linear-gradient(90deg, rgba(195, 75, 75, 0.25), #c34b4b);
        }

        .trend-row i,
        .category-list li small {
          color: rgba(22, 33, 31, 0.52);
          font-style: normal;
        }

        .pill-muted {
          color: #415653;
        }

        .compact-panel {
          background: linear-gradient(180deg, rgba(255, 251, 244, 0.92), rgba(245, 238, 228, 0.92));
        }

        .compact-copy {
          margin: 0;
          font-size: 0.88rem;
        }

        .snapshot-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .snapshot-grid article {
          padding: 12px 14px;
          border-radius: 16px;
          background: rgba(24, 35, 47, 0.05);
        }

        .pulse-grid strong {
          font-size: 1rem;
          line-height: 1.4;
        }

        .activity-grid {
          margin-top: 12px;
        }

        .snapshot-wide {
          grid-column: 1 / -1;
        }

        .metric-positive {
          color: #0d7a63;
        }

        .metric-negative {
          color: #bf4d4d;
        }

        .snapshot-grid small {
          display: block;
          margin-bottom: 6px;
          color: #7b6a5b;
        }

        .snapshot-grid strong {
          font-size: 1.08rem;
        }

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 999px;
          margin-top: 8px;
        }

        .status-dot-ok {
          background: #0d7a63;
          box-shadow: 0 0 0 8px rgba(13, 122, 99, 0.08);
        }

        .status-dot-error {
          background: #c34b4b;
          box-shadow: 0 0 0 8px rgba(195, 75, 75, 0.08);
        }

        .operations-grid {
          align-items: flex-start;
        }

        .receipt-grid {
          align-items: flex-start;
        }

        .receipt-list {
          display: grid;
          gap: 12px;
        }

        .receipt-card {
          display: grid;
          gap: 10px;
          padding: 14px 16px;
          border: 1px solid rgba(24, 35, 47, 0.1);
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.9);
        }

        .receipt-card-active {
          border-color: rgba(21, 101, 192, 0.35);
          box-shadow: inset 0 0 0 1px rgba(21, 101, 192, 0.14);
          background: rgba(238, 245, 255, 0.88);
        }

        .receipt-card-head,
        .receipt-card-meta,
        .receipt-status-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .receipt-card-head {
          align-items: flex-start;
        }

        .receipt-card-head strong {
          font-size: 0.96rem;
        }

        .receipt-card-meta {
          font-size: 0.88rem;
          color: var(--text-muted);
        }

        .receipt-image-shell {
          padding: 12px;
          border-radius: 18px;
          display: grid;
          gap: 10px;
        }

        .receipt-image {
          display: block;
          width: 100%;
          max-height: 540px;
          object-fit: contain;
          border-radius: 14px;
          background: #fff;
        }

        .receipt-ocr-textarea {
          min-height: 220px;
        }

        .transaction-dock {
          position: sticky;
          top: 20px;
          align-self: start;
        }

        .field-row {
          align-items: end;
        }

        .template-panel {
          display: grid;
          gap: 12px;
          padding: 14px;
          border-radius: 18px;
          background: rgba(24, 35, 47, 0.04);
          border: 1px solid rgba(24, 35, 47, 0.08);
        }

        .template-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .category-suggestion-panel {
          margin-top: -2px;
        }

        .template-chip {
          border: 1px solid rgba(24, 35, 47, 0.12);
          border-radius: 999px;
          padding: 9px 12px;
          background: rgba(255, 255, 255, 0.94);
          color: var(--text-main);
          font: inherit;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 140ms ease, background 140ms ease, border-color 140ms ease;
        }

        .template-chip:hover {
          transform: translateY(-1px);
          background: rgba(240, 199, 137, 0.24);
          border-color: rgba(204, 122, 59, 0.32);
        }

        .table-shell {
          overflow-x: auto;
        }

        .empty-state-card {
          margin-bottom: 18px;
          background: linear-gradient(145deg, rgba(247, 250, 255, 0.96), rgba(239, 244, 250, 0.9));
          display: grid;
          gap: 16px;
        }

        .empty-state-card h3 {
          margin: 0;
          font-size: 1.38rem;
        }

        .empty-state-checklist ul {
          padding-left: 18px;
          display: grid;
          gap: 10px;
          line-height: 1.6;
        }

        .table-filters {
          margin-bottom: 16px;
          align-items: end;
        }

        .table-filters label:nth-child(1) {
          flex: 1 1 100%;
        }

        .table-filters label:nth-child(2),
        .table-filters label:nth-child(3) {
          flex: 1 1 180px;
        }

        .filter-reset {
          white-space: nowrap;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th,
        td {
          padding: 12px 10px;
          text-align: left;
          border-bottom: 1px solid rgba(24, 35, 47, 0.08);
          vertical-align: top;
        }

        tbody tr:hover {
          background: rgba(21, 101, 192, 0.03);
        }

        .kpi-card strong,
        .utility-card strong,
        .snapshot-grid strong,
        .category-value b,
        .trend-row b,
        .trend-row i,
        td:last-child {
          font-variant-numeric: tabular-nums;
        }

        .type-income {
          background: rgba(111, 214, 180, 0.14);
          color: #0d7a63;
        }

        .type-expense {
          background: rgba(228, 105, 105, 0.12);
          color: #bf4d4d;
        }

        @media (max-width: 1100px) {
          .topbar,
          .app-topbar {
            flex-direction: column;
          }

          .app-topbar {
            align-items: start;
          }

          h1 {
            max-width: none;
          }
        }

        @media (max-width: 720px) {
          .auth-shell,
          .app-shell {
            padding: 16px;
          }

          .auth-copy,
          .auth-card,
          .app-topbar,
          .trend-panel,
          .summary-panel,
          .transaction-form,
          .receipt-list-panel,
          .receipt-editor-panel,
          .transactions-panel,
          .utility-card {
            padding: 18px;
            border-radius: 20px;
          }

          .kpi-grid,
          .snapshot-grid,
          .field-row,
          .table-filters {
            grid-template-columns: 1fr;
          }

          .auth-card h2 {
            font-size: 1.8rem;
          }

          h1 {
            font-size: clamp(1.95rem, 9vw, 2.8rem);
          }
        }
      `}</style>
    </>
  );
}

function formatCurrency(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 2,
  }).format(value);
}

function toDateTimeLocalValue(date: Date) {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function toIsoFromLocalValue(value: string) {
  return new Date(value).toISOString();
}

function formatDate(value: string, locale: Locale) {
  void locale;
  return formatDateOnly(value);
}

function formatMonth(value: string, locale: Locale) {
  const date = new Date(`${value}-01T00:00:00Z`);
  return date.toLocaleDateString(locale === 'th' ? 'th-TH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function localizeOcrMessage(message: string | undefined, locale: Locale) {
  if (!message) {
    return undefined;
  }

  if (message === 'Bill OCR is a planned integration and is not enabled yet.') {
    return locale === 'th' ? 'ระบบอ่านบิลด้วย OCR ยังเป็นแผนงานและยังไม่ได้เปิดใช้งาน' : message;
  }

  return message;
}

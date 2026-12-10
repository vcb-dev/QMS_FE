// Draft of the "create quote request" form kept in localStorage, so a request that failed to send
// (upload aborted, network drop, tab closed mid-upload...) can be re-opened with the same input.
// Images and video are NOT kept: File objects cannot be serialized and would not fit in localStorage.
import { STORAGE_KEYS } from '../constants';
import type { Customer } from '../types';

export interface QuoteRequestDraft {
  // Customer already picked from the list or already created by a failed attempt. Restoring it as
  // the selection avoids creating the same customer twice on retry.
  customer: Customer | null;
  customerSearch: string;
  isNewCustomerMode: boolean;
  newCustomerName: string;
  newCustomerPhone: string;
  newCustomerAddress: string;
  newCustomerProvince: string;
  newCustomerWard: string;
  departmentId: string;
  productName: string;
  productCode: string;
  categoryId: string;
  newCategoryName: string;
  materialIds: string[];
  stoneTypes: ('MAIN' | 'SIDE')[];
  stoneIds: string[];
  customerMeasurements: string;
  note: string;
  leadTime: string;
  closeRateValue: string;
}

const DRAFT_VERSION = 1;

export function quoteRequestDraftKey(userId: string): string {
  return `${STORAGE_KEYS.QUOTE_REQUEST_DRAFT}:${userId}`;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

function toCustomer(v: unknown): Customer | null {
  if (!v || typeof v !== 'object') return null;
  const c = v as Partial<Customer>;
  return typeof c.id === 'string' && c.id && typeof c.name === 'string' ? (c as Customer) : null;
}

export function emptyQuoteRequestDraft(): QuoteRequestDraft {
  return {
    customer: null,
    customerSearch: '',
    isNewCustomerMode: false,
    newCustomerName: '',
    newCustomerPhone: '',
    newCustomerAddress: '',
    newCustomerProvince: '',
    newCustomerWard: '',
    departmentId: '',
    productName: '',
    productCode: '',
    categoryId: '',
    newCategoryName: '',
    materialIds: [],
    stoneTypes: [],
    stoneIds: [],
    customerMeasurements: '',
    note: '',
    leadTime: '',
    closeRateValue: '',
  };
}

// Anything typed or picked by the user. Fields that always hold a default (category, lead time,
// close rate, customer mode) do not count, so merely opening the form never leaves a draft behind.
export function isQuoteRequestDraftEmpty(d: QuoteRequestDraft): boolean {
  return (
    !d.customer &&
    ![
      d.customerSearch,
      d.newCustomerName,
      d.newCustomerPhone,
      d.newCustomerAddress,
      d.newCustomerProvince,
      d.departmentId,
      d.productName,
      d.productCode,
      d.newCategoryName,
      d.customerMeasurements,
      d.note,
    ].some((s) => s.trim()) &&
    d.materialIds.length === 0 &&
    d.stoneIds.length === 0
  );
}

export function loadQuoteRequestDraft(key: string): QuoteRequestDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (p?.v !== DRAFT_VERSION) return null;
    const draft: QuoteRequestDraft = {
      customer: toCustomer(p.customer),
      customerSearch: str(p.customerSearch),
      isNewCustomerMode: p.isNewCustomerMode === true,
      newCustomerName: str(p.newCustomerName),
      newCustomerPhone: str(p.newCustomerPhone),
      newCustomerAddress: str(p.newCustomerAddress),
      newCustomerProvince: str(p.newCustomerProvince),
      newCustomerWard: str(p.newCustomerWard),
      departmentId: str(p.departmentId),
      productName: str(p.productName),
      productCode: str(p.productCode),
      categoryId: str(p.categoryId),
      newCategoryName: str(p.newCategoryName),
      materialIds: strList(p.materialIds),
      stoneTypes: strList(p.stoneTypes).filter((t): t is 'MAIN' | 'SIDE' => t === 'MAIN' || t === 'SIDE'),
      stoneIds: strList(p.stoneIds),
      customerMeasurements: str(p.customerMeasurements),
      note: str(p.note),
      leadTime: str(p.leadTime),
      closeRateValue: str(p.closeRateValue),
    };
    return isQuoteRequestDraftEmpty(draft) ? null : draft;
  } catch {
    // Corrupted JSON or storage blocked (private mode): behave as if there is no draft.
    return null;
  }
}

// Saves the draft, or removes it once the form is back to empty.
export function saveQuoteRequestDraft(key: string, draft: QuoteRequestDraft): void {
  try {
    if (isQuoteRequestDraftEmpty(draft)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ v: DRAFT_VERSION, ...draft }));
  } catch {
    /* quota exceeded / private mode — the draft is best-effort only */
  }
}

export function clearQuoteRequestDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* private mode — nothing to clear */
  }
}

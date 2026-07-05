'use client';

import type { LineReceipt, ReceiptForm } from './receipt-types';

export const emptyForm: ReceiptForm = {
  receiptTitle: '',
  totalAmount: '',
  receiptDate: '',
  vendorName: '',
  currencyCode: 'THB',
  ocrText: '',
};

export function toDateValue(dateString?: string) {
  if (!dateString) {
    return '';
  }

  return dateString.slice(0, 10);
}

export function toIsoFromDateValue(value: string) {
  if (!value) {
    return '';
  }

  return `${value}T00:00:00Z`;
}

function collapseSingleCharacterTokens(value: string) {
  const fields = value.trim().split(/\s+/).filter(Boolean);
  if (fields.length < 4) {
    return value.trim();
  }

  const singleish = fields.filter((field) => Array.from(field).length <= 2).length;
  if ((singleish * 100) / fields.length < 60) {
    return fields.join(' ');
  }

  return fields.join('');
}

export function inferVendorName(receipt: Pick<LineReceipt, 'vendor_name' | 'receipt_title' | 'ocr_text'>) {
  const vendor = (receipt.vendor_name || '').trim();
  const title = (receipt.receipt_title || '').trim();
  const ocr = (receipt.ocr_text || '').toLowerCase();

  if (vendor && vendor !== title) {
    return vendor;
  }

  if (ocr.includes('makro') || ocr.includes('maknet') || ocr.includes('ซี พี แอ ็ ก ซ์ ต ร ้ า') || ocr.includes('ซีพีแอ็กซ์ตร้า')) {
    return 'makro';
  }

  return vendor;
}

export function inferReceiptTitle(receipt: Pick<LineReceipt, 'receipt_title' | 'vendor_name'>) {
  const title = collapseSingleCharacterTokens((receipt.receipt_title || '').trim());
  if (title) {
    return title;
  }
  return collapseSingleCharacterTokens((receipt.vendor_name || '').trim());
}

export function receiptToForm(receipt: LineReceipt | null): ReceiptForm {
  if (!receipt) {
    return emptyForm;
  }

  return {
    receiptTitle: inferReceiptTitle(receipt),
    totalAmount: typeof receipt.total_amount === 'number' ? String(receipt.total_amount) : '',
    receiptDate: toDateValue(receipt.receipt_date),
    vendorName: inferVendorName(receipt),
    currencyCode: receipt.currency_code || 'THB',
    ocrText: receipt.ocr_text ?? '',
  };
}

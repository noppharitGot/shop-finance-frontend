'use client';

export type ReceiptPage = {
  id: number;
  receipt_id: number;
  line_message_id: string;
  page_number: number;
  image_path: string;
  image_mime_type: string;
  ocr_text: string;
  processing_status: string;
  processing_error: string;
  created_at: string;
  updated_at: string;
};

export type LineReceipt = {
  id: number;
  receipt_title: string;
  total_amount?: number;
  receipt_date?: string;
  vendor_name: string;
  currency_code: string;
  ocr_text: string;
  processing_status: string;
  linked_transaction_id?: number;
  page_count?: number;
  pages?: ReceiptPage[];
  confirmed_at?: string;
  confirmed_by_username?: string;
  created_at: string;
};

export type ReceiptsResponse = {
  receipts: LineReceipt[];
  error?: string;
};

export type ReceiptResponse = {
  receipt: LineReceipt;
  notification_sent?: boolean;
  notification_error?: string;
  error?: string;
};

export type ReceiptForm = {
  receiptTitle: string;
  totalAmount: string;
  receiptDate: string;
  vendorName: string;
  currencyCode: string;
  ocrText: string;
};

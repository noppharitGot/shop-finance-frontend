'use client';

export default function ReceiptReviewStyles() {
  return (
    <style jsx global>{`
      .receipt-review-shell {
        padding: 32px 18px 48px;
        color: #16202a;
        font-family: Georgia, 'Times New Roman', serif;
      }

      .receipt-review-card {
        max-width: 1280px;
        margin: 0 auto;
        background: rgba(255, 255, 255, 0.95);
        border: 1px solid rgba(16, 39, 61, 0.08);
        border-radius: 28px;
        box-shadow: 0 24px 80px rgba(11, 32, 51, 0.08);
        padding: 24px;
      }

      .receipt-review-shell .hero,
      .receipt-review-shell .list-head,
      .receipt-review-shell .editor-head,
      .receipt-review-shell .actions {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: center;
      }

      .receipt-review-shell .hero {
        margin-bottom: 24px;
      }

      .receipt-review-shell .eyebrow {
        margin: 0 0 6px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        font-size: 12px;
        color: #5f7488;
      }

      .receipt-review-shell h1,
      .receipt-review-shell h2,
      .receipt-review-shell p {
        margin-top: 0;
      }

      .receipt-review-shell .lede,
      .receipt-review-shell .muted {
        color: #627284;
      }

      .receipt-review-shell .back-link,
      .receipt-review-shell .ghost-button,
      .receipt-review-shell .primary-button,
      .receipt-review-shell .receipt-list-item {
        border-radius: 16px;
        text-decoration: none;
        border: 1px solid rgba(22, 32, 42, 0.12);
        background: white;
        color: inherit;
      }

      .receipt-review-shell .back-link,
      .receipt-review-shell .ghost-button,
      .receipt-review-shell .primary-button {
        padding: 12px 16px;
        cursor: pointer;
        font: inherit;
      }

      .receipt-review-shell .primary-button {
        background: #145ec9;
        color: white;
        border-color: #145ec9;
      }

      .receipt-review-shell .receipt-layout {
        display: grid;
        grid-template-columns: 320px 1fr;
        gap: 20px;
        align-items: start;
      }

      .receipt-review-shell .receipt-list,
      .receipt-review-shell .receipt-editor,
      .receipt-review-shell .image-panel,
      .receipt-review-shell .field-panel {
        border: 1px solid rgba(22, 32, 42, 0.08);
        border-radius: 24px;
        padding: 18px;
        background: #fbfcfd;
      }

      .receipt-review-shell .receipt-list-item {
        width: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        padding: 14px;
        margin-bottom: 10px;
        cursor: pointer;
      }

      .receipt-review-shell .list-error-state .feedback {
        margin-top: 8px;
      }

      .receipt-review-shell .receipt-list-item.active {
        border-color: #145ec9;
        background: #eef4ff;
      }

      .receipt-review-shell .editor-grid {
        display: grid;
        grid-template-columns: minmax(280px, 420px) 1fr;
        gap: 20px;
        align-items: start;
      }

      .receipt-review-shell .receipt-preview-button {
        width: 100%;
        border: 0;
        padding: 0;
        margin: 0;
        background: transparent;
        display: grid;
        gap: 10px;
        cursor: zoom-in;
        text-align: left;
      }

      .receipt-review-shell .receipt-preview-image {
        width: 100%;
        max-height: 360px;
        border-radius: 18px;
        display: block;
        object-fit: cover;
        background: white;
        border: 1px solid rgba(22, 32, 42, 0.08);
      }

      .receipt-review-shell .receipt-preview-hint {
        color: #627284;
        font-size: 13px;
      }

      .receipt-review-shell .receipt-lightbox {
        position: fixed;
        inset: 0;
        background: rgba(11, 19, 29, 0.82);
        display: grid;
        place-items: center;
        padding: 20px;
        z-index: 1000;
      }

      .receipt-review-shell .receipt-lightbox-inner {
        width: min(960px, 100%);
        max-height: calc(100vh - 40px);
        background: #f8fafc;
        border-radius: 24px;
        padding: 16px;
        display: grid;
        gap: 12px;
      }

      .receipt-review-shell .receipt-lightbox-close {
        justify-self: end;
        border: 1px solid rgba(22, 32, 42, 0.12);
        background: white;
        border-radius: 999px;
        padding: 10px 14px;
        cursor: pointer;
        font: inherit;
      }

      .receipt-review-shell .receipt-lightbox-image {
        width: 100%;
        max-height: calc(100vh - 140px);
        border-radius: 18px;
        display: block;
        object-fit: contain;
        background: white;
      }

      .receipt-review-shell .page-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }

      .receipt-review-shell .page-chip {
        border: 1px solid rgba(22, 32, 42, 0.12);
        background: white;
        border-radius: 999px;
        padding: 8px 12px;
        cursor: pointer;
        font: inherit;
      }

      .receipt-review-shell .page-chip.active {
        background: #145ec9;
        color: white;
        border-color: #145ec9;
      }

      .receipt-review-shell .field-panel {
        display: grid;
        gap: 14px;
      }

      .receipt-review-shell label {
        display: grid;
        gap: 8px;
        font-size: 14px;
      }

      .receipt-review-shell input,
      .receipt-review-shell textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid rgba(22, 32, 42, 0.14);
        background: white;
        font: inherit;
      }

      .receipt-review-shell textarea {
        min-height: 180px;
        resize: vertical;
      }

      .receipt-review-shell .actions {
        margin-top: 18px;
        justify-content: flex-end;
        flex-wrap: wrap;
      }

      .receipt-review-shell .badge {
        padding: 8px 12px;
        border-radius: 999px;
        background: #eff5ee;
        color: #24563a;
        font-size: 13px;
      }

      .receipt-review-shell .badge-group {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
      }

      .receipt-review-shell .badge-success {
        background: #e9f8ef;
        color: #1d6a3b;
      }

      .receipt-review-shell .badge-secondary {
        background: #f2f5f8;
        color: #415364;
      }

      .receipt-review-shell .feedback {
        margin: 16px 0 0;
        padding: 14px 16px;
        border-radius: 16px;
      }

      .receipt-review-shell .feedback.success {
        background: #e9f8ef;
        color: #1d6a3b;
      }

      .receipt-review-shell .feedback.error {
        background: #fdeeed;
        color: #a13b31;
      }

      .receipt-review-shell .feedback.neutral {
        background: #f2f5f8;
        color: #415364;
      }

      .receipt-review-shell .empty-state {
        display: grid;
        gap: 12px;
        justify-items: start;
      }

      .receipt-review-shell .mb-0 {
        margin-bottom: 0;
      }

      @media (max-width: 960px) {
        .receipt-review-shell .receipt-layout,
        .receipt-review-shell .editor-grid {
          grid-template-columns: 1fr;
        }

        .receipt-review-shell {
          padding: 16px 10px 28px;
        }

        .receipt-review-shell .receipt-review-card,
        .receipt-review-shell .receipt-list,
        .receipt-review-shell .receipt-editor,
        .receipt-review-shell .image-panel,
        .receipt-review-shell .field-panel {
          padding: 14px;
          border-radius: 20px;
        }

        .receipt-review-shell .hero,
        .receipt-review-shell .list-head,
        .receipt-review-shell .editor-head,
        .receipt-review-shell .actions {
          flex-direction: column;
          align-items: flex-start;
        }

        .receipt-review-shell .receipt-layout {
          gap: 14px;
        }

        .receipt-review-shell .editor-grid {
          gap: 14px;
        }

        .receipt-review-shell .receipt-preview-image {
          max-height: 240px;
        }

        .receipt-review-shell .ghost-button,
        .receipt-review-shell .primary-button,
        .receipt-review-shell .back-link {
          width: 100%;
          box-sizing: border-box;
          text-align: center;
        }

        .receipt-review-shell .receipt-lightbox {
          padding: 8px;
        }

        .receipt-review-shell .receipt-lightbox-inner {
          padding: 12px;
          border-radius: 18px;
        }
      }
    `}</style>
  );
}

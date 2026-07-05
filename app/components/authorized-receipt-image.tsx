'use client';

import { useEffect, useState } from 'react';

import { clearStoredSessionAndRedirectToLogin } from './session';

type AuthorizedReceiptImageProps = {
  receiptId?: number | null;
  pageNumber?: number;
  token: string;
  alt: string;
  className?: string;
  loadingLabel?: string;
  errorLabel?: string;
};

export default function AuthorizedReceiptImage({
  receiptId,
  pageNumber = 1,
  token,
  alt,
  className,
  loadingLabel = 'กำลังโหลดรูปใบเสร็จ...',
  errorLabel = 'โหลดรูปใบเสร็จไม่สำเร็จ',
}: AuthorizedReceiptImageProps) {
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!receiptId || !token) {
      setImageUrl('');
      setError('');
      setLoading(false);
      return;
    }

    let active = true;
    let objectUrl = '';

    async function loadImage() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/line-receipts/${receiptId}/image?page=${pageNumber}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });

        if (!response.ok) {
          if (response.status === 401) {
            clearStoredSessionAndRedirectToLogin('/receipts');
          }
          throw new Error(`HTTP ${response.status}`);
        }

        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);

        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        setImageUrl((current) => {
          if (current) {
            URL.revokeObjectURL(current);
          }
          return objectUrl;
        });
      } catch (loadError) {
        if (!active) {
          return;
        }

        setImageUrl((current) => {
          if (current) {
            URL.revokeObjectURL(current);
          }
          return '';
        });
        setError(loadError instanceof Error ? `${errorLabel} (${loadError.message})` : errorLabel);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadImage();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [errorLabel, pageNumber, receiptId, token]);

  if (imageUrl) {
    return <img className={className} src={imageUrl} alt={alt} />;
  }

  return (
    <div
      className={className}
      style={{
        display: 'grid',
        placeItems: 'center',
        minHeight: '320px',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      {loading ? loadingLabel : error || errorLabel}
    </div>
  );
}

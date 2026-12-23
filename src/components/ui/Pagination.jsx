import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push('...');
    }
    result.push(sorted[i]);
  }
  return result;
}

/**
 * Supports BOTH prop shapes used across the app:
 *   1) <Pagination pagination={{ page, pages, totalPages, total }} onPageChange={fn} />
 *   2) <Pagination currentPage={page} totalPages={totalPages} total={total} onPageChange={fn} />
 */
export default function Pagination({ pagination, currentPage, totalPages, total: totalProp, onPageChange }) {
  const { isRtl } = useLanguage();

  const page = Number(pagination?.page ?? currentPage ?? 1);
  const pages = Number(pagination?.pages ?? pagination?.totalPages ?? totalPages ?? 1);
  const total = pagination?.total ?? totalProp;

  if (!pages || pages <= 1) return null;

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const FirstIcon = isRtl ? ChevronsRight : ChevronsLeft;
  const LastIcon = isRtl ? ChevronsLeft : ChevronsRight;

  const pageNumbers = buildPageNumbers(page, pages);

  const goTo = (target) => {
    if (!onPageChange) return;
    const clamped = Math.max(1, Math.min(pages, target));
    if (clamped !== page) onPageChange(clamped);
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem',
        padding: '0.75rem 0',
        width: '100%'
      }}
    >
      <div style={{ fontSize: '0.85rem', color: 'var(--slate-500)', fontWeight: 600 }}>
        {isRtl ? (
          <>
            {typeof total === 'number' && (
              <>
                إجمالي <strong>{total.toLocaleString('en-US')}</strong> سجل •{' '}
              </>
            )}
            الصفحة <strong>{page}</strong> من <strong>{pages}</strong>
          </>
        ) : (
          <>
            {typeof total === 'number' && (
              <>
                Total <strong>{total.toLocaleString('en-US')}</strong> records •{' '}
              </>
            )}
            Page <strong>{page}</strong> of <strong>{pages}</strong>
          </>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => goTo(1)}
          title={isRtl ? 'الأولى' : 'First'}
          style={{ padding: '0.32rem 0.45rem', opacity: page <= 1 ? 0.45 : 1, cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
        >
          <FirstIcon size={15} />
        </button>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => goTo(page - 1)}
          style={{ opacity: page <= 1 ? 0.45 : 1, cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
        >
          <PrevIcon size={15} />
          <span>{isRtl ? 'السابق' : 'Prev'}</span>
        </button>

        {pageNumbers.map((item, idx) =>
          item === '...' ? (
            <span key={`dots-${idx}`} style={{ padding: '0 0.3rem', color: '#71717a', fontWeight: 700 }}>
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => goTo(item)}
              style={{
                minWidth: 32,
                height: 32,
                padding: '0 0.45rem',
                borderRadius: '7px',
                border: item === page ? '1.5px solid #000000' : '1px solid #d4d4d8',
                background: item === page ? '#000000' : '#ffffff',
                color: item === page ? '#ffffff' : '#18181b',
                fontSize: '0.82rem',
                fontWeight: 800,
                cursor: item === page ? 'default' : 'pointer'
              }}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page >= pages}
          onClick={() => goTo(page + 1)}
          style={{ opacity: page >= pages ? 0.45 : 1, cursor: page >= pages ? 'not-allowed' : 'pointer' }}
        >
          <span>{isRtl ? 'التالي' : 'Next'}</span>
          <NextIcon size={15} />
        </button>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page >= pages}
          onClick={() => goTo(pages)}
          title={isRtl ? 'الأخيرة' : 'Last'}
          style={{ padding: '0.32rem 0.45rem', opacity: page >= pages ? 0.45 : 1, cursor: page >= pages ? 'not-allowed' : 'pointer' }}
        >
          <LastIcon size={15} />
        </button>
      </div>
    </div>
  );
}

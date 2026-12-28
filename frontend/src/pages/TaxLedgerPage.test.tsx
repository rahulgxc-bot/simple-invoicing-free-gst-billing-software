import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  if (typeof globalThis.localStorage?.getItem !== 'function') {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {},
      },
    });
  }
});

import type { TaxLedger } from '../types/api';
import { TaxLedgerFilters, TaxLedgerHero } from './TaxLedgerPage';

function renderHero(company: Record<string, unknown>, props: { rows?: number; bare?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(['company-setup-required'], company);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TaxLedgerHero {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TaxLedgerHero', () => {
  it('links a regular company to GSTR-1 filing', () => {
    const html = renderHero({ id: 1, gst_registration_type: 'regular' }, { rows: 3 });
    expect(html).toContain('href="/gstr1"');
    expect(html).toContain('>GSTR-1 filing</a>');
    expect(html).not.toContain('CMP-08 &amp; GSTR-4');
  });

  it('links a composition company to CMP-08 & GSTR-4 instead of GSTR-1 filing', () => {
    const html = renderHero({ id: 1, gst_registration_type: 'composition', composition_category: 'trader' }, { rows: 3 });
    expect(html).toContain('href="/composition-returns"');
    expect(html).toContain('>CMP-08 &amp; GSTR-4</a>');
    expect(html).not.toContain('GSTR-1 filing');
    expect(html).not.toContain('href="/gstr1"');
  });
});

// Demo data from #1964: sales of 5,500 less a 650 credit note, and a purchase of 6,720, all at 5%.
const ledger = {
  itc_eligible: true,
  entries: [],
  totals: {
    net_taxable: -1870, net_total_tax: -93.5, net_gross: -1963.5, net_igst: -336,
    sales_taxable: 4850, sales_tax: 242.5, purchase_taxable: 6720, purchase_tax: 336,
  },
} as unknown as TaxLedger;

function renderTotals(voucherType: 'all' | 'sales' | 'purchase', taxLedger: TaxLedger | null = ledger) {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <TaxLedgerFilters
        period={{ fromDate: '2026-12-01', toDate: '2026-12-31' }}
        setPeriod={() => {}}
        voucherType={voucherType}
        setVoucherType={() => {}}
        gstRate=""
        setGstRate={() => {}}
        downloading={null}
        paper="a4"
        onPaperChange={() => {}}
        onDownload={() => {}}
        activeCurrencyCode="INR"
        taxLedger={taxLedger}
        activeFY={null}
        failed={false}
      />
    </MemoryRouter>,
  );
  // Only the Period totals panel, not the filters above it or GST payable below.
  return html.slice(html.indexOf('Period totals'), html.indexOf('</article>'));
}

describe('Period totals', () => {
  it('shows sales and purchases apart when the voucher type is All', () => {
    const html = renderTotals('all');
    expect(html).toContain('Sales<span class="tax-total__hint">after notes</span>');
    expect(html).toContain('Purchases<span class="tax-total__hint">after notes</span>');
    for (const amount of ['4,850.00', '242.50', '5,092.50', '6,720.00', '336.00', '7,056.00']) {
      expect(html).toContain(amount);
    }
    expect(html).toContain('under <strong>GST payable</strong>.');
    expect(html).not.toContain('GST bucket balances');
    expect(html).not.toContain('tax-total--negative');
    expect(html).not.toMatch(/>(Dr|Cr) </);
  });

  it.each(['sales', 'purchase'] as const)('keeps the equation and the tax balances for %s only', (voucherType) => {
    const html = renderTotals(voucherType);
    expect(html).toContain('Taxable value');
    expect(html).toContain('Gross value');
    expect(html).toContain('GST bucket balances');
    expect(html).not.toContain('after notes');
  });

  it('does not point a composition dealer at the GST payable panel it does not have', () => {
    const html = renderTotals('all', { ...ledger, itc_eligible: false });
    expect(html).toContain('Taxable value is before GST.');
    expect(html).not.toContain('GST payable');
  });
});

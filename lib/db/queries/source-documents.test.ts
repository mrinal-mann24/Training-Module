import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { documentsStillArriving, insertSourceDocuments } from '@/lib/db/queries/source-documents';

function fakeClient(error: unknown = null) {
  const insert = vi.fn().mockResolvedValue({ error });
  const from = vi.fn().mockReturnValue({ insert });
  return { client: { from } as unknown as SupabaseClient, from, insert };
}

describe('insertSourceDocuments', () => {
  it('saves every document of a batch in one insert (Prajwal July, 2026-12-07: 4 of 7 shown)', async () => {
    const { client, from, insert } = fakeClient();
    await insertSourceDocuments(client, 'ex-1', [
      { docType: 'vendor_invoice', storagePath: 'l/b/1.pdf', structuredData: { vendorName: 'A' } },
      { docType: 'bank_statement', storagePath: 'l/b/2.pdf', structuredData: {} },
      { docType: 'sales_register', storagePath: 'l/b/3.csv', structuredData: { period: 'July 2024' } },
    ]);
    expect(from).toHaveBeenCalledWith('exercise_source_documents');
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0][0]).toEqual([
      { exercise_id: 'ex-1', doc_type: 'vendor_invoice', storage_path: 'l/b/1.pdf', structured_data: { vendorName: 'A' } },
      { exercise_id: 'ex-1', doc_type: 'bank_statement', storage_path: 'l/b/2.pdf', structured_data: {} },
      { exercise_id: 'ex-1', doc_type: 'sales_register', storage_path: 'l/b/3.csv', structured_data: { period: 'July 2024' } },
    ]);
  });

  it('makes no call for a batch with no documents', async () => {
    const { client, insert } = fakeClient();
    await insertSourceDocuments(client, 'ex-1', []);
    expect(insert).not.toHaveBeenCalled();
  });

  it('throws when the insert fails, so no half-documented month is delivered', async () => {
    const { client } = fakeClient({ message: 'boom' });
    await expect(
      insertSourceDocuments(client, 'ex-1', [{ docType: 'vendor_invoice', storagePath: 'x', structuredData: {} }]),
    ).rejects.toEqual({ message: 'boom' });
  });
});

describe('documentsStillArriving', () => {
  it('waits on a documents-only month with no documents yet', () => {
    expect(documentsStillArriving(true, 0)).toBe(true);
  });

  it('shows a documents-only month once its documents are in', () => {
    expect(documentsStillArriving(true, 7)).toBe(false);
  });

  it('never holds back an ordinary month', () => {
    expect(documentsStillArriving(false, 0)).toBe(false);
  });
});

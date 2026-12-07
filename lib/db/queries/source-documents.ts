import type { SupabaseClient } from '@supabase/supabase-js';
import type { SourceDocumentType } from '@/lib/schemas/source-document';

// Client-facing shape for a document card — url is a signed URL resolved by
// the caller (getSignedSourceDocumentUrls below), storage_path itself is
// never sent to the client.
export type SourceDocumentForLearner = {
  id: string;
  exerciseId: string;
  docType: SourceDocumentType;
  storagePath: string;
  documentName: string;
  createdAt: string;
};

// 24 hours (2026-09-01): links are signed when the chat page renders, so a
// 1-hour TTL meant a learner who left the tab open — or came back to an
// earlier batch — hit Supabase Storage's `"exp" claim timestamp check
// failed` on View. The card also re-signs on click (freshSourceDocumentUrl),
// so this TTL only has to cover the common case; training PDFs carry no
// sensitive data and live in a per-learner, RLS-scoped bucket.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24;

// Resolves a signed URL for each document's storage_path, using the
// authenticated (not service-role) client — the exercise-documents bucket's
// select policy is scoped via storage.foldername to auth.uid(), so this call
// naturally enforces the same learner-scoping as every other Storage read in
// this codebase, rather than adding a separate application-level check.
export async function getSignedSourceDocumentUrls(
  supabase: SupabaseClient,
  documents: SourceDocumentForLearner[],
): Promise<{ id: string; docType: SourceDocumentType; documentName: string; url: string }[]> {
  const resolved = await Promise.all(
    documents.map(async (doc) => {
      const { data, error } = await supabase.storage
        .from('exercise-documents')
        .createSignedUrl(doc.storagePath, SIGNED_URL_TTL_SECONDS);

      if (error || !data) {
        throw error ?? new Error(`Could not create a signed URL for document ${doc.id}.`);
      }

      return { id: doc.id, docType: doc.docType, documentName: doc.documentName, url: data.signedUrl };
    }),
  );

  return resolved;
}

// One multi-row insert, so a batch's documents appear together or not at all
// (2026-12-07). They used to go in one row at a time, about 0.25s each; a
// learner whose next month loaded live (Prajwal, July) was shown 4 of 7
// documents because the poll landed between the fourth and fifth insert.
export async function insertSourceDocuments(
  supabase: SupabaseClient,
  exerciseId: string,
  documents: { docType: SourceDocumentType; storagePath: string; structuredData: unknown }[],
): Promise<void> {
  if (documents.length === 0) {
    return;
  }

  const { error } = await supabase.from('exercise_source_documents').insert(
    documents.map((doc) => ({
      exercise_id: exerciseId,
      doc_type: doc.docType,
      storage_path: doc.storagePath,
      structured_data: doc.structuredData,
    })),
  );

  if (error) {
    throw error;
  }
}

// A documents-only batch with no document rows yet is still being saved: the
// exercise row goes in first (the documents' foreign key needs it) and the
// documents a moment later, so a reader in that gap must wait, not show a
// month with nothing to work from.
export function documentsStillArriving(documentsOnly: boolean, documentCount: number): boolean {
  return documentsOnly && documentCount === 0;
}

const DOC_TYPE_LABEL: Record<SourceDocumentType, string> = {
  vendor_invoice: 'Invoice',
  bank_statement: 'Bank Statement',
  sales_invoice: 'Sales Invoice',
  month_end_note: 'Month-end Notes',
  sales_register: 'Sales Register',
};

function deriveDocumentName(docType: SourceDocumentType, structuredData: unknown): string {
  if (docType === 'sales_register') {
    const period = (structuredData as { period?: string }).period;
    return period ? `${DOC_TYPE_LABEL.sales_register} — ${period}.csv` : `${DOC_TYPE_LABEL.sales_register}.csv`;
  }
  if (docType === 'vendor_invoice') {
    const vendorName = (structuredData as { vendorName?: string }).vendorName;
    return vendorName ? `${DOC_TYPE_LABEL.vendor_invoice} — ${vendorName}.pdf` : `${DOC_TYPE_LABEL.vendor_invoice}.pdf`;
  }
  if (docType === 'sales_invoice') {
    const { buyerName, isCashMemo, invoiceNumber } = structuredData as { buyerName?: string; isCashMemo?: boolean; invoiceNumber?: string };
    const label = isCashMemo ? 'Cash Memo' : DOC_TYPE_LABEL.sales_invoice;
    return `${label} — ${isCashMemo ? invoiceNumber ?? 'counter sale' : buyerName ?? invoiceNumber ?? ''}.pdf`;
  }
  if (docType === 'month_end_note') {
    const period = (structuredData as { period?: string }).period;
    return period ? `${DOC_TYPE_LABEL.month_end_note} — ${period}.pdf` : `${DOC_TYPE_LABEL.month_end_note}.pdf`;
  }
  const accountHolderName = (structuredData as { accountHolderName?: string }).accountHolderName;
  return accountHolderName
    ? `${DOC_TYPE_LABEL.bank_statement} — ${accountHolderName}.pdf`
    : `${DOC_TYPE_LABEL.bank_statement}.pdf`;
}

// Mints a FRESH signed URL for one document, identified by its own row id
// (never a client-supplied storage path — the path is read from the row, and
// the authenticated client's RLS on both the table and the bucket keeps a
// learner to their own documents). Backs the card's sign-on-click behaviour,
// so a link can never be stale no matter how long the chat sat open.
export async function freshSignedUrlForDocument(
  supabase: SupabaseClient,
  documentId: string,
): Promise<string | null> {
  const { data: row, error } = await supabase
    .from('exercise_source_documents')
    .select('storage_path')
    .eq('id', documentId)
    .maybeSingle();

  if (error || !row) {
    return null;
  }

  const { data, error: signError } = await supabase.storage
    .from('exercise-documents')
    .createSignedUrl(row.storage_path as string, SIGNED_URL_TTL_SECONDS);

  return signError || !data ? null : data.signedUrl;
}

// Fetches every source document attached to an exercise, for delivery
// alongside its scenario message (Unit 10's design: card sits below the
// scenario text in the same assistant message, not a separate message).
export async function getSourceDocumentsForExercise(
  supabase: SupabaseClient,
  exerciseId: string,
): Promise<SourceDocumentForLearner[]> {
  const { data, error } = await supabase
    .from('exercise_source_documents')
    .select('id, exercise_id, doc_type, storage_path, structured_data, created_at')
    .eq('exercise_id', exerciseId)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    exerciseId: row.exercise_id,
    docType: row.doc_type as SourceDocumentType,
    storagePath: row.storage_path,
    documentName: deriveDocumentName(row.doc_type as SourceDocumentType, row.structured_data),
    createdAt: row.created_at,
  }));
}

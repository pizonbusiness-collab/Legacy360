import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

// Personal history of a signed-in Google account. Every call runs in the browser as the
// signed-in user, so row-level security keeps each account to its own rows and files.

export type LinaRow = Pick<Tables<"lina_messages">, "id" | "sender" | "body">;
export type PortalRow = Pick<
  Tables<"portal_searches">,
  "id" | "title" | "query" | "answer" | "created_at"
>;
export type DocumentRow = Pick<
  Tables<"saved_documents">,
  "id" | "name" | "mime_type" | "size_bytes" | "hash" | "storage_path" | "created_at"
>;

const BUCKET = "documentos";
const DOCUMENT_COLUMNS = "id, name, mime_type, size_bytes, hash, storage_path, created_at";
export const LINA_HISTORY_LIMIT = 60;
export const LIST_LIMIT = 30;

export function documentPath(userId: string, hash: string): string {
  return `${userId}/${hash}`;
}

export function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function savedAt(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export async function listLinaMessages(): Promise<Array<LinaRow>> {
  const { data, error } = await supabase
    .from("lina_messages")
    .select("id, sender, body")
    .order("created_at", { ascending: false })
    .limit(LINA_HISTORY_LIMIT);
  if (error !== null) {
    throw new Error(error.message);
  }
  return data.toReversed();
}

export async function saveLinaExchange(question: string, answer: string): Promise<void> {
  const first = await supabase.from("lina_messages").insert({ sender: "user", body: question });
  if (first.error !== null) {
    throw new Error(first.error.message);
  }
  const second = await supabase.from("lina_messages").insert({ sender: "lina", body: answer });
  if (second.error !== null) {
    throw new Error(second.error.message);
  }
}

export async function clearLinaMessages(userId: string): Promise<void> {
  const { error } = await supabase.from("lina_messages").delete().eq("user_id", userId);
  if (error !== null) {
    throw new Error(error.message);
  }
}

export async function listPortalSearches(): Promise<Array<PortalRow>> {
  const { data, error } = await supabase
    .from("portal_searches")
    .select("id, title, query, answer, created_at")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error !== null) {
    throw new Error(error.message);
  }
  return data;
}

export async function savePortalSearch(
  title: string,
  query: string,
  answer: string,
): Promise<void> {
  const { error } = await supabase.from("portal_searches").insert({ title, query, answer });
  if (error !== null) {
    throw new Error(error.message);
  }
}

export async function deletePortalSearch(id: string): Promise<void> {
  const { error } = await supabase.from("portal_searches").delete().eq("id", id);
  if (error !== null) {
    throw new Error(error.message);
  }
}

export async function listDocuments(): Promise<Array<DocumentRow>> {
  const { data, error } = await supabase
    .from("saved_documents")
    .select(DOCUMENT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error !== null) {
    throw new Error(error.message);
  }
  return data;
}

// Keeps one copy per account and content hash, so reusing a stored file never duplicates it.
export async function saveDocument(userId: string, file: File, hash: string): Promise<void> {
  const existing = await supabase.from("saved_documents").select("id").eq("hash", hash).limit(1);
  if (existing.error !== null) {
    throw new Error(existing.error.message);
  }
  if (existing.data.length > 0) {
    return;
  }
  const path = documentPath(userId, hash);
  const upload = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: true });
  if (upload.error !== null) {
    throw new Error(upload.error.message);
  }
  const { error } = await supabase.from("saved_documents").insert({
    name: file.name.slice(0, 255),
    mime_type: file.type,
    size_bytes: file.size,
    hash,
    storage_path: path,
  });
  if (error !== null) {
    throw new Error(error.message);
  }
}

export async function openDocument(row: DocumentRow): Promise<File> {
  const { data, error } = await supabase.storage.from(BUCKET).download(row.storage_path);
  if (error !== null) {
    throw new Error(error.message);
  }
  return new File([data], row.name, { type: row.mime_type });
}

export async function deleteDocument(row: DocumentRow): Promise<void> {
  const removed = await supabase.storage.from(BUCKET).remove([row.storage_path]);
  if (removed.error !== null) {
    throw new Error(removed.error.message);
  }
  const { error } = await supabase.from("saved_documents").delete().eq("id", row.id);
  if (error !== null) {
    throw new Error(error.message);
  }
}

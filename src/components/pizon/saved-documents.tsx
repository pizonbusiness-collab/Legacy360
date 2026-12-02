import { useState } from "react";
import type { ReactElement } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteDocument,
  fileSize,
  listDocuments,
  openDocument,
  saveDocument,
  savedAt,
} from "@/lib/history";
import type { DocumentRow } from "@/lib/history";
import { usePizon } from "./store";

export interface SavedDocuments {
  signedIn: boolean;
  rows: Array<DocumentRow>;
  problem: string;
  working: boolean;
  keep: (file: File, hash: string) => void;
  use: (row: DocumentRow, onFile: (file: File) => void) => void;
  remove: (row: DocumentRow) => void;
}

export function useSavedDocuments(): SavedDocuments {
  const { googleAccount } = usePizon();
  const client = useQueryClient();
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState(false);
  const userId = googleAccount?.id ?? null;
  const key = ["saved-documents", userId];
  const list = useQuery({ queryKey: key, queryFn: listDocuments, enabled: userId !== null });

  async function attempt(action: () => Promise<void>, failure: string): Promise<void> {
    setWorking(true);
    setProblem("");
    try {
      await action();
      await client.invalidateQueries({ queryKey: key });
    } catch {
      setProblem(failure);
    } finally {
      setWorking(false);
    }
  }

  return {
    signedIn: userId !== null,
    rows: userId === null ? [] : (list.data ?? []),
    problem,
    working,
    keep: (file, hash) => {
      if (userId !== null) {
        void attempt(
          () => saveDocument(userId, file, hash),
          `Não consegui guardar "${file.name}" na sua conta. O envio desta vez não foi afetado.`,
        );
      }
    },
    use: (row, onFile) => {
      void attempt(async () => {
        onFile(await openDocument(row));
      }, `Não consegui abrir "${row.name}". Envie o arquivo de novo.`);
    },
    remove: (row) => {
      void attempt(() => deleteDocument(row), `Não consegui apagar "${row.name}".`);
    },
  };
}

export function SavedDocumentList({
  saved,
  disabled,
  onFile,
}: {
  saved: SavedDocuments;
  disabled: boolean;
  onFile: (file: File) => void;
}): ReactElement {
  if (!saved.signedIn) {
    return (
      <p className="text-xs leading-5 text-muted-foreground">
        Entre com sua conta Google para guardar os documentos enviados e usá-los de novo depois.
      </p>
    );
  }
  return (
    <div className="min-w-0">
      <p className="eyebrow">DOCUMENTOS GUARDADOS</p>
      {saved.rows.length === 0 ? (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Os arquivos que você enviar ficam guardados aqui, na sua conta Google.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {saved.rows.map((row) => (
            <li
              key={row.id}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-md border border-border p-2"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-xs">
                  <FileText size={14} className="shrink-0 text-primary" />
                  <span className="truncate">{row.name}</span>
                </span>
                <span className="block text-xs text-muted-foreground">
                  {fileSize(row.size_bytes)} · {savedAt(row.created_at)}
                </span>
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={disabled || saved.working}
                onClick={() => {
                  saved.use(row, onFile);
                }}
              >
                Usar
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Apagar ${row.name}`}
                disabled={saved.working}
                onClick={() => {
                  saved.remove(row);
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {saved.problem !== "" && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {saved.problem}
        </p>
      )}
    </div>
  );
}

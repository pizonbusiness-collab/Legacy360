import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { ClipboardPaste, Link2, Trash2, Upload, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isPhotoLink } from "@/lib/access";

const PHOTO_SIDE = 256;
const MAX_BYTES = 10 * 1024 * 1024;

async function squarePhoto(source: Blob, zoom: number): Promise<string> {
  const bitmap = await createImageBitmap(source);
  const side = Math.min(bitmap.width, bitmap.height) / zoom;
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIDE;
  canvas.height = PHOTO_SIDE;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("Editor de imagem indisponível");
  }
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    PHOTO_SIDE,
    PHOTO_SIDE,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}

export function ProfilePhoto({ src, className }: { src: string; className: string }): ReactElement {
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      className={`shrink-0 rounded-full border border-border object-cover ${className}`}
    />
  );
}

interface PhotoFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function PhotoField({ value, onChange }: PhotoFieldProps): ReactElement {
  const fileInput = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<Blob | null>(null);
  const [zoom, setZoom] = useState(1);
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");

  async function render(image: Blob, nextZoom: number): Promise<void> {
    try {
      onChange(await squarePhoto(image, nextZoom));
      setMessage("");
    } catch {
      setSource(null);
      onChange("");
      setMessage("Não foi possível ler esta imagem. Tente outro arquivo.");
    }
  }

  function applyImage(image: Blob): void {
    if (!image.type.startsWith("image/")) {
      setMessage("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
      return;
    }
    if (image.size > MAX_BYTES) {
      setMessage("A imagem precisa ter no máximo 10 MB.");
      return;
    }
    setSource(image);
    setZoom(1);
    setLink("");
    void render(image, 1);
  }

  function applyLink(text: string): void {
    if (!isPhotoLink(text)) {
      setMessage("Cole um link completo de imagem, começando com https://");
      return;
    }
    setSource(null);
    setMessage("");
    onChange(text.trim());
  }

  async function pasteFromClipboard(): Promise<void> {
    try {
      const items = await navigator.clipboard.read();
      const holder = items.find((item) => item.types.some((type) => type.startsWith("image/")));
      const imageType = holder?.types.find((type) => type.startsWith("image/"));
      if (holder !== undefined && imageType !== undefined) {
        applyImage(await holder.getType(imageType));
        return;
      }
      const text = await navigator.clipboard.readText();
      setLink(text.trim());
      applyLink(text);
    } catch {
      setMessage("Não consegui ler o que foi copiado. Toque no campo do link e cole ali.");
    }
  }

  function remove(): void {
    setSource(null);
    setLink("");
    setMessage("");
    onChange("");
  }

  return (
    <fieldset
      className="mt-4 min-w-0 rounded-md border border-border p-3"
      onPaste={(event) => {
        const pasted = [...event.clipboardData.files].find((file) =>
          file.type.startsWith("image/"),
        );
        if (pasted !== undefined) {
          event.preventDefault();
          applyImage(pasted);
        }
      }}
    >
      <legend className="px-1 text-[10px] text-muted-foreground">Foto do perfil (opcional)</legend>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        {value === "" ? (
          <span
            data-testid="photo-empty"
            className="grid size-16 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground"
          >
            <UserRound size={24} />
          </span>
        ) : (
          <img
            src={value}
            alt="Pré-visualização da foto do perfil"
            referrerPolicy="no-referrer"
            className="size-16 shrink-0 rounded-full border border-primary object-cover"
            onError={() => {
              remove();
              setMessage("Não foi possível carregar a imagem deste link.");
            }}
          />
        )}
        <div className="flex min-w-0 flex-wrap gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Arquivo da foto"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              if (chosen !== undefined) {
                applyImage(chosen);
              }
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-[11px]"
            onClick={() => {
              fileInput.current?.click();
            }}
          >
            <Upload />
            Enviar arquivo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-[11px]"
            onClick={() => {
              void pasteFromClipboard();
            }}
          >
            <ClipboardPaste />
            Colar
          </Button>
          {value !== "" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-[11px] text-destructive"
              onClick={remove}
            >
              <Trash2 />
              Remover
            </Button>
          )}
        </div>
      </div>
      {source !== null && value !== "" && (
        <label className="mt-3 block text-[10px] text-muted-foreground">
          Ajustar zoom da foto
          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            className="mt-2 block w-full accent-primary"
            onChange={(event) => {
              const next = Number(event.target.value);
              setZoom(next);
              void render(source, next);
            }}
          />
        </label>
      )}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          className="field"
          type="url"
          inputMode="url"
          aria-label="Link da foto"
          value={link}
          maxLength={500}
          placeholder="Link da imagem"
          onChange={(event) => {
            setLink(event.target.value);
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-auto text-[11px]"
          disabled={link.trim() === ""}
          onClick={() => {
            applyLink(link);
          }}
        >
          <Link2 />
          Usar link
        </Button>
      </div>
      {message !== "" && (
        <p role="alert" className="mt-2 text-[10px] leading-4 text-destructive">
          {message}
        </p>
      )}
    </fieldset>
  );
}

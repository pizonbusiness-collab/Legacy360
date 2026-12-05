import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Download, X } from "lucide-react";
import { BrandMark } from "@/components/pizon/brand";
import { Button } from "@/components/ui/button";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent;
  }
}

export function InstallAppButton(): ReactElement | null {
  const [installed, setInstalled] = useState(true);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [help, setHelp] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const onPrompt = (event: InstallPromptEvent): void => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const onInstalled = (): void => {
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return (): void => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return null;
  }

  const install = async (): Promise<void> => {
    if (promptEvent === null) {
      setHelp(!help);
      return;
    }
    setHelp(false);
    setInstalling(true);
    try {
      await promptEvent.prompt();
    } catch {
      setHelp(true);
    } finally {
      setPromptEvent(null);
      setInstalling(false);
    }
  };

  return (
    <div className="install-dock">
      {help ? (
        <div className="install-help panel" role="dialog" aria-label="Como baixar o app">
          <div className="flex items-start justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <BrandMark className="h-8" />
              Baixe o Legacy360 no celular
            </p>
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label="Fechar instruções"
              onClick={() => {
                setHelp(false);
              }}
            >
              <X />
            </Button>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            O celular exige sua confirmação para adicionar o app; não é possível instalar
            automaticamente. Quando disponível, “Baixe App” abre essa confirmação diretamente.
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            <strong className="text-foreground">iPhone (Safari):</strong> toque em Compartilhar e
            depois em “Adicionar à Tela de Início”.
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            <strong className="text-foreground">Android (Chrome):</strong> abra o menu ⋮ e toque em
            “Instalar app” ou “Adicionar à tela inicial”.
          </p>
          <p className="mt-2 text-xs leading-4 text-muted-foreground">
            Funciona no endereço publicado do site. O app é a mesma demonstração, sem validade
            cartorial, e precisa de internet.
          </p>
        </div>
      ) : null}
      <Button
        variant="ghost"
        size="sm"
        className="install-trigger h-7 gap-1.5 px-2.5 text-xs"
        aria-expanded={help}
        data-lina-tip="install"
        disabled={installing}
        onClick={() => {
          void install();
        }}
      >
        <Download />
        Baixe App
      </Button>
    </div>
  );
}

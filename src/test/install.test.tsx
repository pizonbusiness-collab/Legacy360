import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InstallAppButton } from "@/components/pizon/install";

afterEach(cleanup);

describe("Instalação pelo botão do app", () => {
  it("abre a confirmação do celular com um único clique quando disponível", async () => {
    render(<InstallAppButton />);
    const prompt = vi.fn(async (): Promise<void> => {});
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperty(event, "prompt", { value: prompt });
    act(() => {
      window.dispatchEvent(event);
    });
    fireEvent.click(screen.getByRole("button", { name: "Baixe App" }));
    await waitFor(() => {
      expect(prompt).toHaveBeenCalledTimes(1);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("mostra o caminho manual se o celular não oferece instalação direta", () => {
    render(<InstallAppButton />);
    fireEvent.click(screen.getByRole("button", { name: "Baixe App" }));
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("oculta o botão depois de o celular confirmar a instalação", () => {
    render(<InstallAppButton />);
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.queryByRole("button", { name: "Baixe App" })).toBeNull();
  });

  it("oferece o caminho manual se a confirmação falhar", async () => {
    render(<InstallAppButton />);
    const event = new Event("beforeinstallprompt");
    Object.defineProperty(event, "prompt", {
      value: (): Promise<void> => {
        return Promise.reject(new Error("Instalação indisponível"));
      },
    });
    act(() => {
      window.dispatchEvent(event);
    });
    fireEvent.click(screen.getByRole("button", { name: "Baixe App" }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeVisible();
    });
    expect(screen.getByRole("button", { name: "Baixe App" })).toBeEnabled();
  });
});

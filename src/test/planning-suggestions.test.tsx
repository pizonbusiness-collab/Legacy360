import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssetSuggestions } from "@/components/pizon/asset-suggestions";

afterEach(() => {
  cleanup();
});

describe("sugestões de ativos", () => {
  it.each([
    "Imóvel / Matrícula",
    "Cotas de Empresa / Participação",
    "Investimentos / Fundos Financeiros",
    "Bens Digitais / Criptoativos",
    "Veículo / Outro Bem",
    "Propriedade Intelectual / Marcas",
    "Obras de Arte / Joias",
  ])("seleciona %s em um clique sem enviar o cadastro", (name) => {
    const onSelect = vi.fn<(name: string) => void>();
    const onSubmit = vi.fn<() => void>();
    render(
      <form onSubmit={onSubmit}>
        <AssetSuggestions onSelect={onSelect} />
      </form>,
    );
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(name);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
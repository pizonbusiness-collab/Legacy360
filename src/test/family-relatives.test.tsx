import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FamilyRelatives } from "@/components/pizon/family-relatives";

afterEach(() => {
  cleanup();
});

it("seleciona um parente da família sem enviar nem salvar o formulário", () => {
  const onSelect = vi.fn<(name: string) => void>();
  const onSubmit = vi.fn<() => void>();
  render(
    <form onSubmit={onSubmit}>
      <FamilyRelatives holderId="antonio" caseId="kenji" editable onSelect={onSelect} />
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Lucas Almeida" }));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("Lucas Almeida");
  expect(onSubmit).not.toHaveBeenCalled();
});

it("a lista em modo de leitura não permite selecionar nem alterar beneficiários", () => {
  const onSelect = vi.fn<(name: string) => void>();
  render(
    <FamilyRelatives holderId="yukio" caseId="lucas" editable={false} onSelect={onSelect} />,
  );
  fireEvent.click(screen.getByText("Kenji Takahashi"));
  expect(onSelect).not.toHaveBeenCalled();
});
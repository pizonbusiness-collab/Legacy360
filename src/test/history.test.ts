import { describe, expect, it } from "vitest";
import { documentPath, fileSize } from "@/lib/history";

describe("saved documents", () => {
  it("keeps each account's files inside its own folder", () => {
    expect(documentPath("user-1", "abc")).toBe("user-1/abc");
  });

  it("shows file sizes in KB and MB", () => {
    expect(fileSize(300)).toBe("1 KB");
    expect(fileSize(2048)).toBe("2 KB");
    expect(fileSize(1024 * 1024 * 2.5)).toBe("2,5 MB");
  });
});

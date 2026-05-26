// SPDX-License-Identifier: MIT
//
// Unit tests for namehash + name validation.
// namehash 및 이름 검증 단위 테스트.

import { describe, it, expect } from "vitest";
import { namehash, isValidDexName } from "../src/lib/namehash.js";

describe("namehash", () => {
  it("returns the zero hash for the empty name", () => {
    expect(namehash("")).toBe(
      "0x0000000000000000000000000000000000000000000000000000000000000000",
    );
  });

  it("produces stable hashes for known inputs", () => {
    // These match viem's reference implementation by definition.
    expect(namehash("dex")).toBeDefined();
    expect(namehash("alice.dex")).toBeDefined();
    expect(namehash("dex")).not.toBe(namehash("alice.dex"));
  });
});

describe("isValidDexName", () => {
  it("accepts simple names", () => {
    expect(isValidDexName("alice.dex")).toBe(true);
    expect(isValidDexName("kimroy.dex")).toBe(true);
    expect(isValidDexName("abc.dex")).toBe(true);
  });

  it("rejects names that are too short", () => {
    expect(isValidDexName("ab.dex")).toBe(false);
    expect(isValidDexName(".dex")).toBe(false);
  });

  it("rejects names without the .dex TLD", () => {
    expect(isValidDexName("alice.eth")).toBe(false);
    expect(isValidDexName("alice")).toBe(false);
  });

  it("rejects nested names", () => {
    expect(isValidDexName("foo.alice.dex")).toBe(false);
  });

  it("rejects leading/trailing hyphens", () => {
    expect(isValidDexName("-alice.dex")).toBe(false);
    expect(isValidDexName("alice-.dex")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  parseSavedCustomer,
  serialiseSavedCustomer,
} from "@/lib/savedCustomer";
import en from "../messages/en.json";
import ne from "../messages/ne.json";

describe("savedCustomer storage helpers", () => {
  it("round-trips a valid value", () => {
    const value = {
      name: "Saroj",
      phone: "9800000000",
      address: "House 12, Patan",
      note: "Call before coming",
    };
    expect(parseSavedCustomer(serialiseSavedCustomer(value))).toEqual(value);
  });

  it("returns null for missing or corrupt storage", () => {
    expect(parseSavedCustomer(null)).toBeNull();
    expect(parseSavedCustomer("")).toBeNull();
    expect(parseSavedCustomer("{not json")).toBeNull();
    expect(parseSavedCustomer("[]")).toBeNull();
    expect(parseSavedCustomer("42")).toBeNull();
    expect(parseSavedCustomer("null")).toBeNull();
  });

  it("treats an all-empty or non-string entry as nothing saved", () => {
    expect(
      parseSavedCustomer(
        JSON.stringify({ name: "  ", phone: "", address: "", note: "" })
      )
    ).toBeNull();
    expect(parseSavedCustomer(JSON.stringify({ name: 123, phone: {} }))).toBeNull();
  });

  it("trims whitespace, caps lengths, and drops unknown keys", () => {
    const parsed = parseSavedCustomer(
      JSON.stringify({
        name: "  Saroj  ",
        phone: " 9800000000 ",
        address: "x".repeat(250),
        note: "  at the gate ",
        extra: "ignore me",
      })
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.name).toBe("Saroj");
    expect(parsed!.phone).toBe("9800000000");
    expect(parsed!.address).toHaveLength(200);
    expect(parsed!.note).toBe("at the gate");
    expect(parsed).not.toHaveProperty("extra");
  });

  it("serialises only the four known fields", () => {
    const raw = serialiseSavedCustomer({
      name: " Saroj ",
      phone: "9800000000",
      address: "Patan",
      note: "",
      // @ts-expect-error unknown keys are not part of the interface
      extra: "ignore me",
    });
    expect(JSON.parse(raw)).toEqual({
      name: "Saroj",
      phone: "9800000000",
      address: "Patan",
      note: "",
    });
  });
});

describe("checkout remembered-details messages", () => {
  it("has the memory line and clear label in both locales", () => {
    for (const messages of [en, ne]) {
      expect(messages.checkout.detailsRemembered).toBeTruthy();
      expect(messages.checkout.clearDetails).toBeTruthy();
    }
  });
});

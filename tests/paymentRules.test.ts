import { describe, expect, it } from "vitest";
import {
  cashDue,
  paymentReviewBlock,
  paymentSubmissionBlock,
  resolvePaymentReview,
  type PaymentState,
} from "@/lib/paymentRules";

function state(overrides: Partial<PaymentState> = {}): PaymentState {
  return {
    paymentMethod: "cod",
    paymentStatus: "not_required",
    status: "new",
    ...overrides,
  };
}

describe("paymentSubmissionBlock", () => {
  it("allows a fresh cash-on-delivery order to pay online", () => {
    expect(paymentSubmissionBlock(state()).ok).toBe(true);
  });

  it("allows a QR order that is still pending", () => {
    expect(
      paymentSubmissionBlock(
        state({ paymentMethod: "qr", paymentStatus: "pending" })
      ).ok
    ).toBe(true);
  });

  it("rejects a second submission, a verified payment and a delivered order", () => {
    expect(
      paymentSubmissionBlock(state({ paymentStatus: "submitted" })).ok
    ).toBe(false);
    expect(
      paymentSubmissionBlock(state({ paymentStatus: "verified" })).ok
    ).toBe(false);
    expect(
      paymentSubmissionBlock(state({ status: "delivered" })).ok
    ).toBe(false);
  });

  it("rejects a cancelled order and a rejected payment", () => {
    expect(
      paymentSubmissionBlock(state({ status: "cancelled" })).ok
    ).toBe(false);
    expect(
      paymentSubmissionBlock(state({ paymentStatus: "rejected" })).ok
    ).toBe(false);
  });

  it("does not accept an unknown payment state", () => {
    expect(
      paymentSubmissionBlock(state({ paymentStatus: "refunded" })).ok
    ).toBe(false);
  });
});

describe("resolvePaymentReview", () => {
  it("keeps a cash order alive when the online payment is rejected", () => {
    const result = resolvePaymentReview(
      state({ paymentStatus: "submitted", status: "confirmed" }),
      "reject"
    );
    // The order must still be delivered: the customer simply pays the rider.
    expect(result.status).toBe("confirmed");
    expect(result.paymentStatus).toBe("not_required");
    expect(cashDue({ ...state(), paymentStatus: result.paymentStatus })).toBe(true);
  });

  it("verifies a cash order without touching its delivery status", () => {
    const result = resolvePaymentReview(
      state({ paymentStatus: "submitted", status: "out_for_delivery" }),
      "verify"
    );
    expect(result.status).toBe("out_for_delivery");
    expect(result.paymentStatus).toBe("verified");
    expect(cashDue({ ...state(), paymentStatus: result.paymentStatus })).toBe(
      false
    );
  });

  it("keeps the previous QR behaviour: verify confirms, reject cancels", () => {
    const base = state({ paymentMethod: "qr", paymentStatus: "submitted" });
    expect(resolvePaymentReview(base, "verify")).toMatchObject({
      status: "confirmed",
      paymentStatus: "verified",
    });
    expect(resolvePaymentReview(base, "reject")).toMatchObject({
      status: "cancelled",
      paymentStatus: "rejected",
    });
  });
});

describe("paymentReviewBlock", () => {
  it("only allows review of a submitted payment", () => {
    expect(
      paymentReviewBlock(state({ paymentStatus: "submitted" })).ok
    ).toBe(true);
    expect(paymentReviewBlock(state()).ok).toBe(false);
    expect(
      paymentReviewBlock(state({ paymentMethod: "qr", paymentStatus: "pending" }))
        .ok
    ).toBe(false);
  });
});

describe("cashDue", () => {
  it("is false once the customer paid online", () => {
    expect(cashDue(state({ paymentStatus: "verified" }))).toBe(false);
    expect(cashDue(state({ paymentStatus: "submitted" }))).toBe(true);
  });

  it("is false for QR orders and cancelled orders", () => {
    expect(
      cashDue(state({ paymentMethod: "qr", paymentStatus: "pending" }))
    ).toBe(false);
    expect(cashDue(state({ status: "cancelled" }))).toBe(false);
  });
});

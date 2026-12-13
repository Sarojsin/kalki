/**
 * Payment rules for orders, kept pure so both the routes and the tests agree.
 *
 * A cash-on-delivery order can still be paid online before it is delivered.
 * That makes `paymentMethod` the wrong question to ask for most decisions: what
 * matters is the current `paymentStatus`. Everything below evaluates that state
 * machine in one place.
 */

export type PaymentMethod = "cod" | "qr";

export interface PaymentState {
  paymentMethod: PaymentMethod | string;
  paymentStatus: string;
  status: string;
}

export type ReviewAction = "verify" | "reject";

export interface ReviewResolution {
  paymentStatus: string;
  status: string;
  historyNote: string;
}

/**
 * Cash orders keep their delivery state on reject: refusing the online payment
 * only means the customer pays the rider. Cancelling here would silently throw
 * away a valid order.
 */
export function resolvePaymentReview(
  order: PaymentState,
  action: ReviewAction
): ReviewResolution {
  const isCod = order.paymentMethod !== "qr";

  if (isCod) {
    return action === "verify"
      ? {
          paymentStatus: "verified",
          status: order.status,
          historyNote: "online payment verified",
        }
      : {
          paymentStatus: "not_required",
          status: order.status,
          historyNote: "online payment rejected - cash on delivery",
        };
  }

  return action === "verify"
    ? {
        paymentStatus: "verified",
        status: "confirmed",
        historyNote: "payment verified",
      }
    : {
        paymentStatus: "rejected",
        status: "cancelled",
        historyNote: "payment rejected",
      };
}

export type PaymentBlock =
  | { ok: true }
  | { ok: false; reason: string; absence: string };

/** Whether the customer may submit (or resubmit) an online payment. */
export function paymentSubmissionBlock(order: PaymentState): PaymentBlock {
  if (order.status === "delivered") {
    return {
      ok: false,
      reason: "This order has already been delivered. Please contact the store.",
      absence: "ALREADY_DELIVERED",
    };
  }
  if (order.paymentStatus === "verified") {
    return {
      ok: false,
      reason: "This payment has already been verified.",
      absence: "ALREADY_VERIFIED",
    };
  }
  if (order.paymentStatus === "submitted") {
    return {
      ok: false,
      reason: "Payment proof was already submitted.",
      absence: "ALREADY_SUBMITTED",
    };
  }
  if (order.status === "cancelled" || order.paymentStatus === "rejected") {
    return {
      ok: false,
      reason: "This order was cancelled. Please contact the store.",
      absence: "ORDER_CANCELLED",
    };
  }
  if (order.paymentStatus !== "pending" && order.paymentStatus !== "not_required") {
    return {
      ok: false,
      reason: "This order does not require online payment.",
      absence: "NOT_PAYABLE",
    };
  }
  return { ok: true };
}

/** Whether an admin may verify or reject the submitted payment. */
export function paymentReviewBlock(order: PaymentState): PaymentBlock {
  if (order.paymentStatus !== "submitted") {
    return {
      ok: false,
      reason: "There is no submitted payment to review.",
      absence: "NOT_SUBMITTED",
    };
  }
  return { ok: true };
}

/** Cash still due: the rider must collect it. */
export function cashDue(order: PaymentState): boolean {
  return (
    order.paymentMethod !== "qr" &&
    order.status !== "cancelled" &&
    order.paymentStatus !== "verified"
  );
}

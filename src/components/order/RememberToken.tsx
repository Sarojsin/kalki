"use client";

import { useEffect } from "react";

/** Persists the access token so the customer can reopen the order on this device. */
export default function RememberToken({
  orderId,
  token,
}: {
  orderId: string;
  token: string;
}) {
  useEffect(() => {
    try {
      window.localStorage.setItem(`kalki_order_token:${orderId}`, token);
    } catch {
      // Storage disabled — the URL still works.
    }
  }, [orderId, token]);

  return null;
}

import { daysUntil, hoursUntil } from "./dates";
import type { Policy } from "./types";

export const PLATFORM_FEE_RATE = 0.08;
export const DEPOSIT_RATE = 0.3;
export const STALL_SITE_FEE = 199;
export const HOST_SITE_FEE = 299;

export type Quote = {
  stallPrice: number;
  platformFee: number;
  deposit: number;
  balance: number;
  hostReceives: number;
  total: number;
};

export function quote(stallPrice: number): Quote {
  const platformFee = Math.round(stallPrice * PLATFORM_FEE_RATE);
  const deposit = Math.round(stallPrice * DEPOSIT_RATE);
  const balance = stallPrice - deposit;
  return {
    stallPrice,
    platformFee,
    deposit,
    balance,
    hostReceives: stallPrice,
    total: stallPrice + platformFee,
  };
}

export function chargeForDeposit(stallPrice: number, start: Date, now: Date, policy: Policy) {
  const priced = quote(stallPrice);
  const balanceDueNow = hoursUntil(start, now) <= policy.balanceDueHours;
  const payNow = balanceDueNow ? priced.total : priced.deposit + priced.platformFee;
  return { ...priced, balanceDueNow, payNow };
}

export type Settlement = {
  stallRefund: number;
  feeRefund: number;
  totalRefund: number;
  kept: number;
  label: string;
};

export function settlement(
  stallPrice: number,
  balancePaid: boolean,
  start: Date,
  now: Date,
  policy: Policy,
): Settlement {
  const priced = quote(stallPrice);
  const stallPaid = priced.deposit + (balancePaid ? priced.balance : 0);
  const feePaid = priced.platformFee;
  const days = daysUntil(start, now);

  if (days >= policy.fullRefundDays) {
    return {
      stallRefund: stallPaid,
      feeRefund: feePaid,
      totalRefund: stallPaid + feePaid,
      kept: 0,
      label: "Full refund. The market is still outside the cancellation window.",
    };
  }

  if (days >= policy.halfRefundDays) {
    const stallRefund = Math.round(stallPaid / 2);
    return {
      stallRefund,
      feeRefund: 0,
      totalRefund: stallRefund,
      kept: stallPaid + feePaid - stallRefund,
      label: "Half of the stall fee you already paid comes back. The Gate fee stays.",
    };
  }

  return {
    stallRefund: 0,
    feeRefund: 0,
    totalRefund: 0,
    kept: stallPaid + feePaid,
    label: "Inside the final window. The host keeps the stall fee already paid.",
  };
}

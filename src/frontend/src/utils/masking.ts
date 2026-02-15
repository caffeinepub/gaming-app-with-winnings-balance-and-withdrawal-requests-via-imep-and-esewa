import { Time } from '../backend';

export function maskDestination(destination: string): string {
  if (destination.length <= 4) {
    return destination;
  }
  const lastFour = destination.slice(-4);
  return '•••' + lastFour;
}

export function formatTimestamp(timestamp: Time): string {
  const date = new Date(Number(timestamp) / 1_000_000);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatAmount(amount: bigint): string {
  return amount.toString();
}

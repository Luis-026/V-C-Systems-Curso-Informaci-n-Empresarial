export function formatTicketCode(sequenceNumber: number): string {
  return `VYC-${String(sequenceNumber).padStart(6, '0')}`;
}

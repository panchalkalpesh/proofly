import type { Status } from './lib/types'

const LABEL: Record<Status, string> = {
  pending: 'Awaiting approval',
  approved: 'Approved',
  changes_requested: 'Changes requested',
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${status}`}>{LABEL[status]}</span>
}

export const fmt = (iso: string) => new Date(iso).toLocaleString()

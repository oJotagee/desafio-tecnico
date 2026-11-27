// Formato das respostas da API (ver api/src/modules/*/*.dto.ts). Datas chegam como string ISO.

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface Campaign {
  id: string
  slug: string
  title: string
  description: string
  goalCents: number
  raisedCents: number
  donationsCount: number
  ownerName: string
  createdAt: string
}

export interface CampaignDetail extends Campaign {
  recentDonations: {
    id: string
    donorName: string
    amountCents: number
    message: string | null
    createdAt: string
  }[]
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export const donationStatuses = [
  'pending',
  'approved',
  'declined',
  'failed',
  'cancelled',
  'refunded',
  'expired',
] as const

export type DonationStatus = (typeof donationStatuses)[number]

export type SandboxAction = 'approve' | 'decline' | 'cancel' | 'expire' | 'refund'

export interface Donation {
  id: string
  campaign: { id: string; slug: string; title: string }
  donorName: string
  message: string | null
  amountCents: number
  method: 'pix'
  status: DonationStatus
  pixCode: string | null
  createdAt: string
  updatedAt: string
}

export interface DonationHistoryItem extends Omit<Donation, 'pixCode'> {
  donorEmail: string
  gatewayId: string
}

// Retorno das server actions: o client mostra `error` em um toast.
export type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string }

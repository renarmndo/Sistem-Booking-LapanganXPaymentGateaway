export type DisplaySlotStatus = 'available' | 'past' | 'locked' | 'booked' | 'blocked'

export interface DisplayFieldSummary {
  id: number
  name: string
  surface_type: string
}

export interface DisplaySlotItem {
  start_time: string
  end_time: string
  price: number
  status: DisplaySlotStatus
  label?: string
}

export interface DisplayFieldDay {
  field_id: number
  field_name: string
  surface_type: string
  available_count: number
  booked_count: number
  locked_count: number
  blocked_count: number
  total_count: number
  slots: DisplaySlotItem[]
}

export interface DisplayDay {
  date: string
  day_offset: number
  hours: string[]
  fields: DisplayFieldDay[]
}

export interface DisplayBoardResponse {
  server_time: string
  timezone: string
  fields: DisplayFieldSummary[]
  days: DisplayDay[]
}

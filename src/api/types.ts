export interface Ground {
  temple: string
  id: string
  name: string
}

export interface ParkingWindow {
  id: string
  groundId: string
  date: string
  start: number
  capacity: number
  remaining: number
}

export interface BookingRequest {
  windowId: string
  name: string
  phone: string
  vehicles: string[]
}

export interface Booking extends BookingRequest {
  id: string
  temple: string
  groundName: string
  date: string
  start: number
  status: 'confirmed' | 'cancelled'
}

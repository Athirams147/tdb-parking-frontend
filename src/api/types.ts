export type VehicleKind = 'Bike' | 'Car' | 'Bus'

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
  free?: string[]
  capacity: number
  remaining: number
}

export interface BookingRequest {
  kind?: VehicleKind
  spaces?: string[]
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

import { SquareParking } from 'lucide-react'

export default function App() {
  return (
    <>
      <header className="border-b-4 border-gold bg-forest text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-5 text-lg font-semibold">
          <SquareParking aria-hidden="true" className="size-8 shrink-0" />
          Travancore Devaswom Board
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="text-3xl font-bold text-forest">Pilgrim Parking</h1>
      </main>
    </>
  )
}

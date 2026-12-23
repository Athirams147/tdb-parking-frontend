import type { VehicleKind } from '../../api/types'

export function VehicleArt({ kind, overhead = false }: { kind: VehicleKind; overhead?: boolean }) {
  if (overhead) return (
    <svg viewBox="0 0 48 96" aria-hidden="true" fill="#23373e">
      {kind === 'Bike' ? <>
        <rect x="19" y="2" width="10" height="92" rx="5" />
        <path d="M3 29L24 23 45 29M12 54H36" stroke="#17292f" strokeWidth="5" />
        <rect x="14" y="13" width="20" height="66" rx="10" fill="#195e61" />
        <rect x="17" y="41" width="14" height="34" rx="7" />
        <path d="M16 21Q24 9 32 21Z" fill="#ffefab" />
      </> : kind === 'Car' ? <>
        <rect x="4" y="4" width="40" height="88" rx="13" fill="currentColor" stroke="#475961" />
        <path d="M1 34H47" stroke="#394750" strokeWidth="4" />
        <path d="M7 25Q24 18 41 25L37 38H11ZM8 69H40L37 80H11ZM7 31L10 40V65L7 70ZM41 31L38 40V65L41 70Z" />
        <path d="M10 11L17 9M31 9L38 11" stroke="#fff0ab" strokeWidth="4" />
        <path d="M10 85H17M31 85H38" stroke="#ae3935" strokeWidth="4" />
        <rect x="12" y="41" width="24" height="24" rx="5" fill="white" opacity=".24" />
      </> : <>
        <rect x="3" y="1" width="42" height="94" rx="7" fill="#c48232" />
        <rect x="6" y="6" width="36" height="12" rx="3" />
        <rect x="7" y="21" width="34" height="68" rx="3" fill="#fff7e1" />
        <path d="M14 34H34M14 42H34M14 68H34M14 76H34" stroke="#9aa9a9" strokeWidth="5" />
      </>}
    </svg>
  )
  const wheels = kind === 'Bike' ? [29, 111] : [32, 111]
  return (
    <svg viewBox="0 0 144 72" aria-hidden="true" fill="#203a40">
      <ellipse cx="72" cy="64" rx="65" ry="4" opacity=".13" />
      {kind === 'Bus' && <>
        <rect x="6" y="6" width="132" height="50" rx="7" fill="#d89636" />
        <path d="M6 41H138" stroke="#fff1d6" strokeWidth="8" />
        {[11, 29, 47, 65, 83, 101, 119].map(x => <rect key={x} x={x} y="12" width="15" height="20" rx="2" />)}
        <path d="M92 12V54" stroke="#203a40" strokeWidth="4" />
      </>}
      {kind === 'Car' && <>
        <path d="M5 52L9 33 29 30 47 16Q67 10 88 16L110 31 133 36Q142 39 138 56H6Z" fill="#458788" />
        <path d="M36 31L50 19Q58 17 67 18V31ZM71 18H86L103 31H71Z" />
        <path d="M10 39H129M50 52H94" stroke="#c3dfd9" strokeWidth="2" />
        <path d="M124 39H137" stroke="#fff3b3" strokeWidth="5" />
        <path d="M8 38H17" stroke="#ac4037" strokeWidth="5" />
      </>}
      {wheels.map(x => <g key={x}>
        <circle cx={x} cy="53" r={kind === 'Bike' ? 16 : 12} fill={kind === 'Bike' ? '#dce6e2' : '#abc0c0'} stroke="#15292c" strokeWidth="6" />
        <circle cx={x} cy="53" r="4" />
      </g>)}
      {kind === 'Bike' && <>
        <path d="M29 53L51 31 67 53H29M111 53L89 13H81M50 31L91 26 68 53" fill="none" stroke="#263c42" strokeWidth="5" />
        <path d="M12 21L57 28Q74 11 94 27L73 43H52Z" fill="#b95139" />
        <path d="M16 22L54 29" stroke="#17292c" strokeWidth="7" />
        <circle cx="65" cy="47" r="10" />
        <path d="M96 16L105 28H94Z" fill="#e0aa48" />
      </>}
    </svg>
  )
}

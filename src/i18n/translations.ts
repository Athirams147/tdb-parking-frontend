import { createContext, useContext } from 'react'
import { dateFormats } from '../utils/dateTime'

const ml = {
  'Plan your parking before your pilgrimage.': 'തീർഥയാത്രയ്ക്ക് മുമ്പേ പാർക്കിങ് ബുക്ക് ചെയ്യാം.',
  'Travancore Devaswom Board': 'തിരുവിതാംകൂർ ദേവസ്വം ബോർഡ്',
  'Pilgrim Parking': 'തീർഥാടക വാഹന പാർക്കിങ്',
  'Parking services': 'പാർക്കിങ് സേവനങ്ങൾ',
  'Find parking': 'പാർക്കിങ് കണ്ടെത്തുക',
  'My Bookings': 'എന്റെ ബുക്കിങ്ങുകൾ',
  'Parking ground': 'പാർക്കിങ് സ്ഥലം',
  'Parking date': 'പാർക്കിങ് തീയതി',
  'Nilakkal': 'നിലയ്ക്കൽ',
  'Pamba': 'പമ്പ',
  'Erumely': 'എരുമേലി',
  'Copy link': 'ലിങ്ക് പകർത്തുക',
  'Link copied.': 'ലിങ്ക് പകർത്തി.',
  'Copy the link from your address bar.': 'വിലാസ ബാറിൽ നിന്ന് ലിങ്ക് പകർത്തുക.',
  'Loading parking grounds…': 'പാർക്കിങ് സ്ഥലങ്ങൾ ലഭ്യമാക്കുന്നു…',
  'Loading time slots…': 'സമയങ്ങൾ ലഭ്യമാക്കുന്നു…',
  'Unable to load parking information.': 'പാർക്കിങ് വിവരങ്ങൾ ലഭ്യമാക്കാനായില്ല.',
  'Retry': 'വീണ്ടും ശ്രമിക്കുക',
  'No parking grounds available.': 'പാർക്കിങ് സ്ഥലങ്ങൾ ലഭ്യമല്ല.',
  'No time slots for this date. Choose another date.': 'ഈ തീയതിയിൽ സമയങ്ങൾ ലഭ്യമല്ല. മറ്റൊരു തീയതി തിരഞ്ഞെടുക്കുക.',
  'No spaces available. Choose another date or ground.': 'ഒഴിവില്ല. മറ്റൊരു തീയതിയോ സ്ഥലമോ തിരഞ്ഞെടുക്കുക.',
  'This window has started. Choose another start time.': 'ഈ സമയം ആരംഭിച്ചു. മറ്റൊരു സമയം തിരഞ്ഞെടുക്കുക.',
  'Choose a start time (IST)': 'ആരംഭ സമയം തിരഞ്ഞെടുക്കുക (ഇന്ത്യൻ സമയം)',
  'Started': 'ആരംഭിച്ചു',
  'Full': 'ഒഴിവില്ല',
  'remaining': 'ഒഴിവുണ്ട്',
  'IST': 'ഇന്ത്യൻ സമയം',
  'Pilgrim details': 'തീർഥാടകന്റെ വിവരങ്ങൾ',
  'Full name': 'മുഴുവൻ പേര്',
  'Mobile number': 'മൊബൈൽ നമ്പർ',
  'Number of spaces': 'ആവശ്യമായ പാർക്കിങ് ഇടങ്ങളുടെ എണ്ണം',
  'Vehicle registration': 'വാഹന രജിസ്ട്രേഷൻ നമ്പർ',
  'Booking summary': 'ബുക്കിങ് വിവരങ്ങൾ',
  'Spaces requested': 'ആവശ്യമായ ഇടങ്ങൾ',
  'Check the highlighted fields.': 'സൂചിപ്പിച്ച വിവരങ്ങൾ പരിശോധിക്കുക.',
  'Details changed. Submitting will start a new booking. Restore the previous details to retry.': 'വിവരങ്ങൾ മാറി. സമർപ്പിച്ചാൽ പുതിയ ബുക്കിങ് ആരംഭിക്കും. വീണ്ടും ശ്രമിക്കാൻ പഴയ വിവരങ്ങൾ നൽകുക.',
  'Reserving your parking spaces. Please wait.': 'പാർക്കിങ് ബുക്ക് ചെയ്യുന്നു. ദയവായി കാത്തിരിക്കുക.',
  'Booking…': 'ബുക്ക് ചെയ്യുന്നു…',
  'Retry booking': 'വീണ്ടും ബുക്ക് ചെയ്യുക',
  'Book parking': 'പാർക്കിങ് ബുക്ക് ചെയ്യുക',
  'Booking confirmed': 'ബുക്കിങ് സ്ഥിരീകരിച്ചു',
  'Reference': 'ബുക്കിങ് നമ്പർ',
  'spaces remaining.': 'ഇടങ്ങൾ ബാക്കിയുണ്ട്.',
  'Enter a name containing letters.': 'അക്ഷരങ്ങൾ അടങ്ങിയ പേര് നൽകുക.',
  'Enter 10 digits starting with 6–9, optionally prefixed by +91.': '6 മുതൽ 9 വരെയുള്ള അക്കത്തിൽ തുടങ്ങുന്ന 10 അക്ക നമ്പർ നൽകുക. തുടക്കത്തിൽ +91 ചേർക്കാം.',
  'Add at least one vehicle.': 'ഒരു വാഹനമെങ്കിലും ചേർക്കുക.',
  'Use a registration such as KL 01 AB 1234 or 24 BH 1234 AA.': 'KL 01 AB 1234 അല്ലെങ്കിൽ 24 BH 1234 AA പോലെ നമ്പർ നൽകുക.',
  'Each vehicle must have a different registration.': 'ഓരോ വാഹനത്തിനും വ്യത്യസ്ത രജിസ്ട്രേഷൻ നമ്പർ നൽകുക.',
  'Network error. Please try again.': 'നെറ്റ്‌വർക്ക് പിശക്. വീണ്ടും ശ്രമിക്കുക.',
  'Unknown parking window.': 'ഈ പാർക്കിങ് സമയം ലഭ്യമല്ല.',
  'This window has already started.': 'ഈ പാർക്കിങ് സമയം ആരംഭിച്ചു.',
  'Missing booking key.': 'ബുക്കിങ് കീ ലഭ്യമല്ല.',
  'Booking key already used for different details.': 'ഈ ബുക്കിങ് കീ മറ്റ് വിവരങ്ങൾക്ക് ഉപയോഗിച്ചിട്ടുണ്ട്.',
  'This window is full.': 'ഈ സമയത്ത് ഒഴിവില്ല.',
  'Not enough spaces remaining.': 'ആവശ്യത്തിന് ഇടങ്ങൾ ബാക്കിയില്ല.',
  'Unknown parking ground.': 'പാർക്കിങ് സ്ഥലം കണ്ടെത്താനായില്ല.',
  'Confirmation was lost. Retry with the same details to recover your booking.': 'സ്ഥിരീകരണം ലഭിച്ചില്ല. ബുക്കിങ് വീണ്ടെടുക്കാൻ അതേ വിവരങ്ങളോടെ വീണ്ടും ശ്രമിക്കുക.',
  'No active booking found.': 'സജീവമായ ബുക്കിങ് കണ്ടെത്താനായില്ല.',
  'Booking failed. Please try again.': 'ബുക്കിങ് പരാജയപ്പെട്ടു. വീണ്ടും ശ്രമിക്കുക.',
  'Please try again.': 'വീണ്ടും ശ്രമിക്കുക.',
  'Cancelled · update pending': 'റദ്ദാക്കി · സ്ഥിരീകരണം കാത്തിരിക്കുന്നു',
  'Cancelled': 'റദ്ദാക്കി',
  'Confirmed': 'സ്ഥിരീകരിച്ചു',
  'Vehicles': 'വാഹനങ്ങൾ',
  'Cancellation failed for': 'റദ്ദാക്കാനായില്ല',
  'This parking window has started and can no longer be cancelled.': 'പാർക്കിങ് സമയം ആരംഭിച്ചതിനാൽ ഇനി റദ്ദാക്കാനാവില്ല.',
  'Keep booking': 'ബുക്കിങ് നിലനിർത്തുക',
  'Cancel booking': 'ബുക്കിങ് റദ്ദാക്കുക',
  'Confirm cancellation': 'റദ്ദാക്കൽ സ്ഥിരീകരിക്കുക',
  'Enter a 10-digit Indian mobile number starting with 6–9, optionally prefixed by +91.': '6 മുതൽ 9 വരെയുള്ള അക്കത്തിൽ തുടങ്ങുന്ന 10 അക്ക ഇന്ത്യൻ മൊബൈൽ നമ്പർ നൽകുക. തുടക്കത്തിൽ +91 ചേർക്കാം.',
  'Could not load bookings. Search again to retry.': 'ബുക്കിങ്ങുകൾ ലഭ്യമാക്കാനായില്ല. വീണ്ടും തിരയുക.',
  'Search bookings': 'ബുക്കിങ്ങുകൾ തിരയുക',
  'Looking up bookings…': 'ബുക്കിങ്ങുകൾ തിരയുന്നു…',
  'No bookings found for this number.': 'ഈ നമ്പറിൽ ബുക്കിങ്ങുകളില്ല.',
}

export type Language = 'en' | 'ml'
export const LanguageContext = createContext<Language>('en')

export function useLanguage() {
  const language = useContext(LanguageContext)
  const malayalam = language === 'ml'
  function t(text: keyof typeof ml) {
    return malayalam ? ml[text] : text
  }

  // API errors, validation messages and ground names arrive as strings.
  function translate(text: string) {
    if (!malayalam) return text
    return Object.hasOwn(ml, text) ? ml[text as keyof typeof ml] : ml['Please try again.']
  }

  return { t, translate, malayalam, ...dateFormats[language] }
}

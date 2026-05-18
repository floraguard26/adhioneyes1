'use client'

import { createContext, useContext } from 'react'

export const MobileMenuContext = createContext<(() => void) | null>(null)

export function useMobileMenu() {
  return useContext(MobileMenuContext)
}

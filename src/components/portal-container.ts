import { createContext } from 'react'

/** Where menus and popovers render. Defaults to <body>; the PR page needs its own styled container. */
export const PortalContainerContext = createContext<HTMLElement | undefined>(undefined)

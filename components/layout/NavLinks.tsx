'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

interface NavLinksProps {
  isLoggedIn: boolean
  isOfficer: boolean
}

function navHrefActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  if (href === '/dashboard') return pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function NavLinks({ isLoggedIn, isOfficer }: NavLinksProps) {
  const [loadingNav, setLoadingNav] = useState<string | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    setLoadingNav(null)
  }, [pathname])

  function handleNavClick(href: string) {
    if (href !== pathname && !navHrefActive(pathname, href)) {
      setLoadingNav(href)
    }
  }

  function linkClass(href: string, extra = '') {
    const active = navHrefActive(pathname, href)
    const loading = loadingNav === href
    return `text-sm transition-colors hover:text-[#c9961a] nav-site-link${extra}${active ? ' nav-link-active' : ''}${loading ? ' nav-loading' : ''}`
  }

  const linkStyle = { fontFamily: "'Cinzel', serif", color: '#f0e6c8' } as const

  const wrap = (href: string, label: string, style = linkStyle) => (
    <span key={href} className={`nav-link-wrap${navHrefActive(pathname, href) ? ' nav-link-wrap-active' : ''}`}>
      <Link href={href} className={linkClass(href)} style={style} onClick={() => handleNavClick(href)}>
        {label}
      </Link>
    </span>
  )

  const addonActive = navHrefActive(pathname, '/addon')
  const addonLink = (
    <span className={`nav-link-wrap nav-addon-wrap${addonActive ? ' nav-link-wrap-active' : ''}`}>
      <Link
        href="/addon"
        className={`nav-addon-link${loadingNav === '/addon' ? ' nav-loading' : ''}${addonActive ? ' nav-link-active' : ''}`}
        onClick={() => handleNavClick('/addon')}
      >
        Add-on
      </Link>
    </span>
  )

  return (
    <>
      {isLoggedIn ? (
        <>
          {wrap('/dashboard', 'Guild Hall')}
          {wrap('/my-roster', 'My Roster')}
          {wrap('/guildies', 'Guildies')}
          {wrap('/dungeons', 'Dungeons')}
          {wrap('/events', 'Events')}
          {addonLink}
          {isOfficer && wrap('/officers', 'Officers')}
        </>
      ) : (
        <>
          {wrap('/', 'Home')}
          {wrap('/roster', 'Roster')}
          <span className={`nav-link-wrap${navHrefActive(pathname, '/recruit') ? ' nav-link-wrap-active' : ''}`}>
            <Link
              href="/recruit"
              className={`nav-recruit-link${loadingNav === '/recruit' ? ' nav-loading' : ''}${navHrefActive(pathname, '/recruit') ? ' nav-link-active' : ''}`}
              onClick={() => handleNavClick('/recruit')}
            >
              ✦ Join
            </Link>
          </span>
          {wrap('/dungeons', 'Dungeons')}
          {wrap('/events', 'Events')}
          {addonLink}
          <span className={`nav-link-wrap${navHrefActive(pathname, '/login') ? ' nav-link-wrap-active' : ''}`}>
            <Link
              href="/login"
              className={`${linkClass('/login', ' font-medium hover:text-white')}`}
              style={{ fontFamily: "'Cinzel', serif", color: '#c9961a' }}
              onClick={() => handleNavClick('/login')}
            >
              Login
            </Link>
          </span>
        </>
      )}
    </>
  )
}
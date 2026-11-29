'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { pageArticles } from '@/lib/articles';
import { AIherngName } from '@/components/aiherng-name';
import { Building2, Calculator, ListChecks, MessageCircleQuestion, Menu, X } from 'lucide-react';

export function JournalNav() {
  const path = usePathname();
  const current = pageArticles.find((a) => path === `/articles/${a.slug}`)?.series;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerTop, setDrawerTop] = useState(0);
  // The tab bar is portalled into <body>, which only exists once the page is in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // The page behind the open menu stays put, so the sticky header cannot drift away from it.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Widening past the mobile breakpoint hides the toggle, so close the menu with it.
    const desktop = window.matchMedia('(min-width: 1181px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', closeOnDesktop);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('resize', closeOnDesktop);
    };
  }, [mobileMenuOpen]);

  const toggleMobileMenu = () => {
    if (!mobileMenuOpen) {
      // Start the menu at the header's real bottom edge, wherever the banner has scrolled.
      setDrawerTop(document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0);
    }
    setMobileMenuOpen(!mobileMenuOpen);
  };
  const countFor = (series: string) =>
    String(pageArticles.filter((article) => article.series === series).length).padStart(2, '0');

  const isActive = (link: { href: string; also?: string[] }) =>
    path === link.href ||
    (link.href === '/four-steps' && path.startsWith('/four-steps/')) ||
    Boolean(link.also?.includes(path)) ||
    (Boolean(current) && link.href === `/${current}`);

  // AIherng is the home page; /ask is the same chat with the public question feed.
  const links = [
    { href: '/', title: 'AIherng', label: <AIherngName />, icon: MessageCircleQuestion, also: ['/ask'] },
    { href: '/four-steps', title: '4 Steps', icon: ListChecks },
    {
      href: '/property-reviews',
      title: 'Property Reviews',
      badge: countFor('property-reviews'),
      icon: Building2,
    },
    { href: '/calculator', title: 'Calculators', icon: Calculator },
  ];

  return (
    <>
      <nav className="desktop-nav" aria-label="Main navigation">
        {links.map((link) => {
          const active =
            path === link.href ||
            (link.href === '/four-steps' && path.startsWith('/four-steps/')) ||
            Boolean('also' in link && link.also?.includes(path)) ||
            (Boolean(current) && link.href === `/${current}`);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-item ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={14} className="nav-icon" />
              <span>{'label' in link ? link.label : link.title}</span>
              {'badge' in link && link.badge && <span className="nav-badge">{link.badge}</span>}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        className="mobile-menu-toggle"
        onClick={toggleMobileMenu}
        aria-expanded={mobileMenuOpen}
        aria-label="Toggle navigation menu"
      >
        {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Phones and tablets: the four sections as a tab bar along the bottom, so AIherng
          is always one tap away instead of hidden in the menu. Portalled for the same
          reason as the drawer below. */}
      {mounted &&
        createPortal(
          <nav className="mobile-tabbar" aria-label="Sections">
            {links.map((link) => {
              const active = isActive(link);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`mobile-tab ${active ? 'active' : ''} ${link.href === '/' ? 'ai' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className="mobile-tab-icon">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="mobile-tab-label">
                    {link.href === '/' ? <AIherngName /> : link.href === '/property-reviews' ? 'Reviews' : link.title}
                  </span>
                </Link>
              );
            })}
          </nav>,
          document.body,
        )}

      {/* Rendered into <body>: inside the header, whose backdrop-filter makes it the
          containing block for fixed children, the drawer was only as tall as the header
          and the links spilled out over the page with no background behind them. */}
      {mobileMenuOpen && createPortal(
        <div className="mobile-nav-drawer" role="dialog" aria-modal="true" style={{ top: drawerTop }}>
          <div className="mobile-nav-links">
            {links.map((link) => {
              const active =
                path === link.href ||
                (link.href === '/four-steps' && path.startsWith('/four-steps/')) ||
                Boolean('also' in link && link.also?.includes(path)) ||
                (Boolean(current) && link.href === `/${current}`);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`mobile-nav-item ${active ? 'active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} />
                    <span>{'label' in link ? link.label : link.title}</span>
                  </div>
                  {'badge' in link && link.badge && <span className="nav-badge">{link.badge}</span>}
                </Link>
              );
            })}
            <a
              href="https://www.youtube.com/@iherng"
              target="_blank"
              rel="noreferrer"
              className="mobile-channel-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Watch @iherng on YouTube ↗
            </a>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

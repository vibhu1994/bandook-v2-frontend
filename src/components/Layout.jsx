// The frame around every page: top navigation and footer.

import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import { LOGIN_URL } from '../api';
import { ButtonLink } from './ui';

export function Wordmark() {
  return (
    <Link to="/" className="font-display text-2xl font-bold tracking-tight">
      bandook<span className="text-accent">.</span>
    </Link>
  );
}

function NavItem({ to, children, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 text-[15px] ${isActive ? 'text-ink font-medium bg-panel' : 'text-muted hover:text-ink'}`}
    >
      {children}
    </NavLink>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  const links = user ? (
    <>
      <NavItem to="/dashboard" onClick={close}>Activities</NavItem>
      <NavItem to="/packs" onClick={close}>Packs</NavItem>
      <NavItem to="/my-packs" onClick={close}>My packs</NavItem>
      <NavItem to="/settings" onClick={close}>Settings</NavItem>
      {user.is_admin && <NavItem to="/admin" onClick={close}>Admin</NavItem>}
      <NavItem to="/about" onClick={close}>About</NavItem>
    </>
  ) : (
    <>
      <NavItem to="/packs" onClick={close}>Packs</NavItem>
      <NavItem to="/about" onClick={close}>About</NavItem>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Wordmark />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">{links}</nav>
          <div className="flex items-center gap-2">
            {/* Hidden on phones: the menu and the page itself have the same button. */}
            {!user && <span className="hidden sm:block"><ButtonLink href={LOGIN_URL} variant="primary">Connect with Strava</ButtonLink></span>}
            {user?.profile_photo_url && (
              <img src={user.profile_photo_url} alt="" className="hidden size-8 rounded-full border border-line object-cover md:block" />
            )}
            <button
              className="rounded-md px-2 py-1 text-muted hover:text-ink md:hidden"
              onClick={() => setMenuOpen(o => !o)}
              aria-expanded={menuOpen}
              aria-label="Menu"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mx-auto flex max-w-5xl flex-col gap-1 px-5 pb-4 md:hidden" aria-label="Main">
            {links}
            {!user && <a href={LOGIN_URL} className="mt-2 rounded-md bg-accent-fill px-3 py-2 text-center font-medium text-white">Connect with Strava</a>}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:py-14">
        {/* Outlet = "the current page goes here" (React Router) */}
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <p>
            Made by a runner chasing a sub-2 half. <Link to="/about" className="underline underline-offset-2 hover:text-ink">Support Bandook</Link>
          </p>
          {/* Strava's brand rules ask apps to credit Strava and not imply
              endorsement. Before applying for more users, swap this text for
              Strava's official "Powered by Strava" image (see README). */}
          <p>Powered by Strava. Bandook is not affiliated with Strava.</p>
        </div>
      </footer>
    </div>
  );
}

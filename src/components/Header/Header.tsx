"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Brand from "@/components/Brand/Brand";
import LanguageSwitcher from "@/components/LanguageSwitcher/LanguageSwitcher";
import ArrowIcon from "@/components/ArrowIcon/ArrowIcon";
import type { Locale } from "@/i18n/config";
import { getSiteContent } from "@/i18n/site";
import styles from "./Header.module.css";

export default function Header({ locale, home = false }: { locale: Locale; home?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { nav } = getSiteContent(locale);

  const links = [
    ["garage", nav.explore], ["services", nav.services],
    ["business", nav.business], ["about", nav.about],
  ];
  const destination = home ? `/${locale}/garage` : `/${locale}`;
  const action = <>{home ? nav.garage : nav.home}<ArrowIcon diagonal /></>;

  return (
    <header className={styles.header} data-home={home}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}>
      <a href="#main" className={styles.skip}>{nav.skip}</a>
      <div className={styles.inner}>
        <Brand locale={locale} tone="dark" />
        <button ref={toggle} type="button" className={styles.menu} aria-label={nav.navigation}
          aria-expanded={expanded} aria-controls="primary-nav" onClick={() => setExpanded(!expanded)}>
          <svg width="26" height="22" viewBox="0 0 26 22" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={expanded ? "M4 3L22 19M4 19L22 3" : "M1 7H25M1 15H25"} />
          </svg>
        </button>
        <nav className={styles.navigation} id="primary-nav" data-expanded={expanded} aria-label={nav.navigation}>
          {links.map(([section, label]) => (
            <Link key={section} onClick={() => setExpanded(false)} href={`/${locale}#${section}`}>{label}</Link>
          ))}
          <Link className={styles.mobileAction} href={destination}>{action}</Link>
        </nav>
        <div className={styles.actions}>
          <LanguageSwitcher locale={locale} />
          <Link className={styles.actionLink} href={destination}>{action}</Link>
        </div>
      </div>
    </header>
  );
}

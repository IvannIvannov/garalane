import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import ArrowIcon from "@/components/ArrowIcon/ArrowIcon";
import GarageShowcase from "@/components/GarageShowcase/GarageShowcase";

import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getHomeContent } from "@/i18n/home";

import HeroGallery from "./HeroGallery";
import styles from "./page.module.css";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) notFound();

  const { hero, garage, services, about } = getHomeContent(locale);

  const open = (
    <Link className="action" href={`/${locale}/garage`}>
      {hero.primary}
      <ArrowIcon />
    </Link>
  );

  return (
    <div id="top" className={styles.home}>
      <Header locale={locale} home />

      <main id="main">
        <section className={styles.hero}>
          <div className={styles.inner}>
            <div className={styles.copy}>
              <p className={styles.label}>{hero.eyebrow}</p>

              <h1>
                {hero.title}
                <br />
                <span>{hero.accent}</span>
              </h1>

              <p className={styles.lead}>{hero.description}</p>

              <div className={styles.actions}>
                {open}

                <a className={styles.secondary} href="#services">
                  {hero.secondary}
                  <ArrowIcon />
                </a>
              </div>
            </div>

            <HeroGallery />
          </div>
        </section>

        <section className={styles.services} id="services">
          <div className={styles.grid}>
            <div>
              <p className={styles.label}>{services.label}</p>

              <h2>{services.title}</h2>

              <p className={styles.body}>{services.description}</p>

              <p className={styles.status}>{services.status}</p>

              <div className={styles.directory}>
                {services.items.map(([name, description]) => (
                  <details key={name}>
                    <summary>{name}</summary>
                    <p>{description}</p>
                  </details>
                ))}
              </div>
            </div>

            <div className={styles.workshop}>
              <Image
                src="/workshop.webp"
                fill
                sizes="(max-width: 800px) 90vw, 42vw"
                alt=""
              />

              <a href="#business">
                {services.business}
                <ArrowIcon />
              </a>
            </div>
          </div>

          <div className={styles.business} id="business">
            <p className={styles.label}>{services.business}</p>

            <h3>{services.businessTitle}</h3>

            <p>{services.businessCopy}</p>
          </div>
        </section>

        <section id="garage" className={styles.garage}>
          <div className={styles.grid}>
            <div>
              <p className={styles.label}>{garage.label}</p>

              <h2>{garage.title}</h2>

              <p className={styles.body}>{garage.description}</p>

              <ul>
                {garage.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              {open}
            </div>

            <figure>
              <GarageShowcase
                locale={locale}
                dictionary={getDictionary(locale)}
              />

              <figcaption>{garage.note}</figcaption>
            </figure>
          </div>
        </section>

        <section id="about" className={styles.about}>
          <div className={styles.grid}>
            <div>
              <p className={styles.label}>{about.label}</p>

              <h2>{about.title}</h2>
            </div>

            <div>
              <p className={styles.body}>{about.description}</p>

              <p className={styles.status}>{about.note}</p>

              <a className={styles.secondary} href="#top">
                {about.back}
                <ArrowIcon />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer locale={locale} />
    </div>
  );
}

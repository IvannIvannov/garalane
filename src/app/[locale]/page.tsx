import { notFound } from "next/navigation";

import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import GarageShowcase from "@/components/GarageShowcase/GarageShowcase";

import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getHomeContent } from "@/i18n/home";

import GarageCarArt from "./GarageCarArt";
import styles from "./page.module.css";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: PageProps) {
  const { locale: requestedLocale } = await params;

  if (!isLocale(requestedLocale)) {
    notFound();
  }

  const locale: Locale = requestedLocale;
  const dictionary = getDictionary(locale);
  const content = getHomeContent(locale);

  return (
    <div id="top">
      <Header locale={locale} />

      <main>
        <section className={styles.hero}>
          <div className={styles.inner}>
            <div className={styles.heroMain}>
              <div>
                <p className={styles.eyebrowLight}>
                  {content.hero.eyebrow}
                </p>

                <h1>
                  {content.hero.lineOne}
                  <br />
                  {content.hero.lineTwo}
                  <br />
                  <span>{content.hero.lineThree}</span>
                </h1>

                <div className={styles.heroAside}>
                  <p>{content.hero.description}</p>

                  <div className={styles.heroActions}>
                    <a className={styles.primaryButton} href="#garage">
                      {content.hero.primary}
                    </a>

                    <a className={styles.textButton} href="#services">
                      {content.hero.secondary}
                    </a>
                  </div>

                  <small>{content.hero.note}</small>
                </div>
              </div>

              <div className={styles.heroVisual} aria-hidden="true">
                <GarageCarArt />
              </div>
            </div>
          </div>
        </section>

        <section className={styles.intro} id="about">
          <div className={styles.inner}>
            <div className={styles.introGrid}>
              <div>
                <p className={styles.sectionLabel}>{content.intro.eyebrow}</p>
                <h2>
                  {content.intro.lineOne}
                  <br />
                  <span>{content.intro.lineTwo}</span>
                </h2>
              </div>
              <p className={styles.introCopy}>{content.intro.description}</p>
            </div>
          </div>
        </section>

        <section className={styles.garage} id="garage">
          <div className={styles.inner}>
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.sectionLabel}>{content.garage.eyebrow}</p>

                <h2>
                  {content.garage.lineOne}
                  <br />
                  <span>{content.garage.lineTwo}</span>
                </h2>
              </div>

              <p className={styles.sectionDescription}>
                {content.garage.description}
              </p>
            </div>

            <GarageShowcase locale={locale} dictionary={dictionary} />

            <p className={styles.showcaseNote}>{content.garage.note}</p>
          </div>
        </section>

        <section className={styles.benefits}>
          <div className={styles.inner}>
            <div className={styles.benefitsTitle}>
              <p className={styles.sectionLabel}>
                {content.benefits.eyebrow}
              </p>

              <h2>
                {content.benefits.lineOne}
                <br />
                <span>{content.benefits.lineTwo}</span>
              </h2>
            </div>

            <div className={styles.benefitList}>
              {content.benefits.items.map((item) => (
                <article className={styles.benefit} key={item.number}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.services} id="services">
          <div className={styles.inner}>
            <div className={styles.servicesGrid}>
              <div className={styles.servicesTitle}>
                <p className={styles.eyebrowLight}>
                  {content.services.eyebrow}
                </p>

                <h2>
                  {content.services.lineOne}
                  <br />
                  <span>{content.services.lineTwo}</span>
                </h2>

                <p>{content.services.description}</p>
              </div>

              <div>
                <div className={styles.servicesList}>
                  {content.services.items.map((item) => (
                    <div className={styles.serviceItem} key={item.number}>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  ))}
                </div>

                <p className={styles.servicesNote}>{content.services.note}</p>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.closing}>
          <div className={styles.inner}>
            <div className={styles.closingContent}>
              <h2>
                {content.closing.lineOne}
                <br />
                <span>{content.closing.lineTwo}</span>
              </h2>

              <a href="#top">
                {content.closing.action}
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer locale={locale} />
    </div>
  );
}

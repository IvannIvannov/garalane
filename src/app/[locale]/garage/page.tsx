import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import { isLocale } from "@/i18n/config";
import { vehicleText } from "@/i18n/vehicles";

import VehicleGarage from "./VehicleGarage";
import styles from "./garage.module.css";

type GaragePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: GaragePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return {
    title: `${vehicleText[locale].title} | GARALANE`,
    description: vehicleText[locale].description,
    robots: { index: false, follow: false },
    alternates: {
      canonical: `/${locale}/garage`,
      languages: { bg: "/bg/garage", en: "/en/garage" },
    },
  };
}

export default async function GaragePage({ params }: GaragePageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = vehicleText[locale];

  return (
    <>
      <Header locale={locale} />
      <main id="main" className={styles.main}>
        <VehicleGarage locale={locale} />
        <p className={styles.storage}>{t.storage}</p>
      </main>
      <Footer locale={locale} />
    </>
  );
}

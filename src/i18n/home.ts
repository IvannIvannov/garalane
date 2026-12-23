import type { Locale } from "./config";

const homeContent = {
  en: {
    hero: {
      eyebrow: "Digital automotive platform",
      title: "Your car.", accent: "Your way.",
      description: "Track expenses, service history and upcoming maintenance in your personal digital garage.",
      primary: "Open my garage", secondary: "Explore services",
      keyboard: "Use left and right arrows to rotate. Press Home to reset.",
      drag: "Drag to rotate", previous: "Previous view", next: "Next view", scroll: "Scroll to explore",
      views: ["Silver convertible overlooking the mountains", "Sculpted headlight and front wing", "View of the road from the cockpit"],
    },
    services: {
      label: "Automotive services", title: "Find the right hands for your car.",
      description: "We’re building a directory where drivers can find local specialists by the work they need done.",
      status: "Directory in development",
      map: {
        title: "Service map",
        note: "Illustrative locations",
        categories: { repair: "Repairs", detailing: "Detailing", tires: "Tires", parts: "Parts", specialists: "Specialists" },
      },
      items: [
        ["Repair shops & service centers", "Routine servicing, diagnostics, mechanical and electrical repairs."],
        ["Car washes & detailing", "From a quick exterior wash to paint correction and interior care."],
        ["Tires & wheels", "Seasonal tire changes, balancing, wheel alignment and storage."],
        ["Parts & accessories", "Local suppliers of replacement parts, fluids and accessories."],
        ["Specialist services", "Auto glass, bodywork, upholstery and roadside assistance."],
      ],
      business: "For businesses", businessTitle: "Put your business on the local map.",
      businessCopy: "Planned business profiles will let you show what you work on, where you’re based and how drivers can reach you. Listings are not open yet.",
    },
    garage: {
      label: "Digital garage", title: "Every kilometer has a history.",
      description: "Add each car once. Keep the details you’ll need at your next service close at hand.",
      items: ["Log fuel, repairs and other expenses by month and year.", "Record servicing dates, mileage, costs and notes.", "Track document expiry and set reminders by date or mileage."],
      note: "Interactive preview with sample data",
    },
    about: {
      label: "About GARALANE", title: "From the driver’s seat to the workshop.",
      description: "GARALANE brings the records you keep about your car closer to the people who care for it. The garage is available now. Your data stays in this browser, and you can export a backup to take it with you.",
      note: "The platform is still in development.", back: "Back to top",
    },
  },
  bg: {
    hero: {
      eyebrow: "Дигитална платформа за автомобили",
      title: "Твоята кола.", accent: "Твоят начин.",
      description: "Следи разходите, сервизната история и предстоящите обслужвания в личния си дигитален гараж.",
      primary: "Отвори гаража", secondary: "Виж услугите",
      keyboard: "Използвай стрелките наляво и надясно за завъртане и Home за връщане към началния изглед.",
      drag: "Завърти с плъзгане", previous: "Предишен изглед", next: "Следващ изглед", scroll: "Разгледай надолу",
      views: ["Сребрист кабриолет с гледка към планините", "Детайл от фара и предния калник", "Поглед към пътя от шофьорското място"],
    },
    services: {
      label: "Автомобилни услуги", title: "Намери точния специалист.",
      description: "Разработваме каталог, в който ще можеш да намериш специалист наблизо според нуждите на автомобила си.",
      status: "Каталогът е в разработка",
      map: {
        title: "Карта на услугите",
        note: "Примерни местоположения",
        categories: { repair: "Ремонти", detailing: "Детайлинг", tires: "Гуми", parts: "Части", specialists: "Специалисти" },
      },
      items: [
        ["Автосервизи и сервизни центрове", "Периодично обслужване, диагностика и ремонт на механични и електрически системи."],
        ["Автомивки и детайлинг", "От бързо външно измиване до полиране и грижа за салона."],
        ["Гуми и джанти", "Сезонна смяна на гуми, баланс, реглаж и съхранение."],
        ["Части и аксесоари", "Магазини за резервни части, консумативи и аксесоари."],
        ["Специализирани услуги", "Автостъкла, тенекеджийски услуги, тапицерия и пътна помощ."],
      ],
      business: "За бизнеса", businessTitle: "Покажи на шофьорите какво предлагаш.",
      businessCopy: "Подготвяме бизнес профили, в които ще можеш да представиш услугите си, адреса и начините за връзка. Регистрацията все още не е отворена.",
    },
    garage: {
      label: "Дигитален гараж", title: "Всеки километър има история.",
      description: "Добави автомобилите си и запази за всеки от тях информацията, която ще ти трябва при следващото обслужване.",
      items: ["Следи разходите за гориво, ремонти и поддръжка по месеци и години.", "Записвай дата, пробег, сума и бележки за всяко обслужване.", "Следи валидността на документите и добавяй напомняния по дата или пробег."],
      note: "Интерактивен пример с демонстрационни данни",
    },
    about: {
      label: "За GARALANE", title: "От шофьорското място до сервиза.",
      description: "GARALANE цели да свърже шофьорите с хората, които се грижат за колите им. Личният гараж вече е достъпен. Данните се пазят в този браузър и можеш да ги пренесеш чрез архив.",
      note: "Платформата е в процес на разработка.", back: "Към началото",
    },
  },
} as const;

export function getHomeContent(locale: Locale) {
  return homeContent[locale];
}

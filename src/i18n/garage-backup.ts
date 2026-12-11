export const garageBackupText = {
  bg: {
    title: "Архив на гаража",
    description: "Изтегли данните като JSON или импортирай архив, за да добавиш липсващи автомобили и записи. При съвпадение се запазва текущият запис.",
    export: "Изтегли архив",
    import: "Импортирай архив",
    invalid: "Файлът не е валиден архив на GARALANE.",
    importError: "Архивът не можа да се запише в този браузър.",
    exportError: "Архивът не можа да се създаде.",
    imported: "Архивът е импортиран.",
    importing: "Импортиране…",
  },
  en: {
    title: "Garage backup",
    description: "Download your data as JSON or import a backup to add missing vehicles and records. Matching records keep their current values.",
    export: "Download backup",
    import: "Import backup",
    invalid: "This file is not a valid GARALANE backup.",
    importError: "The backup could not be saved in this browser.",
    exportError: "The backup could not be created.",
    imported: "Backup imported.",
    importing: "Importing…",
  },
} as const;

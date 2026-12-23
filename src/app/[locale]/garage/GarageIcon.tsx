const paths = {
  car: "m5 10 1.6-4.4A2 2 0 0 1 8.5 4h7a2 2 0 0 1 1.9 1.6L19 10 M5 10h14a2 2 0 0 1 2 2v5H3v-5a2 2 0 0 1 2-2Zm0 7v2m14-2v2M6.5 13.5h2m7 0h2",
  service: "M20 5.5a5 5 0 0 1-6.2 6.2l-7.5 7.5a2 2 0 0 1-2.8-2.8l7.5-7.5A5 5 0 0 1 17.2 3l-2.8 2.8.8 2.9 2.9.8L20 5.5Z",
  fuel: "M3 21h12m-10 0V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v16M7 7h4v5H7zm6 7h2a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 3 0V9l-3-3m1 1v3h2",
  expenses: "M4 20h16M6 17v-4m6 4V8m6 9V4",
  reminders: "M18 10a6 6 0 0 0-12 0c0 5-2 5-2 7h16c0-2-2-2-2-7Zm-8 10a2 2 0 0 0 4 0",
  documents: "M6 3h8l4 4v14H6z M14 3v5h4M9 12h6m-6 4h6",
  plus: "M12 5v14M5 12h14",
  chevron: "m9 6 6 6-6 6",
  calendar: "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3-2v4m8-4v4M4 10h16",
  edit: "m5 15 11-11 4 4L9 19l-5 1 1-5Zm9-9 4 4",
  archive: "M4 4h16v5H4zm2 5v11h12V9m-8 4h4",
} as const;

export type GarageIconName = keyof typeof paths;

export default function GarageIcon({ name }: { name: GarageIconName }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

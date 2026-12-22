type Source = {
  label: string;
  url: string;
};

type Guide = {
  name: string;
  meaning: string;
  customs: string;
  reading: Source;
};

// Each occurrence can have several published dates for the same guide.
export type Observance = {
  guide: Guide;
  dates: { date: string; source: Source }[];
};

const birmingham = {
  label: "Drik Panchang · Birmingham",
  url: "https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?geoname-id=2655603&year=2027",
};

const indianCalendar = {
  label: "Hindu Prayers · India",
  url: "https://hinduprayers.app/calendar/",
};

const guides = {
  rakshaBandhan: {
    name: "Raksha Bandhan",
    meaning: "A thread tied around the wrist marks a promise of care between siblings.",
    customs: "In some families, a sister ties a rakhi, a decorative thread, on her brother’s wrist. They share sweets and exchange gifts or promises of support.",
    reading: {
      label: "Hindu Prayers",
      url: "https://hinduprayers.app/festivals/raksha-bandhan/",
    },
  },
  ganeshChaturthi: {
    name: "Ganesh Chaturthi",
    meaning: "This festival celebrates the birth of Ganesha, whom many Hindus ask to clear obstacles when they begin something new.",
    customs: "Some families welcome a clay figure of Ganesha into their home. They gather to sing prayers and offer modaks, sweet dumplings said to be his favourite.",
    reading: {
      label: "Hindu Prayers",
      url: "https://hinduprayers.app/festivals/ganesh-chaturthi/",
    },
  },
  parsvaEkadashi: {
    name: "Parsva Ekadashi",
    meaning: "Ekadashi is the eleventh lunar day after a new or full moon. Many devotees of Vishnu set aside time for prayer on this day.",
    customs: "In the ISKCON tradition, devotees may fast by avoiding grains and pulses. Some spend extra time chanting, visiting a temple or reading the Bhagavad Gita.",
    reading: {
      label: "ISKCON Bangalore",
      url: "https://www.iskconbangalore.org/blog/ekadashi/",
    },
  },
  onam: {
    name: "Onam",
    meaning: "Kerala’s harvest festival celebrates the homecoming of King Mahabali, whose reign is remembered in stories as a time of plenty.",
    customs: "Many families arrange flowers in colourful patterns called pookalams to welcome the king. A highlight is the sadya, a vegetarian feast served on banana leaves.",
    reading: {
      label: "Kerala Tourism",
      url: "https://www.keralatourism.org/faq/what-are-the-highlights-of-onam-celebration",
    },
  },
  navratri: {
    name: "Navratri begins",
    meaning: "Navratri means ‘nine nights’. Many Hindus honour a different form of the goddess Durga on each of these nights.",
    customs: "Some families fast or gather for prayers. In many Gujarati communities, people come together in the evening for garba, a dance performed in circles.",
    reading: {
      label: "Hindu Prayers",
      url: "https://hinduprayers.app/festivals/navratri/",
    },
  },
  diwali: {
    name: "Diwali",
    meaning: "Diwali celebrates light overcoming darkness. One well-loved story tells of lamps lighting the way home for Rama after years in exile.",
    customs: "Many families light diyas, small oil lamps, and share sweets with neighbours. Some decorate their doorsteps with coloured patterns and offer prayers to Lakshmi.",
    reading: {
      label: "Hindu Prayers",
      url: "https://hinduprayers.app/festivals/diwali/",
    },
  },
} satisfies Record<string, Guide>;

// Sample calendar only. Dates are local calendar days in YYYY-MM-DD format.
export const sampleObservances: Observance[] = [
  {
    guide: guides.rakshaBandhan,
    dates: [
      { date: "2027-08-16", source: birmingham },
      { date: "2027-08-17", source: indianCalendar },
    ],
  },
  {
    guide: guides.ganeshChaturthi,
    dates: [
      { date: "2027-09-03", source: birmingham },
      { date: "2027-09-04", source: indianCalendar },
    ],
  },
  {
    guide: guides.parsvaEkadashi,
    dates: [{ date: "2027-09-11", source: birmingham }],
  },
  {
    guide: guides.onam,
    dates: [{ date: "2027-09-12", source: birmingham }],
  },
  {
    guide: guides.navratri,
    dates: [{ date: "2027-09-30", source: birmingham }],
  },
  {
    guide: guides.diwali,
    dates: [
      { date: "2027-10-28", source: birmingham },
      { date: "2027-10-29", source: indianCalendar },
    ],
  },
];

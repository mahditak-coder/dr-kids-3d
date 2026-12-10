/**
 * پنج مرحله بازی دکتر کوچک. هر مرحله دنباله‌ای از گام‌هاست:
 * - selectTool: انتخاب ابزار از سینی
 * - tapTarget: لمس نقطه درست روی خرس (با ابزار انتخاب‌شده)
 * - wait: صبر کوتاه با نوار پیشرفت
 * - choose: انتخاب پاسخ درست از پایین صفحه
 */
export const LEVELS = [
  {
    id: 1,
    title: 'خرس تب دارد',
    emoji: '🌡️',
    intro: 'خرس کوچولو بی‌حال است. اول دمایش را اندازه بگیر.',
    steps: [
      { type: 'selectTool', tool: 'thermometer', hint: 'دماسنج را از سینی بردار' },
      { type: 'tapTarget', target: 'mouth', tool: 'thermometer', count: 1, hint: 'دماسنج را زیر زبان خرس بگذار' },
      { type: 'wait', seconds: 3, hint: 'کمی صبر کن تا دما خوانده شود…' },
      {
        type: 'choose',
        question: 'دما ۳۸.۵ درجه است. خرس چه دارد؟',
        options: [
          { id: 'fever', label: 'تب دارد 🤒' },
          { id: 'fine', label: 'کاملاً سالم است 😊' }
        ],
        correct: 'fever',
        hint: 'دما بالاتر از حد معمول است'
      }
    ]
  },
  {
    id: 2,
    title: 'زخم کوچک',
    emoji: '🩹',
    intro: 'دست خرس خراشیده شده. زخم را تمیز و پانسمان کن.',
    steps: [
      { type: 'selectTool', tool: 'cotton', hint: 'پنبه را بردار' },
      { type: 'tapTarget', target: 'arm', tool: 'cotton', count: 1, hint: 'زخم روی دست را پاک کن' },
      { type: 'selectTool', tool: 'bandage', hint: 'حالا چسب زخم را بردار' },
      { type: 'tapTarget', target: 'arm', tool: 'bandage', count: 2, hint: 'چسب زخم را روی زخم بگذار و صاف کن (دو بار)' }
    ]
  },
  {
    id: 3,
    title: 'گوش درد',
    emoji: '👂',
    intro: 'خرس گوشش را می‌خاراند. با احتیاط معاینه کن.',
    steps: [
      { type: 'selectTool', tool: 'otoscope', hint: 'دستگاه معاینه گوش را بردار' },
      { type: 'tapTarget', target: 'ear', tool: 'otoscope', count: 1, hint: 'گوش خرس را نگاه کن' },
      {
        type: 'choose',
        question: 'داخل گوش قرمز است. چه کاری بهتر است؟',
        options: [
          { id: 'drops', label: 'قطره گوش 💧' },
          { id: 'candy', label: 'آب‌نبات 🍬' }
        ],
        correct: 'drops',
        hint: 'برای گوش قرمز قطره مناسب است'
      },
      { type: 'tapTarget', target: 'ear', tool: 'otoscope', count: 1, hint: 'دوباره گوش را لمس کن تا قطره بریزد' }
    ]
  },
  {
    id: 4,
    title: 'دندان‌های تمیز',
    emoji: '🦷',
    intro: 'خرس شیرینی خورده. دندان‌هایش را تمیز کن.',
    steps: [
      { type: 'selectTool', tool: 'toothbrush', hint: 'مسواک را بردار' },
      { type: 'tapTarget', target: 'teeth', tool: 'toothbrush', count: 3, hint: 'سه دندان را مسواک بزن' },
      { type: 'selectTool', tool: 'cup', hint: 'لیوان آب را بردار' },
      { type: 'tapTarget', target: 'mouth', tool: 'cup', count: 1, hint: 'دهان را بشوی' }
    ]
  },
  {
    id: 5,
    title: 'دل‌درد',
    emoji: '💗',
    intro: 'شکم خرس صدا می‌دهد. بررسی کن و داروی درست را بده.',
    steps: [
      { type: 'selectTool', tool: 'stethoscope', hint: 'گوشی پزشکی را بردار' },
      { type: 'tapTarget', target: 'tummy', tool: 'stethoscope', count: 1, hint: 'شکم خرس را گوش کن' },
      {
        type: 'choose',
        question: 'خرس ۶ ساله است. چند قاشق شربت مناسب است؟',
        options: [
          { id: 'one', label: '۱ قاشق' },
          { id: 'two', label: '۲ قاشق' },
          { id: 'five', label: '۵ قاشق' }
        ],
        correct: 'two',
        hint: 'برای ۶ ساله دو قاشق مناسب است'
      },
      { type: 'selectTool', tool: 'syrup', hint: 'شربت را بردار' },
      { type: 'tapTarget', target: 'mouth', tool: 'syrup', count: 1, hint: 'شربت را به خرس بده' }
    ]
  }
];

export const TOOL_LABELS = {
  thermometer: 'دماسنج',
  cotton: 'پنبه',
  bandage: 'چسب زخم',
  otoscope: 'معاینه گوش',
  toothbrush: 'مسواک',
  cup: 'لیوان',
  stethoscope: 'گوشی پزشکی',
  syrup: 'شربت'
};

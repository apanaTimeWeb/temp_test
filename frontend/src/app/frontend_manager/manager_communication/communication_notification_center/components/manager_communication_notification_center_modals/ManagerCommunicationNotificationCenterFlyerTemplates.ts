// RESPONSIBILITY: Printable A4 noticeboard preset templates using semantic Tailwind v3 contrast tokens.

export interface NoticeboardTemplate {
  id: string;
  category: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  body: string;
  effectiveDates: string;
  reopenTime: string;
  instructions: string[];
}

export const NOTICEBOARD_PRESET_TEMPLATES: NoticeboardTemplate[] = [
  {
    id: 'holiday_closure',
    category: 'HOLIDAY NOTICE / अवकाश सूचना',
    badgeColor: 'border-warning text-warning-text bg-warning-bg',
    title: 'अवकाश सूचना / Library Holiday Closure Notice',
    subtitle: 'पुस्तकालय अध्ययन कक्ष बंद रहने की आधिकारिक सूचना',
    body: 'समस्त विद्यार्थियों एवं सदस्यों को सूचित किया जाता है कि निर्धारित अवकाश अवधि के दौरान पुस्तकालय के अध्ययन कक्ष (Study Halls) एवं शिफ्ट्स बंद रहेंगी।',
    effectiveDates: '[प्रारंभ तिथि] से [समाप्ति तिथि] तक',
    reopenTime: '[पुनः खुलने की तिथि] (प्रातः 06:00 AM से नियमित संचालन)',
    instructions: [
      'अवकाश अवधि के दौरान अपनी बहुमूल्य वस्तुएं अथवा लैपटॉप डेस्क पर न छोड़ें।',
      'ऑनलाइन सीट रिन्यूअल एवं शुल्क भुगतान पोर्टल 24 घंटे उपलब्ध रहेगा।',
      'अवकाश के बाद सभी छात्र अपनी निर्धारित शिफ्ट में समय पर पधारें।',
    ],
  },
  {
    id: 'maintenance_notice',
    category: 'MAINTENANCE DOWNTIME / रखरखाव सूचना',
    badgeColor: 'border-danger text-danger-text bg-danger-bg',
    title: 'विद्युत व AC रखरखाव सूचना / AC & Power Maintenance',
    subtitle: 'नियमित तकनीकी सर्विसिंग एवं डीप क्लीनिंग सूचना',
    body: 'पुस्तकालय के अध्ययन हॉल में एयर कंडीशनिंग डक्ट्स, इलेक्ट्रिकल बैकअप तथा डीप क्लीनिंग का कार्य निर्धारित है।',
    effectiveDates: '[दिनांक], [प्रारंभ समय] से [समाप्ति समय] तक',
    reopenTime: '[पुनः प्रारंभ समय] (सभी शिफ्ट्स समय पर संचालित होंगी)',
    instructions: [
      'रखरखाव कार्य के समय अध्ययन हॉल में प्रवेश प्रतिबंधित रहेगा।',
      'मॉर्निंग शिफ्ट के छात्र अपनी पढ़ाई हेतु सामान्य डिस्कशन क्षेत्र का उपयोग कर सकते हैं।',
      'किसी भी असुविधा के लिए रिसेप्शन डेस्क पर संपर्क करें।',
    ],
  },
  {
    id: 'discipline_silence',
    category: 'CODE OF CONDUCT / अनुशासन व शांत क्षेत्र',
    badgeColor: 'border-border-focus text-text-primary bg-surface',
    title: 'शांत क्षेत्र नियम व अनुशासन निर्देशिका / Silent Zone Protocol',
    subtitle: 'गंभीर प्रतियोगी परीक्षाओं की तैयारी हेतु अनिवार्य नियम',
    body: 'पुस्तकालय पूर्णतः शांत अध्ययन क्षेत्र (Strict Silent Study Zone) है। सभी सदस्यों से अनुशासन एवं मर्यादा बनाए रखने का विनम्र अनुरोध है।',
    effectiveDates: 'तत्काल प्रभाव से सभी शिफ्ट्स में लागू',
    reopenTime: 'नियमित संचालन (06:00 AM - 10:00 PM)',
    instructions: [
      'हॉल के अंदर मोबाइल फ़ोन पूर्ण रूप से Silent / Vibrate मोड पर रखें।',
      'फ़ोन पर बातचीत केवल रिसेप्शन लॉबी अथवा सीढ़ियों पर ही अनुमत है।',
      'डेस्क पर ग्रुप डिस्कशन, कानाफूसी अथवा शोर मचाने पर सदस्यता निलंबित की जा सकती है।',
      'अपनी सीट की सफाई स्वयं बनाए रखें एवं कचरा डस्टबिन में ही डालें।',
    ],
  },
  {
    id: 'exam_special_hours',
    category: 'EXAM SPECIAL / परीक्षा विशेष संचालन',
    badgeColor: 'border-success text-success-text bg-success-bg',
    title: 'आगामी परीक्षाओं हेतु 24x7 अध्ययन सुविधा / 24x7 Exam Study Hours',
    subtitle: 'मुख्य परीक्षाओं हेतु विस्तारित अध्ययन समय व्यवस्था',
    body: 'छात्रों की मांग एवं आगामी प्रतियोगी परीक्षाओं को ध्यान में रखते हुए पुस्तकालय में 24 घंटे विशेष अध्ययन सत्र उपलब्ध कराया जा रहा है।',
    effectiveDates: '[प्रारंभ तिथि] से [समाप्ति तिथि] तक',
    reopenTime: 'निरंतर 24 घंटे खुला रहेगा (Valid Night Shift Pass Holder)',
    instructions: [
      'नाइट शिफ्ट में अध्ययन करने वाले छात्रों के पास वैध बायोमेट्रिक / QR एक्सेस पास अनिवार्य है।',
      'रात के समय RO पेयजल व्यवस्था पैंट्री में उपलब्ध रहेगी।',
      'अतिरिक्त सहायता हेतु नाइट केयरटेकर से संपर्क करें।',
    ],
  },
];

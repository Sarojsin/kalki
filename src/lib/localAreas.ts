/**
 * Neighbourhood landing pages.
 *
 * Each area carries genuinely different copy (landmarks, delivery notes and
 * FAQs) so the pages are useful to customers instead of near-duplicate doorway
 * pages. Fees and hours are never hard-coded here - the page reads them from
 * the live delivery settings.
 */
export interface LocalAreaFaq {
  q: string;
  a: string;
}

export interface LocalArea {
  slug: string;
  name_en: string;
  name_ne: string;
  title_en: string;
  title_ne: string;
  description_en: string;
  description_ne: string;
  intro_en: string[];
  intro_ne: string[];
  landmarks_en: string[];
  landmarks_ne: string[];
  faqs_en: LocalAreaFaq[];
  faqs_ne: LocalAreaFaq[];
}

export const LOCAL_AREAS: LocalArea[] = [
  {
    slug: "machhegaun",
    name_en: "Machhegaun",
    name_ne: "मच्छेगाउँ",
    title_en: "Grocery Home Delivery in Machhegaun | Kalki Store",
    title_ne: "मच्छेगाउँमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store is based in Machhegaun, Chandragiri. Order fresh groceries, LPG gas, rice and household essentials for home delivery around Peepalbot and Matatirtha-Macchegaun Road.",
    description_ne:
      "कल्की स्टोर मच्छेगाउँ, चन्द्रागिरीमा आधारित छ। पीपलबोट र मातातीर्थ-मच्छेगाउँ सडक आसपास ताजा किराना, ग्यास, चामल र घरायसी सामान घरैमा डेलिभरी।",
    intro_en: [
      "Kalki Store is your neighbourhood grocery store in Machhegaun. Because our shop is here, Machhegaun is the area we know best - from Peepalbot and the Matatirtha-Macchegaun Road to the lanes around Machhegaun Chowk.",
      "Order rice, lentils, cooking oil, spices, snacks, personal care, cleaning supplies and LPG gas refills online. We pack your order at the shop and deliver it to your door, so you do not have to carry heavy bags up the hill.",
    ],
    intro_ne: [
      "कल्की स्टोर मच्छेगाउँको तपाईंको छिमेकी किराना पसल हो। पसल यहीँ भएकाले मच्छेगाउँ हामीलाई सबैभन्दा राम्रोसँग थाहा छ - पीपलबोट, मातातीर्थ-मच्छेगाउँ सडकदेखि मच्छेगाउँ चोकका गल्लीहरूसम्म।",
      "चामल, दाल, तेल, मसला, खाजा, व्यक्तिगत सरसफाइ, सफाइ सामान र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्। हामी पसलमा प्याक गरेर तपाईंको ढोकासम्म पुर्‍याउँछौं, भारी झोला बोक्नु पर्दैन।",
    ],
    landmarks_en: [
      "Machhegaun Peepalbot",
      "Matatirtha-Macchegaun Road",
      "Machhegaun Chowk",
      "Chandragiri Municipality",
    ],
    landmarks_ne: [
      "मच्छेगाउँ पीपलबोट",
      "मातातीर्थ-मच्छेगाउँ सडक",
      "मच्छेगाउँ चोक",
      "चन्द्रागिरी नगरपालिका",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Machhegaun?",
        a: "Yes. Machhegaun is our home area, including Peepalbot, Machhegaun Chowk and addresses along the Matatirtha-Macchegaun Road. Enter your location at checkout and the delivery fee is calculated from the shop.",
      },
      {
        q: "Can I collect my order from the shop instead?",
        a: "Yes. Choose the shop pickup option at checkout if you are nearby, or message us on WhatsApp and we will keep the order ready.",
      },
      {
        q: "How do I pay for a Machhegaun delivery?",
        a: "You can pay cash when the order arrives or scan the shop QR code for online payment. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "मच्छेगाउँमा डेलिभरी हुन्छ?",
        a: "हुन्छ। मच्छेगाउँ हाम्रो आफ्नै क्षेत्र हो - पीपलबोट, मच्छेगाउँ चोक र मातातीर्थ-मच्छेगाउँ सडक आसपास। चेकआउटमा आफ्नो स्थान राख्नुहोस्, डेलिभरी शुल्क पसलबाट दूरी अनुसार देखिन्छ।",
      },
      {
        q: "पसलबाटै सामान लिन सकिन्छ?",
        a: "सकिन्छ। नजिकै हुनुहुन्छ भने चेकआउटमा पसल पिकअप छान्नुहोस्, वा WhatsApp मा सम्पर्क गर्नुहोस् - हामी सामान तयार राख्छौं।",
      },
      {
        q: "मच्छेगाउँ डेलिभरीको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा पसलको QR कोड स्क्यान गरेर अनलाइन भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },
  {
    slug: "kirtipur",
    name_en: "Kirtipur",
    name_ne: "कीर्तिपुर",
    title_en: "Grocery Home Delivery in Kirtipur | Kalki Store",
    title_ne: "कीर्तिपुरमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas and daily essentials online for home delivery in Kirtipur - Kirtipur Chowk, Balkhu side, TU area and nearby lanes. Cash or QR payment.",
    description_ne:
      "कीर्तिपुर - कीर्तिपुर चोक, बल्खु क्षेत्र, त्रिभुवन विश्वविद्यालय आसपास र नजिकका गल्लीहरूमा किराना, ग्यास र दैनिक सामान घरैमा डेलिभरी। नगद वा QR भुक्तानी।",
    intro_en: [
      "Kirtipur is a short delivery run from our Machhegaun shop. We deliver everyday groceries to homes around Kirtipur Chowk, the Balkhu side of town, the Tribhuvan University area and the surrounding residential lanes.",
      "Students, families and busy professionals can order rice, lentils, oil, spices, noodles, cleaning products, toiletries and gas refills in one basket. Heavy items are delivered to your door instead of being carried on a bike or micro bus.",
    ],
    intro_ne: [
      "कीर्तिपुर हाम्रो मच्छेगाउँ पसलबाट छोटो दूरीमा पर्छ। कीर्तिपुर चोक, बल्खु क्षेत्र, त्रिभुवन विश्वविद्यालय आसपास र वरपरका आवासीय गल्लीहरूमा हामी दैनिक किराना डेलिभरी गर्छौं।",
      "विद्यार्थी, परिवार र व्यस्त पेशेवरहरूले चामल, दाल, तेल, मसला, चाउचाउ, सफाइ सामान, दैनिक उपयोगका सामान र ग्यास रिफिल एउटै अर्डरमा मगाउन सक्नुहुन्छ। भारी सामान बाइक वा माइक्रोमा बोक्नु पर्दैन, घरैमा पुग्छ।",
    ],
    landmarks_en: [
      "Kirtipur Chowk",
      "Balkhu side",
      "Tribhuvan University area",
      "Bagh Bhairab and nearby lanes",
    ],
    landmarks_ne: [
      "कीर्तिपुर चोक",
      "बल्खु क्षेत्र",
      "त्रिभुवन विश्वविद्यालय क्षेत्र",
      "बाघ भैरव र नजिकका गल्लीहरू",
    ],
    faqs_en: [
      {
        q: "Which parts of Kirtipur do you deliver to?",
        a: "We deliver around Kirtipur Chowk, the Balkhu side, the TU area and nearby residential lanes. If your address is outside the standard radius, the checkout will tell you before you pay.",
      },
      {
        q: "Is there a minimum order for Kirtipur?",
        a: "There is no separate minimum for Kirtipur. The delivery fee depends on the distance from our Machhegaun shop, and orders above the free-delivery threshold pay no delivery fee.",
      },
      {
        q: "Can students order small everyday items?",
        a: "Yes. You can order a single item or a full month's groceries. Cash on delivery and QR payment are both accepted.",
      },
    ],
    faqs_ne: [
      {
        q: "कीर्तिपुरको कुन-कुन भागमा डेलिभरी हुन्छ?",
        a: "कीर्तिपुर चोक, बल्खु क्षेत्र, त्रिभुवन विश्वविद्यालय क्षेत्र र नजिकका आवासीय गल्लीहरूमा डेलिभरी हुन्छ। तपाईंको ठेगाना सीमाभन्दा बाहिर भए चेकआउटले भुक्तानी अघि नै देखाउँछ।",
      },
      {
        q: "कीर्तिपुरका लागि छुट्टै न्यूनतम अर्डर छ?",
        a: "कीर्तिपुरका लागि छुट्टै न्यूनतम अर्डर छैन। डेलिभरी शुल्क मच्छेगाउँ पसलबाट दूरी अनुसार हुन्छ, र निःशुल्क डेलिभरी सीमाभन्दा माथिको अर्डरमा शुल्क लाग्दैन।",
      },
      {
        q: "विद्यार्थीले सानो सामान मात्र अर्डर गर्न सक्छन्?",
        a: "सक्छन्। एउटा सामान वा महिनाभरको किराना जे पनि अर्डर गर्न सक्नुहुन्छ। नगद र QR दुवै भुक्तानी स्वीकार गरिन्छ।",
      },
    ],
  },
  {
    slug: "chobhar",
    name_en: "Chobhar",
    name_ne: "छोभर",
    title_en: "Grocery Home Delivery in Chobhar | Kalki Store",
    title_ne: "छोभरमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas and household essentials to Chobhar - Chobhar Gorge, Chobhar Heights, Adinath area and nearby homes. Order online, pay cash or QR.",
    description_ne:
      "कल्की स्टोरले छोभर - छोभर गर्ज, छोभर हाइट्स, आदिनाथ क्षेत्र र नजिकका घरहरूमा किराना, ग्यास र घरायसी सामान डेलिभरी गर्छ। अनलाइन अर्डर, नगद वा QR भुक्तानी।",
    intro_en: [
      "Chobhar sits just beyond Kirtipur, and we include it in our regular delivery route from Machhegaun. We serve homes around Chobhar Gorge, Chobhar Heights, the Adinath temple area and the villages along the ridge.",
      "From a weekly grocery run to a single gas refill, you can order online and have it brought to your gate. This is especially useful for families who would otherwise need to travel to Kirtipur or Balkhu for a big shop.",
    ],
    intro_ne: [
      "छोभर कीर्तिपुरभन्दा अलि पर पर्छ, र हामी मच्छेगाउँबाट नियमित डेलिभरी मार्गमा छोभरलाई समावेश गर्छौं। छोभर गर्ज, छोभर हाइट्स, आदिनाथ मन्दिर क्षेत्र र डाँडाका गाउँहरूका घरहरूमा सेवा पुर्‍याउँछौं।",
      "साप्ताहिक किरानादेखि एउटा ग्यास रिफिलसम्म अनलाइन अर्डर गरेर तपाईंको गेटसम्म मगाउन सक्नुहुन्छ। ठूलो किनमेलका लागि कीर्तिपुर वा बल्खु जानु पर्ने परिवारका लागि यो विशेष गरी उपयोगी हुन्छ।",
    ],
    landmarks_en: [
      "Chobhar Gorge",
      "Chobhar Heights",
      "Adinath temple area",
      "Ridge villages near Chobhar",
    ],
    landmarks_ne: [
      "छोभर गर्ज",
      "छोभर हाइट्स",
      "आदिनाथ मन्दिर क्षेत्र",
      "छोभर नजिकका डाँडाका गाउँहरू",
    ],
    faqs_en: [
      {
        q: "Do you deliver all the way to Chobhar?",
        a: "Yes, Chobhar is part of our delivery area. Add your exact location at checkout so the distance and fee are calculated correctly.",
      },
      {
        q: "Can I order a gas refill for Chobhar?",
        a: "Yes. Add the LPG refill to your basket with your other groceries. The delivery team will confirm the cylinder size and payment when the order is prepared.",
      },
      {
        q: "What if my house is hard to find?",
        a: "Use the map pin at checkout and add a landmark such as Chobhar Gorge, Chobhar Heights or the Adinath area. You can also send the pin on WhatsApp after ordering.",
      },
    ],
    faqs_ne: [
      {
        q: "छोभरसम्म डेलिभरी हुन्छ?",
        a: "हुन्छ, छोभर हाम्रो डेलिभरी क्षेत्रभित्र पर्छ। दूरी र शुल्क ठीकसँग गणना हुन चेकआउटमा तपाईंको सही स्थान राख्नुहोस्।",
      },
      {
        q: "छोभरका लागि ग्यास रिफिल अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। अन्य किरानासँगै ग्यास रिफिल पनि झोलामा राख्नुहोस्। अर्डर तयार गर्दा डेलिभरी टिमले सिलिन्डरको आकार र भुक्तानी पुष्टि गर्नेछ।",
      },
      {
        q: "घर भेट्न गाह्रो भए के गर्ने?",
        a: "चेकआउटमा नक्साको पिन राख्नुहोस् र छोभर गर्ज, छोभर हाइट्स वा आदिनाथ क्षेत्रजस्तो चिनारी थप्नुहोस्। अर्डरपछि WhatsApp मा पनि पिन पठाउन सक्नुहुन्छ।",
      },
    ],
  },
];

export function getLocalArea(slug: string): LocalArea | undefined {
  return LOCAL_AREAS.find((area) => area.slug === slug);
}

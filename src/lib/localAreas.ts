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
  {
    slug: "balambu",
    name_en: "Balambu",
    name_ne: "बलम्बु",
    title_en: "Grocery Home Delivery in Balambu | Kalki Store",
    title_ne: "बलम्बुमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas, rice and household essentials online for home delivery in Balambu, Satungal and Naikap from our Machhegaun shop.",
    description_ne:
      "बलम्बु, सतुङ्गल र नैकापमा किराना, ग्यास, चामल र घरायसी सामान अनलाइन अर्डर गरी मच्छेगाउँ पसलबाट घरैमा डेलिभरी पाउनुहोस्।",
    intro_en: [
      "Balambu is one of the closest neighbourhoods to our Machhegaun shop, so orders reach you quickly along the Chandragiri road. We deliver to homes around Balambu Chowk, Satungal, Naikap and the lanes off the Thankot road.",
      "Order rice, dal, cooking oil, gas refills and cleaning supplies online. Because the distance is short, the delivery fee stays in the lowest tier and larger orders qualify for free delivery.",
    ],
    intro_ne: [
      "बलम्बु हाम्रो मच्छेगाउँ पसलनजिकैको क्षेत्र हो, त्यसैले चन्द्रागिरी सडक हुँदै अर्डर छिटो पुग्छ। बलम्बु चोक, सतुङ्गल, नैकाप र ठानकोट सडकका गल्लीहरूका घरहरूमा डेलिभरी गर्छौं।",
      "चामल, दाल, तेल, ग्यास रिफिल र सफाई सामान अनलाइन अर्डर गर्नुहोस्। दूरी छोटो भएकाले डेलिभरी शुल्क सबैभन्दा कम दरमा पर्छ र ठूलो अर्डरमा निःशुल्क डेलिभरी पनि हुन्छ।",
    ],
    landmarks_en: [
      "Balambu Chowk",
      "Satungal",
      "Naikap",
      "Chandragiri road lanes",
    ],
    landmarks_ne: [
      "बलम्बु चोक",
      "सतुङ्गल",
      "नैकाप",
      "चन्द्रागिरी सडकका गल्लीहरू",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Balambu and Satungal?",
        a: "Yes. Balambu, Satungal and Naikap are inside our regular delivery area. Drop your pin at checkout and the fee is calculated from our Machhegaun shop.",
      },
      {
        q: "How long does delivery take to Balambu?",
        a: "Balambu is only a few kilometres from our shop, so orders are usually prepared and sent out quickly during store hours.",
      },
      {
        q: "Can I pay cash for a Balambu delivery?",
        a: "Yes. Cash on delivery and QR payment with eSewa or your banking app are both accepted.",
      },
    ],
    faqs_ne: [
      {
        q: "बलम्बु र सतुङ्गलमा डेलिभरी हुन्छ?",
        a: "हुन्छ। बलम्बु, सतुङ्गल र नैकाप हाम्रो नियमित डेलिभरी क्षेत्रभित्र पर्छन्। चेकआउटमा पिन राख्नुहोस्, मच्छेगाउँ पसलबाट शुल्क गणना हुन्छ।",
      },
      {
        q: "बलम्बुसम्म डेलिभरीमा कति समय लाग्छ?",
        a: "बलम्बु पसलबाट केही किलोमिटर मात्र टाढा छ, त्यसैले पसल खुला रहेको समयमा अर्डर छिटो तयार गरी पठाइन्छ।",
      },
      {
        q: "बलम्बु डेलिभरीमा नगद तिर्न सकिन्छ?",
        a: "सकिन्छ। सामान आएपछि नगद र eSewa/बैंक एपको QR दुवै भुक्तानी स्वीकार गरिन्छ।",
      },
    ],
  },
  {
    slug: "kalanki",
    name_en: "Kalanki",
    name_ne: "कलंकी",
    title_en: "Grocery Home Delivery in Kalanki | Kalki Store",
    title_ne: "कलंकीमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials to Kalanki Chowk, Bafal and the Ring Road area. Order online, pay cash or QR.",
    description_ne:
      "कल्की स्टोरले कलंकी चोक, बाफल र रिङ रोड क्षेत्रमा किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ। अनलाइन अर्डर, नगद वा QR भुक्तानी।",
    intro_en: [
      "Kalanki is a busy junction, so carrying a 25 kg rice sack or a gas cylinder home through the traffic is no fun. We deliver to homes and shops around Kalanki Chowk, Bafal, the Ring Road and the Thankot road side.",
      "Kalki Store is about four kilometres away in Machhegaun. Order groceries, rice, dal, oil and LPG refills online and have them brought to your gate within our {radius} km delivery area.",
    ],
    intro_ne: [
      "कलंकी व्यस्त चोक हो, त्यसैले २५ किलोको चामलको बोरा वा ग्यास सिलिन्डर ट्राफिकमा बोकेर ल्याउनु सजिलो छैन। हामी कलंकी चोक, बाफल, रिङ रोड र ठानकोट सडक क्षेत्रका घर र पसलहरूमा डेलिभरी गर्छौं।",
      "कल्की स्टोर मच्छेगाउँमा करिब चार किलोमिटर टाढा छ। किराना, चामल, दाल, तेल र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्, {radius} किमी डेलिभरी क्षेत्रभित्र तपाईंको गेटसम्म ल्याइदिन्छौं।",
    ],
    landmarks_en: [
      "Kalanki Chowk",
      "Bafal",
      "Ring Road",
      "Kalanki bus stop",
    ],
    landmarks_ne: [
      "कलंकी चोक",
      "बाफल",
      "रिङ रोड",
      "कलंकी बस स्टप",
    ],
    faqs_en: [
      {
        q: "Do you deliver to Kalanki and Bafal?",
        a: "Yes. Kalanki Chowk, Bafal and nearby Ring Road lanes are within our delivery area. Drop your exact pin at checkout to see the fee.",
      },
      {
        q: "Can I order a gas cylinder refill in Kalanki?",
        a: "Yes. Add the LPG refill to your basket and keep the empty cylinder ready when the rider arrives.",
      },
      {
        q: "How is the delivery fee decided?",
        a: "The fee is based on the distance from our Machhegaun shop to your pin. Orders above the free-delivery amount pay no delivery fee.",
      },
    ],
    faqs_ne: [
      {
        q: "कलंकी र बाफलमा डेलिभरी हुन्छ?",
        a: "हुन्छ। कलंकी चोक, बाफल र नजिकका रिङ रोड गल्लीहरू हाम्रो डेलिभरी क्षेत्रभित्र पर्छन्। शुल्क हेर्न चेकआउटमा सही पिन राख्नुहोस्।",
      },
      {
        q: "कलंकीमा ग्यास रिफिल अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। ग्यास रिफिल झोलामा राख्नुहोस् र राइडर आउँदा खाली सिलिन्डर तयार राख्नुहोस्।",
      },
      {
        q: "डेलिभरी शुल्क कसरी तय हुन्छ?",
        a: "शुल्क मच्छेगाउँ पसलदेखि तपाईंको पिनसम्मको दूरीमा आधारित हुन्छ। निःशुल्क डेलिभरी रकमभन्दा माथिको अर्डरमा शुल्क लाग्दैन।",
      },
    ],
  },
  {
    slug: "thankot",
    name_en: "Thankot",
    name_ne: "ठानकोट",
    title_en: "Grocery Home Delivery in Thankot | Kalki Store",
    title_ne: "ठानकोटमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas, rice and household essentials online for home delivery in Thankot, Naikap and the Tribhuvan Highway area.",
    description_ne:
      "ठानकोट, नैकाप र त्रिभुवन राजपथ क्षेत्रमा किराना, ग्यास, चामल र घरायसी सामान अनलाइन अर्डर गरी घरैमा डेलिभरी पाउनुहोस्।",
    intro_en: [
      "Thankot sits at the western entrance to Kathmandu Valley, a short run from our Machhegaun shop. We deliver to homes around Thankot Chowk, the checkpost, Naikap and lanes off the Tribhuvan Highway.",
      "Skip the trip into town for heavy staples. Order rice, dal, oil, spices, cleaning supplies and gas refills online and we bring them to your door within our {radius} km delivery area.",
    ],
    intro_ne: [
      "ठानकोट काठमाडौं उपत्यकाको पश्चिमी प्रवेशद्वार हो, हाम्रो मच्छेगाउँ पसलबाट छोटो दूरीमा पर्छ। ठानकोट चोक, चेकपोस्ट, नैकाप र त्रिभुवन राजपथका गल्लीहरूका घरहरूमा डेलिभरी गर्छौं।",
      "भारी सामानका लागि सहर जानु पर्दैन। चामल, दाल, तेल, मसला, सफाई सामान र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्, {radius} किमी डेलिभरी क्षेत्रभित्र ढोकामै ल्याइदिन्छौं।",
    ],
    landmarks_en: [
      "Thankot Chowk",
      "Thankot checkpost",
      "Naikap",
      "Tribhuvan Highway",
    ],
    landmarks_ne: [
      "ठानकोट चोक",
      "ठानकोट चेकपोस्ट",
      "नैकाप",
      "त्रिभुवन राजपथ",
    ],
    faqs_en: [
      {
        q: "Do you deliver all the way to Thankot?",
        a: "Yes. Thankot and Naikap are inside our {radius} km delivery area. Add your pin at checkout so the distance and fee are calculated correctly.",
      },
      {
        q: "Can I order rice and gas together for Thankot?",
        a: "Yes. Combine rice, dal, oil and an LPG refill in one order and pay a single delivery fee.",
      },
      {
        q: "What payment methods are accepted?",
        a: "Cash on delivery and QR payment with eSewa or your banking app are both accepted.",
      },
    ],
    faqs_ne: [
      {
        q: "ठानकोटसम्म डेलिभरी हुन्छ?",
        a: "हुन्छ। ठानकोट र नैकाप हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र पर्छन्। दूरी र शुल्क ठीकसँग गणना हुन चेकआउटमा पिन राख्नुहोस्।",
      },
      {
        q: "ठानकोटका लागि चामल र ग्यास सँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। चामल, दाल, तेल र ग्यास रिफिल एउटै अर्डरमा राख्नुहोस्, एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "कुन-कुन भुक्तानी विधि स्वीकार गरिन्छ?",
        a: "सामान आएपछि नगद र eSewa/बैंक एपको QR दुवै भुक्तानी स्वीकार गरिन्छ।",
      },
    ],
  },
  {
    slug: "chandragiri",
    name_en: "Chandragiri",
    name_ne: "चन्द्रागिरी",
    title_en: "Grocery Home Delivery in Chandragiri | Kalki Store",
    title_ne: "चन्द्रागिरीमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and household essentials in Chandragiri, Machhegaun, Matatirtha and around the cable car area.",
    description_ne:
      "कल्की स्टोरले चन्द्रागिरी, मच्छेगाउँ, मातातीर्थ र केबलकार क्षेत्र आसपास किराना, ग्यास, चामल र घरायसी सामान डेलिभरी गर्छ।",
    intro_en: [
      "Our shop is in Chandragiri Municipality, so this is home ground for us. We deliver to households around Chandragiri Chowk, Matatirtha, Machhegaun and the roads leading to the Chandragiri Hills cable car.",
      "From weekly groceries to a gas refill or a bag of rice, order online and our rider brings it up the hill to your door instead of you carrying it back from Kalanki or Thankot.",
    ],
    intro_ne: [
      "हाम्रो पसल चन्द्रागिरी नगरपालिकामै छ, त्यसैले यो हाम्रो आफ्नै क्षेत्र हो। चन्द्रागिरी चोक, मातातीर्थ, मच्छेगाउँ र चन्द्रागिरी हिल्स केबलकार जाने सडक आसपासका घरहरूमा डेलिभरी गर्छौं।",
      "साप्ताहिक किरानादेखि ग्यास रिफिल वा चामलको बोरासम्म अनलाइन अर्डर गर्नुहोस्, कलंकी वा ठानकोटबाट बोकेर ल्याउनु पर्दैन — हाम्रो राइडर डाँडामा तपाईंको ढोकासम्म ल्याइदिन्छ।",
    ],
    landmarks_en: [
      "Chandragiri Chowk",
      "Matatirtha",
      "Machhegaun",
      "Chandragiri Hills cable car route",
    ],
    landmarks_ne: [
      "चन्द्रागिरी चोक",
      "मातातीर्थ",
      "मच्छेगाउँ",
      "चन्द्रागिरी हिल्स केबलकार सडक",
    ],
    faqs_en: [
      {
        q: "Which parts of Chandragiri do you deliver to?",
        a: "We deliver around Chandragiri Chowk, Matatirtha, Machhegaun and the roads along the cable car route. Add your pin at checkout to confirm your address.",
      },
      {
        q: "Is Chandragiri inside your delivery radius?",
        a: "Yes. Chandragiri is only a few kilometres from our Machhegaun shop, well inside our {radius} km delivery area.",
      },
      {
        q: "Can I order gas in Chandragiri?",
        a: "Yes. Add the LPG refill to your basket and keep the empty cylinder ready for the rider.",
      },
    ],
    faqs_ne: [
      {
        q: "चन्द्रागिरीको कुन-कुन भागमा डेलिभरी हुन्छ?",
        a: "चन्द्रागिरी चोक, मातातीर्थ, मच्छेगाउँ र केबलकार सडक आसपास डेलिभरी हुन्छ। आफ्नो ठेगाना पुष्टि गर्न चेकआउटमा पिन राख्नुहोस्।",
      },
      {
        q: "चन्द्रागिरी डेलिभरी क्षेत्रभित्र पर्छ?",
        a: "पर्छ। चन्द्रागिरी मच्छेगाउँ पसलबाट केही किलोमिटर मात्र टाढा छ, {radius} किमी डेलिभरी क्षेत्रभित्र राम्ररी पर्छ।",
      },
      {
        q: "चन्द्रागिरीमा ग्यास अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। ग्यास रिफिल झोलामा राख्नुहोस् र राइडरका लागि खाली सिलिन्डर तयार राख्नुहोस्।",
      },
    ],
  },
  {
    slug: "balkhu",
    name_en: "Balkhu",
    name_ne: "बल्खु",
    title_en: "Grocery Home Delivery in Balkhu | Kalki Store",
    title_ne: "बल्खुमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials to Balkhu, Kuleshwor and the TU area. Order online, pay cash or QR.",
    description_ne:
      "कल्की स्टोरले बल्खु, कुलेश्वर र त्रिभुवन विश्वविद्यालय क्षेत्रमा किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ। अनलाइन अर्डर, नगद वा QR।",
    intro_en: [
      "Balkhu is a key stop between Kirtipur and the Ring Road, and we deliver to homes around Balkhu Chowk, the bus park, the TU side and Kuleshwor.",
      "Students, families and hostels can order rice, dal, oil, noodles, snacks, cleaning supplies and gas refills in one basket. Everything is brought to your door from our Machhegaun shop.",
    ],
    intro_ne: [
      "बल्खु कीर्तिपुर र रिङ रोडबीचको प्रमुख ठाउँ हो, हामी बल्खु चोक, बस पार्क, त्रिभुवन विश्वविद्यालय क्षेत्र र कुलेश्वर आसपासका घरहरूमा डेलिभरी गर्छौं।",
      "विद्यार्थी, परिवार र होस्टेलहरूले चामल, दाल, तेल, चाउचाउ, खाजा, सफाई सामान र ग्यास रिफिल एउटै झोलामा अर्डर गर्न सक्नुहुन्छ। सबै सामान मच्छेगाउँ पसलबाट तपाईंको ढोकामै पुग्छ।",
    ],
    landmarks_en: [
      "Balkhu Chowk",
      "Balkhu Bus Park",
      "Tribhuvan University side",
      "Kuleshwor",
    ],
    landmarks_ne: [
      "बल्खु चोक",
      "बल्खु बस पार्क",
      "त्रिभुवन विश्वविद्यालय क्षेत्र",
      "कुलेश्वर",
    ],
    faqs_en: [
      {
        q: "Which parts of Balkhu do you deliver to?",
        a: "We deliver around Balkhu Chowk, the bus park, the TU side and Kuleshwor. Drop your exact pin at checkout so the fee is calculated correctly.",
      },
      {
        q: "Can students order small everyday items?",
        a: "Yes. There is no separate minimum for Balkhu. You can order a single item or a full month's groceries.",
      },
      {
        q: "Do you deliver gas cylinders to Balkhu?",
        a: "Yes. LPG refills can be added to your order with empty cylinder exchange on delivery.",
      },
    ],
    faqs_ne: [
      {
        q: "बल्खुको कुन-कुन भागमा डेलिभरी हुन्छ?",
        a: "बल्खु चोक, बस पार्क, विश्वविद्यालय क्षेत्र र कुलेश्वर आसपास डेलिभरी हुन्छ। शुल्क ठीकसँग गणना हुन चेकआउटमा सही पिन राख्नुहोस्।",
      },
      {
        q: "विद्यार्थीले सानो दैनिक सामान अर्डर गर्न सक्छन्?",
        a: "सक्छन्। बल्खुका लागि छुट्टै न्यूनतम अर्डर छैन। एउटा सामान वा महिनाभरको किराना जे पनि अर्डर गर्न सकिन्छ।",
      },
      {
        q: "बल्खुमा ग्यास सिलिन्डर डेलिभरी हुन्छ?",
        a: "हुन्छ। ग्यास रिफिल अर्डरसँगै थप्न सकिन्छ, डेलिभरीमा खाली सिलिन्डर साटिन्छ।",
      },
    ],
  },
  {
    slug: "kalimati",
    name_en: "Kalimati",
    name_ne: "कालिमाटी",
    title_en: "Grocery Home Delivery in Kalimati | Kalki Store",
    title_ne: "कालिमाटीमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and household essentials to Kalimati, Teku and Khicha Pokhari. Order online, pay cash or QR.",
    description_ne:
      "कल्की स्टोरले कालिमाटी, टेकु र खिचा पोखरीमा किराना, ग्यास, चामल र घरायसी सामान डेलिभरी गर्छ। अनलाइन अर्डर, नगद वा QR भुक्तानी।",
    intro_en: [
      "Kalimati is known for its vegetable market, but the surrounding neighbourhood also needs rice, dal, oil, gas and cleaning supplies delivered home. We cover homes around Kalimati Chowk, the market area, Teku and Khicha Pokhari.",
      "Our Machhegaun shop is about six kilometres away, so a delivery saves you the trip across the river with heavy bags. Order online and pay cash or by QR when it arrives.",
    ],
    intro_ne: [
      "कालिमाटी तरकारी बजारका लागि चिनिन्छ, तर आसपासका घरहरूलाई पनि चामल, दाल, तेल, ग्यास र सफाई सामान घरैमा चाहिन्छ। कालिमाटी चोक, बजार क्षेत्र, टेकु र खिचा पोखरी आसपासका घरहरूमा डेलिभरी गर्छौं।",
      "हाम्रो मच्छेगाउँ पसल करिब छ किलोमिटर टाढा छ, त्यसैले डेलिभरीले नदी तारेर भारी झोला बोक्नु पर्दैन। अनलाइन अर्डर गर्नुहोस्, सामान आएपछि नगद वा QR बाट तिर्नुहोस्।",
    ],
    landmarks_en: [
      "Kalimati Chowk",
      "Kalimati vegetable market",
      "Teku",
      "Khicha Pokhari",
    ],
    landmarks_ne: [
      "कालिमाटी चोक",
      "कालिमाटी तरकारी बजार",
      "टेकु",
      "खिचा पोखरी",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Kalimati and Teku?",
        a: "Yes. Kalimati, Teku and Khicha Pokhari are inside our {radius} km delivery area. Drop your pin at checkout to see the exact fee.",
      },
      {
        q: "Can I order rice, dal and oil together?",
        a: "Yes. Combine staples, snacks, cleaning products and gas in one order and pay a single delivery fee.",
      },
      {
        q: "What if my house is in a narrow lane?",
        a: "Add a landmark such as Kalimati Chowk, Teku or Khicha Pokhari and share your pin on WhatsApp after ordering so the rider finds you quickly.",
      },
    ],
    faqs_ne: [
      {
        q: "कालिमाटी र टेकुमा डेलिभरी हुन्छ?",
        a: "हुन्छ। कालिमाटी, टेकु र खिचा पोखरी हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र पर्छन्। ठ्याक्कै शुल्क हेर्न चेकआउटमा पिन राख्नुहोस्।",
      },
      {
        q: "चामल, दाल र तेल सँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। दैनिक किराना, खाजा, सफाई सामान र ग्यास एउटै अर्डरमा राख्नुहोस्, एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "घर साँघुरो गल्लीमा भए के गर्ने?",
        a: "कालिमाटी चोक, टेकु वा खिचा पोखरीजस्तो चिनारी थप्नुहोस् र अर्डरपछि WhatsApp मा पिन पठाउनुहोस्, राइडरले छिटो भेट्टाउँछ।",
      },
    ],
  },
  {
    slug: "swayambhu",
    name_en: "Swayambhu",
    name_ne: "स्वयम्भू",
    title_en: "Grocery Home Delivery in Swayambhu | Kalki Store",
    title_ne: "स्वयम्भूमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials around Swayambhu, Bijeshwori, Kimdol and the Ring Road. Cash or QR payment.",
    description_ne:
      "कल्की स्टोरले स्वयम्भू, बिजेश्वरी, किम्दोल र रिङ रोड आसपास किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ। नगद वा QR भुक्तानी।",
    intro_en: [
      "Swayambhu's hillside lanes can be a long climb with heavy shopping bags. We deliver to homes around Swayambhunath, Bijeshwori, Kimdol and the Ring Road side so your groceries come up the hill instead of you carrying them.",
      "Order rice, dal, oil, spices, snacks, personal care and LPG refills online from our Machhegaun shop. We are roughly six kilometres away, comfortably inside our {radius} km delivery area.",
    ],
    intro_ne: [
      "स्वयम्भूका डाँडाका गल्लीहरू भारी झोलासँग चढ्न निकै गाह्रो हुन्छ। हामी स्वयम्भूनाथ, बिजेश्वरी, किम्दोल र रिङ रोड क्षेत्रका घरहरूमा डेलिभरी गर्छौं, त्यसैले सामान तपाईंको ढोकामै आउँछ।",
      "मच्छेगाउँ पसलबाट चामल, दाल, तेल, मसला, खाजा, व्यक्तिगत सामान र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्। हामी करिब छ किलोमिटर टाढा छौं, {radius} किमी डेलिभरी क्षेत्रभित्र आरामसँग पर्छ।",
    ],
    landmarks_en: [
      "Swayambhunath Stupa",
      "Bijeshwori",
      "Kimdol",
      "Swayambhu Ring Road",
    ],
    landmarks_ne: [
      "स्वयम्भूनाथ स्तूप",
      "बिजेश्वरी",
      "किम्दोल",
      "स्वयम्भू रिङ रोड",
    ],
    faqs_en: [
      {
        q: "Do you deliver around Swayambhu?",
        a: "Yes. We deliver around Swayambhunath, Bijeshwori, Kimdol and the Ring Road side within our {radius} km delivery area.",
      },
      {
        q: "Can you deliver to the top of the hill?",
        a: "Add your exact pin at checkout. If your address is reachable by road, the rider brings the order to your door.",
      },
      {
        q: "Can I pay cash on delivery?",
        a: "Yes. Cash on delivery and QR payment with eSewa or your banking app are both accepted.",
      },
    ],
    faqs_ne: [
      {
        q: "स्वयम्भू आसपास डेलिभरी हुन्छ?",
        a: "हुन्छ। स्वयम्भूनाथ, बिजेश्वरी, किम्दोल र रिङ रोड क्षेत्रमा हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र डेलिभरी हुन्छ।",
      },
      {
        q: "डाँडाको माथिसम्म डेलिभरी हुन्छ?",
        a: "चेकआउटमा सही पिन राख्नुहोस्। तपाईंको ठेगानासम्म सडक पुग्छ भने राइडर सामान ढोकासम्म ल्याउँछ।",
      },
      {
        q: "सामान आएपछि नगद तिर्न सकिन्छ?",
        a: "सकिन्छ। सामान आएपछि नगद र eSewa/बैंक एपको QR दुवै भुक्तानी स्वीकार गरिन्छ।",
      },
    ],
  },
  {
    slug: "jawalakhel",
    name_en: "Jawalakhel",
    name_ne: "जावलाखेल",
    title_en: "Grocery Home Delivery in Jawalakhel | Kalki Store",
    title_ne: "जावलाखेलमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas, rice and household essentials for home delivery in Jawalakhel, Pulchowk and Kupondole. Cash or QR payment.",
    description_ne:
      "जावलाखेल, पुल्चोक र कुपन्डोलमा किराना, ग्यास, चामल र घरायसी सामान घरैमा डेलिभरी। अनलाइन अर्डर, नगद वा QR भुक्तानी।",
    intro_en: [
      "Jawalakhel is one of our main Lalitpur stops. We deliver to homes and apartments around Jawalakhel Chowk, the Central Zoo side, Pulchowk and nearby lanes.",
      "Our Machhegaun shop is around seven kilometres away, so everything from a weekly grocery run to a single gas refill can be ordered online and brought to your door within our {radius} km delivery area.",
    ],
    intro_ne: [
      "जावलाखेल हाम्रो ललितपुरतर्फको प्रमुख डेलिभरी क्षेत्र हो। जावलाखेल चोक, केन्द्रीय चिडियाखाना क्षेत्र, पुल्चोक र नजिकका गल्लीहरूका घर र अपार्टमेन्टमा डेलिभरी गर्छौं।",
      "हाम्रो मच्छेगाउँ पसल करिब सात किलोमिटर टाढा छ, त्यसैले साप्ताहिक किरानादेखि एउटा ग्यास रिफिलसम्म अनलाइन अर्डर गरी {radius} किमी डेलिभरी क्षेत्रभित्र ढोकामै मगाउन सक्नुहुन्छ।",
    ],
    landmarks_en: [
      "Jawalakhel Chowk",
      "Central Zoo side",
      "Pulchowk",
      "Kupondole",
    ],
    landmarks_ne: [
      "जावलाखेल चोक",
      "केन्द्रीय चिडियाखाना क्षेत्र",
      "पुल्चोक",
      "कुपन्डोल",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Jawalakhel and Pulchowk?",
        a: "Yes. Jawalakhel, Pulchowk, Kupondole and nearby Lalitpur lanes are inside our {radius} km delivery area.",
      },
      {
        q: "Can I order LPG gas for a Jawalakhel apartment?",
        a: "Yes. Add the refill to your basket and keep the empty cylinder ready. Mention your apartment floor in the delivery note.",
      },
      {
        q: "How do I pay for a Jawalakhel delivery?",
        a: "Pay cash on delivery or by QR using eSewa or your banking app. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "जावलाखेल र पुल्चोकमा डेलिभरी हुन्छ?",
        a: "हुन्छ। जावलाखेल, पुल्चोक, कुपन्डोल र नजिकका ललितपुर गल्लीहरू हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र पर्छन्।",
      },
      {
        q: "जावलाखेलको अपार्टमेन्टमा ग्यास अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। रिफिल झोलामा राख्नुहोस् र खाली सिलिन्डर तयार राख्नुहोस्। डेलिभरी नोटमा अपार्टमेन्टको तला उल्लेख गर्नुहोस्।",
      },
      {
        q: "जावलाखेल डेलिभरीको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },
  {
    slug: "lagankhel",
    name_en: "Lagankhel",
    name_ne: "लगनखेल",
    title_en: "Grocery Home Delivery in Lagankhel | Kalki Store",
    title_ne: "लगनखेलमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials around Lagankhel, Patan Durbar Square and Mangal Bazaar in Lalitpur.",
    description_ne:
      "कल्की स्टोरले ललितपुरको लगनखेल, पाटन दरबार क्षेत्र र मंगलबजार आसपास किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ।",
    intro_en: [
      "We deliver across Patan from our Machhegaun shop, covering homes around Lagankhel Bus Park, Patan Durbar Square, Mangal Bazaar and Patan Hospital.",
      "The old town's narrow lanes are easier on foot than with heavy rice sacks and gas cylinders. Order online and our rider brings your groceries to your door in Lalitpur.",
    ],
    intro_ne: [
      "हामी मच्छेगाउँ पसलबाट पाटनभरि डेलिभरी गर्छौं, लगनखेल बस पार्क, पाटन दरबार क्षेत्र, मंगलबजार र पाटन अस्पताल आसपासका घरहरू समेटेर।",
      "पुरानो सहरका साँघुरा गल्लीमा चामलको बोरा र ग्यास सिलिन्डर बोकेर हिँड्नुभन्दा अनलाइन अर्डर गर्नु सजिलो छ। अर्डर गर्नुहोस्, राइडरले ललितपुरमा तपाईंको ढोकासम्म पुर्‍याउँछ।",
    ],
    landmarks_en: [
      "Lagankhel Bus Park",
      "Patan Durbar Square",
      "Mangal Bazaar",
      "Patan Hospital",
    ],
    landmarks_ne: [
      "लगनखेल बस पार्क",
      "पाटन दरबार क्षेत्र",
      "मंगलबजार",
      "पाटन अस्पताल",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Patan and Lagankhel?",
        a: "Yes. We deliver around Lagankhel, Patan Durbar Square, Mangal Bazaar and Patan Hospital within our {radius} km delivery area.",
      },
      {
        q: "Can I order gas in Lagankhel?",
        a: "Yes. Add the LPG refill to your basket and keep your empty cylinder ready for exchange on delivery.",
      },
      {
        q: "How much is delivery to Lagankhel?",
        a: "The fee depends on the distance from our Machhegaun shop to your pin. Enter your location at checkout to see the exact amount.",
      },
    ],
    faqs_ne: [
      {
        q: "पाटन र लगनखेलमा डेलिभरी हुन्छ?",
        a: "हुन्छ। लगनखेल, पाटन दरबार क्षेत्र, मंगलबजार र पाटन अस्पताल आसपास हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र डेलिभरी हुन्छ।",
      },
      {
        q: "लगनखेलमा ग्यास अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। ग्यास रिफिल झोलामा राख्नुहोस् र डेलिभरीमा साट्न खाली सिलिन्डर तयार राख्नुहोस्।",
      },
      {
        q: "लगनखेलसम्म डेलिभरी शुल्क कति हुन्छ?",
        a: "शुल्क मच्छेगाउँ पसलदेखि तपाईंको पिनसम्मको दूरी अनुसार हुन्छ। ठ्याक्कै रकम हेर्न चेकआउटमा आफ्नो स्थान राख्नुहोस्।",
      },
    ],
  },
  {
    slug: "kupondole",
    name_en: "Kupondole",
    name_ne: "कुपन्डोल",
    title_en: "Grocery Home Delivery in Kupondole | Kalki Store",
    title_ne: "कुपन्डोलमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas, rice and household essentials for home delivery in Kupondole, Jhamsikhel and Sanepa. Cash or QR payment.",
    description_ne:
      "कुपन्डोल, झम्सिखेल र सानेपामा किराना, ग्यास, चामल र घरायसी सामान घरैमा डेलिभरी। अनलाइन अर्डर, नगद वा QR भुक्तानी।",
    intro_en: [
      "Kupondole, Jhamsikhel and Sanepa are full of families and apartments that would rather not spend an evening carrying groceries home. We deliver around Kupondole Heights, Jhamsikhel and the Bagmati bridge side.",
      "Order rice, dal, oil, spices, snacks, cleaning supplies and gas refills from our Machhegaun shop. We are about seven kilometres away, well inside our {radius} km delivery area.",
    ],
    intro_ne: [
      "कुपन्डोल, झम्सिखेल र सानेपामा धेरै परिवार र अपार्टमेन्ट छन्, जसलाई साँझ भारी झोला बोकेर घर फर्कनुभन्दा अर्डर गर्नु सजिलो लाग्छ। कुपन्डोल हाइट्स, झम्सिखेल र बागमती पुल क्षेत्र आसपास डेलिभरी गर्छौं।",
      "मच्छेगाउँ पसलबाट चामल, दाल, तेल, मसला, खाजा, सफाई सामान र ग्यास रिफिल अर्डर गर्नुहोस्। हामी करिब सात किलोमिटर टाढा छौं, {radius} किमी डेलिभरी क्षेत्रभित्र राम्ररी पर्छ।",
    ],
    landmarks_en: [
      "Kupondole Heights",
      "Jhamsikhel",
      "Sanepa",
      "Bagmati bridge",
    ],
    landmarks_ne: [
      "कुपन्डोल हाइट्स",
      "झम्सिखेल",
      "सानेपा",
      "बागमती पुल",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Kupondole and Jhamsikhel?",
        a: "Yes. Kupondole, Jhamsikhel and Sanepa are inside our {radius} km delivery area. Drop your pin at checkout to confirm.",
      },
      {
        q: "Can I get groceries delivered to my apartment?",
        a: "Yes. Add your building name and floor in the delivery note so the rider can bring the order straight to your door.",
      },
      {
        q: "Do you deliver gas cylinders to Kupondole?",
        a: "Yes. LPG refills are delivered with empty cylinder exchange on arrival.",
      },
    ],
    faqs_ne: [
      {
        q: "कुपन्डोल र झम्सिखेलमा डेलिभरी हुन्छ?",
        a: "हुन्छ। कुपन्डोल, झम्सिखेल र सानेपा हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र पर्छन्। पुष्टि गर्न चेकआउटमा पिन राख्नुहोस्।",
      },
      {
        q: "अपार्टमेन्टमा सामान डेलिभरी हुन्छ?",
        a: "हुन्छ। डेलिभरी नोटमा भवनको नाम र तला लेख्नुहोस्, राइडरले सामान सिधै ढोकासम्म ल्याउँछ।",
      },
      {
        q: "कुपन्डोलमा ग्यास सिलिन्डर डेलिभरी हुन्छ?",
        a: "हुन्छ। ग्यास रिफिल डेलिभरीमा खाली सिलिन्डर साटिन्छ।",
      },
    ],
  },
  {
    slug: "baneshwor",
    name_en: "Baneshwor",
    name_ne: "बानेश्वर",
    title_en: "Grocery Home Delivery in Baneshwor | Kalki Store",
    title_ne: "बानेश्वरमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials to New Baneshwor, Old Baneshwor, Tinkune and Maitighar. Cash or QR payment.",
    description_ne:
      "कल्की स्टोरले नयाँ बानेश्वर, पुरानो बानेश्वर, टिंकुने र माइतीघरमा किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ। नगद वा QR भुक्तानी।",
    intro_en: [
      "Baneshwor is one of the busiest parts of Kathmandu, and we deliver to homes and offices around New Baneshwor Chowk, Old Baneshwor, Tinkune and Maitighar.",
      "Skip the evening shop after work. Order rice, dal, cooking oil, snacks, cleaning supplies and LPG refills online and have them brought from our Machhegaun shop within our {radius} km delivery area.",
    ],
    intro_ne: [
      "बानेश्वर काठमाडौंको व्यस्त क्षेत्र हो, हामी नयाँ बानेश्वर चोक, पुरानो बानेश्वर, टिंकुने र माइतीघर आसपासका घर र अफिसहरूमा डेलिभरी गर्छौं।",
      "कामपछि साँझ पसल जानु पर्दैन। चामल, दाल, तेल, खाजा, सफाई सामान र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्, मच्छेगाउँ पसलबाट {radius} किमी डेलिभरी क्षेत्रभित्र घरैमा ल्याइदिन्छौं।",
    ],
    landmarks_en: [
      "New Baneshwor Chowk",
      "Old Baneshwor",
      "Tinkune",
      "Maitighar",
    ],
    landmarks_ne: [
      "नयाँ बानेश्वर चोक",
      "पुरानो बानेश्वर",
      "टिंकुने",
      "माइतीघर",
    ],
    faqs_en: [
      {
        q: "Do you deliver in New Baneshwor and Old Baneshwor?",
        a: "Yes. New Baneshwor, Old Baneshwor, Tinkune and Maitighar are inside our {radius} km delivery area. Drop your pin at checkout for the exact fee.",
      },
      {
        q: "Can I order groceries to my office in Baneshwor?",
        a: "Yes. Enter the office address and a landmark in the delivery note, and choose a time when someone is there to receive the order.",
      },
      {
        q: "Is gas delivery available in Baneshwor?",
        a: "Yes. LPG refills are delivered with empty cylinder exchange on arrival.",
      },
    ],
    faqs_ne: [
      {
        q: "नयाँ र पुरानो बानेश्वरमा डेलिभरी हुन्छ?",
        a: "हुन्छ। नयाँ बानेश्वर, पुरानो बानेश्वर, टिंकुने र माइतीघर हाम्रो {radius} किमी डेलिभरी क्षेत्रभित्र पर्छन्। ठ्याक्कै शुल्क हेर्न चेकआउटमा पिन राख्नुहोस्।",
      },
      {
        q: "बानेश्वरको अफिसमा किराना अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। अफिसको ठेगाना र चिनारी डेलिभरी नोटमा लेख्नुहोस्, र कसैले सामान बुझ्ने समय छान्नुहोस्।",
      },
      {
        q: "बानेश्वरमा ग्यास डेलिभरी उपलब्ध छ?",
        a: "छ। ग्यास रिफिल डेलिभरीमा खाली सिलिन्डर साटिन्छ।",
      },
    ],
  },
  {
    slug: "koteshwor",
    name_en: "Koteshwor",
    name_ne: "कोटेश्वर",
    title_en: "Grocery Home Delivery in Koteshwor | Kalki Store",
    title_ne: "कोटेश्वरमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Kalki Store delivers groceries, LPG gas, rice and daily essentials to Koteshwor, Jadibuti, Tinkune and the Ring Road area. Cash or QR payment.",
    description_ne:
      "कल्की स्टोरले कोटेश्वर, जडिबुटी, टिंकुने र रिङ रोड क्षेत्रमा किराना, ग्यास, चामल र दैनिक सामान डेलिभरी गर्छ। नगद वा QR भुक्तानी।",
    intro_en: [
      "Koteshwor is a major junction on the Ring Road and still inside our delivery radius. We serve homes and shops around Koteshwor Chowk, Jadibuti, Tinkune and the airport side.",
      "Order groceries, rice, dal, oil, household cleaning supplies and LPG refills from our Machhegaun shop. Because the distance is close to ten kilometres, drop your pin at checkout to confirm coverage and see the fee.",
    ],
    intro_ne: [
      "कोटेश्वर रिङ रोडको प्रमुख चोक हो र हाम्रो डेलिभरी दायराभित्रै पर्छ। कोटेश्वर चोक, जडिबुटी, टिंकुने र विमानस्थल क्षेत्र आसपासका घर र पसलहरूमा सेवा दिन्छौं।",
      "मच्छेगाउँ पसलबाट किराना, चामल, दाल, तेल, सफाई सामान र ग्यास रिफिल अर्डर गर्नुहोस्। दूरी करिब दस किलोमिटर हुने भएकाले क्षेत्र पुष्टि र शुल्क हेर्न चेकआउटमा पिन राख्नुहोस्।",
    ],
    landmarks_en: [
      "Koteshwor Chowk",
      "Jadibuti",
      "Tinkune",
      "Ring Road",
    ],
    landmarks_ne: [
      "कोटेश्वर चोक",
      "जडिबुटी",
      "टिंकुने",
      "रिङ रोड",
    ],
    faqs_en: [
      {
        q: "Do you deliver in Koteshwor and Jadibuti?",
        a: "Yes, as long as your pin is within {radius} km of our Machhegaun shop. Drop your location at checkout and the checker will confirm.",
      },
      {
        q: "Can I combine rice, oil and gas in one Koteshwor order?",
        a: "Yes. Add everything to one basket and pay a single delivery fee based on the distance to your pin.",
      },
      {
        q: "How do I pay for a Koteshwor delivery?",
        a: "Pay cash on delivery or by QR with eSewa or your banking app. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "कोटेश्वर र जडिबुटीमा डेलिभरी हुन्छ?",
        a: "हुन्छ, तपाईंको पिन मच्छेगाउँ पसलबाट {radius} किमीभित्र भए। चेकआउटमा स्थान राख्नुहोस्, चेकरले पुष्टि गर्नेछ।",
      },
      {
        q: "कोटेश्वरको एउटै अर्डरमा चामल, तेल र ग्यास राख्न सकिन्छ?",
        a: "सकिन्छ। सबै सामान एउटै झोलामा राख्नुहोस्, तपाईंको पिनसम्मको दूरी अनुसार एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "कोटेश्वर डेलिभरीको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },
  {
    slug: "chabahil",
    name_en: "Chabahil",
    name_ne: "चाबहिल",
    title_en: "Grocery Home Delivery in Chabahil | Kalki Store",
    title_ne: "चाबहिलमा किराना होम डेलिभरी | Kalki Store",
    description_en:
      "Order groceries, LPG gas, rice and household essentials for home delivery in Chabahil, Gaushala, Dhumbarahi and near Pashupatinath.",
    description_ne:
      "चाबहिल, गौशाला, धुम्बाराही र पशुपतिनाथ आसपास किराना, ग्यास, चामल र घरायसी सामान घरैमा डेलिभरी। अनलाइन अर्डर।",
    intro_en: [
      "Chabahil is the northern edge of our regular delivery route. We deliver to homes around Chabahil Chowk, Gaushala, Dhumbarahi and the Pashupatinath side.",
      "If you live in the area, order rice, dal, oil, spices, snacks, cleaning products and LPG refills online from our Machhegaun shop. Check your pin at checkout to confirm you are inside our {radius} km delivery area.",
    ],
    intro_ne: [
      "चाबहिल हाम्रो नियमित डेलिभरी मार्गको उत्तरी छेउ हो। चाबहिल चोक, गौशाला, धुम्बाराही र पशुपतिनाथ क्षेत्र आसपासका घरहरूमा डेलिभरी गर्छौं।",
      "यही क्षेत्रमा बस्नुहुन्छ भने मच्छेगाउँ पसलबाट चामल, दाल, तेल, मसला, खाजा, सफाई सामान र ग्यास रिफिल अनलाइन अर्डर गर्नुहोस्। {radius} किमी डेलिभरी क्षेत्रभित्र पर्नुहुन्छ कि पुष्टि गर्न चेकआउटमा पिन राख्नुहोस्।",
    ],
    landmarks_en: [
      "Chabahil Chowk",
      "Gaushala",
      "Dhumbarahi",
      "Pashupatinath side",
    ],
    landmarks_ne: [
      "चाबहिल चोक",
      "गौशाला",
      "धुम्बाराही",
      "पशुपतिनाथ क्षेत्र",
    ],
    faqs_en: [
      {
        q: "Do you deliver all the way to Chabahil?",
        a: "Yes, if your pin is within {radius} km of our Machhegaun shop. Add your exact location at checkout and the checker will confirm before you order.",
      },
      {
        q: "Can I order gas in Chabahil?",
        a: "Yes. Add the LPG refill to your basket and keep the empty cylinder ready for exchange when the rider arrives.",
      },
      {
        q: "How much does delivery to Chabahil cost?",
        a: "The fee is based on the distance from our shop to your pin, shown at checkout before you place the order. Orders above the free-delivery amount pay no fee.",
      },
    ],
    faqs_ne: [
      {
        q: "चाबहिलसम्म डेलिभरी हुन्छ?",
        a: "हुन्छ, तपाईंको पिन मच्छेगाउँ पसलबाट {radius} किमीभित्र भए। अर्डर अघि चेकआउटमा सही स्थान राख्नुहोस्, चेकरले पुष्टि गर्नेछ।",
      },
      {
        q: "चाबहिलमा ग्यास अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। ग्यास रिफिल झोलामा राख्नुहोस् र राइडर आउँदा साट्न खाली सिलिन्डर तयार राख्नुहोस्।",
      },
      {
        q: "चाबहिलसम्म डेलिभरी शुल्क कति हुन्छ?",
        a: "शुल्क पसलदेखि तपाईंको पिनसम्मको दूरी अनुसार हुन्छ, अर्डर गर्नुअघि चेकआउटमा देखिन्छ। निःशुल्क डेलिभरी रकमभन्दा माथिको अर्डरमा शुल्क लाग्दैन।",
      },
    ],
  },
];

export function getLocalArea(slug: string): LocalArea | undefined {
  return LOCAL_AREAS.find((area) => area.slug === slug);
}

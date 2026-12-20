/**
 * Unique landing-page copy for the categories that matter most to households
 * (gas, rice, grocery, oil, cleaning, spices...).
 *
 * Category pages used to show only a product grid and a one-word heading,
 * which gave search engines almost nothing to rank for "gas delivery in
 * Kathmandu" or "rice home delivery Lalitpur". Keeping the copy here instead
 * of the database means it ships with the code, works in both locales and can
 * quote the live delivery radius with `{radius}` without a data migration.
 */

export interface CategoryFaq {
  q: string;
  a: string;
}

export interface CategoryContent {
  slug: string;
  heading_en: string;
  heading_ne: string;
  title_en: string;
  title_ne: string;
  description_en: string;
  description_ne: string;
  intro_en: string[];
  intro_ne: string[];
  faqs_en: CategoryFaq[];
  faqs_ne: CategoryFaq[];
}

export const CATEGORY_CONTENT: Record<string, CategoryContent> = {
  gas: {
    slug: "gas",
    heading_en: "LPG Gas Cylinder Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा ग्यास सिलिन्डर डेलिभरी",
    title_en: "LPG Gas Delivery in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा ग्यास डेलिभरी | Kalki Store",
    description_en:
      "Order LPG gas cylinder refills online with home delivery in Kathmandu & Lalitpur. Empty cylinder exchange within {radius} km of Machhegaun.",
    description_ne:
      "काठमाडौं र ललितपुरमा ग्यास सिलिन्डर रिफिल अनलाइन अर्डर गर्नुहोस्। मच्छेगाउँबाट {radius} किमीभित्र खाली सिलिन्डर साटेर घरैमा डेलिभरी।",
    intro_en: [
      "Running out of cooking gas? Kalki Store delivers LPG cylinder refills across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Add a refill to your basket with your weekly groceries and we bring it to your door.",
      "This is an exchange service: keep your empty cylinder ready when the rider arrives and hand it over as the full one is delivered. We stock Nepal Gas and Sai Baba Gas refills, and the price shown on each product is the refill price, not a new cylinder.",
    ],
    intro_ne: [
      "ग्यास सकिएर हैरान हुनुहुन्छ? कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि ग्यास सिलिन्डर रिफिल पुर्‍याउँछ। साप्ताहिक किरानासँगै रिफिल पनि झोलामा राख्नुहोस्, हामी तपाईंको ढोकामै ल्याइदिन्छौं।",
      "यो साटासाट सेवा हो: राइडर आउँदा खाली सिलिन्डर तयार राख्नुहोस् र नयाँ सिलिन्डर लिँदा खाली सिलिन्डर बुझाउनुहोस्। हामीसँग नेपाल ग्यास र साई बाबा ग्यासका रिफिल छन्, र प्रत्येक सामानमा देखाइएको मूल्य रिफिलको हो, नयाँ सिलिन्डरको होइन।",
    ],
    faqs_en: [
      {
        q: "Do you exchange the empty gas cylinder?",
        a: "Yes. Hand your empty cylinder to the rider when the refill arrives. The price listed is for the refill, not a new cylinder.",
      },
      {
        q: "Which areas do you deliver gas to?",
        a: "We deliver LPG refills across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, including Kirtipur, Balkhu, Kalanki, Patan, Jawalakhel and Baneshwor. Drop your pin at checkout to confirm your address.",
      },
      {
        q: "How do I pay for a gas refill?",
        a: "Pay cash on delivery or by QR with eSewa or your banking app. For QR orders, submit the transaction ID after paying and the store verifies it.",
      },
    ],
    faqs_ne: [
      {
        q: "खाली ग्यास सिलिन्डर साटिन्छ?",
        a: "साटिन्छ। रिफिल आउँदा राइडरलाई खाली सिलिन्डर बुझाउनुहोस्। देखाइएको मूल्य रिफिलको हो, नयाँ सिलिन्डरको होइन।",
      },
      {
        q: "ग्यास कहाँ-कहाँ डेलिभरी हुन्छ?",
        a: "मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि ग्यास रिफिल डेलिभरी हुन्छ, जस्तै कीर्तिपुर, बल्खु, कलंकी, पाटन, जावलाखेल र बानेश्वर। चेकआउटमा पिन राखेर आफ्नो ठेगाना पुष्टि गर्नुहोस्।",
      },
      {
        q: "ग्यास रिफिलको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। QR अर्डरमा भुक्तानीपछि ट्रान्ज्याक्सन आईडी पठाउनुहोस्, पसलले रुजु गर्छ।",
      },
    ],
  },

  rice: {
    slug: "rice",
    heading_en: "Rice Home Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा चामल घरैमा डेलिभरी",
    title_en: "Rice Online Delivery in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा चामल डेलिभरी | Kalki Store",
    description_en:
      "Buy Basmati, Taichin, Jeera and daily rice online in Kathmandu & Lalitpur. Home delivery within {radius} km of Machhegaun, cash or QR payment.",
    description_ne:
      "बासमती, ताइचिन, जिरा र दैनिक चामल काठमाडौं र ललितपुरमा अनलाइन किन्नुहोस्। मच्छेगाउँबाट {radius} किमीभित्र घरैमा डेलिभरी, नगद वा QR भुक्तानी।",
    intro_en: [
      "Rice is the heaviest part of a weekly shop, so let us carry it. Kalki Store stocks Basmati, Taichin, Jeera, Meenbhog and everyday rice in small packs and 25 kg sacks, delivered to homes across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop.",
      "Order a single bag or combine it with dal, cooking oil, ghee and spices in one delivery. Prices are shown per pack or sack so you can compare brands before you order, and you can pay cash on delivery or by QR.",
    ],
    intro_ne: [
      "साप्ताहिक किनमेलमा सबैभन्दा भारी सामान चामल नै हुन्छ, त्यसैले बोक्ने चिन्ता हामीलाई दिनुहोस्। कल्की स्टोरमा बासमती, ताइचिन, जिरा, मीनभोग र दैनिक चामल सानो प्याकदेखि २५ किलोको बोरासम्म पाइन्छ, जुन मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरका घरहरूमा पुर्‍याइन्छ।",
      "एउटा बोरा मात्र वा दाल, तेल, घ्यू र मसलासँगै एउटै डेलिभरीमा अर्डर गर्नुहोस्। प्रत्येक प्याक वा बोराको मूल्य देखाइएको हुन्छ, अर्डर अघि ब्रान्ड तुलना गर्न सक्नुहुन्छ, र नगद वा QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Can you deliver a 25 kg rice sack to my home?",
        a: "Yes. We deliver 25 kg rice sacks and smaller packs across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Drop your pin at checkout to see the delivery fee.",
      },
      {
        q: "Which rice varieties do you stock?",
        a: "We carry Basmati, Taichin, Jeera, Meenbhog, Ashiyana, Pearl and other everyday rice. Availability is shown live on each product page.",
      },
      {
        q: "How is the delivery fee calculated for rice?",
        a: "The fee depends on the distance from our Machhegaun shop to your delivery pin. Orders above the free-delivery amount are delivered free within our area.",
      },
    ],
    faqs_ne: [
      {
        q: "२५ किलोको चामल बोरा घरमै डेलिभरी हुन्छ?",
        a: "हुन्छ। मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा २५ किलोको बोरा र साना प्याक दुवै डेलिभरी हुन्छ। चेकआउटमा पिन राखेर डेलिभरी शुल्क हेर्नुहोस्।",
      },
      {
        q: "कुन-कुन चामल पाइन्छ?",
        a: "बासमती, ताइचिन, जिरा, मीनभोग, आशियाना, पर्ल र अन्य दैनिक चामल पाइन्छ। कुन सामान उपलब्ध छ भन्ने प्रत्येक सामानको पेजमा देखिन्छ।",
      },
      {
        q: "चामलको डेलिभरी शुल्क कसरी गणना हुन्छ?",
        a: "शुल्क मच्छेगाउँ पसलदेखि तपाईंको डेलिभरी पिनसम्मको दूरी अनुसार हुन्छ। निःशुल्क डेलिभरी रकमभन्दा माथिको अर्डरमा हाम्रो क्षेत्रभित्र शुल्क लाग्दैन।",
      },
    ],
  },

  grocery: {
    slug: "grocery",
    heading_en: "Grocery Home Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा किराना घरैमा डेलिभरी",
    title_en: "Grocery Home Delivery in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा किराना डेलिभरी | Kalki Store",
    description_en:
      "Shop dal, flour, sugar, salt, tea and everyday groceries online. Delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "दाल, पिठो, चिनी, नुन, चिया र दैनिक किराना अनलाइन किन्नुहोस्। मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा घरैमा डेलिभरी।",
    intro_en: [
      "This is the everyday aisle of Kalki Store: lentils (dal), rajma, chana, mung, besan, flour, sugar, salt, tea, packaged staples and the small essentials a Nepali kitchen runs on. Order everything for the week in one basket and we pack it at our Machhegaun shop.",
      "We deliver groceries across Kathmandu and Lalitpur within {radius} km of the shop, including Kirtipur, Balkhu, Kalanki, Patan, Jawalakhel, Baneshwor and Chabahil. Pay cash on delivery or by QR with eSewa or your bank app.",
    ],
    intro_ne: [
      "यो कल्की स्टोरको दैनिक किराना खण्ड हो: दाल (मसुरो, मुङ, मिक्स, छाना), राजमा, चना, बेसन, पिठो, चिनी, नुन, चिया, प्याकेज सामान र नेपाली भान्सालाई चाहिने साना आवश्यकता। हप्ताभरको सबै सामान एउटै झोलामा अर्डर गर्नुहोस्, हामी मच्छेगाउँ पसलमा प्याक गर्छौं।",
      "हामी मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि किराना डेलिभरी गर्छौं, जस्तै कीर्तिपुर, बल्खु, कलंकी, पाटन, जावलाखेल, बानेश्वर र चाबहिल। सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you sell dal and other daily staples?",
        a: "Yes. We stock masuro dal, mung dal, mix dal, chana dal, rajma, chana, besan, flour, sugar, salt and tea alongside other everyday groceries. Search the shop or browse this page to see live prices.",
      },
      {
        q: "Can I combine groceries with gas or rice in one order?",
        a: "Yes. Add groceries, rice, cooking oil and an LPG refill to the same basket and pay one delivery fee based on the distance to your pin.",
      },
      {
        q: "Where do you deliver groceries?",
        a: "Across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Enter your location at checkout to confirm that you are inside the delivery area.",
      },
    ],
    faqs_ne: [
      {
        q: "दाल र दैनिक किराना पाइन्छ?",
        a: "पाइन्छ। मसुरो दाल, मुङ दाल, मिक्स दाल, छाना दाल, राजमा, चना, बेसन, पिठो, चिनी, नुन र चिया अन्य दैनिक किरानासँगै पाइन्छ। पसलमा खोज्नुहोस् वा यही पेजमा ताजा मूल्य हेर्नुहोस्।",
      },
      {
        q: "किरानासँगै ग्यास वा चामल एउटै अर्डरमा मगाउन सकिन्छ?",
        a: "सकिन्छ। किराना, चामल, तेल र ग्यास रिफिल एउटै झोलामा राख्नुहोस्, तपाईंको पिनसम्मको दूरी अनुसार एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "किराना कहाँ-कहाँ डेलिभरी हुन्छ?",
        a: "मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि डेलिभरी हुन्छ। आफ्नो स्थान चेकआउटमा राखेर डेलिभरी क्षेत्रभित्र पर्छ कि पर्दैन पुष्टि गर्नुहोस्।",
      },
    ],
  },

  "oil-ghee": {
    slug: "oil-ghee",
    heading_en: "Cooking Oil & Ghee Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा तेल र घ्यू डेलिभरी",
    title_en: "Oil & Ghee Delivery in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा तेल र घ्यू डेलिभरी | Kalki Store",
    description_en:
      "Order sunflower, mustard and vegetable cooking oil plus pure ghee online. Home delivery in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "सूर्यमुखी, तोरी र भेजिटेबल तेल तथा शुद्ध घ्यू अनलाइन अर्डर गर्नुहोस्। मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा घरैमा डेलिभरी।",
    intro_en: [
      "Cooking oil and ghee are heavy, spill-prone and easy to forget until the kitchen is empty. Kalki Store keeps sunflower, mustard, soybean and vegetable oils in 1 L bottles to 5 L jars, plus pure ghee and vanaspati, delivered to your door across Kathmandu and Lalitpur.",
      "Order within {radius} km of our Machhegaun shop and we bring the bottles carefully packed with the rest of your groceries. Cash on delivery and QR payment are both accepted.",
    ],
    intro_ne: [
      "तेल र घ्यू भारी हुन्छन्, पोखिने डर हुन्छ र भान्सा सकिएपछि मात्र सम्झनामा आउँछन्। कल्की स्टोरमा सूर्यमुखी, तोरी, भटमास र भेजिटेबल तेल १ लिटरदेखि ५ लिटरको जारसम्म, साथै शुद्ध घ्यू र वनस्पति पाइन्छ, जुन काठमाडौं र ललितपुरभरि घरैमा पुर्‍याइन्छ।",
      "मच्छेगाउँ पसलबाट {radius} किमीभित्र अर्डर गर्नुहोस्, हामी अन्य किरानासँगै होसियारीसाथ प्याक गरेर तेल ल्याइदिन्छौं। नगद र QR दुवै भुक्तानी स्वीकार गरिन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver 5 litre cooking oil jars?",
        a: "Yes. We deliver 1 L, 2 L and 5 L oil jars within {radius} km of our Machhegaun shop, along with ghee tins and smaller packs.",
      },
      {
        q: "Which cooking oils do you stock?",
        a: "We carry sunflower, mustard, soybean and blended vegetable oils from popular Nepali and Indian brands. Live prices and stock are shown on each product card.",
      },
      {
        q: "Is ghee available for delivery?",
        a: "Yes. Pure ghee and vanaspati ghee are listed in this category and can be delivered with your regular grocery order.",
      },
    ],
    faqs_ne: [
      {
        q: "५ लिटरको तेल जार डेलिभरी हुन्छ?",
        a: "हुन्छ। मच्छेगाउँ पसलबाट {radius} किमीभित्र १ लिटर, २ लिटर र ५ लिटरको तेल जार, साथै घ्यूको टिन र साना प्याक डेलिभरी हुन्छ।",
      },
      {
        q: "कुन-कुन तेल पाइन्छ?",
        a: "लोकप्रिय नेपाली र भारतीय ब्रान्डका सूर्यमुखी, तोरी, भटमास र मिश्रित भेजिटेबल तेल पाइन्छ। ताजा मूल्य र स्टक प्रत्येक सामानको कार्डमा देखिन्छ।",
      },
      {
        q: "घ्यू पनि डेलिभरी हुन्छ?",
        a: "हुन्छ। शुद्ध घ्यू र वनस्पति घ्यू यही श्रेणीमा छन् र नियमित किराना अर्डरसँगै डेलिभरी हुन्छ।",
      },
    ],
  },

  "household-cleaning": {
    slug: "household-cleaning",
    heading_en: "Household & Cleaning Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा घरायसी र सफाई सामान डेलिभरी",
    title_en: "Household & Cleaning in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा घरायसी र सफाई सामान | Kalki Store",
    description_en:
      "Detergent, dishwash, floor cleaner, tissue, brooms and household essentials delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "डिटर्जेन्ट, भाँडा सफा गर्ने, फ्लोर क्लिनर, टिस्यु, कुचो र घरायसी सामान मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Detergent powder, dishwash bars and liquid, floor and toilet cleaners, tissue rolls, garbage bags, brooms and mops: the things every household restocks every month. Order them online and skip carrying bulky packs home.",
      "Kalki Store delivers household and cleaning supplies across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Mix them with your groceries in one order and pay cash or by QR on delivery.",
    ],
    intro_ne: [
      "डिटर्जेन्ट पाउडर, भाँडा धुने साबुन र लिक्विड, फ्लोर र ट्वाइलेट क्लिनर, टिस्यु रोल, फोहोरको झोला, कुचो र पोछा: हरेक घरले महिनैपिच्छे किन्ने सामान। अनलाइन अर्डर गर्नुहोस्, ठूला प्याक बोक्नु पर्दैन।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि घरायसी र सफाई सामान डेलिभरी गर्छ। किरानासँगै एउटै अर्डरमा राख्नुहोस्, डेलिभरीमा नगद वा QR बाट भुक्तानी गर्नुहोस्।",
    ],
    faqs_en: [
      {
        q: "Can I order cleaning supplies with my groceries?",
        a: "Yes. Household and cleaning products can be added to the same basket as food and gas, and you pay a single delivery fee based on distance.",
      },
      {
        q: "Do you deliver bulky items like brooms and mops?",
        a: "Yes. Brooms, mops, buckets and large detergent packs are delivered to your door within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Which cleaning brands do you carry?",
        a: "We stock popular detergent, dishwash, floor cleaner, toilet cleaner and tissue brands. The live catalogue on this page shows what is in stock today.",
      },
    ],
    faqs_ne: [
      {
        q: "किरानासँगै सफाई सामान पनि अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। घरायसी र सफाई सामान खानेकुरा र ग्याससँगै एउटै झोलामा राख्न सकिन्छ, दूरी अनुसार एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "कुचो र पोछाजस्ता ठूला सामान डेलिभरी हुन्छ?",
        a: "हुन्छ। कुचो, पोछा, बाल्टिन र ठूला डिटर्जेन्ट प्याक मच्छेगाउँ पसलबाट {radius} किमीभित्र तपाईंको ढोकासम्म पुग्छ।",
      },
      {
        q: "कुन-कुन सफाई ब्रान्ड पाइन्छ?",
        a: "लोकप्रिय डिटर्जेन्ट, भाँडा धुने, फ्लोर क्लिनर, ट्वाइलेट क्लिनर र टिस्यु ब्रान्ड पाइन्छ। आज के स्टकमा छ भन्ने यही पेजको क्याटलगमा देखिन्छ।",
      },
    ],
  },

  "spices-masala": {
    slug: "spices-masala",
    heading_en: "Spices & Masala Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा मसाला डेलिभरी",
    title_en: "Spices & Masala Online in Kathmandu & Lalitpur | Kalki",
    title_ne: "काठमाडौं र ललितपुरमा मसाला अनलाइन | Kalki Store",
    description_en:
      "Buy turmeric, chilli, cumin, coriander, garam masala and Nepali spice blends online. Delivered in Kathmandu & Lalitpur within {radius} km.",
    description_ne:
      "बेसार, खुर्सानी, जीरा, धनियाँ, गरम मसाला र नेपाली मसाला मिश्रण अनलाइन किन्नुहोस्। मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "From turmeric, chilli and cumin to garam masala, meat masala and momo spice mixes, this aisle covers the flavours of a Nepali kitchen. Buy single spices or top up your whole masala box in one order.",
      "We deliver spices across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, carefully packed so packets and jars arrive sealed. Cash on delivery or QR payment is available at checkout.",
    ],
    intro_ne: [
      "बेसार, खुर्सानी र जीरादेखि गरम मसाला, मासुको मसाला र मम मसालासम्म — यो खण्डमा नेपाली भान्साका सबै स्वाद पाइन्छ। एउटै मसाला वा पूरै मसालादानी एकै अर्डरमा भर्नुहोस्।",
      "हामी मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि मसाला डेलिभरी गर्छौं, प्याकेट र जार नखुल्ने गरी होसियारीसाथ प्याक गरेर। चेकआउटमा नगद वा QR भुक्तानी उपलब्ध छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver spices to Lalitpur as well as Kathmandu?",
        a: "Yes. We deliver across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, including Patan, Jawalakhel, Lagankhel and Kupondole.",
      },
      {
        q: "Can I order spices together with rice and dal?",
        a: "Yes. Add rice, dal, oil and spices to one basket and they arrive together with a single distance-based delivery fee.",
      },
      {
        q: "Are the spice packets sealed?",
        a: "Yes. Spices are packed as supplied by the brand and checked before dispatch. If a packet arrives damaged, contact us within 24 hours with a photo.",
      },
    ],
    faqs_ne: [
      {
        q: "ललितपुरमा पनि मसाला डेलिभरी हुन्छ?",
        a: "हुन्छ। मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि, जस्तै पाटन, जावलाखेल, लगनखेल र कुपन्डोलमा डेलिभरी हुन्छ।",
      },
      {
        q: "चामल र दालसँगै मसाला अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। चामल, दाल, तेल र मसाला एउटै झोलामा राख्नुहोस्, सबै सामान सँगै आउँछ र दूरी अनुसार एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "मसालाका प्याकेट सिल भएको हुन्छ?",
        a: "हुन्छ। मसाला ब्रान्डले दिएको प्याकेटमै राखी पठाउनुअघि जाँचिन्छ। प्याकेट बिग्रिएर आए २४ घण्टाभित्र तस्बिरसहित सम्पर्क गर्नुहोस्।",
      },
    ],
  },

  "personal-care": {
    slug: "personal-care",
    heading_en: "Personal Care Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा व्यक्तिगत हेरचाह सामान डेलिभरी",
    title_en: "Personal Care Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा व्यक्तिगत हेरचाह सामान | Kalki Store",
    description_en:
      "Soap, shampoo, toothpaste, sanitary pads, skincare and daily personal care delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "साबुन, स्याम्पु, टुथपेस्ट, प्याड, छालाको हेरचाह र दैनिक व्यक्तिगत सामान मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Toothpaste, soap, shampoo, deodorant, sanitary pads, shaving supplies and everyday skincare: the personal care items your family uses daily. Order them from Kalki Store and have them delivered with your groceries.",
      "We deliver personal care products across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, in discreet packaging where needed. Pay cash on delivery or by QR.",
    ],
    intro_ne: [
      "टुथपेस्ट, साबुन, स्याम्पु, डियोडोरेन्ट, प्याड, दाढी गर्ने सामान र दैनिक छालाको हेरचाह: परिवारले हरेक दिन प्रयोग गर्ने व्यक्तिगत सामान। कल्की स्टोरबाट अर्डर गर्नुहोस्, किरानासँगै घरमै आउँछ।",
      "हामी मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि व्यक्तिगत हेरचाह सामान डेलिभरी गर्छौं, आवश्यक परे गोप्य प्याकिङमा। नगद वा QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver personal care items with groceries?",
        a: "Yes. Add soap, shampoo, toothpaste and other personal care products to the same order as your groceries and pay one delivery fee.",
      },
      {
        q: "Is the packaging discreet for personal items?",
        a: "Yes. Personal care items are packed inside your order bag so the contents are not visible from outside.",
      },
      {
        q: "Which areas do you cover for personal care delivery?",
        a: "All of Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Check your pin at checkout before ordering.",
      },
    ],
    faqs_ne: [
      {
        q: "किरानासँगै व्यक्तिगत सामान पनि डेलिभरी हुन्छ?",
        a: "हुन्छ। साबुन, स्याम्पु, टुथपेस्ट र अन्य व्यक्तिगत सामान किरानासँगै एउटै अर्डरमा राख्नुहोस्, एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "व्यक्तिगत सामानको प्याकिङ गोप्य हुन्छ?",
        a: "हुन्छ। व्यक्तिगत सामान अर्डरको झोलाभित्र राखिन्छ, बाहिरबाट के छ भन्ने देखिँदैन।",
      },
      {
        q: "व्यक्तिगत सामान कहाँ-कहाँ डेलिभरी हुन्छ?",
        a: "मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि डेलिभरी हुन्छ। अर्डर अघि चेकआउटमा आफ्नो पिन जाँच्नुहोस्।",
      },
    ],
  },

  "hair-care": {
    slug: "hair-care",
    heading_en: "Hair Care Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा कपाल हेरचाह सामान डेलिभरी",
    title_en: "Hair Care Products Online in Kathmandu & Lalitpur | Kalki",
    title_ne: "काठमाडौं र ललितपुरमा कपाल हेरचाह सामान | Kalki Store",
    description_en:
      "Shampoo, hair oil, conditioner, hair colour and hair care essentials delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "स्याम्पु, तेल, कन्डिसनर, कपालको रंग र कपाल हेरचाह सामान मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Shampoo, hair oil, conditioner, serum, hair colour and styling basics from the brands you already use. Reorder your favourites online instead of making a separate trip to the store.",
      "Kalki Store delivers hair care products across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Combine them with personal care and groceries in one basket.",
    ],
    intro_ne: [
      "तपाईंले प्रयोग गर्ने ब्रान्डका स्याम्पु, कपालको तेल, कन्डिसनर, सेरम, कपालको रंग र स्टाइलिङ सामान। मनपर्ने सामान अनलाइनबाटै फेरि अर्डर गर्नुहोस्, छुट्टै पसल जानु पर्दैन।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि कपाल हेरचाह सामान डेलिभरी गर्छ। व्यक्तिगत सामान र किरानासँगै एउटै झोलामा राख्नुहोस्।",
    ],
    faqs_en: [
      {
        q: "Can I order shampoo and hair oil with my groceries?",
        a: "Yes. Hair care products can be added to any grocery order and delivered together within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Do you stock hair colour?",
        a: "Yes, when available. The live product list on this page shows current stock and prices.",
      },
      {
        q: "How do I pay for hair care products?",
        a: "Pay cash when the order arrives or by QR using eSewa or your banking app. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "स्याम्पु र कपालको तेल किरानासँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। कपाल हेरचाह सामान किराना अर्डरसँगै राख्न सकिन्छ र मच्छेगाउँ पसलबाट {radius} किमीभित्र सँगै डेलिभरी हुन्छ।",
      },
      {
        q: "कपालको रंग पाइन्छ?",
        a: "उपलब्ध भएसम्म पाइन्छ। यही पेजको ताजा सूचीमा हालको स्टक र मूल्य देखिन्छ।",
      },
      {
        q: "कपाल हेरचाह सामानको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },

  snacks: {
    slug: "snacks",
    heading_en: "Snacks Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा खाजा डेलिभरी",
    title_en: "Snacks Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा खाजा अनलाइन | Kalki Store",
    description_en:
      "Chips, biscuits, namkeen, popcorn, dry fruits and tea-time snacks delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "चिप्स, बिस्कुट, नमकीन, पपकर्न, सुकुमेल र चिया-खाजा मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Chips, namkeen, bhujia, popcorn, dry fruits, instant snacks and tea-time treats for the whole family. Stock the snack shelf without a trip to the shop, whether it is for guests, a picnic or a movie night.",
      "We deliver snacks across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Add them to your grocery basket and pay cash or by QR on delivery.",
    ],
    intro_ne: [
      "चिप्स, नमकीन, भुजिया, पपकर्न, सुकुमेल, इन्स्टन्ट खाजा र चिया-खाजा — पूरै परिवारका लागि। पाहुना, पिकनिक वा मुभी नाइटका लागि पसल जानु नपर्ने गरी खाजाको भण्डार भर्नुहोस्।",
      "हामी मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि खाजा डेलिभरी गर्छौं। किराना झोलामा राख्नुहोस्, डेलिभरीमा नगद वा QR बाट भुक्तानी गर्नुहोस्।",
    ],
    faqs_en: [
      {
        q: "Do you deliver snacks to offices and hostels?",
        a: "Yes. We deliver to homes, offices and hostels across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Can I order snacks with tea, noodles and cold drinks?",
        a: "Yes. Snacks, noodles, beverages and tea can all be combined in one order with a single delivery fee.",
      },
      {
        q: "What is the minimum order for snacks?",
        a: "There is no separate minimum for snacks. The delivery fee depends on the distance from our shop to your pin.",
      },
    ],
    faqs_ne: [
      {
        q: "अफिस र होस्टेलमा खाजा डेलिभरी हुन्छ?",
        a: "हुन्छ। मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरका घर, अफिस र होस्टेलमा डेलिभरी हुन्छ।",
      },
      {
        q: "खाजासँगै चिया, चाउचाउ र पेय पनि अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। खाजा, चाउचाउ, पेय र चिया एउटै अर्डरमा राख्न सकिन्छ, एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "खाजाका लागि छुट्टै न्यूनतम अर्डर छ?",
        a: "खाजाका लागि छुट्टै न्यूनतम अर्डर छैन। डेलिभरी शुल्क पसलदेखि तपाईंको पिनसम्मको दूरी अनुसार हुन्छ।",
      },
    ],
  },

  beverages: {
    slug: "beverages",
    heading_en: "Beverages Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा पेय पदार्थ डेलिभरी",
    title_en: "Beverages Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा पेय पदार्थ अनलाइन | Kalki Store",
    description_en:
      "Tea, coffee, juice, soft drinks, mineral water and energy drinks delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "चिया, कफी, जुस, सफ्ट ड्रिंक, मिनरल वाटर र एनर्जी ड्रिंक मच्छेगाउँबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Tea leaves, coffee, juices, soft drinks, mineral water, energy drinks and health drinks for the week. Order a crate or a single bottle and we bring it to your door with the rest of your shopping.",
      "Kalki Store delivers beverages across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Heavy water jars and crates are much easier when someone else carries them.",
    ],
    intro_ne: [
      "हप्ताभरका लागि चिया पत्ती, कफी, जुस, सफ्ट ड्रिंक, मिनरल वाटर, एनर्जी ड्रिंक र हेल्थ ड्रिंक। एउटा क्रेट वा एउटै बोतल अर्डर गर्नुहोस्, अन्य किनमेलसँगै हामी ढोकामै ल्याइदिन्छौं।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि पेय पदार्थ डेलिभरी गर्छ। भारी पानीको जार र क्रेट अरूले बोकिदिँदा निकै सजिलो हुन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver bottled water and soft drink crates?",
        a: "Yes. Mineral water jars, bottles and soft drink crates are delivered within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Can I order tea and coffee with my groceries?",
        a: "Yes. Tea, coffee and other beverages can be combined with rice, dal and household items in a single order.",
      },
      {
        q: "How do I pay for beverage orders?",
        a: "Pay cash on delivery or by QR using eSewa or your banking app. For QR orders, submit the transaction ID after paying.",
      },
    ],
    faqs_ne: [
      {
        q: "पानीको जार र सफ्ट ड्रिंकको क्रेट डेलिभरी हुन्छ?",
        a: "हुन्छ। मिनरल वाटरको जार, बोतल र सफ्ट ड्रिंकको क्रेट मच्छेगाउँ पसलबाट {radius} किमीभित्र डेलिभरी हुन्छ।",
      },
      {
        q: "चिया र कफी किरानासँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। चिया, कफी र अन्य पेय चामल, दाल र घरायसी सामानसँगै एउटै अर्डरमा राख्न सकिन्छ।",
      },
      {
        q: "पेय पदार्थको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। QR अर्डरमा भुक्तानीपछि ट्रान्ज्याक्सन आईडी पठाउनुहोस्।",
      },
    ],
  },

  biscuit: {
    slug: "biscuit",
    heading_en: "Biscuit Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा बिस्कुट डेलिभरी",
    title_en: "Biscuits Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा बिस्कुट अनलाइन | Kalki Store",
    description_en:
      "Glucose, cream, digestive and tea-time biscuits delivered in Kathmandu & Lalitpur within {radius} km of our Machhegaun shop.",
    description_ne:
      "ग्लुकोज, क्रिम, डाइजेस्टिभ र चियाका लागि बिस्कुट मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Glucose biscuits, cream biscuits, digestive packs, cookies and family packs for tea time and tiffin. Stock up in one order instead of picking up a packet every evening.",
      "We deliver biscuits across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, packed so they arrive unbroken. Cash on delivery or QR payment is accepted.",
    ],
    intro_ne: [
      "चिया र टिफिनका लागि ग्लुकोज बिस्कुट, क्रिम बिस्कुट, डाइजेस्टिभ प्याक, कुकिज र फ्यामिली प्याक। हरेक साँझ एउटा प्याकेट किन्नुभन्दा एकै अर्डरमा भण्डार भर्नुहोस्।",
      "हामी मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि बिस्कुट डेलिभरी गर्छौं, नफुट्ने गरी प्याक गरेर। नगद वा QR भुक्तानी स्वीकार गरिन्छ।",
    ],
    faqs_en: [
      {
        q: "Can I order biscuits with tea and snacks?",
        a: "Yes. Biscuits, tea, snacks and beverages can all be added to the same order and delivered together.",
      },
      {
        q: "Do you deliver family packs of biscuits?",
        a: "Yes. Large family packs are listed in this category and delivered within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Is there a minimum order for biscuits?",
        a: "No separate minimum. Delivery fee depends on the distance from the shop to your pin, and larger orders may qualify for free delivery.",
      },
    ],
    faqs_ne: [
      {
        q: "बिस्कुट चिया र खाजासँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। बिस्कुट, चिया, खाजा र पेय एउटै अर्डरमा राखेर सँगै डेलिभरी गर्न सकिन्छ।",
      },
      {
        q: "बिस्कुटको फ्यामिली प्याक डेलिभरी हुन्छ?",
        a: "हुन्छ। ठूला फ्यामिली प्याक यही श्रेणीमा छन् र मच्छेगाउँ पसलबाट {radius} किमीभित्र डेलिभरी हुन्छ।",
      },
      {
        q: "बिस्कुटका लागि न्यूनतम अर्डर छ?",
        a: "छुट्टै न्यूनतम अर्डर छैन। डेलिभरी शुल्क पसलदेखि तपाईंको पिनसम्मको दूरी अनुसार हुन्छ, ठूला अर्डरमा निःशुल्क डेलिभरी पनि पर्न सक्छ।",
      },
    ],
  },

  "chocolate-sweets": {
    slug: "chocolate-sweets",
    heading_en: "Chocolate & Sweets Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा चकलेट र मिठाई डेलिभरी",
    title_en: "Chocolates & Sweets Online in Kathmandu & Lalitpur | Kalki",
    title_ne: "काठमाडौं र ललितपुरमा चकलेट र मिठाई | Kalki Store",
    description_en:
      "Chocolates, candies, sweets and gift packs delivered in Kathmandu & Lalitpur within {radius} km of our Machhegaun shop.",
    description_ne:
      "चकलेट, क्यान्डी, मिठाई र गिफ्ट प्याक मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Chocolate bars, candies, local sweets and gift packs for birthdays, festivals and everyday treats. Order online and have them delivered with the rest of your shopping.",
      "Kalki Store delivers chocolates and sweets across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Pay cash on delivery or by QR.",
    ],
    intro_ne: [
      "जन्मदिन, चाडपर्व र दैनिक मीठोका लागि चकलेट, क्यान्डी, स्थानीय मिठाई र गिफ्ट प्याक। अनलाइन अर्डर गर्नुहोस्, अन्य किनमेलसँगै घरमै आउँछ।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि चकलेट र मिठाई डेलिभरी गर्छ। नगद वा QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver chocolates for gifts?",
        a: "Yes. Chocolate boxes and sweet gift packs can be delivered across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Can I add sweets to my grocery order?",
        a: "Yes. Add chocolates and sweets to the same basket as your groceries and pay one delivery fee.",
      },
      {
        q: "How do I pay for chocolate and sweet orders?",
        a: "Pay cash on delivery or by QR using eSewa or your banking app. Both options are available at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "उपहारका लागि चकलेट डेलिभरी हुन्छ?",
        a: "हुन्छ। चकलेट बक्स र मिठाईको गिफ्ट प्याक मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि डेलिभरी हुन्छ।",
      },
      {
        q: "किराना अर्डरमा मिठाई पनि थप्न सकिन्छ?",
        a: "सकिन्छ। चकलेट र मिठाई किरानासँगै एउटै झोलामा राख्नुहोस्, एउटै डेलिभरी शुल्क लाग्छ।",
      },
      {
        q: "चकलेट र मिठाईको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा उपलब्ध छन्।",
      },
    ],
  },

  noodles: {
    slug: "noodles",
    heading_en: "Noodles Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा चाउचाउ डेलिभरी",
    title_en: "Noodles Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा चाउचाउ अनलाइन | Kalki Store",
    description_en:
      "Instant noodles, wai wai, cup noodles and family packs delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "इन्स्टन्ट चाउचाउ, वाइ वाइ, कप नुडल्स र फ्यामिली प्याक मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Instant noodles, wai wai, cup noodles and family multipacks for quick meals, snacks and tiffin. Keep a few packets in the kitchen without walking to the shop.",
      "Kalki Store delivers noodles across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Combine them with eggs, vegetables, snacks and drinks in one order.",
    ],
    intro_ne: [
      "छिटो खाना, खाजा र टिफिनका लागि इन्स्टन्ट चाउचाउ, वाइ वाइ, कप नुडल्स र फ्यामिली मल्टिप्याक। भान्सामा केही प्याकेट राख्न पसलसम्म जानु पर्दैन।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि चाउचाउ डेलिभरी गर्छ। अण्डा, तरकारी, खाजा र पेयसँगै एउटै अर्डरमा राख्नुहोस्।",
    ],
    faqs_en: [
      {
        q: "Do you sell noodles in family packs?",
        a: "Yes. Single packets and family multipacks are listed in this category, subject to live stock.",
      },
      {
        q: "Can I order noodles with snacks and drinks?",
        a: "Yes. Noodles, snacks, beverages and groceries can be delivered together in one order within {radius} km of our Machhegaun shop.",
      },
      {
        q: "How is the delivery fee calculated?",
        a: "The fee depends on the distance from our shop to your delivery pin. Orders above the free-delivery amount are delivered free within our area.",
      },
    ],
    faqs_ne: [
      {
        q: "चाउचाउ फ्यामिली प्याकमा पाइन्छ?",
        a: "पाइन्छ। एकल प्याकेट र फ्यामिली मल्टिप्याक यही श्रेणीमा छन्, स्टक अनुसार उपलब्ध हुन्छ।",
      },
      {
        q: "चाउचाउ खाजा र पेयसँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। चाउचाउ, खाजा, पेय र किराना मच्छेगाउँ पसलबाट {radius} किमीभित्र एउटै अर्डरमा सँगै डेलिभरी हुन्छ।",
      },
      {
        q: "डेलिभरी शुल्क कसरी गणना हुन्छ?",
        a: "शुल्क पसलदेखि तपाईंको डेलिभरी पिनसम्मको दूरी अनुसार हुन्छ। निःशुल्क डेलिभरी रकमभन्दा माथिको अर्डरमा हाम्रो क्षेत्रभित्र शुल्क लाग्दैन।",
      },
    ],
  },

  "packaged-food": {
    slug: "packaged-food",
    heading_en: "Packaged Food Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा प्याकेज खानेकुरा डेलिभरी",
    title_en: "Packaged Food Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा प्याकेज खानेकुरा | Kalki Store",
    description_en:
      "Ready-to-eat food, breakfast cereals, pasta, noodles and packaged staples delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "तयारी खानेकुरा, ब्रेकफास्ट सिरियल, पास्ता, चाउचाउ र प्याकेज सामान मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Breakfast cereals, oats, pasta, vermicelli, ready-to-eat packets, soup mixes and other packaged foods that make weekday meals quick. Order them online along with your fresh groceries and household supplies.",
      "Kalki Store delivers packaged food across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Cash on delivery and QR payment are both accepted.",
    ],
    intro_ne: [
      "ब्रेकफास्ट सिरियल, ओट्स, पास्ता, सेवई, तयारी खानेकुरा, सुप मिक्स र हप्ताको दिन छिटो खाना बनाउन मद्दगार प्याकेज खानेकुरा। किराना र घरायसी सामानसँगै अनलाइन अर्डर गर्नुहोस्।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि प्याकेज खानेकुरा डेलिभरी गर्छ। नगद र QR दुवै भुक्तानी स्वीकार गरिन्छ।",
    ],
    faqs_en: [
      {
        q: "Can I order packaged food with groceries?",
        a: "Yes. Packaged food, groceries, snacks and household items can be combined in one order and delivered together.",
      },
      {
        q: "Do you deliver breakfast cereals and oats?",
        a: "Yes, when in stock. The live product list on this page shows current availability and prices.",
      },
      {
        q: "Where do you deliver packaged food?",
        a: "Across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Drop your pin at checkout to confirm coverage.",
      },
    ],
    faqs_ne: [
      {
        q: "प्याकेज खानेकुरा किरानासँगै अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। प्याकेज खानेकुरा, किराना, खाजा र घरायसी सामान एउटै अर्डरमा राखेर सँगै डेलिभरी गर्न सकिन्छ।",
      },
      {
        q: "ब्रेकफास्ट सिरियल र ओट्स डेलिभरी हुन्छ?",
        a: "स्टकमा भएसम्म हुन्छ। यही पेजको ताजा सूचीमा हालको उपलब्धता र मूल्य देखिन्छ।",
      },
      {
        q: "प्याकेज खानेकुरा कहाँ-कहाँ डेलिभरी हुन्छ?",
        a: "मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि डेलिभरी हुन्छ। चेकआउटमा पिन राखेर क्षेत्र पुष्टि गर्नुहोस्।",
      },
    ],
  },

  "sauces-condiments": {
    slug: "sauces-condiments",
    heading_en: "Sauces & Condiments Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा सस र अचार डेलिभरी",
    title_en: "Sauces & Condiments Online in Kathmandu & Lalitpur | Kalki",
    title_ne: "काठमाडौं र ललितपुरमा सस र अचार अनलाइन | Kalki Store",
    description_en:
      "Ketchup, chilli sauce, soy sauce, pickles, mayo and condiments delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "केचप, खुर्सानी सस, सोया सस, अचार, मेयो र मसाला मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Tomato ketchup, chilli and soy sauce, mayonnaise, mustard, pickles and local achar to finish every meal. Order online with the rest of your kitchen staples.",
      "Kalki Store delivers sauces and condiments across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Pay cash on delivery or by QR.",
    ],
    intro_ne: [
      "हरेक खानासँगै चाहिने गोलभेडाको केचप, खुर्सानी र सोया सस, मेयोनेज, सर्स्यू, अचार र स्थानीय अचार। भान्साका अन्य सामानसँगै अनलाइन अर्डर गर्नुहोस्।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि सस र अचार डेलिभरी गर्छ। नगद वा QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Can I order sauces with rice, dal and spices?",
        a: "Yes. Sauces and condiments can be added to any grocery order and delivered together within {radius} km of our Machhegaun shop.",
      },
      {
        q: "Do you stock local pickles (achar)?",
        a: "Yes, when available. The live catalogue on this page shows the current pickles, sauces and prices.",
      },
      {
        q: "How do I pay for sauces and condiments?",
        a: "Pay cash on delivery or by QR with eSewa or your banking app. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "चामल, दाल र मसालासँगै सस अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। सस र अचार किराना अर्डरसँगै राख्न सकिन्छ र मच्छेगाउँ पसलबाट {radius} किमीभित्र सँगै डेलिभरी हुन्छ।",
      },
      {
        q: "स्थानीय अचार पाइन्छ?",
        a: "उपलब्ध भएसम्म पाइन्छ। यही पेजको ताजा सूचीमा हालको अचार, सस र मूल्य देखिन्छ।",
      },
      {
        q: "सस र अचारको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },

  "puja-samagri": {
    slug: "puja-samagri",
    heading_en: "Puja Samagri Delivery in Kathmandu & Lalitpur",
    heading_ne: "काठमाडौं र ललितपुरमा पूजा सामग्री डेलिभरी",
    title_en: "Puja Samagri Online in Kathmandu & Lalitpur | Kalki Store",
    title_ne: "काठमाडौं र ललितपुरमा पूजा सामग्री अनलाइन | Kalki Store",
    description_en:
      "Agarbatti, diyo, tika, kalash, incense and puja samagri delivered in Kathmandu & Lalitpur within {radius} km of Machhegaun.",
    description_ne:
      "अगरबत्ती, दियो, टीका, कलश, धूप र पूजा सामग्री मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरमा डेलिभरी।",
    intro_en: [
      "Incense sticks, diyo, tika, kalash, camphor, wicks and puja samagri for daily worship and festivals like Dashain and Tihar. Order online so nothing is missing on the morning of the puja.",
      "Kalki Store delivers puja samagri across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop. Pay cash on delivery or by QR.",
    ],
    intro_ne: [
      "दैनिक पूजा र दशैं-तिहारजस्ता चाडपर्वका लागि अगरबत्ती, दियो, टीका, कलश, कपूर, बाती र पूजा सामग्री। बिहान पूजाको समयमा केही छुट्न नदिन अग्रिम अनलाइन अर्डर गर्नुहोस्।",
      "कल्की स्टोरले मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि पूजा सामग्री डेलिभरी गर्छ। नगद वा QR बाट भुक्तानी गर्न सक्नुहुन्छ।",
    ],
    faqs_en: [
      {
        q: "Do you deliver puja items for Dashain and Tihar?",
        a: "Yes. We deliver puja samagri across Kathmandu and Lalitpur within {radius} km of our Machhegaun shop, subject to stock.",
      },
      {
        q: "Can I order puja samagri with festival groceries?",
        a: "Yes. Add puja items, sweets, fruits and groceries to one basket and they arrive together.",
      },
      {
        q: "How do I pay for puja samagri?",
        a: "Pay cash on delivery or by QR with eSewa or your banking app. Both options are shown at checkout.",
      },
    ],
    faqs_ne: [
      {
        q: "दशैं र तिहारका लागि पूजा सामग्री डेलिभरी हुन्छ?",
        a: "हुन्छ। स्टक अनुसार मच्छेगाउँ पसलबाट {radius} किमीभित्र काठमाडौं र ललितपुरभरि पूजा सामग्री डेलिभरी हुन्छ।",
      },
      {
        q: "चाडपर्वको किरानासँगै पूजा सामग्री अर्डर गर्न सकिन्छ?",
        a: "सकिन्छ। पूजा सामग्री, मिठाई, फलफूल र किराना एउटै झोलामा राख्नुहोस्, सबै सँगै आउँछ।",
      },
      {
        q: "पूजा सामग्रीको भुक्तानी कसरी गर्ने?",
        a: "सामान आएपछि नगद वा eSewa/बैंक एपको QR बाट भुक्तानी गर्न सक्नुहुन्छ। दुवै विकल्प चेकआउटमा देखिन्छ।",
      },
    ],
  },
};

export function getCategoryContent(slug: string): CategoryContent | undefined {
  return CATEGORY_CONTENT[slug];
}

/** Replaces the `{radius}` token with the live delivery radius. */
export function fillRadius(text: string, radiusKm: number): string {
  return text.replace(/\{radius\}/g, String(radiusKm));
}

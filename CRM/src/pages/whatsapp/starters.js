// Our own ready templates. One opens in the New template form, to be made theirs, and Meta checks it like any
// other. The server's check (crmWhatsapp.check.js) reads every one of them as a real form.
const quick = (...texts) => texts.map((text) => ({ type: "QUICK_REPLY", text }));
const link = (text) => ({ type: "URL", text });
const call = (text) => ({ type: "PHONE_NUMBER", text });
const STOP = { en: "Reply STOP to stop these offers", hi: "ऑफ़र बंद करने के लिए STOP लिखें" };

// Meta's topics keep Meta's keys, so the two lists are filtered as one
export const TOPIC = {
  ENQUIRY: "Enquiries",
  APPOINTMENT: "Visits and bookings",
  ORDER_MANAGEMENT: "Orders",
  PAYMENTS: "Payments",
  OFFER: "Offers",
  FESTIVAL: "Festivals",
  EVENT: "Events",
  CUSTOMER_FEEDBACK: "Feedback",
  ACCOUNT_UPDATE: "Account updates",
};

// [name, category, topic, { en, hi }], each language: [message, samples of its blanks, buttons, heading]
const LIST = [
  ["enquiry_received", "UTILITY", "ENQUIRY", {
    en: ["Hi {{1}}, thank you for your enquiry about {{2}}. Our team will call you soon. You can also write your questions here.", ["Asha", "home interiors"]],
    hi: ["नमस्ते {{1}}, {{2}} के बारे में पूछने के लिए धन्यवाद। हमारी टीम आपको जल्द कॉल करेगी। आप अपने सवाल यहाँ भी लिख सकते हैं।", ["आशा", "होम इंटीरियर"]],
  }],
  ["missed_you_on_call", "UTILITY", "ENQUIRY", {
    en: ["Hi {{1}}, we called you about your enquiry for {{2}} but could not reach you. When should we call again?", ["Asha", "home interiors"], quick("Call me now", "In the evening", "Tomorrow")],
    hi: ["नमस्ते {{1}}, {{2}} के बारे में हमने आपको कॉल किया था, पर बात नहीं हो पाई। हम दोबारा कब कॉल करें?", ["आशा", "होम इंटीरियर"], quick("अभी कॉल करें", "शाम को", "कल")],
  }],
  ["quotation_ready", "UTILITY", "ENQUIRY", {
    en: ["Hi {{1}}, the quotation you asked for is ready.\n\nFor: {{2}}\nTotal: {{3}}\nValid till: {{4}}\n\nReply here if you want to change anything.", ["Asha", "Modular kitchen", "₹1,20,000", "15 January"], [call("Call us")], "Your quotation"],
    hi: ["नमस्ते {{1}}, आपका कोटेशन तैयार है।\n\nकाम: {{2}}\nकुल: {{3}}\nकब तक मान्य: {{4}}\n\nकुछ बदलना हो तो यहीं लिखें।", ["आशा", "मॉड्यूलर किचन", "₹1,20,000", "15 जनवरी"], [call("कॉल करें")], "आपका कोटेशन"],
  }],
  ["visit_booked", "UTILITY", "APPOINTMENT", {
    en: ["Hi {{1}}, your visit is booked.\n\nDate: {{2}}\nTime: {{3}}\nPlace: {{4}}\n\nPlease reach 10 minutes early.", ["Asha", "5 January", "11:00 AM", "Main Road branch"], [link("See the way")], "Your visit is booked"],
    hi: ["नमस्ते {{1}}, आपका समय बुक हो गया है।\n\nतारीख: {{2}}\nसमय: {{3}}\nजगह: {{4}}\n\nकृपया 10 मिनट पहले पहुँचें।", ["आशा", "5 जनवरी", "सुबह 11:00", "मेन रोड ब्रांच"], [link("रास्ता देखें")], "आपका समय बुक हो गया"],
  }],
  ["visit_reminder", "UTILITY", "APPOINTMENT", {
    en: ["Hi {{1}}, a reminder of your visit on {{2}} at {{3}}. Will you be able to come?", ["Asha", "5 January", "11:00 AM"], quick("Yes, I will come", "Change the time", "I can't come")],
    hi: ["नमस्ते {{1}}, याद दिला दें कि आपका समय {{2}} को {{3}} बजे है। क्या आप आ पाएँगे?", ["आशा", "5 जनवरी", "सुबह 11:00"], quick("हाँ, आऊँगा/आऊँगी", "समय बदलें", "नहीं आ सकते")],
  }],
  ["order_confirmed", "UTILITY", "ORDER_MANAGEMENT", {
    en: ["Hi {{1}}, we have your order *{{2}}* of {{3}}. It should reach you by {{4}}.", ["Asha", "A-1025", "₹2,499", "8 January"], [link("See your order")], "Order confirmed"],
    hi: ["नमस्ते {{1}}, आपका {{2}} का ऑर्डर *{{3}}* हमें मिल गया है। यह {{4}} तक आपके पास पहुँच जाना चाहिए।", ["आशा", "₹2,499", "A-1025", "8 जनवरी"], [link("ऑर्डर देखें")], "ऑर्डर मिल गया"],
  }],
  ["order_sent", "UTILITY", "ORDER_MANAGEMENT", {
    en: ["Hi {{1}}, order *{{2}}* was sent today with {{3}}. Tracking number: {{4}}. Please keep your phone near you.", ["Asha", "A-1025", "Blue Dart", "BD4471920"], [link("Track order")]],
    hi: ["नमस्ते {{1}}, आपका ऑर्डर *{{2}}* आज {{3}} से भेज दिया गया है। ट्रैकिंग नंबर: {{4}}। कृपया फ़ोन पास रखें।", ["आशा", "A-1025", "Blue Dart", "BD4471920"], [link("ऑर्डर ट्रैक करें")]],
  }],
  ["order_ready", "UTILITY", "ORDER_MANAGEMENT", {
    en: ["Hi {{1}}, order *{{2}}* is ready. You can pick it up from {{3}} till {{4}} today.", ["Asha", "A-1025", "our Main Road shop", "8 PM"], [call("Call the shop")]],
    hi: ["नमस्ते {{1}}, आपका ऑर्डर *{{2}}* तैयार है। आप इसे आज {{3}} बजे तक {{4}} से ले सकते हैं।", ["आशा", "A-1025", "रात 8", "मेन रोड वाली दुकान"], [call("दुकान पर कॉल करें")]],
  }],
  ["payment_received", "UTILITY", "PAYMENTS", {
    en: ["Hi {{1}}, we have received your payment of *{{2}}* for {{3}} on {{4}}. Thank you.", ["Asha", "₹5,000", "invoice 204", "5 January"], [], "Payment received"],
    hi: ["नमस्ते {{1}}, {{2}} के लिए आपका *{{3}}* का भुगतान {{4}} को मिल गया है। धन्यवाद।", ["आशा", "बिल 204", "₹5,000", "5 जनवरी"], [], "भुगतान मिल गया"],
  }],
  ["payment_reminder", "UTILITY", "PAYMENTS", {
    en: ["Hi {{1}}, a reminder that *{{2}}* for {{3}} is due on {{4}}. If you have already paid, please ignore this message.", ["Asha", "₹5,000", "invoice 204", "10 January"], [link("Pay now"), call("Call us")]],
    hi: ["नमस्ते {{1}}, याद दिला दें कि {{2}} का *{{3}}* {{4}} तक देना है। अगर आप दे चुके हैं तो इस मैसेज पर ध्यान न दें।", ["आशा", "बिल 204", "₹5,000", "10 जनवरी"], [link("अभी भुगतान करें"), call("कॉल करें")]],
  }],
  ["renewal_reminder", "UTILITY", "ACCOUNT_UPDATE", {
    en: ["Hi {{1}}, your {{2}} ends on {{3}}. Reply here if you want to continue it.", ["Asha", "yearly membership", "31 January"], quick("Yes, continue", "Call me")],
    hi: ["नमस्ते {{1}}, आपकी {{2}} की आखिरी तारीख {{3}} है। इसे जारी रखना हो तो यहीं जवाब दें।", ["आशा", "सालाना मेंबरशिप", "31 जनवरी"], quick("हाँ, जारी रखें", "मुझे कॉल करें")],
  }],
  ["how_was_it", "UTILITY", "CUSTOMER_FEEDBACK", {
    en: ["Hi {{1}}, how was your experience of {{2}} with us on {{3}}? Your answer helps us do better.", ["Asha", "the AC service", "5 January"], quick("Very good", "Okay", "Not good")],
    hi: ["नमस्ते {{1}}, {{2}} को हमारे साथ {{3}} का अनुभव कैसा रहा? आपके जवाब से हमें बेहतर करने में मदद मिलेगी।", ["आशा", "5 जनवरी", "AC सर्विस"], quick("बहुत अच्छा", "ठीक-ठाक", "अच्छा नहीं")],
  }],
  ["festival_wishes", "MARKETING", "FESTIVAL", {
    en: ["Hi {{1}}, *happy {{2}}* to you and your family! 🎉 Thank you for being with {{3}}.", ["Asha", "Diwali", "Sharma Sweets"]],
    hi: ["नमस्ते {{1}}, आपको और आपके परिवार को *{{2}} की शुभकामनाएँ*! 🎉 {{3}} के साथ बने रहने के लिए धन्यवाद।", ["आशा", "दिवाली", "शर्मा स्वीट्स"]],
  }],
  ["festival_offer", "MARKETING", "FESTIVAL", {
    en: ["Hi {{1}}, our *{{2}} offer* is here. 🎁 Get {{3}} off till {{4}}.", ["Asha", "Diwali", "20%", "10 November"], [link("Shop now"), call("Call us")]],
    hi: ["नमस्ते {{1}}, हमारा *{{2}} ऑफ़र* शुरू हो गया है। 🎁 {{3}} तक {{4}} की छूट पाएँ।", ["आशा", "दिवाली", "10 नवंबर", "20%"], [link("अभी खरीदें"), call("कॉल करें")]],
  }],
  ["offer_with_code", "MARKETING", "OFFER", {
    en: ["Hi {{1}}, here is something for you: {{2}} off your next order. Use the code below before {{3}}.", ["Asha", "₹200", "15 January"], [{ type: "COPY_CODE" }, link("Shop now")]],
    hi: ["नमस्ते {{1}}, आपके अगले ऑर्डर पर {{2}} की छूट है। {{3}} से पहले नीचे दिया कोड इस्तेमाल करें।", ["आशा", "₹200", "15 जनवरी"], [{ type: "COPY_CODE" }, link("अभी खरीदें")]],
  }],
  ["new_arrivals", "MARKETING", "OFFER", {
    en: ["Hi {{1}}, new {{2}} has come in. ✨ Prices start at {{3}}. Have a look before it sells out.", ["Asha", "winter wear", "₹499"], [link("See what's new")]],
    hi: ["नमस्ते {{1}}, नया {{2}} आ गया है। ✨ दाम {{3}} से शुरू। खत्म होने से पहले देख लें।", ["आशा", "विंटर कलेक्शन", "₹499"], [link("नया सामान देखें")]],
  }],
  ["we_miss_you", "MARKETING", "OFFER", {
    en: ["Hi {{1}}, it has been a while! Come back to {{2}} and get {{3}} off till {{4}}.", ["Asha", "Glow Salon", "15%", "31 January"], [link("Book now"), call("Call us")]],
    hi: ["नमस्ते {{1}}, आपसे मिले काफ़ी दिन हो गए! {{2}} में फिर आएँ और {{3}} तक {{4}} की छूट पाएँ।", ["आशा", "ग्लो सैलून", "31 जनवरी", "15%"], [link("अभी बुक करें"), call("कॉल करें")]],
  }],
  ["event_invite", "MARKETING", "EVENT", {
    en: ["Hi {{1}}, you are invited to *{{2}}*.\n\nDate: {{3}}\nPlace: {{4}}\n\nWill you join us?", ["Asha", "our new shop's opening", "20 January, 5 PM", "Main Road, Dhanbad"], quick("Yes, I will come", "Not this time"), "You are invited"],
    hi: ["नमस्ते {{1}}, आपको *{{2}}* में आने का न्योता है।\n\nकब: {{3}}\nकहाँ: {{4}}\n\nक्या आप आएँगे?", ["आशा", "नई दुकान के उद्घाटन", "20 जनवरी, शाम 5 बजे", "मेन रोड, धनबाद"], quick("हाँ, आएँगे", "इस बार नहीं"), "आपको न्योता है"],
  }],
];

// As the New template form starts with it
export const STARTERS = LIST.flatMap(([name, category, topic, words]) =>
  Object.entries(words).map(([language, [body, examples, buttons = [], header = ""]]) => ({
    topic,
    form: { name, category, kind: "", language, headerType: header && "TEXT", header, body, examples, buttons, footer: category === "MARKETING" ? STOP[language] : "" },
  })),
);

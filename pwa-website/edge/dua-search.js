// How each dua page introduces itself in search results: its <title> and meta description.
//
// The app names a chapter the way the book does ("41. Settling a debt"), which is right on screen
// and wrong in a list of search results: it says neither that this is a dua nor how the dua starts,
// and those are the two things people type ("allahumma la sahla"). So each chapter has a title
// written for that list. Only the Worker reads this file (edge/pages.js), so it costs the app
// nothing, and js/seo.js keeps the title the Worker sent for as long as that page is the one open.
//
// The words in brackets are the dua's own opening words, or its best-known phrase, from the
// transliteration in data/duas.json with the accents taken off. They are left out where a chapter
// has no transliteration, holds too many duas for one of them to stand for it, or is not something
// to recite. test/edge-pages.test.js checks every one against the data, along with length and
// uniqueness. A chapter with no words to recite is never called a dua.
//
// A description is made from the chapter itself (its transliteration, then its translation) unless
// one is written here, which is where the chapter's first lines would not make sense on their own.

const CHAPTERS = {
  1: ['Duas for waking up (Alhamdu lillahil-ladhi ahyana)'],
  2: ['Dua for getting dressed (Alhamdu lillahil-ladhi kasani)'],
  3: ['Dua for wearing new clothes (Allahumma lakal-hamdu)'],
  4: ['Duas for someone wearing new clothes (Tubli wa yukhlifullah)'],
  5: ['Dua before undressing (Bismillah)'],
  6: ["Dua before entering the bathroom (Allahumma inni a'udhu bika)"],
  7: ['Dua after leaving the bathroom (Ghufranaka)'],
  8: ['Dua before wudu (Bismillah)', 'What to say before wudu, the ablution before prayer: Bismillah, In the Name of Allah. In Arabic with transliteration and source, from Hisn al-Muslim.'],
  9: ['Duas after wudu (Ash-hadu an la ilaha illallah)'],
  10: ["Duas for leaving home (Bismillahi tawakkaltu 'alallah)"],
  11: ['Dua for entering the home (Bismillahi walajna)'],
  12: ["Dua for going to the mosque (Allahummaj'al fi qalbi nuran)"],
  13: ["Dua for entering the mosque (A'udhu billahil-'Azim)", "A'udhu billahil-'Azim... Allahummaftah li abwaba rahmatik: O Allah, open before me the doors of Your mercy. Arabic, transliteration and meaning."],
  14: ["Dua for leaving the mosque (Allahumma inni as'aluka min fadlik)", "Bismillah... Allahumma inni as'aluka min fadlik: O Allah, I ask for Your favor. In Arabic with transliteration, meaning and source."],
  15: ['Duas during and after the adhan, the call to prayer', "How to answer the mu'adhdhin, and the dua after the adhan: Allahumma rabba hadhihid-da'watit-tammah. Arabic, transliteration and meaning."],
  16: ['Opening duas of the prayer, after the first takbir', "Six opening duas for the start of the prayer, with Subhanaka Allahumma wa bihamdika and Allahumma ba'id bayni. Arabic, transliteration and meaning."],
  17: ["What to say when bowing in ruku (Subhana Rabbiyal-'Azim)"],
  18: ["What to say when rising from ruku (Sami'allahu liman hamidah)"],
  19: ["What to say when prostrating in sujud (Subhana Rabbiyal-A'la)"],
  20: ['Duas between the two prostrations (Rabbighfir li)'],
  21: ['Duas for the prostration of Quran recitation (Sajada wajhiya)'],
  22: ['The tashahhud in prayer (Attahiyyatu lillah)'],
  23: ['Prayers upon the Prophet ﷺ after the tashahhud (Allahumma salli)', "Allahumma salli 'ala Muhammadin wa 'ala ali Muhammadin… O Allah, bestow Your favor on Muhammad and on the family of Muhammad. In Arabic, with sources."],
  24: ['Duas after the last tashahhud, before the salam', "11 duas to say after the last tashahhud, starting with seeking refuge from the punishment of the grave. Arabic, transliteration and meaning."],
  25: ['Duas and dhikr after the prayer, said after the salam', 'What to say after the prayer: Astaghfirullah three times, tasbih, Ayat al-Kursi and more. 8 readings in Arabic with transliteration and meaning.'],
  26: ['Istikhara dua for making a decision (Allahumma inni astakhiruka)'],
  27: ['Morning and evening duas and adhkar', '25 morning and evening adhkar in Arabic with transliteration and meaning: Ayat al-Kursi, the last three surahs and the daily duas, with sources.'],
  28: ['Duas before going to sleep', '13 readings for bedtime in Arabic with transliteration and meaning: the last three surahs, Ayat al-Kursi and the duas said before sleeping.'],
  29: ['Dua when turning over in bed at night (La ilaha illallah al-Wahid)'],
  30: ["Dua for fear and unrest in sleep (A'udhu bikalimatillah)"],
  31: ['What to do after a good dream or a bad dream', 'After a bad dream: spit to your left three times, seek refuge in Allah, tell no one and turn over. From Hisn al-Muslim, in Arabic and English with sources.'],
  32: ['Dua Qunoot for witr prayer (Allahumma ihdini fi man hadayt)'],
  33: ['Dhikr after the witr prayer (Subhanal-Malikil-Quddus)', 'Subhanal-Malikil-Quddus, Glory is to the King, the Holy: said three times after witr, raising and extending the voice on the third. With Arabic and source.'],
  34: ["Duas for anxiety and sorrow (Allahumma inni 'abduk)"],
  35: ["Duas for distress (La ilaha illallah al-'Azimul-Halim)"],
  36: ['Duas when facing an enemy or someone in authority', "Allahumma inna naj'aluka fi nuhurihim, and Hasbunallahu wa ni'mal-wakil: Allah is sufficient for us. 3 duas in Arabic with transliteration and meaning."],
  37: ['Duas for fear of an unjust ruler (Allahumma Rabbas-samawat)'],
  38: ['Dua against enemies (Allahumma munzilal-kitab)'],
  39: ['Dua when afraid of people (Allahumma ikfinihim)'],
  40: ['What to say when you have doubts in your faith', "Seek refuge in Allah and leave the doubt, and say: Amantu billahi wa rusulih. What to say in Arabic with transliteration, from Hisn al-Muslim."],
  41: ['Dua for settling a debt (Allahumma ikfini)'],
  42: ["Dua for whispers of Shaytan in prayer (A'udhu billah)", "For waswas, whisperings in prayer or recitation: A'udhu billahi minash-shaytanir-rajim, I seek refuge in Allah from Satan the outcast. With source."],
  43: ['Dua for when things are difficult (Allahumma la sahla illa)'],
  44: ['What to do after committing a sin', 'Purify yourself well, pray two rak\'ahs and seek forgiveness from Allah, and He will forgive. The hadith in Arabic and English, with its source.'],
  45: ['How to drive away Shaytan and his whispers', 'Seek refuge with Allah from him, call the adhan, and remember Allah and recite the Quran: what drives Shaytan away, in Arabic and English with sources.'],
  46: ["Dua when something bad happens (Qaddarallahu wa ma sha'a fa'al)"],
  47: ['Dua to congratulate new parents (Barakallahu laka)', "Barakallahu laka fil-mawhubi lak: May Allah bless you with His gift to you. The dua for a newborn's parents and their reply, in Arabic and English."],
  48: ['Dua for protecting children from evil and the evil eye', 'I seek protection for you in the Perfect Words of Allah from every devil and every beast, and from every envious blameworthy eye. In Arabic and English.'],
  49: ["Duas for visiting the sick (La ba'sa tahurun)"],
  50: ['The reward of visiting the sick', 'Whoever visits a sick Muslim walks along a path of Paradise until he sits, and is then cloaked in mercy. The hadith in Arabic and English.'],
  51: ['Duas for someone near the end of life (Allahumma ighfir li)'],
  52: ['What a dying person is reminded to say (La ilaha illallah)', 'La ilaha illallah: whoever has these as their last words will enter Paradise. The hadith in Arabic, with its source, from Hisn al-Muslim.'],
  53: ["Dua for a calamity or loss (Inna lillahi wa inna ilayhi raji'un)"],
  54: ['Dua when closing the eyes of the deceased (Allahumma ighfir)', 'O Allah, forgive him and elevate his station among those who are guided: the dua said on closing the eyes of the deceased. In Arabic, with source.'],
  55: ['Janazah duas for the deceased at the funeral prayer'],
  56: ['Janazah duas for a child at the funeral prayer', "Allahummaj'alhu lana faratan: O Allah, make him for us a precursor, a forerunner and a cause of reward. Duas for a child's funeral prayer."],
  57: ['What to say for condolences (Inna lillahi ma akhadh)'],
  58: ['Dua when placing the deceased in the grave (Bismillah)'],
  59: ['Dua after burying the deceased (Allahumma ighfir lah)'],
  60: ["Dua for visiting graves (Assalamu 'alaykum ahlad-diyar)"],
  61: ["Duas for strong wind and storms (Allahumma inni as'aluka khayraha)"],
  62: ["Dua when hearing thunder (Subhanal-ladhi yusabbihur-ra'du)"],
  63: ['Duas for asking for rain (Allahumma aghithna)'],
  64: ["Dua when it rains (Allahumma sayyiban nafi'a)"],
  65: ['Dua after rain (Mutirna bifadlillahi wa rahmatih)'],
  66: ['Dua for clear skies after too much rain (Allahumma hawalayna)'],
  67: ['Dua for sighting the new moon (Allahumma ahillahu)'],
  68: ["Duas for breaking the fast at iftar (Dhahabaz-zama')"],
  69: ['Dua before eating (Bismillah)', 'Say Bismillah before eating, and if you forget: In the Name of Allah, in the beginning and in the end. With the duas for food and milk, in Arabic.'],
  70: ["Duas after eating (Alhamdu lillahil-ladhi at'amani)"],
  71: ['Dua of a guest for the host (Allahumma barik lahum)'],
  72: ["Dua for someone who gives you food or drink (Allahumma at'im)"],
  73: ["Dua when breaking the fast at someone's home (Aftara 'indakum)"],
  74: ['What to do when invited to eat while fasting', 'Reply to the invitation. If you are fasting, ask Allah to bless your host, and if you are not, then eat. The hadith in Arabic and English.'],
  75: ["What to say when insulted while fasting (Inni sa'im)"],
  76: ['Dua on seeing the first fruit of the season (Allahumma barik lana)'],
  77: ['What to say after sneezing, and how to reply', 'The one who sneezes says Alhamdulillah, the reply is Yarhamukallah, and the answer to that is: May Allah guide you and set your affairs in order.'],
  78: ['What to say when a non-Muslim sneezes and praises Allah'],
  79: ["Dua for newlyweds (Barakallahu lak, wa baraka 'alayk)"],
  80: ['Dua for the wedding night or buying an animal', 'O Allah, I ask You for the goodness of her and the goodness upon which You have created her. The dua in Arabic and English, with its source.'],
  81: ['Dua before marital intimacy (Allahumma jannibnash-Shaytan)'],
  82: ["Dua for anger (A'udhu billahi minash-Shaytanir-rajim)"],
  83: ["Dua on seeing someone in hardship (Alhamdu lillahil-ladhi 'afani)"],
  84: ['Dua to repeat while sitting in a gathering', "My Lord, forgive me and accept my repentance, You are the Ever-Relenting, the All-Forgiving. Repeated by the Prophet ﷺ in a gathering, in Arabic."],
  85: ['Dua for ending a gathering (Subhanaka Allahumma wa bihamdik)'],
  86: ['How to reply to “May Allah forgive you” (Wa laka)', 'When someone says “May Allah forgive you”, the reply is Wa laka: And you. In Arabic with transliteration and source, from Hisn al-Muslim.'],
  87: ['Dua for someone who does you a favour (Jazakallahu khayra)'],
  88: ['How to be protected from the Dajjal', 'Memorize ten verses from the beginning of Surat Al-Kahf, and seek refuge from the Dajjal after the final tashahhud. In Arabic and English, with sources.'],
  89: ['How to reply to “I love you for the sake of Allah” (Ahabbaka)'],
  90: ['Dua for someone who offers you some of their wealth'],
  91: ['Dua for the lender when repaying a loan (Barakallahu laka)'],
  92: ["Dua for fear of shirk (Allahumma inni a'udhu bika an ushrika)"],
  93: ['How to reply to “May Allah bless you” (Wa fika barakallah)'],
  94: ['Dua against evil omens (Allahumma la tayra illa tayruk)'],
  95: ['Dua for riding any transport (Subhanal-ladhi sakhkhara lana)', 'Subhanal-ladhi sakhkhara lana hadha… Glory is to Him Who has provided this for us though we could never have had it by our efforts. With Arabic and source.'],
  96: ['Travel dua for a journey (Subhanal-ladhi sakhkhara lana hadha)', 'The travel dua in full: Allahu Akbar three times, then Subhanal-ladhi sakhkhara lana hadha. In Arabic with transliteration, meaning and source.'],
  97: ['Dua for entering a town or village (Allahumma Rabbas-samawat)'],
  98: ['Dua for entering the market (La ilaha illallah wahdahu)'],
  99: ['What to say when your animal or vehicle stumbles (Bismillah)', 'Say Bismillah, With the Name of Allah, when the animal or transport you are riding stumbles. In Arabic with its source, from Hisn al-Muslim.'],
  100: ["Traveller's dua for those staying behind (Astawdi'ukumullah)"],
  101: ["Farewell duas for a traveller (Astawdi'ullaha dinak)"],
  102: ['Takbir going uphill and tasbih going downhill on a journey', 'Jabir said that they would say Allahu Akbar when going up and Subhanallah when coming down on a journey. The hadith in Arabic, with its source.'],
  103: ["Dua of the traveller near dawn (Sami'a sami'un bihamdillah)"],
  104: ["Dua for stopping or staying somewhere (A'udhu bikalimatillah)"],
  105: ['Dua for returning from travel', 'Say Allahu Akbar three times from every high place, then: We return repentant to our Lord, worshipping our Lord, and praising our Lord. In Arabic.'],
  106: ['What to say on hearing good news or bad news', 'For what pleased him the Prophet ﷺ praised Allah by Whose blessings good things are perfected, and otherwise said: Praise is to Allah in all circumstances.'],
  107: ['The reward of sending prayers upon the Prophet ﷺ', 'Five hadiths on sending prayers upon the Prophet ﷺ, in Arabic with their sources, from Hisn al-Muslim.'],
  108: ['The reward of spreading salam, the Islamic greeting', 'Three narrations on spreading the greeting of salam, in Arabic with their sources in Al-Bukhari and Muslim, from Hisn al-Muslim.'],
  109: ['How to return the greeting of a non-Muslim', 'If one of the People of the Scripture greets you with As-Salamu \'alaykum, then say: And upon you. The hadith in Arabic, with its source.'],
  110: ['What to say when a rooster crows or a donkey brays', "When a rooster crows, ask Allah for His favor. When a donkey brays, seek refuge in Allah from Satan. The hadith in Arabic and English, with its source."],
  111: ['What to say when dogs bark at night', 'Seek refuge in Allah when you hear a dog barking or a donkey braying in the night. The hadith in Arabic and English, with its source.'],
  112: ["Dua for someone you have insulted (Allahumma fa'ayyuma mu'minin)"],
  113: ['How a Muslim should praise another Muslim', 'Say: I consider such and such a person to be so, and Allah is his Assessor. The etiquette of praise in Arabic and English, with its source.'],
  114: ["What to say when someone praises you (Allahumma la tu'akhidhni)"],
  115: ['The Talbiyah for Hajj and Umrah (Labbayk Allahumma labbayk)'],
  116: ['Takbir when passing the Black Stone in tawaf', 'In tawaf, the Prophet ﷺ pointed towards the Black Stone each time he passed its corner and said Allahu Akbar. In Arabic, with its source.'],
  117: ['Dua between the Yemeni Corner and the Black Stone (Rabbana atina)'],
  118: ['What to say at Mount Safa and Mount Marwah', 'What the Prophet ﷺ recited at Safa and Marwah: Surely Safa and Marwah are among the signs of Allah, then takbir and dua. In Arabic and English.'],
  119: ['Dua for the Day of Arafah (La ilaha illallahu wahdahu)'],
  120: ['Dhikr and dua at Muzdalifah', "At Al-Mash'ar Al-Haram the Prophet ﷺ faced the qiblah, supplicated and extolled Allah until it was bright, and left before sunrise. With source."],
  121: ['Takbir with each pebble when stoning the Jamarat', 'Allahu Akbar with every pebble, and dua facing the qiblah after the first and second pillars but not after the third. In Arabic, with sources.'],
  122: ['What to say when amazed or delighted (Subhanallah)', 'Subhanallah, Glory is to Allah, and Allahu Akbar, Allah is the Most Great: what to say in moments of amazement and delight. With sources.'],
  123: ['Prostration of gratitude on receiving good news', 'When news came that pleased him, the Prophet ﷺ would prostrate in gratitude to Allah. In Arabic and English, with sources, from Hisn al-Muslim.'],
  124: ['Dua for pain in the body', 'Put your hand where it hurts, say Bismillah three times, then seven times: I seek refuge in Allah and in His Power from the evil of what I find.'],
  125: ['What to say to avoid giving the evil eye', 'If something of your brother, yourself or your wealth impresses you, invoke blessings for it, for the evil eye is true. With Arabic and sources.'],
  126: ['What to say when startled (La ilaha illallah)'],
  127: ['Dua for slaughtering a sacrifice (Bismillah wallahu Akbar)'],
  128: ["Dua against the plots of devils (A'udhu bikalimatillah)"],
  129: ['Istighfar: seeking forgiveness and repenting to Allah', 'Six hadiths on seeking forgiveness, with the words: I seek the forgiveness of Allah the Mighty, the Living, the Eternal, and I repent to Him.'],
  130: ['The reward of tasbih, tahmid, tahlil and takbir', 'What the Prophet ﷺ said about Subhanallah, Alhamdulillah, La ilaha illallah and Allahu Akbar. 12 readings in Arabic and English, with sources.'],
  131: ['How the Prophet ﷺ counted tasbih', "Abdullah bin 'Amr said: I saw the Prophet ﷺ counting the glorification of his Lord on his right hand. In Arabic and English, with its source."],
  132: ['What to do at nightfall: good manners for the home', "When night falls, keep children in, shut the doors, cover vessels and put out lamps, mentioning Allah's name. The hadith in Arabic and English."],
};

const LIMIT = 155;

/** Readable Latin letters: "Allāhumma ‘innī ‘a`ūdhu" -> "Allahumma inni a'udhu". */
export function plainLatin(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\[\]]/g, '')
    // An article written apart from the word it runs on from: "mina ‘l-hammi" is "minal-hammi".
    .replace(/(\w) [‘’'](?=l-|ll|s-|sh-|th-|dh-|d-|t-)/g, '$1')
    // A hamza before a word's first vowel is not written in everyday spelling; ` (ayn) is.
    .replace(/(^|[\s(-])[‘’'](?=[a-zA-Z`])/g, '$1')
    .replace(/[`‘’]/g, "'")
    .replace(/\s+/g, ' ').trim();
}

function cut(text, limit) {
  if (text.length <= limit) return text;
  const short = text.slice(0, limit - 1);
  return `${short.slice(0, short.lastIndexOf(' ')).replace(/[\s,;:.(-]+$/, '')}…`;
}

const segmentsOf = (part, kind) => part.filter((segment) => segment.kind === kind).map((segment) => segment.text).join(' ');

function describe(entry) {
  const latin = cut(plainLatin(segmentsOf(entry.parts[0], 'transliteration')), 56).replace(/[.,!]$/, '').replace(/[^…]$/, '$&:');
  // The footnote numbers left in the translation ("the outcast.1") mean nothing away from their page.
  const meaning = segmentsOf(entry.parts[0], 'translation').replace(/([.,])\d\b/g, '$1').replace(/^["“]/, '').trim().replace(/[^.!?…)]$/, '$&.');
  const count = entry.parts.length;
  const tail = count > 1 ? ` ${count} readings in Arabic with transliteration.` : ' With Arabic and source.';
  return `${latin} ${cut(meaning, LIMIT - latin.length - 1 - tail.length)}${tail}`;
}

/** The title and description for a chapter, or null for one this file does not know. */
export function duaSearchText(entry) {
  const [title, description] = CHAPTERS[entry.sequence ?? entry.number] ?? [];
  return title ? { title, description: description ?? describe(entry) } : null;
}

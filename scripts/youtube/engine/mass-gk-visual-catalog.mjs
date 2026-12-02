// scripts/youtube/engine/mass-gk-visual-catalog.mjs
/**
 * VizhiTN Mass Tamil & India GK Visual Quiz Catalog (#3 Style)
 * Designed for Morning Quiz Set 1 (07:35 AM IST):
 *   - Visual Flag / Symbol / Landmark / Heritage / India & Tamil Nadu Mass GK
 *   - 5-Second Animated Countdown + Visual/Answer Reveal + Fact Byte
 *   - Appeals to all Tamil viewers (students + general Shorts audience) while feeding TNPSC subscribers.
 */

const flagSvg = (rectsHtml) =>
  `<svg viewBox="0 0 180 112" width="210" height="130" xmlns="http://www.w3.org/2000/svg" style="border-radius:14px;border:3px solid #CBD5E1;box-shadow:0 8px 20px rgba(15,23,42,0.12);display:block;">${rectsHtml}</svg>`;

export const MASS_GK_VISUAL_QUIZ_BANK = [
  {
    id: 'massgk-flag-japan',
    subject: 'world-gk',
    subjectLabel: 'உலகப் பொது அறிவு (Visual GK)',
    subjectColor: '#DC2626',
    challengeTagTa: '5-SEC VISUAL GK',
    sourceTagTa: 'GUESS THE FLAG',
    hookPrefixTa: '5 நொடியில் கண்டுபிடிங்க',
    visualSvg: flagSvg('<rect width="180" height="112" fill="#FFFFFF"/><circle cx="90" cy="56" r="32" fill="#BC002D"/>'),
    questionTa: 'வெள்ளை நிறப் பின்னணியில் சிவப்பு சூரிய வட்டம் கொண்ட இந்தக் கொடி எந்த நாட்டினுடையது?',
    options: [
      { key: 'A', text: 'தென் கொரியா' },
      { key: 'B', text: 'ஜப்பான் (உதயசூரியன் நாடு)' },
      { key: 'C', text: 'வங்கதேசம்' },
      { key: 'D', text: 'பிலிப்பைன்ஸ்' }
    ],
    correctKey: 'B',
    explanationTa: 'ஜப்பான் நாட்டின் "ஹினோமாரு" கொடியில் உள்ள சிவப்பு வட்டம் உதயமாகும் சூரியனைக் குறிக்கிறது.',
    verifiedData: {
      who: 'ஜப்பான் — "உதய சூரியன் நாடு" (Land of the Rising Sun)',
      when: 'தலைநகரம்: டோக்கியோ | நாணயம்: யென் (Yen)',
      whichBook: 'உலகப் பொது அறிவு & TNPSC World Geography GK',
      pyqReference: 'SSC / TNPSC & பொது அறிவுத் தேர்வுகளில் அடிக்கடி கேட்கப்படும் வினா!',
      examPointersTa: [
        'பச்சை நிறப் பின்னணியில் சிவப்பு வட்டம் இருந்தால் அது வங்கதேசம் (Bangladesh) கொடி!',
        'ஜப்பானின் பழைய பெயர் "நிப்பான்" (Nippon) — இதன் பொருள் சூரியன் உதிக்கும் இடம்.'
      ]
    },
    topTrendingTags: ['#GuessTheFlag', '#TamilGK', '#WorldGK', '#QuizTamil', '#Shorts']
  },
  {
    id: 'massgk-flag-bangladesh',
    subject: 'world-gk',
    subjectLabel: 'உலகப் பொது அறிவு (Visual GK)',
    subjectColor: '#059669',
    challengeTagTa: '90% MISTAKE GK',
    sourceTagTa: 'GUESS THE FLAG',
    hookPrefixTa: 'இந்த கொடி எந்த நாடு',
    visualSvg: flagSvg('<rect width="180" height="112" fill="#006A4E"/><circle cx="80" cy="56" r="32" fill="#F42A41"/>'),
    questionTa: 'பச்சை நிறத்தில் சற்று இடப்பக்கம் நகர்ந்த சிவப்பு வட்டம் கொண்ட இந்தக் கொடி எந்த அண்டை நாடு?',
    options: [
      { key: 'A', text: 'பாகிஸ்தான்' },
      { key: 'B', text: 'வங்கதேசம் (Bangladesh)' },
      { key: 'C', text: 'மாலத்தீவு' },
      { key: 'D', text: 'ஜப்பான்' }
    ],
    correctKey: 'B',
    explanationTa: 'வங்கதேசக் கொடியில் பச்சை நிலப்பரப்பையும், சிவப்பு வட்டம் விடுதலைக்காகச் சிந்திய ரத்தத்தையும் குறிக்கிறது.',
    verifiedData: {
      who: 'வங்கதேசம் (தலைநகரம்: டாக்கா | நாணயம்: டாக்கா)',
      when: '1971 டிசம்பர் 16 அன்று தனி நாடானது (முதல் பிரதமர்: ஷேக் முஜிபுர் ரஹ்மான்)',
      whichBook: 'இந்தியா & அண்டை நாடுகள் — பொது அறிவு',
      pyqReference: 'இந்தியாவுடன் மிக நீளமான நில எல்லையைப் பகிரும் நாடு (4,096 கி.மீ)!',
      examPointersTa: [
        'இந்தியாவுடன் அதிக நில எல்லை (4,096 கி.மீ) கொண்ட அண்டை நாடு வங்கதேசம்தான்!',
        'வங்கதேச தேசிய கீதமான "அமார் சோனார் பங்களா"-வை எழுதியவர் ரவீந்திரநாத் தாகூர்.'
      ]
    },
    topTrendingTags: ['#WorldFlags', '#TamilGK', '#NeighborsOfIndia', '#QuizShorts', '#Shorts']
  },
  {
    id: 'massgk-flag-switzerland',
    subject: 'world-gk',
    subjectLabel: 'உலக அதிசய GK (Visual)',
    subjectColor: '#DC2626',
    challengeTagTa: '5-SEC VISUAL GK',
    sourceTagTa: 'WORLD RECORD',
    hookPrefixTa: 'ஆச்சரியமான பொது அறிவு',
    visualSvg: flagSvg('<rect width="180" height="112" fill="#D52B1E"/><rect x="78" y="22" width="24" height="68" rx="2" fill="#FFFFFF"/><rect x="56" y="44" width="68" height="24" rx="2" fill="#FFFFFF"/>'),
    questionTa: 'செவ்வகமாக இல்லாமல் முழு சதுர வடிவில் இருக்கும் இந்தக் கொடி உலகின் எந்தப் பணக்கார நாட்டினுடையது?',
    options: [
      { key: 'A', text: 'டென்மார்க்' },
      { key: 'B', text: 'சுவிட்சர்லாந்து' },
      { key: 'C', text: 'கனடா' },
      { key: 'D', text: 'நார்வே' }
    ],
    correctKey: 'B',
    explanationTa: 'உலகில் சுவிட்சர்லாந்து மற்றும் வாடிகன் சிட்டி ஆகிய 2 நாடுகளின் கொடிகள் மட்டுமே முழு சதுர (Square) வடிவில் உள்ளன!',
    verifiedData: {
      who: 'சுவிட்சர்லாந்து (தலைநகரம்: பெர்ன்)',
      when: 'செஞ்சிலுவைச் சங்கத்தின் (Red Cross) தலைமையகம் ஜெனீவாவில் உள்ளது',
      whichBook: 'உலக அதிசயங்கள் & பொது அறிவு',
      pyqReference: '90% பேர் தவறாக செவ்வகம் என நினைக்கும் பிரபலக் கொடி வினா!',
      examPointersTa: [
        'உலகின் இரண்டாவது சதுர வடிவக் கொடி வாடிகன் சிட்டி (Vatican City) உடையது.',
        'மருத்துவச் சின்னமான Red Cross கொடியின் நிறம் சுவிட்சர்லாந்து கொடியின் நேர் எதிர் வண்ணம்!'
      ]
    },
    topTrendingTags: ['#SwitzerlandFlag', '#DidYouKnowTamil', '#TamilGK', '#QuizTamil', '#Shorts']
  },
  {
    id: 'massgk-flag-nepal',
    subject: 'world-gk',
    subjectLabel: 'உலகப் பொது அறிவு (Visual GK)',
    subjectColor: '#1D4ED8',
    challengeTagTa: '99% UNIQUE GK',
    sourceTagTa: 'FLAG RECORD',
    hookPrefixTa: 'உலகில் ஒரே ஒரு நாடு',
    visualSvg: flagSvg('<rect width="180" height="112" fill="#F8FAFC"/><polygon points="45,12 135,52 78,52 142,102 45,102" fill="#DC143C" stroke="#003893" stroke-width="5"/><circle cx="72" cy="80" r="10" fill="#FFFFFF"/><path d="M62,38 A12,12 0 0,0 82,38 A9,9 0 0,1 62,38 Z" fill="#FFFFFF"/>'),
    questionTa: 'உலகிலேயே நான்கு மூலைகள் (செவ்வகம்/சதுரம்) இல்லாமல் முக்கோண வடிவில் உள்ள ஒரே நாட்டுக் கொடி எது?',
    options: [
      { key: 'A', text: 'பூடான்' },
      { key: 'B', text: 'நேபாளம் (Nepal)' },
      { key: 'C', text: 'இலங்கை' },
      { key: 'D', text: 'திபெத்' }
    ],
    correctKey: 'B',
    explanationTa: 'நேபாளத்தின் இரட்டை முக்கோணக் கொடி இமயமலைச் சிகரங்களையும் இந்து-புத்த மரபையும் குறிக்கிறது.',
    verifiedData: {
      who: 'நேபாளம் (தலைநகரம்: காத்மாண்டு | உலகின் உயரமான எவரெஸ்ட் சிகரம்)',
      when: '1962 டிசம்பர் 16 முதல் தற்போதைய வடிவம்',
      whichBook: 'உலக புவியியல் & அண்டை நாடுகள் GK',
      pyqReference: 'பல தேர்வுகளில் கேட்கப்படும் உலகின் தனித்துவமான கொடி!',
      examPointersTa: [
        'உலகின் மிக உயரமான எவரெஸ்ட் சிகரம் (8,848.86 மீ) நேபாளத்தில் அமைந்துள்ளது.',
        'சார்க் (SAARC) கூட்டமைப்பின் தலைமையகம் காத்மாண்டுவில் உள்ளது!'
      ]
    },
    topTrendingTags: ['#NepalFlag', '#WorldGK', '#TamilFacts', '#QuizShorts', '#Shorts']
  },
  {
    id: 'massgk-tn-temple-thanjavur-shadow',
    subject: 'tamil-heritage',
    subjectLabel: 'தமிழ்நாடு அதிசயம் & வரலாறு',
    subjectColor: '#B45309',
    challengeTagTa: 'CHOLA MYSTERY',
    sourceTagTa: 'TN HERITAGE',
    hookPrefixTa: 'தமிழ்நாட்டின் பொறியியல் அதிசயம்',
    questionTa: '1,000 ஆண்டுகள் ஆகியும் மதியம் நிழல் தரையில் விழாமல் அமைக்கப்பட்ட தஞ்சை பெரிய கோவிலைக் கட்டிய சோழ மன்னன் யார்?',
    options: [
      { key: 'A', text: 'முதலாம் ராஜேந்திர சோழன்' },
      { key: 'B', text: 'முதலாம் ராஜராஜ சோழன்' },
      { key: 'C', text: 'கரிகாலச் சோழன்' },
      { key: 'D', text: 'குலோத்துங்க சோழன்' }
    ],
    correctKey: 'B',
    explanationTa: 'கி.பி. 1010-ல் முதலாம் ராஜராஜ சோழனால் கட்டப்பட்ட பிரகதீஸ்வரர் கோவில், உலகின் அதிசயங்களில் ஒன்றான யுனெஸ்கோ சின்னமாகும்.',
    verifiedData: {
      who: 'முதலாம் ராஜராஜ சோழன் (தலைமைச் சிற்பி: குஞ்சர மல்லன் ராஜராஜப் பெருந்தச்சன்)',
      when: 'கி.பி. 1003 – 1010 (1987-ல் UNESCO உலகப் பாரம்பரியச் சின்னம்)',
      whichBook: '7-ம் & 11-ம் வகுப்பு சமச்சீர் வரலாறு (சோழப் பேரரசு)',
      pyqReference: 'TNPSC Unit 8 & தமிழ்நாடு கலாச்சார பொது அறிவு வினா!',
      examPointersTa: [
        'விமானத்தின் உயரம் 216 அடி; உச்சியில் உள்ள ஒரே கும்பக்கல் சுமார் 80 டன் எடையுள்ளதாகக் கருதப்படுகிறது!',
        'சிமெண்ட் இல்லாமல் கற்களை ஒன்றோடொன்று பூட்டும் Interlocking முறையில் கட்டப்பட்டது.'
      ]
    },
    topTrendingTags: ['#ThanjavurBigTemple', '#RajarajaCholan', '#TamilHistory', '#TNPSC', '#Shorts']
  },
  {
    id: 'massgk-tn-kallanai-karikalan',
    subject: 'tamil-heritage',
    subjectLabel: 'தமிழ்நாடு பெருமை GK',
    subjectColor: '#0284C7',
    challengeTagTa: 'WORLD OLDEST DAM',
    sourceTagTa: 'TAMIL HERITAGE',
    hookPrefixTa: 'தமிழரின் 2000 ஆண்டு சாதனை',
    questionTa: 'இன்றும் பயன்பாட்டில் உள்ள உலகின் மிகப் பழமையான அணைகளில் ஒன்றான "கல்லணை" எந்த நதியின் குறுக்கே கட்டப்பட்டுள்ளது?',
    options: [
      { key: 'A', text: 'வைகை நதி' },
      { key: 'B', text: 'தாமிரபரணி நதி' },
      { key: 'C', text: 'காவிரி நதி' },
      { key: 'D', text: 'பாலாறு' }
    ],
    correctKey: 'C',
    explanationTa: 'கி.பி. 2-ம் நூற்றாண்டில் கரிகாலச் சோழன் திருச்சி–தஞ்சாவூர் எல்லையில் காவிரி நதியின் குறுக்கே கல்லணையைக் கட்டினார்.',
    verifiedData: {
      who: 'கரிகாலச் சோழன் (நீளம் ~329 மீ, அகலம் ~20 மீ)',
      when: 'சுமார் 2,000 ஆண்டுகள் பழமையானது (கி.பி. 150 வாக்கில்)',
      whichBook: 'தமிழ்நாடு வரலாறு & நீர்ப்பாசனப் பொறியியல்',
      pyqReference: 'சர் ஆர்தர் காட்டன் கல்லணையைப் பார்த்து வியந்து "Grand Anicut" எனப் பெயரிட்டார்!',
      examPointersTa: [
        'ஓடும் தண்ணீரின் வேகத்தைக் குறைக்க சுண்ணாம்பும் களிமண்ணும் கற்களும் நீருக்கடியில் புதையும்படி அமைக்கப்பட்டது.',
        'இதன் தொழில்நுட்பத்தைப் பார்த்து ஆங்கிலேயப் பொறியாளர்கள் "Grand Anicut" எனப் போற்றினர்.'
      ]
    },
    topTrendingTags: ['#Kallanai', '#KarikalaCholan', '#TamilPride', '#TamilGK', '#Shorts']
  },
  {
    id: 'massgk-tn-keezhadi-age',
    subject: 'tamil-heritage',
    subjectLabel: 'தமிழ்நாடு தொல்லியல் (GK)',
    subjectColor: '#B45309',
    challengeTagTa: 'KEEŽHADI FACT',
    sourceTagTa: 'TAMIL HISTORY',
    hookPrefixTa: 'தமிழ் நாகரிக ரகசியம்',
    questionTa: 'சங்க கால நகர நாகரிகத்தை நிரூபித்த "கீழடி அகழ்வாராய்ச்சி" தமிழ்நாட்டின் எந்த மாவட்டத்தில் உள்ளது?',
    options: [
      { key: 'A', text: 'மதுரை மாவட்டம்' },
      { key: 'B', text: 'சிவகங்கை மாவட்டம்' },
      { key: 'C', text: 'தூத்துக்குடி மாவட்டம்' },
      { key: 'D', text: 'திருநெல்வேலி மாவட்டம்' }
    ],
    correctKey: 'B',
    explanationTa: 'வைகை நதிக்கரையில் சிவகங்கை மாவட்டத்தில் உள்ள கீழடி, கி.மு. 6-ம் நூற்றாண்டு நகர நாகரிகத்தை உலகிற்குக் காட்டியது.',
    verifiedData: {
      who: 'தமிழ்நாடு அரசு தொல்லியல் துறை & அமர்நாத் ராமகிருஷ்ணா (முதல் கட்டம்)',
      when: 'கரிமச் சோதனையில் கி.மு. 580 (சுமார் 2,600 ஆண்டுகள் பழமை)',
      whichBook: 'தமிழ்நாடு Unit 8 தொல்லியல் & பொது அறிவு',
      pyqReference: 'ஆதிச்சநல்லூர் & சிவகளை = தூத்துக்குடி மாவட்டம் | கொற்கை = தூத்துக்குடி!',
      examPointersTa: [
        'கீழடி = சிவகங்கை மாவட்டம் (மதுரை எல்லைக்கு அருகில்) — இங்கே 90% பேர் மதுரை எனத் தவறாக எழுதுவார்கள்!',
        'சிவகளையில் கண்டெடுக்கப்பட்ட நெல் உமிகள் சுமார் 3,200 ஆண்டுகள் பழமையானவை எனத் தரவுகள் காட்டுகின்றன.'
      ]
    },
    topTrendingTags: ['#Keezhadi', '#TamilCivilization', '#TamilNaduGK', '#TNPSCUnit8', '#Shorts']
  },
  {
    id: 'massgk-india-first-rocket-thumba',
    subject: 'india-science',
    subjectLabel: 'இந்தியா விண்வெளி GK',
    subjectColor: '#4F46E5',
    challengeTagTa: 'ISRO PROUD FACT',
    sourceTagTa: 'INDIA GK',
    hookPrefixTa: 'நம்ப முடியாத ISRO வரலாறு',
    questionTa: 'இந்தியாவின் முதல் ராக்கெட் பாகங்களை சைக்கிளிலும் மாட்டு வண்டியிலும் எடுத்துச் சென்று 1963-ல் ஏவிய இடம் எது?',
    options: [
      { key: 'A', text: 'ஸ்ரீஹரிகோட்டா (ஆந்திரா)' },
      { key: 'B', text: 'தும்பா — திருவனந்தபுரம் (கேரளா)' },
      { key: 'C', text: 'மகேந்திரகிரி (தமிழ்நாடு)' },
      { key: 'D', text: 'குலசேகரபட்டினம்' }
    ],
    correctKey: 'B',
    explanationTa: '1963 நவம்பர் 21 அன்று கேரளாவின் தும்பா (TERLS) மையத்தில் இருந்து இந்தியாவின் முதல் ராக்கெட் ஏவப்பட்டது.',
    verifiedData: {
      who: 'விக்ரம் சாராபாய் & டாக்டர் அப்துல் கலாம் குழுவினர்',
      when: '1963 நவம்பர் 21 (Nike-Apache ராக்கெட்)',
      whichBook: 'இந்திய விண்வெளி வரலாறு (ISRO Milestones)',
      pyqReference: 'இன்று தமிழ்நாட்டின் குலசேகரபட்டினத்தில் இந்தியாவின் 2வது ராக்கெட் ஏவுதளம் அமைகிறது!',
      examPointersTa: [
        'பூமத்திய ரேகைக்கு (Magnetic Equator) அருகில் இருந்ததால் தும்பா தேர்ந்தெடுக்கப்பட்டது.',
        'குலசேகரபட்டினம் (தூத்துக்குடி) சிறிய செயற்கைக்கோள் (SSLV) ஏவுதளமாக உருவாகிறது.'
      ]
    },
    topTrendingTags: ['#ISROHistory', '#APJAbdulKalam', '#IndiaGK', '#TamilFacts', '#Shorts']
  },
  {
    id: 'massgk-space-venus-rotation',
    subject: 'science',
    subjectLabel: 'விண்வெளி அதிசய GK',
    subjectColor: '#7C3AED',
    challengeTagTa: 'SPACE MYSTERY',
    sourceTagTa: 'SCIENCE GK',
    hookPrefixTa: 'விண்வெளியில் ஒரு விசித்திரம்',
    questionTa: 'சூரியக் குடும்பத்தில் ஒரு "நாள்" (தன் அச்சில் சுற்ற) ஒரு "வருடத்தை" (சூரியனைச் சுற்ற) விட நீளமான கோள் எது?',
    options: [
      { key: 'A', text: 'புதன் (Mercury)' },
      { key: 'B', text: 'வெள்ளி (Venus)' },
      { key: 'C', text: 'செவ்வாய் (Mars)' },
      { key: 'D', text: 'வியாழன் (Jupiter)' }
    ],
    correctKey: 'B',
    explanationTa: 'வெள்ளி (Venus) சூரியனைச் சுற்ற 225 நாட்களும், ஆனால் தன்னைத்தானே ஒருமுறை சுற்ற 243 புவி நாட்களும் எடுத்துக்கொள்கிறது!',
    verifiedData: {
      who: 'வெள்ளி (Venus — சூரியக் குடும்பத்தின் மிக வெப்பமான கோள்)',
      when: '1 வெள்ளி நாள் = 243 புவி நாட்கள் | 1 வெள்ளி வருடம் = 225 புவி நாட்கள்',
      whichBook: '6-ம் & 9-ம் வகுப்பு சமச்சீர் புவியியல் & விண்வெளி GK',
      pyqReference: 'வெள்ளி & யுரேனஸ் மட்டுமே கிழக்கிலிருந்து மேற்காக (Clockwise) சுழல்கின்றன!',
      examPointersTa: [
        'பூமியின் இரட்டை சகோதரி (Earth’s Twin) & காலை/மாலை நட்சத்திரம் என அழைக்கப்படுவது வெள்ளி.',
        'அடர்த்தியான CO2 வாயு மண்டலம் உள்ளதால் புதனை விட வெள்ளிதான் மிக அதிக வெப்பமான கோள்!'
      ]
    },
    topTrendingTags: ['#SpaceFactsTamil', '#Venus', '#ScienceGK', '#QuizTamil', '#Shorts']
  },
  {
    id: 'massgk-body-liver-regenerate',
    subject: 'science',
    subjectLabel: 'மனித உடல் அதிசய GK',
    subjectColor: '#059669',
    challengeTagTa: 'HUMAN BODY GK',
    sourceTagTa: 'BIOLOGY FACT',
    hookPrefixTa: 'நம் உடலின் சூப்பர் பவர்',
    questionTa: 'மனித உடலில் 70% வரை அறுவை சிகிச்சையால் நீக்கப்பட்டாலும், மீண்டும் தானாகவே வளரும் திறன் கொண்ட ஒரே உள் உறுப்பு எது?',
    options: [
      { key: 'A', text: 'சிறுநீரகம் (Kidney)' },
      { key: 'B', text: 'கல்லீரல் (Liver)' },
      { key: 'C', text: 'இதயம் (Heart)' },
      { key: 'D', text: 'நுரையீரல் (Lungs)' }
    ],
    correctKey: 'B',
    explanationTa: 'மனித உடலின் மிகப்பெரிய சுரப்பியான கல்லீரல் (Liver) மட்டுமே சேதமடைந்த திசுக்களைத் தானே முழுமையாக மீண்டும் வளர்க்கும் திறன் கொண்டது.',
    verifiedData: {
      who: 'கல்லீரல் (Liver — மனித உடலின் ரசாயனத் தொழிற்சாலை)',
      when: 'உடலில் 500-க்கும் மேற்பட்ட முக்கியப் பணிகளைச் செய்கிறது',
      whichBook: 'மனித உடலியல் & பொது அறிவு GK',
      pyqReference: 'சிறுநீரகம் இரத்தத்தைச் சுத்திகரிக்கிறது; கல்லீரல் பித்தநீரை (Bile) உற்பத்தி செய்கிறது!',
      examPointersTa: [
        'உடலின் மிகப்பெரிய உள் உறுப்பு மற்றும் சுரப்பி = கல்லீரல் (~1.5 கிலோ).',
        'உடலின் கடினமான பொருள் = பற்களின் எனாமல் (Enamel).'
      ]
    },
    topTrendingTags: ['#HumanBodyFacts', '#Liver', '#BiologyGK', '#TamilFacts', '#Shorts']
  },
  {
    id: 'massgk-india-coral-island-lakshadweep',
    subject: 'geography',
    subjectLabel: 'இந்தியப் புவியியல் GK',
    subjectColor: '#0284C7',
    challengeTagTa: 'INDIA GK',
    sourceTagTa: 'GEOGRAPHY',
    hookPrefixTa: 'இந்தியாவின் அழகிய தீவு',
    questionTa: 'பவளப் பாறைகளால் (Coral Reefs) மட்டுமே உருவான இந்தியாவின் யூனியன் பிரதேசம் எது?',
    options: [
      { key: 'A', text: 'அந்தமான் நிக்கோபார்' },
      { key: 'B', text: 'லட்சத்தீவு (Lakshadweep)' },
      { key: 'C', text: 'புதுச்சேரி' },
      { key: 'D', text: 'டாமன் & டையூ' }
    ],
    correctKey: 'B',
    explanationTa: 'அரபிக்கடலில் அமைந்துள்ள 36 தீவுகளைக் கொண்ட லட்சத்தீவு பவளப் பாறைகளால் உருவானது; தலைநகரம் கவரத்தி.',
    verifiedData: {
      who: 'லட்சத்தீவு (தலைநகரம்: கவரத்தி | 36 தீவுகள்)',
      when: '1973-ல் Laccadive, Minicoy & Amindivi தீவுகள் "லட்சத்தீவு" எனப் பெயர் மாற்றப்பட்டது',
      whichBook: '10-ம் வகுப்பு புவியியல் (இந்தியா — அமைவிடம்)',
      pyqReference: 'இந்தியாவின் ஒரே செயல்படும் எரிமலை அந்தமான் (Barren Island)-ல் உள்ளது!',
      examPointersTa: [
        'அந்தமான் & நிக்கோபார் = வங்காள விரிகுடா (எரிமலை & மலைத்தொடர் நீட்சி).',
        'லட்சத்தீவு = அரபிக்கடல் (முழுக்க பவளப் பாறைகளால் ஆன தீவுக்கூட்டம்).'
      ]
    },
    topTrendingTags: ['#Lakshadweep', '#IndiaGeography', '#TamilGK', '#TNPSC', '#Shorts']
  },
  {
    id: 'massgk-tn-longest-beach-marina',
    subject: 'tamil-heritage',
    subjectLabel: 'தமிழ்நாடு புவியியல் GK',
    subjectColor: '#0EA5E9',
    challengeTagTa: 'TN WORLD RECORD',
    sourceTagTa: 'CHENNAI FACT',
    hookPrefixTa: 'சென்னையின் உலக சாதனை',
    questionTa: 'உலகின் 2வது மிக நீளமான நகர்ப்புறக் கடற்கரையான சென்னை மெரினா கடற்கரையின் நீளம் சுமார் எவ்வளவு?',
    options: [
      { key: 'A', text: '5 கிலோமீட்டர்' },
      { key: 'B', text: '13 கிலோமீட்டர்' },
      { key: 'C', text: '22 கிலோமீட்டர்' },
      { key: 'D', text: '8 கிலோமீட்டர்' }
    ],
    correctKey: 'B',
    explanationTa: 'ஜார்ஜ் கோட்டை முதல் பட்டினப்பாக்கம் வரை சுமார் 13 கி.மீ நீளம் கொண்ட மெரினா கடற்கரை உலகின் 2வது நீளமான நகர்ப்புறக் கடற்கரை!',
    verifiedData: {
      who: 'சென்னை மெரினா கடற்கரை (1884-ல் ஆளுநர் கிராண்ட் டஃப் அழகுபடுத்தினார்)',
      when: 'தமிழ்நாட்டின் மொத்த கடற்கரை நீளம் ~1,076 கி.மீ (இந்தியாவில் 2வது நீளம்)',
      whichBook: '10-ம் வகுப்பு தமிழ்நாடு புவியியல்',
      pyqReference: 'உலகின் மிக நீளமான கடற்கரை: மியாமி/ப்ராயா டோ காசினோ (பிரேசில்).',
      examPointersTa: [
        'இந்தியாவில் அதிக கடற்கரை நீளம் கொண்ட மாநிலம் = குஜராத் (~1,600 கி.மீ), 2வது = தமிழ்நாடு (~1,076 கி.மீ)!',
        'தமிழ்நாட்டில் 14 கடற்கரை மாவட்டங்கள் உள்ளன.'
      ]
    },
    topTrendingTags: ['#MarinaBeach', '#ChennaiFacts', '#TamilNaduGK', '#QuizTamil', '#Shorts']
  },
  {
    id: 'massgk-tn-highest-peak-doddabetta',
    subject: 'geography',
    subjectLabel: 'தமிழ்நாடு மலைகள் GK',
    subjectColor: '#10B981',
    challengeTagTa: 'TN HIGHEST PEAK',
    sourceTagTa: 'NILGIRIS GK',
    hookPrefixTa: 'தமிழ்நாட்டின் உச்சி எது',
    questionTa: 'தமிழ்நாட்டின் மிக உயரமான சிகரமான "தொட்டபெட்டா" (2,637 மீட்டர்) எந்த மலைத்தொடரில் உள்ளது?',
    options: [
      { key: 'A', text: 'கொல்லிமலை' },
      { key: 'B', text: 'நீலகிரி மலை' },
      { key: 'C', text: 'ஆனைமலை' },
      { key: 'D', text: 'சேர்வராயன் மலை' }
    ],
    correctKey: 'B',
    explanationTa: 'நீலகிரி மாவட்டத்தில் ஊட்டிக்கு அருகில் உள்ள தொட்டபெட்டா (2,637 மீ) தமிழ்நாட்டின் மிக உயரமான சிகரமாகும்.',
    verifiedData: {
      who: 'தொட்டபெட்டா (2,637 மீ) | தென்னிந்தியாவின் உயரமான சிகரம் = ஆனைமுடி (2,695 மீ)',
      when: 'மேற்குத் தொடர்ச்சி மலையும் கிழக்குத் தொடர்ச்சி மலையும் கூடும் இடம் = நீலகிரி',
      whichBook: '10-ம் வகுப்பு தமிழ்நாடு இயற்கைப் பிரிவுகள்',
      pyqReference: 'மலைகளின் ராணி = ஊட்டி (உதகமண்டலம்) | ஏழைகளின் ஊட்டி = ஏற்காடு!',
      examPointersTa: [
        'தமிழ்நாட்டின் உயரமான சிகரம் = தொட்டபெட்டா (நீலகிரி, 2,637 மீ).',
        '2வது உயரமான சிகரம் = முக்குருத்தி (2,554 மீ).'
      ]
    },
    topTrendingTags: ['#Doddabetta', '#Nilgiris', '#TamilNaduGeography', '#TNPSC', '#Shorts']
  },
  {
    id: 'massgk-india-first-metro-kolkata',
    subject: 'india-gk',
    subjectLabel: 'இந்தியப் பொது அறிவு (GK)',
    subjectColor: '#2563EB',
    challengeTagTa: 'INDIA FIRST GK',
    sourceTagTa: 'TRANSPORT GK',
    hookPrefixTa: 'பலரும் தவறு செய்யும் GK',
    questionTa: 'டெல்லி இல்லை! இந்தியாவில் முதன்முதலில் "மெட்ரோ ரயில்" சேவை (1984) எந்த நகரத்தில் தொடங்கப்பட்டது?',
    options: [
      { key: 'A', text: 'மும்பை' },
      { key: 'B', text: 'கொல்கத்தா' },
      { key: 'C', text: 'சென்னை' },
      { key: 'D', text: 'பெங்களூரு' }
    ],
    correctKey: 'B',
    explanationTa: '1984 அக்டோபர் 24 அன்று கொல்கத்தாவில் (எஸ்பிளனேட் – பவானிபூர்) இந்தியாவின் முதல் மெட்ரோ ரயில் ஓடியது!',
    verifiedData: {
      who: 'கொல்கத்தா மெட்ரோ — இந்தியாவின் முதல் மெட்ரோ & முதல் ஆற்றுக்கு அடியில் செல்லும் மெட்ரோ (ஹூக்ளி)',
      when: '1984 அக்டோபர் 24 (டெல்லி மெட்ரோ 2002 | சென்னை மெட்ரோ 2015 ஜூன் 29)',
      whichBook: 'இந்திய போக்குவரத்து & பொது அறிவு',
      pyqReference: 'மனிதர்கள் பலரும் டெல்லி எனத் தவறாகச் சொல்லும் இந்தியாவின் முதல் மெட்ரோ கேள்வி!',
      examPointersTa: [
        'இந்தியாவின் முதல் மெட்ரோ = கொல்கத்தா (1984).',
        'சென்னை மெட்ரோ (CMRL) முதல் கட்டம் = 2015 ஜூன் 29 (ஆலந்தூர் – கோயம்பேடு).'
      ]
    },
    topTrendingTags: ['#IndiaFirst', '#MetroIndia', '#KolkataMetro', '#TamilGK', '#Shorts']
  },
  {
    id: 'massgk-science-diamond-carbon',
    subject: 'science',
    subjectLabel: 'அறிவியல் அதிசய GK',
    subjectColor: '#0EA5E9',
    challengeTagTa: 'MIND BLOWING GK',
    sourceTagTa: 'CHEMISTRY FACT',
    hookPrefixTa: 'விலை உயர்ந்த ரகசியம்',
    questionTa: 'சாதாரண பென்சில் முனையான "கிராபைட்" மற்றும் உலகின் விலையுயர்ந்த "வைரம்" இரண்டும் ஒரே எந்தத் தனிமத்தால் ஆனவை?',
    options: [
      { key: 'A', text: 'சிலிக்கான் (Silicon)' },
      { key: 'B', text: 'கார்பன் (Carbon)' },
      { key: 'C', text: 'இரும்பு (Iron)' },
      { key: 'D', text: 'குவார்ட்ஸ் (Quartz)' }
    ],
    correctKey: 'B',
    explanationTa: 'கரியும், பென்சில் கிராபைட்டும், வைரமும் கார்பனின் (Carbon Allotropes) வெவ்வேறு படிக வடிவங்களே!',
    verifiedData: {
      who: 'கார்பன் (Carbon — அணு எண் 6, வேற்றுருவங்கள்: வைரம் & கிராபைட்)',
      when: 'பூமிக்கடியில் அதீத வெப்பமும் அழுத்தமும் கார்பனை வைரமாக மாற்றுகிறது',
      whichBook: '8-ம் & 10-ம் வகுப்பு சமச்சீர் வேதியியல்',
      pyqReference: 'இயற்கையில் கிடைக்கும் மிகக் கடினமான பொருள் = வைரம் | மின்சாரத்தைக் கடத்தும் அலோகம் = கிராபைட்!',
      examPointersTa: [
        'கிராபைட் மின்சாரத்தைக் கடத்தும்; ஆனால் வைரம் மின்சாரத்தைக் கடத்தாது!',
        'இரண்டுமே 100% தூய கார்பன் அணுக்களால் ஆனவை — அணுக்களின் பிணைப்பு வடிவம் மட்டுமே வேறு.'
      ]
    },
    topTrendingTags: ['#DiamondScience', '#Carbon', '#ScienceFactsTamil', '#QuizTamil', '#Shorts']
  },
  {
    id: 'massgk-tn-pamban-bridge',
    subject: 'tamil-heritage',
    subjectLabel: 'தமிழ்நாடு பெருமை GK',
    subjectColor: '#0284C7',
    challengeTagTa: 'TN ENGINEERING',
    sourceTagTa: 'INDIA FIRST',
    hookPrefixTa: 'தமிழ்நாட்டின் கடல் பாலம்',
    questionTa: '1914-ல் திறக்கப்பட்ட இந்தியாவின் முதல் கடல் ரயில் பாலமான "பாம்பன் பாலம்" ராமேஸ்வரத்தை எதனுடன் இணைக்கிறது?',
    options: [
      { key: 'A', text: 'தூத்துக்குடி' },
      { key: 'B', text: 'மண்டபம் (ராமநாதபுரம்)' },
      { key: 'C', text: 'நாகப்பட்டினம்' },
      { key: 'D', text: 'கன்னியாகுமரி' }
    ],
    correctKey: 'B',
    explanationTa: 'பாக் ஜலசந்தி (Palk Strait) கடலின் மீது மண்டபத்தையும் பாம்பன் (ராமேஸ்வரம்) தீவையும் இணைப்பது வரலாற்றுப் புகழ் பாம்பன் பாலம்!',
    verifiedData: {
      who: 'பாம்பன் பாலம் (பழைய பாலம் 1914 + புதிய Vertical Lift கடல் பாலம்)',
      when: '2.07 கி.மீ நீளம் — இந்தியாவின் முதல் செங்குத்து தூக்கு (Vertical Lift) கடல் பாலம்',
      whichBook: 'தமிழ்நாடு புவியியல் & இந்திய ரயில்வே GK',
      pyqReference: 'வங்காள விரிகுடாவையும் மன்னார் வளைகுடாவையும் பிரிப்பது பாக் ஜலசந்தி!',
      examPointersTa: [
        'கப்பல்கள் செல்வதற்காக நடுப்பகுதி திறந்து மூடும் Scherzer Rolling Lift தொழில்நுட்பத்தில் 1914-ல் கட்டப்பட்டது.',
        'ராமநாதபுரம் மாவட்டத்தில் உள்ள ராமேஸ்வரம் தீவை இந்திய நிலப்பரப்புடன் இணைக்கிறது.'
      ]
    },
    topTrendingTags: ['#PambanBridge', '#Rameswaram', '#TamilNaduPride', '#TamilGK', '#Shorts']
  },
  {
    id: 'massgk-world-amazon-lungs',
    subject: 'geography',
    subjectLabel: 'உலகப் புவியியல் GK',
    subjectColor: '#16A34A',
    challengeTagTa: 'EARTH SECRET',
    sourceTagTa: 'NATURE GK',
    hookPrefixTa: 'பூமியின் நுரையீரல் எது',
    questionTa: 'பூமிக்குத் தேவையான ஆக்சிஜனில் சுமார் 20% வரை உற்பத்தி செய்வதால் "பூமியின் நுரையீரல்" என அழைக்கப்படும் காடு எது?',
    options: [
      { key: 'A', text: 'சுந்தரவனக் காடுகள்' },
      { key: 'B', text: 'அமேசான் மழைக்காடு' },
      { key: 'C', text: 'காங்கோ காடுகள்' },
      { key: 'D', text: 'மேற்குத் தொடர்ச்சி மலை' }
    ],
    correctKey: 'B',
    explanationTa: 'தென் அமெரிக்காவில் 9 நாடுகளில் பரவியுள்ள அமேசான் மழைக்காடுகள் (பெரும்பகுதி பிரேசில்) "பூமியின் நுரையீரல்" எனப்படுகிறது.',
    verifiedData: {
      who: 'அமேசான் மழைக்காடு (Lungs of the Earth — சுமார் 60% பிரேசிலில் உள்ளது)',
      when: 'உலகின் மிகப்பெரிய சதுப்புநிலக் காடு (Mangrove) = இந்தியாவின் சுந்தரவனக் காடுகள்!',
      whichBook: 'புவியியல் & சுற்றுச்சூழல் பொது அறிவு',
      pyqReference: 'தமிழ்நாட்டின் பெரிய சதுப்புநிலக் காடு = பிச்சாவரம் (கடலூர்)!',
      examPointersTa: [
        'பூமியின் நுரையீரல் = அமேசான் காடுகள் (தென் அமெரிக்கா).',
        'தமிழ்நாட்டின் பிரபல அலையாத்தி (Mangrove) காடு = பிச்சாவரம் (சிதம்பரம் அருகில்).'
      ]
    },
    topTrendingTags: ['#AmazonRainforest', '#EarthFacts', '#GeographyGK', '#TamilGK', '#Shorts']
  },
  {
    id: 'massgk-tn-kanyakumari-three-seas',
    subject: 'geography',
    subjectLabel: 'தமிழ்நாடு அதிசயம் GK',
    subjectColor: '#0EA5E9',
    challengeTagTa: 'TN WONDER',
    sourceTagTa: 'SOUTH TIP',
    hookPrefixTa: 'இந்தியாவின் ஒரே இடம்',
    questionTa: 'வங்காள விரிகுடா, இந்தியப் பெருங்கடல், அரபிக்கடல் ஆகிய 3 கடல்களும் சந்திக்கும் தமிழ்நாட்டின் ஒரே முனை எது?',
    options: [
      { key: 'A', text: 'ராமேஸ்வரம் தனுஷ்கோடி' },
      { key: 'B', text: 'கன்னியாகுமரி (முக்கடல் சங்கமம்)' },
      { key: 'C', text: 'திருச்செந்தூர்' },
      { key: 'D', text: 'வேதாரண்யம்' }
    ],
    correctKey: 'B',
    explanationTa: 'இந்திய நிலப்பரப்பின் தென்கோடி முனையான கன்னியாகுமரியில் 3 கடல்களும் சங்கமிக்கின்றன; இங்கே சூரிய உதயமும் அஸ்தமனமும் ஒரே இடத்தில் தெரியும்!',
    verifiedData: {
      who: 'கன்னியாகுமரி (Cape Comorin) — திருவள்ளுவர் சிலை (133 அடி, 2000 ஜனவரி 1)',
      when: 'இந்தியாவின் ஒட்டுமொத்தத் தென்கோடி முனை = இந்திரா முனை (அந்தமான் நிக்கோபார்)',
      whichBook: 'தமிழ்நாடு புவியியல் & Unit 8/9 GK',
      pyqReference: 'நிலப்பரப்பு தென்கோடி = கன்னியாகுமரி | ஒட்டுமொத்தத் தென்கோடி = இந்திரா முனை (Indira Point)!',
      examPointersTa: [
        'கன்னியாகுமரியில் உள்ள திருவள்ளுவர் சிலை 133 அதிகாரங்களைக் குறிக்கும் விதமாக 133 அடி உயரத்தில் அமைக்கப்பட்டுள்ளது.',
        '2024 இறுதியில் திருவள்ளுவர் சிலை – விவேகானந்தர் பாறை இடையே கடல் மீது கண்ணாடிப் பாலம் திறக்கப்பட்டது!'
      ]
    },
    topTrendingTags: ['#Kanyakumari', '#TamilNaduGK', '#TiruvalluvarStatue', '#TNPSC', '#Shorts']
  },
];

export function getMassGkQuestion(recentlyUsed = new Set(), targetDateIst = '') {
  const fresh = MASS_GK_VISUAL_QUIZ_BANK.filter(q => !recentlyUsed.has(q.id));
  const pool = fresh.length > 0 ? fresh : MASS_GK_VISUAL_QUIZ_BANK;

  let seed = Math.floor(Date.now() / (24 * 3600 * 1000));
  if (targetDateIst) {
    const parts = targetDateIst.split('-').map(n => parseInt(n, 10));
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      seed = parts[0] * 366 + parts[1] * 31 + parts[2];
    }
  }
  return pool[seed % pool.length];
}

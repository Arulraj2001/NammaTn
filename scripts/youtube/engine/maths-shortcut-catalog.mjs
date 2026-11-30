// scripts/youtube/engine/maths-shortcut-catalog.mjs
/**
 * VizhiTN 5-Second TNPSC Maths & Aptitude Shortcut Bank
 * Verified against 6th-10th Std Samacheer Kalvi Maths & TNPSC Group 4 / 2 PYQs.
 */

export const MATHS_SHORTCUT_CATALOG = [
  {
    id: 'maths-01-ci-si-2yr',
    topicTa: 'கூட்டு வட்டி vs தனி வட்டி (2 ஆண்டுகள்)',
    pyqRef: 'TNPSC Group 4 (2019, 2022) Repeat Question',
    questionTa: '₹5,000-க்கு 10% வட்டி வீதத்தில் 2 ஆண்டுகளில் தனி வட்டிக்கும் கூட்டு வட்டிக்கும் உள்ள வித்தியாசம் என்ன?',
    longMethodTa: 'SI = PNR/100 + CI = P(1+R/100)^2 - P போட்டு கழிக்க 2 நிமிடம் ஆகும்!',
    shortcutFormulaTa: 'வித்தியாசம் (D) = P × (R / 100)²',
    solvedStepTa: '5000 × (10/100)² = 5000 × (1/100) = ₹50 மட்டுமே!',
    answerTa: '₹50',
    spokenHookTa: '2 ஆண்டு தனி வட்டி கூட்டு வட்டி வித்தியாசம் கேட்டா இனி 2 நிமிஷம் போடாதீங்க! இந்த 5 செகண்ட் ஷார்ட்கட் பாருங்க!',
    spokenSolveTa: 'ஃபார்முலா ரொம்ப சிம்பிள்: P இன்டு R பை 100 ஹோல் ஸ்கொயர்! அதாவது 5000 இன்டு 1 பை 100 — ஒரே நொடியில் விடை 50 ரூபாய்! மறக்காம இந்த ரீல்ஸை Save பண்ணி வச்சுக்கோங்க!',
    tags: ['#TNPSCMaths', '#AptitudeTricks', '#SimpleInterest', '#CompoundInterest', '#TNPSCGroup4', '#Shorts']
  },
  {
    id: 'maths-02-lcm-hcf-product',
    topicTa: 'மீ.பொ.ம & மீ.பொ.வ (LCM × HCF)',
    pyqRef: 'TNPSC Group 4 (2022, 2024) Direct PYQ',
    questionTa: 'இரு எண்களின் மீ.பொ.ம 48, மீ.பொ.வ 8. ஓர் எண் 16 எனில் மற்றோர் எண் என்ன?',
    longMethodTa: 'காரணிப்படுத்தி ஒவ்வொரு எண்ணாக சோதனை செய்ய நேரமாகும்!',
    shortcutFormulaTa: 'மற்றோர் எண் = (LCM × HCF) ÷ முதல் எண்',
    solvedStepTa: '(48 × 8) ÷ 16 → 48 ÷ 2 = 24!',
    answerTa: '24',
    spokenHookTa: 'LCM HCF கணக்குல முதல் எண் கொடுத்து ரெண்டாவது எண் கேட்டா 3 நொடியில் விடை போடலாம்!',
    spokenSolveTa: 'இரு எண்களின் பெருக்கல் பலன் = LCM இன்டு HCF! அதாவது 48 பெருக்கல் 8 வகுத்தல் 16 — சுருக்கினால் ஒரே நொடியில் விடை 24! எக்ஸாம் ரிவிஷனுக்கு சேவ் பண்ணிக்கோங்க!',
    tags: ['#LCMHCF', '#TNPSCMaths', '#TNPSCGroup4', '#MathsShortcut', '#SamacheerKalvi', '#Shorts']
  },
  {
    id: 'maths-03-time-work-ab',
    topicTa: 'நேரம் மற்றும் வேலை (A & B இணைந்து)',
    pyqRef: 'TNPSC Group 2 & Group 4 Frequently Repeated',
    questionTa: 'A ஒரு வேலையை 10 நாளிலும், B அதே வேலையை 15 நாளிலும் முடிப்பார். இருவரும் சேர்ந்து முடிக்க எத்தனை நாட்கள்?',
    longMethodTa: '1/10 + 1/15 எடுத்து பின்ன கூட்டல் போடத் தேவையில்லை!',
    shortcutFormulaTa: 'இருவரும் சேர்ந்து = (A × B) ÷ (A + B)',
    solvedStepTa: '(10 × 15) ÷ (10 + 15) = 150 ÷ 25 = 6 நாட்கள்!',
    answerTa: '6 நாட்கள்',
    spokenHookTa: 'நேரம் மற்றும் வேலை கணக்கில் பின்ன கூட்டல் போட்டு குழப்பிக்காதீங்க! இந்த 5 செகண்ட் டிரிக் போதும்!',
    spokenSolveTa: 'மேலே ரெண்டு நம்பரையும் பெருக்குங்க: 10 பெருக்கல் 15 = 150. கீழே ரெண்டையும் கூட்டுங்க: 10 கூட்டல் 15 = 25. வகுத்தால் 6 நாட்கள்! இப்பவே சேவ் பண்ணுங்க!',
    tags: ['#TimeAndWork', '#TNPSCShortcut', '#TNPSCGroup4', '#AptitudeTamil', '#Shorts']
  },
  {
    id: 'maths-04-percentage-change',
    topicTa: 'சதவீதம் உயர்வு & குறைவு (Successive %)',
    pyqRef: 'TNPSC Police SI & Group 4 PYQ',
    questionTa: 'ஒரு பொருளின் விலை 20% உயர்த்தப்பட்டு, பின் 20% குறைக்கப்பட்டால் மொத்த மாற்றம் எத்தனை சதவீதம்?',
    longMethodTa: '100-ஐ எடுத்துக்கொண்டு 120, பிறகு 20% கழித்து 96 என இரண்டு ஸ்டெப் போட வேண்டாம்!',
    shortcutFormulaTa: 'சம உயர்வு & குறைவு (x%) = எப்போதும் (x² / 100)% நஷ்டம்!',
    solvedStepTa: '(20 × 20) ÷ 100 = 400 ÷ 100 = 4% குறைவு (Loss)!',
    answerTa: '4% குறைவு',
    spokenHookTa: 'ஒரு விலை 20% ஏறி 20% இறங்கினா மாற்றம் 0% நினைச்சீங்களா? தப்பு! இந்த ஷார்ட்கட் பாருங்க!',
    spokenSolveTa: 'ஒரே சதவீதம் உயர்ந்து குறைந்தால் எப்போதும் நஷ்டம்தான்! ஃபார்முலா: x ஸ்கொயர் பை 100! 20 பெருக்கல் 20 வகுத்தல் 100 = 4% குறைவு! 90% பேர் தப்பு பண்ற கேள்வி இது — சேவ் பண்ணுங்க!',
    tags: ['#PercentageTricks', '#TNPSCMaths', '#PoliceSI', '#TNPSCGroup4', '#Shorts']
  },
  {
    id: 'maths-05-sum-natural-numbers',
    topicTa: 'தொடர் இயல் எண்களின் கூடுதல்',
    pyqRef: '10th Samacheer Maths Ch-2 & TNPSC PYQ',
    questionTa: '1 + 2 + 3 + ... + 50 வரையிலான இயல் எண்களின் கூடுதல் என்ன?',
    longMethodTa: 'ஒவ்வொரு எண்ணாக கூட்டுவது சாத்தியமே இல்லை!',
    shortcutFormulaTa: 'கூடுதல் = n(n + 1) ÷ 2 (பாதி ஆக்கி அடுத்த நம்பரால் பெருக்கு!)',
    solvedStepTa: '50-ல் பாதி = 25 → 25 × 51 = 1,275!',
    answerTa: '1,275',
    spokenHookTa: '1 முதல் 50 வரை கூடுதல் கேட்டா பேனா இல்லாம 3 நொடியில் விடை சொல்லலாம்! எப்படி தெரியுமா?',
    spokenSolveTa: 'கடைசி நம்பர் 50-ஐ பாதியாக்குங்க 25. அதை அடுத்த நம்பர் 51-ஆல் பெருக்குங்க — விடை 1275! TNPSC-ல் அடிக்கடி கேட்கும் கேள்வி — மறக்காம Save பண்ணுங்க!',
    tags: ['#NumberSeries', '#SamacheerMaths', '#TNPSCGroup4', '#MentalMath', '#Shorts']
  },
  {
    id: 'maths-06-ratio-abc',
    topicTa: 'விகிதம் இணைப்பு (A:B:C Shortcut)',
    pyqRef: 'TNPSC Group 4 Ratio & Proportion PYQ',
    questionTa: 'A:B = 2:3 மற்றும் B:C = 4:5 எனில் A:B:C விகிதம் என்ன?',
    longMethodTa: 'LCM எடுத்து B-ஐ சமப்படுத்தி குழப்பிக்கொள்ளத் தேவையில்லை!',
    shortcutFormulaTa: 'தலைகீழ் N (Reverse N) முறை: நேராக → குறுக்காக → நேராக பெருக்கு!',
    solvedStepTa: '(2×4) : (4×3) : (3×5) = 8 : 12 : 15!',
    answerTa: '8 : 12 : 15',
    spokenHookTa: 'A:B மற்றும் B:C கொடுத்து A:B:C கேட்டா LCM எடுக்காதீங்க! இந்த "N" ஷார்ட்கட் 3 நொடியில் விடை தரும்!',
    spokenSolveTa: 'முதலில் நேராக 2×4 = 8. அடுத்து குறுக்காக 4×3 = 12. கடைசியில் நேராக 3×5 = 15. ஆக A:B:C = 8:12:15! இதை உடனே Save பண்ணி வச்சுக்கோங்க!',
    tags: ['#RatioAndProportion', '#TNPSCMaths', '#TNPSCGroup4', '#AptitudeTricks', '#Shorts']
  },
  {
    id: 'maths-07-profit-loss-same-percent',
    topicTa: 'ஒரே விலையில் லாபம் & நஷ்டம் (%)',
    pyqRef: 'TNPSC Group 4 & Police SI PYQ',
    questionTa: 'இரு பொருட்களை தலா ₹1,200-க்கு விற்கும் போது ஒன்றில் 20% லாபமும், மற்றொன்றில் 20% நஷ்டமும் கிடைத்தால் மொத்த விளைவு என்ன?',
    longMethodTa: 'இரண்டுக்கும் தனித்தனியே அடக்க விலை (CP) கண்டுபிடிக்க நீண்ட நேரம் எடுக்கும்!',
    shortcutFormulaTa: 'ஒரே விற்பனை விலை & ஒரே x% எனில் எப்போதும் (x² / 100)% நஷ்டம்!',
    solvedStepTa: '(20 × 20) ÷ 100 = 400 ÷ 100 = 4% நஷ்டம் மட்டுமே!',
    answerTa: '4% நஷ்டம்',
    spokenHookTa: 'ஒரே விலைக்கு விற்று 20% லாபம், 20% நஷ்டம்னா சமம்னு நினைக்காதீங்க! 3 நொடியில் உண்மையான விடை போடலாம்!',
    spokenSolveTa: 'எப்போதுமே நஷ்டம்தான்! ஃபார்முலா x ஸ்கொயர் பை 100: 20 பெருக்கல் 20 வகுத்தல் 100 = 4% நஷ்டம்! உடனே Save பண்ணி வச்சுக்கோங்க!',
    tags: ['#ProfitAndLoss', '#TNPSCMaths', '#TNPSCGroup4', '#AptitudeTamil', '#Shorts']
  },
  {
    id: 'maths-08-train-crossing-pole',
    topicTa: 'ரயில் கணக்கு: km/hr → m/s ஷார்ட்கட்',
    pyqRef: 'TNPSC Group 2 & RRB Frequent PYQ',
    questionTa: '72 km/hr வேகத்தில் செல்லும் 100 மீட்டர் நீளமுள்ள ரயில் ஒரு மின் கம்பத்தை கடக்க எத்தனை வினாடிகள் ஆகும்?',
    longMethodTa: 'கிலோமீட்டரை மீட்டராக்கி 3600-ஆல் வகுக்க நேரம் எடுக்கும்!',
    shortcutFormulaTa: 'km/hr × (5/18) = வேகம் m/s | நேரம் = நீளம் ÷ வேகம்',
    solvedStepTa: '72 × (5/18) = 20 m/s → 100 ÷ 20 = 5 வினாடிகள்!',
    answerTa: '5 வினாடிகள்',
    spokenHookTa: 'ரயில் கணக்குல 72 km/hr வேகத்தை நொடியில் m/s-ஆக மாத்த 5/18 போதும்! பாருங்க!',
    spokenSolveTa: '72 பெருக்கல் 5 பை 18 செய்தால் 20 மீட்டர் பர் செகண்ட்! 100 மீட்டர் நீளத்தை 20-ஆல் வகுத்தால் ஒரே விடை 5 வினாடிகள்! மறக்காம Save பண்ணுங்க!',
    tags: ['#TimeSpeedDistance', '#TrainProblems', '#TNPSCMaths', '#Group4PYQ', '#Shorts']
  },
  {
    id: 'maths-09-pipes-cisterns-fill-empty',
    topicTa: 'குழாய் & தொட்டி (நிரப்பு vs காலி)',
    pyqRef: 'TNPSC Group 4 Aptitude PYQ',
    questionTa: 'ஒரு குழாய் தொட்டியை 6 மணி நேரத்திலும், மற்றொன்று 12 மணி நேரத்தில் காலியும் செய்தால் இரண்டும் திறந்தால் எவ்வளவு நேரம்?',
    longMethodTa: '1/6 - 1/12 பின்ன கழித்தல் போட்டு சுருக்க நேரமாகும்!',
    shortcutFormulaTa: 'முழு தொட்டி நேரம் = (A × B) ÷ (B - A)',
    solvedStepTa: '(6 × 12) ÷ (12 - 6) = 72 ÷ 6 = 12 மணி நேரம்!',
    answerTa: '12 மணி நேரம்',
    spokenHookTa: 'ஒரு குழாய் தொட்டியை நிரப்பி இன்னொன்று காலி செய்தால் பின்னம் போடாதீங்க! 5 செகண்ட் டிரிக் இதோ!',
    spokenSolveTa: 'மேலே 6 பெருக்கல் 12 = 72! கீழே கழித்தல் 12 கழித்தல் 6 = 6! 72-ஐ 6-ஆல் வகுத்தால் விடை 12 மணி நேரம்! எக்ஸாம் ரிவிஷனுக்கு சேவ் பண்ணிக்கோங்க!',
    tags: ['#PipesAndCisterns', '#TNPSCMaths', '#TNPSCGroup4', '#MathsTricks', '#Shorts']
  },
  {
    id: 'maths-10-age-ratio-difference',
    topicTa: 'வயது கணக்கு: விகித வித்தியாச டிரிக்',
    pyqRef: 'TNPSC Group 4 (2022, 2023) PYQ',
    questionTa: 'A மற்றும் B வயது விகிதம் 3:5. இருவரின் வயது வித்தியாசம் 12 ஆண்டுகள் எனில் A-ன் வயது என்ன?',
    longMethodTa: '5x - 3x = 12 என்று சமன்பாடு அமைக்கத் தேவையில்லை!',
    shortcutFormulaTa: '1 பங்கு = வித்தியாசம் ÷ (விகித வித்தியாசம்)',
    solvedStepTa: '5 - 3 = 2 பங்கு = 12 → 1 பங்கு = 6 → A = 3 × 6 = 18!',
    answerTa: '18 வயது',
    spokenHookTa: 'வயது கணக்குல விகித வித்தியாசம் கொடுத்தா x இல்லாம 3 நொடியில் விடை போடலாம்!',
    spokenSolveTa: '5-க்கும் 3-க்கும் வித்தியாசம் 2 பங்கு! 2 பங்கு 12 என்றால் ஒரு பங்கு 6! ஆக A-ன் 3 பங்கு = 18 வயது! உடனே Save பண்ணுங்க!',
    tags: ['#AgeProblems', '#RatioTricks', '#TNPSCMaths', '#TNPSCGroup4', '#Shorts']
  },
  {
    id: 'maths-11-cube-sum-natural',
    topicTa: 'கன எண்களின் கூடுதல் (1³ + 2³ + ... + 10³)',
    pyqRef: '10th Samacheer Maths Ch-2 PYQ',
    questionTa: '1³ + 2³ + 3³ + ... + 10³ ஆகிய கன எண்களின் கூடுதல் மதிப்பு என்ன?',
    longMethodTa: 'ஒவ்வொரு எண்ணையும் மும்முறை பெருக்கி கூட்ட 5 நிமிடம் ஆகும்!',
    shortcutFormulaTa: 'கன கூடுதல் = [ n(n + 1) ÷ 2 ]² (இயல் எண் கூடுதலின் வர்க்கம்!)',
    solvedStepTa: '1 முதல் 10 கூடுதல் = 55 → 55² = (5×6)25 = 3,025!',
    answerTa: '3,025',
    spokenHookTa: '1 கியூப் முதல் 10 கியூப் வரை கூடுதல் கேட்டா பேனா கூட தொடாம 4 நொடியில் விடை சொல்லலாம்!',
    spokenSolveTa: '1 முதல் 10 கூடுதல் 55! 55-ஐ ஸ்கொயர் பண்ண 5 பெருக்கல் 6 = 30, பக்கத்துல 25 போடுங்க: 3,025! சூப்பர் டிரிக் — Save பண்ணிக்கோங்க!',
    tags: ['#CubeSeries', '#SamacheerMaths', '#TNPSCGroup4', '#MentalMath', '#Shorts']
  },
  {
    id: 'maths-12-mensuration-percent-area',
    topicTa: 'சதுரம் பக்கம் % அதிகரித்தால் பரப்பளவு?',
    pyqRef: 'TNPSC Mensuration Repeated PYQ',
    questionTa: 'ஒரு சதுரத்தின் பக்கம் 10% அதிகரிக்கப்பட்டால் அதன் பரப்பளவு எத்தனை சதவீதம் அதிகரிக்கும்?',
    longMethodTa: 'புதிய பக்கம் 1.1a என வைத்து பரப்பளவு வித்தியாசம் காணத் தேவையில்லை!',
    shortcutFormulaTa: 'பரப்பளவு மாற்றம் % = 2x + (x² / 100)',
    solvedStepTa: '2(10) + (100 / 100) = 20 + 1 = 21% அதிகரிப்பு!',
    answerTa: '21% அதிகரிப்பு',
    spokenHookTa: 'சதுரத்தின் பக்கம் 10% கூடினால் பரப்பளவு 20% கிடையாது! சரியான விடை 4 நொடியில் இதோ!',
    spokenSolveTa: 'ஃபார்முலா 2x + x ஸ்கொயர் பை 100! 2 பெருக்கல் 10 = 20, கூட்டல் 100 வகுத்தல் 100 = 1! மொத்தம் 21% அதிகரிப்பு! மறக்காம Save பண்ணுங்க!',
    tags: ['#Mensuration', '#PercentageTricks', '#TNPSCMaths', '#TNPSCGroup4', '#Shorts']
  }
];

export function getMathsShortcutForRun(recentlyUsedIds = new Set()) {
  const pool = MATHS_SHORTCUT_CATALOG.filter(item => !recentlyUsedIds.has(item.id));
  if (pool.length === 0) return null;
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  return pool[dayOfYear % pool.length];
}

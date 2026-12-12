/** Text and lists shown on the public website. */
import {
  BellRing,
  Bot,
  Calculator,
  CalendarCheck,
  CloudSunRain,
  GraduationCap,
  Languages,
  Leaf,
  MessageSquareText,
  Microscope,
  NotebookPen,
  ShieldAlert,
  Sprout,
  Store,
  ThumbsUp,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'

export type SitePage = 'home' | 'features' | 'how-it-works' | 'about'

export const NAV: { id: SitePage; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'features', label: 'Features', href: '#/features' },
  { id: 'how-it-works', label: 'How it works', href: '#/how-it-works' },
  { id: 'about', label: 'About', href: '#/about' },
]

export const pageFromHash = (): SitePage => {
  const id = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return NAV.some((n) => n.id === id) ? (id as SitePage) : 'home'
}

export interface Feature {
  icon: LucideIcon
  title: string
  text: string
  tone: 'green' | 'sky' | 'amber' | 'lime' | 'rose' | 'violet'
  where: ('App' | 'USSD' | 'SMS')[]
}

export const FEATURES: Feature[] = [
  {
    icon: CloudSunRain,
    title: 'Live weather for your sector',
    text: 'Today and the next 7 days for your exact district and sector: rain chance, millimetres of rain, temperature and rainy days ahead.',
    tone: 'sky',
    where: ['App', 'USSD'],
  },
  {
    icon: BellRing,
    title: 'Heavy-rain alerts',
    text: 'Before a storm or more than 20 mm of rain, MuhinziAlert warns you with a phone notification and an SMS: clear drainage, protect seedlings, delay fertilizer.',
    tone: 'rose',
    where: ['App', 'SMS'],
  },
  {
    icon: Sprout,
    title: 'Planting status score',
    text: 'A simple score out of 100 tells you if this is a good time to plant your crop, based on rain, soil moisture and the season.',
    tone: 'green',
    where: ['App'],
  },
  {
    icon: Bot,
    title: 'AI farm assistant',
    text: 'Ask anything about your farm by text or by voice, in Kinyarwanda, English or French. It knows your crops, location and today\u2019s weather.',
    tone: 'violet',
    where: ['App'],
  },
  {
    icon: Microscope,
    title: 'AI plant doctor',
    text: 'Take a photo of a sick leaf. The plant doctor names the likely disease or pest and tells you what to do, then reminds you to check again.',
    tone: 'lime',
    where: ['App'],
  },
  {
    icon: CalendarCheck,
    title: 'Farm calendar & reminders',
    text: 'Plan planting, weeding, spraying and harvest. MuhinziAlert reminds you on the day, and sends a short morning briefing.',
    tone: 'amber',
    where: ['App'],
  },
  {
    icon: ShieldAlert,
    title: 'Diseases near you',
    text: 'See which crop diseases neighbours in your sector reported this month, so you can protect your field early. Only totals are shared, never names.',
    tone: 'rose',
    where: ['App'],
  },
  {
    icon: Store,
    title: 'Market prices',
    text: 'Check recent prices for your crops in markets near you before you sell, using World Food Programme market data.',
    tone: 'amber',
    where: ['App'],
  },
  {
    icon: Calculator,
    title: 'Input calculator',
    text: 'Work out how much seed and fertilizer you need for the size of your plot, so you buy the right amount.',
    tone: 'sky',
    where: ['App'],
  },
  {
    icon: NotebookPen,
    title: 'Farm diary',
    text: 'Write down what you planted, spent and harvested on each plot. Your records stay on your phone, even offline.',
    tone: 'green',
    where: ['App'],
  },
  {
    icon: GraduationCap,
    title: 'Ask an expert',
    text: 'Get guidance on harder problems and know when to call your local agronomist or extension officer.',
    tone: 'violet',
    where: ['App'],
  },
  {
    icon: MessageSquareText,
    title: 'Weekly SMS tips',
    text: 'Every week a short SMS with advice for your crops and the coming weather, on any phone, with no internet needed.',
    tone: 'lime',
    where: ['SMS', 'USSD'],
  },
  {
    icon: WifiOff,
    title: 'Works offline',
    text: 'The app saves your forecast, diary and alerts, and sends your changes when you are back online.',
    tone: 'sky',
    where: ['App'],
  },
  {
    icon: Languages,
    title: 'Three languages',
    text: 'Everything is in Kinyarwanda, English and French, from the app screens to the SMS and the USSD menus.',
    tone: 'amber',
    where: ['App', 'USSD', 'SMS'],
  },
  {
    icon: ThumbsUp,
    title: 'Your voice shapes it',
    text: 'Send feedback and vote for the next features right inside the app. The MuhinziAlert team reads every message.',
    tone: 'green',
    where: ['App'],
  },
  {
    icon: Leaf,
    title: 'Made for your crops',
    text: 'Beans, maize, Irish potatoes, cassava, coffee, bananas, tomatoes and more: advice changes with what you grow.',
    tone: 'lime',
    where: ['App', 'USSD'],
  },
]

export const TONES: Record<Feature['tone'], { bg: string; text: string; ring: string }> = {
  green: { bg: 'bg-emerald-100', text: 'text-emerald-700', ring: 'ring-emerald-200' },
  sky: { bg: 'bg-sky-100', text: 'text-sky-700', ring: 'ring-sky-200' },
  amber: { bg: 'bg-amber-100', text: 'text-amber-700', ring: 'ring-amber-200' },
  lime: { bg: 'bg-lime-100', text: 'text-lime-700', ring: 'ring-lime-200' },
  rose: { bg: 'bg-rose-100', text: 'text-rose-700', ring: 'ring-rose-200' },
  violet: { bg: 'bg-violet-100', text: 'text-violet-700', ring: 'ring-violet-200' },
}

export const CROPS = [
  'Beans \u00b7 Ibishyimbo',
  'Maize \u00b7 Ibigori',
  'Irish potatoes \u00b7 Ibirayi',
  'Cassava \u00b7 Imyumbati',
  'Coffee \u00b7 Ikawa',
  'Bananas \u00b7 Insina',
  'Tomatoes \u00b7 Inyanya',
  'Sorghum \u00b7 Amasaka',
  'Rice \u00b7 Umuceri',
  'Sweet potatoes \u00b7 Ibijumba',
  'Wheat \u00b7 Ingano',
  'Soybeans \u00b7 Soya',
]

/** The real USSD menus farmers see after dialing the code. */
export const USSD_SCREENS: { kind: 'dial' | 'menu' | 'sms'; lines: string[] }[] = [
  { kind: 'dial', lines: ['*384*7507#'] },
  { kind: 'menu', lines: ['Welcome to MuhinziAlert!', 'Hitamo ururimi / Language:', '1. Kinyarwanda', '2. English', '3. Francais'] },
  { kind: 'menu', lines: ['Province:', '1. Kigali City', '2. Southern', '3. Western', '4. Northern', '5. Eastern'] },
  { kind: 'menu', lines: ['Uhinga iki? / Primary crop:', '1. Beans (Ibishyimbo)', '2. Maize (Ibigori)', '3. Irish Potatoes (Ibirayi)', '4. Cassava (Imyumbati)', '5. Ikindi / Other crop'] },
  { kind: 'menu', lines: ['Murakoze! Mwiyandikishije', 'kuri MuhinziAlert.', 'Western > Rubavu > Gisenyi', 'Igihingwa: beans', 'Muzajya mubona ubutumwa', "bw'iteganyagihe kuri SMS."] },
  { kind: 'sms', lines: ['MuhinziAlert', 'Heavy rain tomorrow in Rubavu: 24mm (85%). Clear drainage, protect beans seedlings, delay fertilizer.'] },
]

export const USSD_MENU = [
  { key: '1', rw: 'Iteganyagihe', en: 'Weather forecast for your sector' },
  { key: '2', rw: 'Inama', en: 'Planting tips for your crop' },
  { key: '3', rw: 'SMS', en: 'Turn weekly SMS alerts on or off' },
  { key: '4', rw: 'Umwirondoro', en: 'See your farm profile' },
  { key: '5', rw: 'Hindura', en: 'Update your farm location or crop' },
]

export const FAQ = [
  {
    q: 'Do I need a smartphone?',
    a: 'No. Any phone on MTN or Airtel can dial *384*7507# to register and get weather, planting tips and SMS alerts. The Android app adds the AI assistant, plant doctor, calendar and more.',
  },
  {
    q: 'Do I need internet?',
    a: 'Not for USSD and SMS: they work on the normal mobile network. The app needs internet to refresh the forecast and use the AI, but it keeps your last forecast, diary and alerts when you are offline.',
  },
  {
    q: 'Is it free?',
    a: 'The MuhinziAlert app is free to download and use. USSD and SMS run on the MTN and Airtel networks, so any charges depend on your mobile operator.',
  },
  {
    q: 'Which languages can I use?',
    a: 'Kinyarwanda, English and French, everywhere: the app, the USSD menus, SMS alerts and the AI assistant.',
  },
  {
    q: 'How do I install the Android app (APK)?',
    a: 'Tap \u201cDownload the app\u201d, open the downloaded MuhinziAlert file, and allow your phone to install apps from this source when it asks. Updates install over the old version, keeping your data.',
  },
  {
    q: 'Is my information safe?',
    a: 'Your name and phone number are never sent to the AI. The MuhinziAlert team only sees totals, such as how many farmers grow beans in a district, never personal details.',
  },
]

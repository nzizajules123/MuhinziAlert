# MuhinziAlert — Updated System Contents, New Features & Access Guide

Overview of what **MuhinziAlert** (`nzizajules123/MuhinziAlert` · [muhinzi-alert.vercel.app](https://muhinzi-alert.vercel.app/)) will contain after adding **animal farming (livestock / aborozi)** and **tree & agroforestry** support—including every new feature and what each user group and channel can access.

---

## 1. What the System Will Contain

MuhinziAlert operates as one unified, trilingual (**Kinyarwanda**, **English**, **French**) AgriTech platform covering all 30 districts across Rwanda's 5 provinces:

| System Layer | What It Contains |
| :--- | :--- |
| **Mobile App (Android / Expo)** | Cross-platform farmer app with multi-mode onboarding (`Crops`, `Livestock`, `Trees`), weather & alerts, AI Farming Buddy (text + Gemini Live voice), Multi-Domain Health Scanner (Plant Doctor + AI Vet First-Aid + Tree Health), calendar, calculators, offline diary, market prices, and anonymous outbreak alerts. |
| **USSD & SMS Channel (`*384*7507#`)** | Basic-phone menu on MTN and Airtel (currently on Africa's Talking sandbox) with 5-level location registration (`Province → District → Sector → Cell → Village`), farm mode selection, weather alerts, weekly rotating SMS tips, and emergency disease/rain broadcasts. |
| **Backend Server (`ussd-backend/`)** | Pure Node.js HTTP server handling USSD sessions, AI/voice proxies (Gemini / Gemini Live / optional ElevenLabs), image uploads, push notifications (FCM), SMS delivery (Africa's Talking + Twilio fallback), scheduled weather/rain alert jobs (every 3 hours), market prices, outbreaks, and admin APIs. |
| **Shared Database (Firestore + Offline)** | Shared `farmers` records with optional `modes`, `livestockProfiles`, and `treePlots`, plus outbreaks, announcements, feedback/ideas, and market prices. Smartphones cache key tools and diary logs offline via AsyncStorage. |
| **Public Website & Admin Console (`admin-dashboard/`)** | React + Vite + Tailwind installable PWA with a public landing page, APK download links, and a password-protected Admin Console for aggregate analytics, targeted EN/RW/FR announcements, SMS broadcasts, price management, feedback triage, and AI insights. |

---

## 2. Core Features Available to Every Farmer

Regardless of whether a user raises animals, grows crops, or tends trees, they can access:

- **7-day sector-level weather forecasts** (Open-Meteo) with heavy-rain (`>20 mm`) and dry-spell alerts.
- **AI Farming Buddy** (text chat + Gemini Live voice calls with captions) in Kinyarwanda, English, and French.
- **Farm Calendar & Reminders** with push notifications and scheduled alarms.
- **Offline Farm Diary** to record daily activities, expenses, yields, and notes without internet.
- **Market Prices & Profit Calculator** to track input costs vs. selling income.
- **Anonymous Outbreak Alerts (`/outbreaks`)** warning about nearby diseases and pests.
- **Announcements, Feedback & Idea Voting** connecting farmers with platform updates and partner campaigns.
- **Offline Fallback via USSD (`*384*7507#`) & SMS** for users without smartphones or mobile data.

---

## 3. New Features — Animal Farming (Livestock / Aborozi)

Farmers raising **cattle (cows), goats, sheep, pigs, poultry (chickens), or rabbits** gain access to:

| New Feature | What It Does |
| :--- | :--- |
| **Herd / Flock Profile (`farm-setup.tsx`)** | Records animal species, purpose (`dairy`, `meat`, `eggs`, `breeding`, `dual`), headcount, age split (`young`, `adult`, `pregnant/lactating`), and housing type (`zero-grazing`, `free-range`, `mixed`, `coop`, `hutch`). |
| **Vaccination, Deworming & Breeding Calendar** | Generates editable reminders for core vaccines, deworming, tick/parasite control, shelter cleaning, and breeding/gestation or egg-incubation countdowns. |
| **AI Vet First-Aid Scanner** | Extends Plant Doctor with an **Animal** mode accepting photos (skin, eye, wound, droppings) and voice/text descriptions. Gives immediate hygiene/isolation/hydration steps, **never replaces a licensed vet**, never prescribes restricted drug dosages, and flags emergencies with local sector-vet referral guidance. |
| **Feed & Water Ration Calculator** | Estimates daily fodder/grass, concentrate, and clean drinking water based on species, headcount, and live Open-Meteo weather (increasing water reminders during dry spells). |
| **Livestock Profit Calculator** | Tracks feed, medicine, and labor costs against milk, egg, or live-weight income. |
| **Production & Medicine Withdrawal Log** | Quick-log diary entries for daily milk (L), egg trays, weight checks, treatments, breeding, and mortality—including **withdrawal date badges** (*e.g., do not sell milk/eggs/meat until safe date after medication*). |
| **Weather-Aware Livestock Alerts** | Heavy-rain alerts remind farmers to shelter herds, protect young animals/chicks from cold and damp bedding, and secure feed. Dry-spell alerts trigger water and hay-reserve reminders. |
| **Animal Disease Outbreak Alerts** | Extends `/outbreaks` with livestock categories (Foot-and-Mouth Disease, Rift Valley Fever, Newcastle disease, African swine fever) plus biosecurity/quarantine checklists. |
| **Livestock Market Prices** | Expands `/market/prices` and `/admin/prices` to include milk (liter), eggs (tray), live-weight/animal prices, and fodder/hay. |
| **USSD Livestock Menu & SMS Tips** | Adds a `Livestock` option on `*384*7507#` so basic-phone users receive animal-specific tips and alerts. |

---

## 4. New Features — Trees & Agroforestry Growers

Farmers tending **fruit trees** (avocado, mango, citrus, macadamia, tree tomato), **timber/shade trees** (grevillea, eucalyptus), or **perennials** (coffee, banana) gain access to:

| New Feature | What It Does |
| :--- | :--- |
| **Tree / Orchard Profile** | Tracks species, tree count, planting date (for automatic age calculation), plot type (`single backyard tree`, `orchard`, `boundary/agroforestry`), spacing, intercropping, and slope risk. |
| **Multi-Year Growth Stage Timeline** | Guides trees across years—from `nursery/seedling` and `establishment` through `formative pruning`, `flowering`, `fruiting`, and `mature` stages. |
| **AI Tree Health Scanner** | Extends Plant Doctor with a **Tree** mode supporting photos of **leaves, bark, trunk/stem, roots, or fruit** to spot fungal rot, borers, nutrient deficiencies, and drought stress. |
| **Weather & Erosion Alerts** | Young-tree watering reminders during 4+ day dry spells, mulching nudges before dry season, staking/windbreak warnings before storms, and slope drainage alerts on heavy rain (`>20 mm`). |
| **Pruning, Fertilizing & Intercropping Guide** | Age-based formative pruning schedules, rainy-season manure/fertilizer windows, and pairings with shade-tolerant crops or fodder grass for livestock. |
| **Seedling & Harvest Tracker** | Tracks expected first-harvest year, yield logs per plot/tree, and certified seedling or forestry distribution announcements. |
| **USSD Trees Menu & SMS Tips** | Adds a `Trees / Orchard` option on `*384*7507#` for basic-phone planting, mulching, and watering reminders. |

---

## 5. User Roles & Access Matrix

| User / Role | Mobile App / Web Access | USSD (`*384*7507#`) & SMS Access | Admin Console Access |
| :--- | :--- | :--- | :--- |
| **Crop Farmer** | Full crop tools: weather, 0–100 planting score, Plant Doctor, calendar, seed/fertilizer calculator, diary, WFP market prices, crop outbreaks | Register crops, receive rain/planting alerts & weekly crop tips, report crop outbreaks | None |
| **Livestock Farmer (Aborozi)** | Weather, herd/flock profile, AI Vet First-Aid, vaccine/deworming/breeding calendar, feed & water calculator, milk/egg/withdrawal diary, livestock prices, animal outbreaks | Register main animal, receive shelter/water alerts & weekly animal-care tips, report animal outbreaks | None |
| **Tree / Agroforestry Grower** | Weather, tree/orchard profile, AI Tree Health Scanner, multi-year growth timeline, pruning/mulching/erosion reminders, harvest/yield diary, seedling prices, tree pest outbreaks | Register main tree type, receive planting/mulching/watering tips, report tree pests | None |
| **Mixed Farmer (2–3 modes)** | All enabled modes in **one app** with mode filter chips (`All` · `Crops` · `Livestock` · `Trees`) on Home, Calendar, Alerts, Market, and Outbreaks | Single profile; weekly SMS tips rotate across enabled modes (1 SMS/week to control cost) | None |
| **Feature-Phone User (No Smartphone)** | Not required | Full access to registration, location setup, weather alerts, mode-matched weekly care tips, and outbreak reporting | None |
| **Partner Organizations (Vets, Cooperatives, Forestry NGOs)** *(via Admin workflows)* | View public landing page, announcements, and market/outbreak trends | Can coordinate targeted SMS campaigns approved through Platform Admin | Receive/request mode- & district-targeted announcements (e.g., vaccination drives, seedling handouts) with aggregate-only reach metrics |
| **Platform Admin** | Optional standard user access | Triggers scheduled/manual SMS alerts, rain checks, and weekly tip previews via backend API | Full password-protected PWA: aggregate counts (`Crops`, `Livestock`, `Trees`, `Mixed`), EN/RW/FR announcements, SMS broadcasts, `/admin/prices` CRUD, feedback triage, feature-idea voting, and AI insights |

---

## 6. Channel Access Comparison

| Capability | Android App (Expo) | Web / PWA | USSD (`*384*7507#`) & SMS |
| :--- | :--- | :--- | :--- |
| **Multi-mode profile (`Crops` / `Livestock` / `Trees`)** | Full | Full | Simplified (main mode + type) |
| **Weather & heavy-rain / dry-spell alerts** | Push + In-app | In-app | SMS |
| **AI Photo Scanner (Crop / Animal / Tree)** | Yes (camera & gallery) | Yes (upload) | No |
| **AI Farming Buddy (Voice / Gemini Live)** | Yes | Browser-dependent | No |
| **Calendar & reminders** | Yes (offline alarms) | Yes | Weekly SMS tips only |
| **Feed/water & profit calculators** | Yes | Yes | No |
| **Diary & withdrawal safety tracking** | Yes (offline) | Yes | No |
| **Anonymous outbreak reporting & alerts** | Full view + report | Full view + report | Basic report + SMS alert |
| **Market prices** | Full categorized view | Full view + Admin CRUD | Future/optional |

---

## 7. Access Boundaries, Safety & Privacy

- **Aggregate-only admin privacy**: Admins and partner organizations see **totals only** (number of crop, livestock, tree, and mixed farmers by district)—never individual farmer names, phone numbers, or herd sizes.
- **Role-based admin security**: Admin login uses `ADMIN_PASSWORD` with 12-hour signed sessions and IP rate limiting (8 attempts / 15 minutes). All AI and telecom API keys stay strictly on the Node.js backend.
- **Animal health safety**: AI Vet First-Aid always shows a localized EN/RW/FR disclaimer stating it is preliminary guidance only, never prescribes restricted antibiotics/dosages, and escalates urgent cases to the local Sector Veterinary Officer.
- **Food safety**: Medication withdrawal reminders remain visible in the diary until the `withdrawalUntil` date passes.
- **Backward compatibility**: Existing crop-only accounts automatically default to `modes: ['crops']` without requiring re-registration.

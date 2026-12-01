/**
 * DEMO DATA — LOCAL DEVELOPMENT ONLY.
 *
 * Fictional makers, products and ideas used to design and test the UI before
 * the Supabase database exists (Phase 1–4). Nothing here is real, and none of
 * it may be shipped to production. Components never import this file directly;
 * they go through src/lib/data.ts, which will be switched to Supabase queries.
 */
import type { Idea, Maker, Product, Review } from "@/lib/types";

// Deterministic fake hash so the Safety panel has something to render.
function demoHash(seed: string) {
  let h = 2166136261;
  let out = "";
  for (let i = 0; out.length < 64; i++) {
    h ^= seed.charCodeAt(i % seed.length) + i;
    h = Math.imul(h, 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 64);
}

export const makers: Maker[] = [
  { username: "ayesha-codes", displayName: "Ayesha Siddiqui", bio: "I build small, fast Windows tools for shops and offices. Mostly C# and Tauri, with AI help for the boring parts.", location: "Lahore, Pakistan", skills: ["Tauri", "C#", "SQLite", "UI design"], karma: 1840, trustLevel: "verified", hue: 214, joined: "2026-02-11", followers: 1203, supportUrl: "https://example.com/support-ayesha" },
  { username: "bilal-builds", displayName: "Bilal Ahmed", bio: "Android developer. Offline-first apps for people with patchy internet.", location: "Karachi, Pakistan", skills: ["Kotlin", "Jetpack Compose", "Room"], karma: 920, trustLevel: "trusted", hue: 158, joined: "2026-03-02", followers: 612 },
  { username: "mira-dev", displayName: "Mira Okafor", bio: "Browser extensions and tiny web utilities. Everything I publish is MIT.", location: "Lagos, Nigeria", skills: ["TypeScript", "WebExtensions", "Svelte"], karma: 610, trustLevel: "trusted", hue: 276, joined: "2026-04-18", followers: 388 },
  { username: "hamza-ai", displayName: "Hamza Qureshi", bio: "Student. I ship AI-built tools and share the prompts I used, so you can learn from them.", location: "Islamabad, Pakistan", skills: ["Python", "Claude Code", "FastAPI"], karma: 240, trustLevel: "contributor", hue: 32, joined: "2026-07-21", followers: 141 },
  { username: "lena-k", displayName: "Lena Kovač", bio: "Linux desktop apps and command-line tools. GTK4 enthusiast.", location: "Zagreb, Croatia", skills: ["Rust", "GTK4", "CLI"], karma: 1310, trustLevel: "verified", hue: 190, joined: "2026-01-29", followers: 954 },
  { username: "sana-teaches", displayName: "Sana Malik", bio: "School teacher. I can't code, but I know exactly which apps my students need.", location: "Multan, Pakistan", skills: ["Teaching", "Testing"], karma: 380, trustLevel: "contributor", hue: 340, joined: "2026-05-06", followers: 97 },
];

export const products: Product[] = [
  {
    slug: "dukaan-ledger", kinds: ["desktop"], title: "Dukaan Ledger", tagline: "Offline khata book for small shops, with Urdu receipts.",
    description: "Dukaan Ledger keeps customer credit (udhaar), daily sales and stock in one place, without internet.\n\nIt prints receipts in Urdu or English on any thermal printer, backs up to a USB drive, and runs well on old laptops with 4 GB of RAM.\n\nBuilt in response to a request on the Idea Board, with weekly progress updates shared there.",
    category: "Business", platforms: ["windows"], maker: "ayesha-codes", rating: 4.8, reviewCount: 214, downloads: 18420,
    version: "2.3.0", sizeMb: 38.4, released: "2026-06-02", updated: "2026-11-18", license: "freeware_commercial", buildMethod: "ai_assisted",
    openSource: false, tags: ["accounting", "urdu", "offline", "retail"], permissions: ["Files you choose", "Printers"], hue: 214, glyph: "DL",
    hosting: "hosted", scan: { scannedAt: "2026-11-18", clamav: "clean", virustotal: { malicious: 0, engines: 71 }, sha256: demoHash("dukaan"), signing: "Signed — Ayesha Siddiqui (valid)", review: "moderator" },
    versions: [
      { version: "2.3.0", date: "2026-11-18", notes: "Stock alerts when an item runs low. Faster search on ledgers with 10,000+ entries.", sizeMb: 38.4 },
      { version: "2.2.1", date: "2026-10-02", notes: "Fixed receipt width on 58 mm printers.", sizeMb: 37.9 },
      { version: "2.0.0", date: "2026-08-14", notes: "Urdu receipts. USB backup and restore.", sizeMb: 37.1 },
    ],
    forIdea: "offline-khata-for-shops", featured: true,
  },
  {
    slug: "pocket-attendance", kinds: ["mobile"], title: "Pocket Attendance", tagline: "Mark class attendance in seconds, even with no signal.",
    description: "Tap through your class list, mark present or absent, and export a monthly sheet as PDF or Excel. Works fully offline and syncs to Google Drive when you are back online.",
    category: "Education", platforms: ["android"], maker: "bilal-builds", rating: 4.6, reviewCount: 98, downloads: 7350,
    version: "1.4.2", sizeMb: 12.2, released: "2026-08-20", updated: "2026-11-09", license: "freeware_personal", buildMethod: "hand_coded",
    openSource: false, tags: ["teachers", "offline", "school"], permissions: ["Storage", "Internet (optional sync)"], hue: 158, glyph: "PA",
    hosting: "hosted", scan: { scannedAt: "2026-11-09", clamav: "clean", virustotal: { malicious: 0, engines: 68 }, sha256: demoHash("pocket"), signing: "APK cert 4F:A1:…:9C — same signer as previous versions", review: "auto" },
    versions: [
      { version: "1.4.2", date: "2026-11-09", notes: "Monthly PDF export now includes totals per student.", sizeMb: 12.2 },
      { version: "1.3.0", date: "2026-09-30", notes: "Google Drive sync.", sizeMb: 11.8 },
    ],
    forIdea: "attendance-app-for-teachers", featured: true,
  },
  {
    slug: "tabtamer", kinds: ["extensions"], title: "TabTamer", tagline: "Groups your open tabs by project and puts idle ones to sleep.",
    description: "TabTamer watches which tabs you use together and suggests groups. Idle tabs are suspended to save memory and restored instantly when you click them. No data leaves your browser.",
    category: "Productivity", platforms: ["extension"], maker: "mira-dev", rating: 4.7, reviewCount: 156, downloads: 12980,
    version: "3.1.0", sizeMb: 0.6, released: "2026-04-30", updated: "2026-11-21", license: "MIT", buildMethod: "ai_assisted",
    openSource: true, repoUrl: "https://github.com/example/tabtamer", tags: ["tabs", "memory", "privacy"], permissions: ["Read tab titles", "Storage"], hue: 276, glyph: "TT",
    hosting: "external", externalSource: "Chrome Web Store", versions: [
      { version: "3.1.0", date: "2026-11-21", notes: "Firefox support. Group colours follow your browser theme." },
      { version: "3.0.0", date: "2026-09-12", notes: "Automatic group suggestions." },
    ], featured: true,
  },
  {
    slug: "quickcaption", kinds: ["desktop", "ai"], title: "QuickCaption", tagline: "Turns any video into Urdu or English subtitles on your own PC.",
    description: "Drop in a video and QuickCaption writes timed subtitles using a speech model that runs locally. Edit lines in a simple timeline and export .srt or burn them into the video.",
    category: "AI Tools", platforms: ["windows", "linux"], maker: "hamza-ai", rating: 4.4, reviewCount: 61, downloads: 4210,
    version: "0.9.1", sizeMb: 212, released: "2026-09-14", updated: "2026-11-25", license: "Apache-2.0", buildMethod: "mostly_ai",
    openSource: true, repoUrl: "https://github.com/example/quickcaption", tags: ["subtitles", "speech", "video", "local AI"], permissions: ["Files you choose", "GPU (optional)"], hue: 32, glyph: "QC",
    hosting: "hosted", scan: { scannedAt: "2026-11-25", clamav: "clean", virustotal: { malicious: 0, engines: 70 }, sha256: demoHash("caption"), signing: "Not signed", review: "moderator" },
    versions: [
      { version: "0.9.1", date: "2026-11-25", notes: "Urdu model is 30% faster on CPU.", sizeMb: 212 },
      { version: "0.8.0", date: "2026-10-19", notes: "Linux AppImage.", sizeMb: 205 },
    ],
  },
  {
    slug: "glyphshelf", kinds: ["desktop"], title: "GlyphShelf", tagline: "A calm font manager for Linux desktops.",
    description: "Preview, compare and activate fonts without restarting apps. GlyphShelf groups families, shows every weight side by side and flags duplicates.",
    category: "Design", platforms: ["linux"], maker: "lena-k", rating: 4.9, reviewCount: 87, downloads: 6630,
    version: "1.2.0", sizeMb: 9.1, released: "2026-03-18", updated: "2026-10-30", license: "GPL-3.0", buildMethod: "hand_coded",
    openSource: true, repoUrl: "https://github.com/example/glyphshelf", tags: ["fonts", "gtk", "typography"], permissions: ["Font folders"], hue: 190, glyph: "GS",
    hosting: "external", externalSource: "GitHub Releases", versions: [
      { version: "1.2.0", date: "2026-10-30", notes: "Variable font axis sliders." },
      { version: "1.1.0", date: "2026-07-07", notes: "Duplicate detection." },
    ], featured: true,
  },
  {
    slug: "mandi-rates", kinds: ["mobile", "web"], title: "Mandi Rates", tagline: "Daily vegetable and grain prices from local markets.",
    description: "Check today's wholesale prices from markets near you and see how they changed this week. Prices are added by traders and checked by volunteers.",
    category: "Utilities", platforms: ["android", "web"], maker: "bilal-builds", rating: 4.3, reviewCount: 44, downloads: 3120,
    version: "1.1.0", sizeMb: 8.7, released: "2026-10-01", updated: "2026-11-15", license: "freeware_commercial", buildMethod: "ai_assisted",
    openSource: false, tags: ["agriculture", "prices", "markets"], permissions: ["Internet", "Approximate location (optional)"], hue: 120, glyph: "MR",
    hosting: "hosted", scan: { scannedAt: "2026-11-15", clamav: "clean", virustotal: { malicious: 0, engines: 69 }, sha256: demoHash("mandi"), signing: "APK cert 4F:A1:…:9C — same signer as previous versions", review: "auto" },
    versions: [{ version: "1.1.0", date: "2026-11-15", notes: "Weekly price chart.", sizeMb: 8.7 }],
    forIdea: "mandi-price-tracker",
  },
  {
    slug: "prompt-pantry", kinds: ["desktop", "ai"], title: "Prompt Pantry", tagline: "A searchable library of the prompts you actually reuse.",
    description: "Save prompts with variables, tag them and paste them anywhere with a shortcut. Stores everything in a local Markdown folder you own.",
    category: "AI Tools", platforms: ["windows", "macos", "linux"], maker: "hamza-ai", rating: 4.5, reviewCount: 72, downloads: 5480,
    version: "1.0.3", sizeMb: 24.5, released: "2026-08-03", updated: "2026-11-02", license: "MIT", buildMethod: "mostly_ai",
    openSource: true, repoUrl: "https://github.com/example/prompt-pantry", tags: ["prompts", "markdown", "productivity"], permissions: ["Clipboard", "Files you choose"], hue: 300, glyph: "PP",
    hosting: "hosted", scan: { scannedAt: "2026-11-02", clamav: "clean", virustotal: { malicious: 0, engines: 70 }, sha256: demoHash("pantry"), signing: "Not signed", review: "moderator" },
    versions: [{ version: "1.0.3", date: "2026-11-02", notes: "Global shortcut works on Wayland.", sizeMb: 24.5 }],
  },
  {
    slug: "invoice-kit", kinds: ["templates"], title: "Invoice Kit", tagline: "Clean invoice and quotation templates for freelancers.",
    description: "Twelve editable invoice and quotation templates in PKR, USD and AED, as Google Sheets, Excel and Markdown. Totals and tax calculate automatically.",
    category: "Templates", platforms: ["source"], maker: "ayesha-codes", rating: 4.7, reviewCount: 39, downloads: 2890,
    version: "1.0.0", sizeMb: 1.8, released: "2026-09-25", updated: "2026-09-25", license: "freeware_commercial", buildMethod: "hand_coded",
    openSource: false, tags: ["freelance", "invoice", "template"], permissions: [], hue: 44, glyph: "IK",
    hosting: "hosted", scan: { scannedAt: "2026-09-25", clamav: "clean", virustotal: { malicious: 0, engines: 66 }, sha256: demoHash("invoice"), signing: "Not applicable (archive)", review: "auto" },
    versions: [{ version: "1.0.0", date: "2026-09-25", notes: "First release.", sizeMb: 1.8 }],
  },
  {
    slug: "ferry-sync", kinds: ["desktop", "mobile"], title: "FerrySync", tagline: "Send files between your phone and PC over Wi-Fi. No cables, no cloud.",
    description: "Open FerrySync on both devices, scan the code once, and drag files across. Transfers are encrypted end to end and never touch a server.",
    category: "Utilities", platforms: ["windows", "android", "macos"], maker: "lena-k", rating: 4.8, reviewCount: 131, downloads: 9940,
    version: "2.0.1", sizeMb: 31.2, released: "2026-05-11", updated: "2026-11-27", license: "GPL-3.0", buildMethod: "hand_coded",
    openSource: true, repoUrl: "https://github.com/example/ferrysync", tags: ["file transfer", "wifi", "privacy"], permissions: ["Local network", "Files you choose", "Camera (QR scan)"], hue: 200, glyph: "FS",
    hosting: "hosted", scan: { scannedAt: "2026-11-27", clamav: "clean", virustotal: { malicious: 0, engines: 71 }, sha256: demoHash("ferry"), signing: "Signed — Lena Kovač (valid)", review: "moderator" },
    versions: [{ version: "2.0.1", date: "2026-11-27", notes: "Resume interrupted transfers.", sizeMb: 31.2 }],
  },
  {
    slug: "quiet-hours", kinds: ["extensions", "web"], title: "Quiet Hours", tagline: "Blocks distracting sites during the hours you choose.",
    description: "Pick sites, pick hours, done. Quiet Hours shows a calm reminder instead of the page and keeps a weekly focus summary.",
    category: "Productivity", platforms: ["extension", "web"], maker: "mira-dev", rating: 4.2, reviewCount: 28, downloads: 1870,
    version: "1.2.0", released: "2026-10-12", updated: "2026-11-20", license: "MIT", buildMethod: "ai_assisted",
    openSource: true, repoUrl: "https://github.com/example/quiet-hours", tags: ["focus", "blocker"], permissions: ["Read site addresses", "Storage"], hue: 250, glyph: "QH",
    hosting: "external", externalSource: "Official website", versions: [{ version: "1.2.0", date: "2026-11-20", notes: "Weekly summary." }],
  },
  {
    slug: "clinic-site-starter", kinds: ["web", "templates"], title: "Clinic Site Starter", tagline: "A ready website for a small clinic: doctors, timings, map and WhatsApp booking.",
    description: "A fast, mobile-first website template for clinics and small practices. Edit one settings file to add your doctors, timings and address. Deploys free on any static host. English and Urdu pages included.",
    category: "Templates", platforms: ["web", "source"], maker: "mira-dev", rating: 4.6, reviewCount: 33, downloads: 2410,
    version: "1.1.0", sizeMb: 3.2, released: "2026-09-02", updated: "2026-11-11", license: "MIT", buildMethod: "ai_assisted",
    openSource: true, repoUrl: "https://github.com/example/clinic-site-starter", tags: ["website", "template", "healthcare", "urdu"], permissions: [], hue: 168, glyph: "CS",
    hosting: "hosted", scan: { scannedAt: "2026-11-11", clamav: "clean", virustotal: { malicious: 0, engines: 66 }, sha256: demoHash("clinic"), signing: "Not applicable (archive)", review: "auto" },
    versions: [{ version: "1.1.0", date: "2026-11-11", notes: "Urdu pages and right-to-left layout.", sizeMb: 3.2 }],
  },
  {
    slug: "bulk-photo-renamer", kinds: ["scripts"], title: "Bulk Photo Renamer", tagline: "A Python script that renames thousands of photos by date taken.",
    description: "Point it at a folder and it renames every photo to its capture date, sorts them into year/month folders and skips duplicates. One file, no install beyond Python 3.",
    category: "Utilities", platforms: ["source"], maker: "hamza-ai", rating: 4.5, reviewCount: 19, downloads: 1640,
    version: "1.3.0", sizeMb: 0.02, released: "2026-07-14", updated: "2026-10-21", license: "MIT", buildMethod: "mostly_ai",
    openSource: true, repoUrl: "https://github.com/example/bulk-photo-renamer", tags: ["python", "photos", "automation"], permissions: ["Folders you choose"], hue: 12, glyph: "PR",
    hosting: "hosted", scan: { scannedAt: "2026-10-21", clamav: "clean", virustotal: { malicious: 0, engines: 62 }, sha256: demoHash("renamer"), signing: "Not applicable (script)", review: "moderator" },
    versions: [{ version: "1.3.0", date: "2026-10-21", notes: "Dry-run mode shows changes before renaming.", sizeMb: 0.02 }],
  },
];

export const ideas: Idea[] = [
  {
    slug: "offline-khata-for-shops", title: "Offline khata book for small shops", author: "sana-teaches",
    problem: "My uncle runs a grocery shop and writes udhaar in a paper register. Pages get lost and he can't see who owes what.",
    wants: "A simple Windows app to record credit and payments per customer, works without internet, prints receipts in Urdu.",
    mustHave: ["Customer list with balance", "Works fully offline", "Urdu receipts", "Backup to USB"], niceToHave: ["SMS reminders", "Stock tracking"],
    platforms: ["windows"], audience: "Small shop owners", votes: 612, comments: 88, status: "completed", created: "2026-04-02",
    proposals: [
      { maker: "ayesha-codes", approach: "Tauri desktop app with a local SQLite file. Big buttons, Urdu-first layout.", stack: "Tauri + SQLite", estimate: "6 weeks", selected: true },
      { maker: "hamza-ai", approach: "Electron app built with AI assistance, shared prompts included.", stack: "Electron + IndexedDB", estimate: "4 weeks" },
    ],
    updates: [
      { date: "2026-04-20", progress: 20, text: "Customer list and balances working. Testing with Sana's uncle next week." },
      { date: "2026-05-08", progress: 60, text: "Urdu receipts print correctly on 80 mm printers. 58 mm needs work." },
      { date: "2026-05-29", progress: 95, text: "USB backup done. Beta shared with five shops." },
    ],
    builtProduct: "dukaan-ledger",
  },
  {
    slug: "attendance-app-for-teachers", title: "Attendance app that works without signal", author: "sana-teaches",
    problem: "Our school has almost no mobile signal. Online attendance apps fail and we go back to paper.",
    wants: "An Android app to mark attendance offline and export a monthly report.",
    mustHave: ["Offline marking", "Monthly PDF", "Multiple classes"], niceToHave: ["Google Drive sync", "Parent SMS"],
    platforms: ["android"], audience: "School teachers", votes: 438, comments: 52, status: "completed", created: "2026-06-11",
    proposals: [{ maker: "bilal-builds", approach: "Native Kotlin app, Room database, export with Android's PDF API.", stack: "Kotlin + Compose", estimate: "5 weeks", selected: true }],
    updates: [
      { date: "2026-07-01", progress: 40, text: "Marking and class lists done." },
      { date: "2026-08-10", progress: 90, text: "PDF export done. Beta link posted." },
    ],
    builtProduct: "pocket-attendance",
  },
  {
    slug: "urdu-voice-notes-to-text", title: "Turn Urdu voice notes into text", author: "hamza-ai",
    problem: "Family and clients send long WhatsApp voice notes. I can't listen in meetings.",
    wants: "Share a voice note to the app and get readable Urdu or Roman Urdu text, on the phone, privately.",
    mustHave: ["Share from WhatsApp", "Urdu and Roman Urdu output", "Runs on the phone"], niceToHave: ["Summary of long notes"],
    platforms: ["android"], audience: "Anyone who gets long voice notes", votes: 527, comments: 71, status: "in_progress", created: "2026-09-03",
    proposals: [
      { maker: "bilal-builds", approach: "On-device Whisper-small model, quantised. Nothing uploaded.", stack: "Kotlin + whisper.cpp", estimate: "8 weeks", selected: true },
      { maker: "hamza-ai", approach: "Cloud transcription with a free quota.", stack: "Flutter + API", estimate: "3 weeks" },
    ],
    updates: [
      { date: "2026-10-01", progress: 25, text: "Model runs on a 2021 mid-range phone: 1 minute of audio in 40 seconds." },
      { date: "2026-11-12", progress: 55, text: "Share-sheet works from WhatsApp. Roman Urdu output needs tuning." },
    ],
  },
  {
    slug: "mandi-price-tracker", title: "Daily mandi prices on my phone", author: "sana-teaches",
    problem: "Farmers in my area get cheated because they don't know today's market rate.",
    wants: "An app that shows today's prices for common crops at nearby markets.",
    mustHave: ["Prices by market", "Works on slow internet"], niceToHave: ["Price alerts"],
    platforms: ["android", "web"], audience: "Farmers and traders", votes: 301, comments: 40, status: "completed", created: "2026-07-19",
    proposals: [{ maker: "bilal-builds", approach: "Lightweight app with volunteer-checked price entries.", stack: "Kotlin + Supabase", estimate: "6 weeks", selected: true }],
    updates: [{ date: "2026-09-02", progress: 80, text: "Three markets live in beta." }],
    builtProduct: "mandi-rates",
  },
  {
    slug: "clinic-token-display", title: "Token number display for small clinics", author: "ayesha-codes",
    problem: "Patients crowd the doctor's door asking whose turn it is.",
    wants: "A receptionist screen to call the next token, shown big on a TV, with an Urdu voice announcement.",
    mustHave: ["Big-screen display", "Next / repeat buttons", "Urdu announcement"], niceToHave: ["SMS when your turn is near"],
    platforms: ["windows", "web"], audience: "Clinics and small offices", votes: 214, comments: 26, status: "receiving_proposals", created: "2026-11-02",
    proposals: [
      { maker: "mira-dev", approach: "Web app: one tab for reception, one for the TV. Works on any laptop.", stack: "SvelteKit", estimate: "3 weeks" },
      { maker: "hamza-ai", approach: "Windows app with offline Urdu text-to-speech.", stack: "Python + Qt", estimate: "4 weeks" },
    ],
    updates: [],
  },
  {
    slug: "bus-route-finder-karachi", title: "Bus route finder for Karachi", author: "bilal-builds",
    problem: "There is no simple way to know which buses go from A to B.",
    wants: "Type two places, see which bus routes connect them and where to change.",
    mustHave: ["Search by area name", "Offline route map"], niceToHave: ["Live bus positions"],
    platforms: ["android", "web"], audience: "Daily commuters", votes: 389, comments: 64, status: "builder_selected", created: "2026-10-14",
    proposals: [{ maker: "lena-k", approach: "Open data from community-mapped routes, offline graph search.", stack: "Rust core + web UI", estimate: "10 weeks", selected: true }],
    updates: [{ date: "2026-11-20", progress: 10, text: "Collected 46 routes from volunteers. Building the search." }],
  },
  {
    slug: "exam-timetable-maker", title: "Exam timetable maker without clashes", author: "sana-teaches",
    problem: "Making exam timetables by hand takes us days and we always get clashes.",
    wants: "Enter classes, subjects and rooms; get a clash-free timetable to print.",
    mustHave: ["No student has two exams at once", "Printable", "Room limits"], niceToHave: ["Teacher duty roster"],
    platforms: ["web", "windows"], audience: "Schools and colleges", votes: 176, comments: 19, status: "open", created: "2026-11-24",
    proposals: [], updates: [], wantsToHelp: true,
  },
  {
    slug: "screen-reader-for-urdu-pdfs", title: "Read Urdu PDFs aloud", author: "mira-dev",
    problem: "Most screen readers can't read scanned Urdu PDFs. Blind students are left out.",
    wants: "Open a PDF, the app recognises Urdu text and reads it aloud with controls.",
    mustHave: ["Urdu OCR", "Natural voice", "Keyboard controls"], niceToHave: ["Save as audio"],
    platforms: ["windows", "android"], audience: "Visually impaired readers", votes: 463, comments: 58, status: "beta", created: "2026-08-08",
    proposals: [{ maker: "hamza-ai", approach: "Tesseract Urdu + local TTS, keyboard-first UI.", stack: "Python + Qt", estimate: "8 weeks", selected: true }],
    updates: [
      { date: "2026-09-15", progress: 35, text: "OCR accuracy 91% on test pages." },
      { date: "2026-11-01", progress: 80, text: "Beta ready — testers wanted." },
    ],
  },
  {
    slug: "cricket-score-overlay", title: "Score overlay for local cricket streams", author: "hamza-ai",
    problem: "Our street tournament streams on YouTube but viewers never know the score.",
    wants: "A phone app to update the score and an overlay for OBS.",
    mustHave: ["Phone scoring", "OBS overlay"], niceToHave: ["Player stats"],
    platforms: ["android", "web"], audience: "Local tournament organisers", votes: 142, comments: 22, status: "open", created: "2026-11-27",
    proposals: [], updates: [],
  },
];

export const reviews: Review[] = [
  { product: "dukaan-ledger", author: "sana-teaches", rating: 5, date: "2026-11-20", body: "My uncle stopped using the paper register after two days. The Urdu receipts look exactly like the ones from the big stores.", helpful: 41 },
  { product: "dukaan-ledger", author: "bilal-builds", rating: 5, date: "2026-10-04", body: "Runs fine on a 2014 laptop. Backup to USB is one click.", helpful: 18 },
  { product: "dukaan-ledger", author: "mira-dev", rating: 4, date: "2026-09-12", body: "Great app. I'd like a dark mode for evening shifts.", helpful: 7 },
  { product: "pocket-attendance", author: "sana-teaches", rating: 5, date: "2026-11-10", body: "Exactly what I asked for on the Idea Board. Monthly PDF saves me an hour.", helpful: 23 },
  { product: "tabtamer", author: "lena-k", rating: 5, date: "2026-11-22", body: "Cut my browser memory in half. Open source, so I checked what it does.", helpful: 15 },
  { product: "ferry-sync", author: "ayesha-codes", rating: 5, date: "2026-11-28", body: "Faster than a cable. Resume after Wi-Fi drop works.", helpful: 12 },
];

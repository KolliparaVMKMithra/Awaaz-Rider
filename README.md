# Awaaz Rider

**Hands-free voice companion for Indian delivery riders** (food & quick-commerce across Swiggy, Zomato, Zepto, Blinkit, Rapido, Uber, Ola, Porter).

**Try it:** Tap any sample chip — `Petrol 150`, `Swiggy 120`, `Tip 20`, `Wait 25 min`, `Wrong address`, `Best app?`, `पेट्रोल 150`, `स्विगी 140`, `25 मिनट वेट`, `आज कितना बचा?`, `పెట్రోల్ 150`, `జెప్టో 90`, `ఈ రోజు ఎంత?` — or type in the fallback box.

## Problem

Delivery riders cannot safely touch a phone while riding—rain, gloves, sun glare, and traffic noise make touchscreens unreliable. At the same time, riders:
- Lose track of **net earnings** after fuel, food, and repairs.
- Struggle to prove **restaurant wait-time delays** or **wrong customer addresses** to English-only support.
- Cannot easily compare **which platform paid better** on a given day.

## Features

- **Hands-Free Voice Logging with Mandatory Confirmation**: Speak in English (`en-IN`), Hindi (`hi-IN`), Telugu (`te-IN`), or a mix (e.g., `"petrol 150"`, `"Swiggy pe 140 mila"`, `"petrol nooru yabhai"`). The app reads back the parsed entry and never saves an amount without explicit confirmation (`"haan"` / `"avunu"` / `"yes"`).
- **Dispute Evidence & English Support Drafts**: Saying `"pickup pe 25 minute wait ho gaya"` or `"customer address was wrong"` logs a timestamped, GPS-tagged dispute and generates a clean English support complaint with one-tap **Copy**.
- **Today Dashboard**: Live net earnings (`earnings + tips − expenses`), `₹/hr` rate, and per-app comparison bars.
- **Voice Queries**: `"aaj kitna bacha?"` reads net earnings & hourly pay aloud; `"which app paid better today?"` compares platforms.
- **Next-Order Voice Demo**: Reads pickup/drop details aloud; rider accepts/skips with yes/no only.
- **Safety SOS Alert**: Saying `"help"`, `"accident"`, `"bachao"`, or `"sahayam"` triggers a full-screen 5-second countdown (`"say cancel to stop"`) before simulated location sharing.
- **Ambient Noise Meter**: Web Audio `AnalyserNode` warns `"Noise high, speak closer"` in loud traffic.
- **Zero-Mic Fallback**: Sample chips in all 3 languages + `"No mic? Type here"` input run through the exact same parser pipeline.

## Architecture

```mermaid
flowchart LR
    A[Mic / Sample Chip / Text] --> B[Web Speech API + Noise Meter]
    B --> C[Deterministic Parser src/lib/parser.ts]
    C -->|Amount / Dispute| D[Read-back Confirmation]
    D -->|haan / avunu / yes| E[(localStorage)]
    D -->|nahi / kaadu / no| F[Discard]
    C -->|Query| G[Today Stats & Platform Comparison]
    C -->|Emergency| H[5s SOS Countdown Overlay]
    E --> I[Today / History / English Complaint Copy]
```

## Supported Phrases

| Intent | English | Hindi / Hinglish | Telugu |
| --- | --- | --- | --- |
| Fuel Expense | `petrol 150`, `petrol one fifty` | `petrol sau pachaas`, `पेट्रोल १५०` | `petrol nooru yabhai`, `పెట్రోల్ 150` |
| Platform Earning | `Swiggy 120`, `earned 250` | `Zomato pe 95 mila` | `Zepto lo 90 dabbulu vachindi` |
| Tip | `customer gave 20 tip` | `swiggy tip 30` | `టిప్ 50` |
| Wait Dispute | `restaurant made me wait 25 minutes` | `pickup pe 25 minute wait ho gaya` | `20 min late` |
| Wrong Address | `customer address was wrong` | `galat address tha` | `tappu address` |
| Confirm / Reject | `yes` / `no` | `haan` / `nahi` | `avunu` / `kaadu` |
| Queries | `which app paid better today?` | `aaj kitna bacha?` | `ee roju entha migilindi` |
| Safety SOS | `help`, `accident` | `bachao`, `madad` | `sahayam`, `సహాయం` |

## How to Run

### Docker (Recommended)
```bash
docker compose up --build
```
Open **http://localhost:3000** in your browser.

### Local Development (npm)
```bash
npm install
npm run dev
```
Run tests, lint, and production build:
```bash
npm test
npm run lint
npm run build
```

No API keys or `.env` files are required.

## Honest Limitations

- **Browser Speech Recognition**: `SpeechRecognition` / `webkitSpeechRecognition` works best in Chromium/Chrome and requires an internet connection for cloud speech-to-text in Chrome. Firefox and some mobile browsers do not support `SpeechRecognition`—Awaaz Rider displays a friendly banner and keeps sample chips and text input fully functional.
- **Voice Synthesis Availability**: If the user's OS/browser lacks a `hi-IN` or `te-IN` TTS voice, replies are shown as large high-contrast text without failing.
- **Simulated GPS & SOS**: Location coordinates and emergency contact sharing are simulated locally for demo safety; nothing is transmitted externally.

## Roadmap

- Offline on-device Whisper/Vosk WASM fallback for zero-connectivity zones.
- Real-time GPS tracking and automatic restaurant geo-fence wait timer.
- WhatsApp/SMS share sheet integration for emergency contacts.

## License

MIT

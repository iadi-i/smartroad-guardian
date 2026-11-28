# SmartRoad Guardian

**Faster alerts. Faster help.** AI-assisted road-accident detection on public cameras, with human verification.
Built for the Tutedude Buildathon (#BuildForMyCity · #TutedudeBuildathon) — problem statement: CityFix.

- **Live site:** samart-road-guardian.netlify.app
- **Live demo (dashboard):** _your Netlify link_`/app.html`
- **Docs:** [DOCUMENTATION.md](DOCUMENTATION.md) · **Brand kit:** [brand/SmartRoad_Guardian_Brand_Kit.pdf](brand/SmartRoad_Guardian_Brand_Kit.pdf)

## What it does
1. Shows public traffic-camera feeds (Caltrans, California) plus any video file or stream URL you add.
2. Sends a frame every ~12 s to an AI vision model (Google Gemini; OpenAI optional).
3. If it sees a possible accident (confidence ≥ 60%), a popup appears and a **Pending** incident is created.
4. An operator verifies it in the Incident centre (Verified / Responding / Resolved / Rejected).

## Project structure
```
index.html            Landing page
app.html              Dashboard (camera network + incident centre)
app.js, camera.js     Dashboard logic and camera/AI logic
api.js                Browser-side incident API (localStorage)
style.css             Styles
netlify/functions/    detect.js (AI), cameras.js (camera list), snap.js (image proxy)
netlify.toml          Netlify config
assets/, brand/       Logo files and brand kit
```

## Setup and run

### Deploy on Netlify (recommended)
1. Push this repository to GitHub, then in Netlify choose **Add new site → Import an existing project** and select the repo. Leave the build command empty and set the publish directory to `.` (Netlify reads `netlify.toml`).
   *(Or drag the unzipped folder onto https://app.netlify.com/drop.)*
2. In **Site configuration → Environment variables**, add `GEMINI_API_KEY` (free key from https://aistudio.google.com/apikey).
   Optional: `GEMINI_MODEL` (default `gemini-3.8-flash`), or `OPENAI_API_KEY` / `OPENAI_MODEL` to use OpenAI instead.
3. Redeploy so the variables take effect, then open the site.

### Run locally
```
npm i -g netlify-cli
netlify dev          # serves the site and the functions at http://localhost:8888
```
Create a `.env` file containing `GEMINI_API_KEY=your_key` (it is git-ignored). Without the functions (plain static server) the pages load, but camera lists and AI detection will not work.

## Using the demo
- The dashboard loads six public cameras and starts AI monitoring.
- Click **📁 Add video file** and pick an accident clip to test detection on real video.
- **Test alert** on a camera shows the popup without AI. Use **Reset demo data** to restore sample incidents.

## Tools, libraries, APIs and data
Netlify (hosting, Functions) · Google Gemini API (vision) · OpenAI API (optional) · hls.js · Caltrans public camera data (demo footage only) · Claude (AI coding assistant) · DM Sans and Fira Sans fonts in the brand kit (OFL).

## Limitations
Prototype only. Incidents are stored in each visitor's browser (localStorage), not a shared database. Public camera images update roughly once a minute. The AI can miss accidents or raise false alarms and has not been formally evaluated. Alerts do not contact real emergency services; not for real dispatch. Not affiliated with any government body.

## Future work
Shared database and authentication, SMS/WhatsApp operator alerts, Indian camera integrations, measured precision/recall, face and number-plate blurring, audit logs.

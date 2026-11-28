# SmartRoad Guardian — Project Documentation

## 1. Problem
After a road accident, response time matters, yet many incidents are only noticed when a bystander calls. Cities have cameras, but nobody can watch them all. (India recorded roughly 1.7 lakh road-accident deaths in 2022 — MoRTH, *Road Accidents in India 2022*.)

## 2. Who it affects
Accident victims and bystanders; traffic police and emergency control rooms; city road authorities.

## 3. Existing solutions and limits
Phone-call based reporting (slow, imprecise location); manual CCTV monitoring (does not scale); dedicated incident-detection systems (expensive, hardware-heavy).

## 4. Proposed solution
A software layer on top of existing cameras: AI flags a possible accident, an operator verifies it. Human verification is required before any escalation.

## 5. Technical approach
- **Frontend:** static HTML/CSS/JS (`index.html` landing, `app.html` dashboard, `app.js`, `camera.js`).
- **Incident store:** `api.js` emulates the original REST API in the browser (localStorage). Endpoints: list/create/update incidents, stats, reset.
- **Camera network:** Netlify Function `cameras.js` fetches the public Caltrans camera list; `snap.js` proxies camera snapshots (Caltrans hosts only) so the browser can display and analyse them. Users can also add video files, .mp4/.m3u8 URLs or snapshot URLs.
- **AI detection:** Netlify Function `detect.js` sends one frame to Google Gemini (or OpenAI if configured) with a conservative prompt and a JSON schema (accident, confidence, severity, summary). An alert is raised at confidence ≥ 0.6 with a 2-minute per-camera cooldown. API keys are held in Netlify environment variables, never in browser code.
- **Workflow:** alert → popup + Pending incident → operator sets Verified / Responding / Resolved / Rejected.

## 6. Key decisions
Human-in-the-loop to limit false alarms; conservative AI prompt; serverless deployment for a public link with no server to maintain; API key kept server-side.

## 7. Tools, libraries, APIs and data
Netlify (hosting, Functions); Google Gemini API; hls.js (cdnjs); Caltrans public CCTV data (demo only); Claude (AI coding assistant) was used to help build the prototype.

## 8. Limitations
Demo data is stored per browser, not shared. Public camera snapshots refresh about once a minute. The AI can miss events or raise false alarms and has not been formally evaluated. No integration with real emergency services; not for real dispatch. Free-tier API rate limits apply.

## 9. Future work
Shared database and authentication; operator notifications (SMS/WhatsApp); Indian camera sources; measured precision/recall on labelled footage; face and number-plate blurring; audit logs.

## 10. Setup
Drag the folder to https://app.netlify.com/drop. In Site configuration → Environment variables add `GEMINI_API_KEY` (optional `GEMINI_MODEL`), then redeploy. Open the site and use the demo.

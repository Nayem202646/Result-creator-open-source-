# AI Assistant setup

This branch adds a floating chat widget, browser speech input/output, a Gemini API proxy Worker, and Firebase Hosting configuration.

## 1. Gemini API key
Create a key at https://aistudio.google.com/app/apikey. Keep it private. Never put it in frontend JavaScript or GitHub. Free-tier model access and quotas depend on Google's current account, region and policies; it is not unlimited.

## 2. Cloudflare Worker
1. Sign in at https://dash.cloudflare.com/ and create a Worker.
2. Paste the contents of worker.js and deploy.
3. In Worker Settings → Variables and Secrets, add:
   - GEMINI_API_KEY as a Secret (paste your Google AI Studio key).
   - ALLOWED_ORIGIN as a plain variable: https://csit-12a08.web.app
   - GEMINI_MODEL as a plain variable: choose a currently supported model shown in Google AI Studio for your account and region. This is required.
4. Deploy again. Test https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/health.

## 3. Connect frontend
In ai-assistant.js, replace https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/chat in AI_ASSISTANT_API with your actual Worker /chat URL, then commit the change.

## 4. Firebase Hosting
The supplied Firebase project ID is csit-12a08. From the website source folder:
```bash
npm install -g firebase-tools
firebase login
firebase use csit-12a08
firebase deploy --only hosting
```
The included firebase.json and .firebaserc set the repository root as the Hosting public directory. Check the selected project before deploying.

## 5. Voice and privacy
Voice input uses browser Speech Recognition and voice output uses Speech Synthesis. Browser/device support and Bengali voice availability vary; test in Chrome on Android or desktop. This is turn-based voice, not full-duplex realtime audio. Recent chat history is stored in that browser's local storage. The widget sends recent chat messages to Gemini; do not submit student marks, personal records or confidential data.

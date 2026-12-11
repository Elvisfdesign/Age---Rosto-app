# AgeLens — Discover yourself through time

AgeLens is a photography-driven web application that estimates a person's apparent age from a portrait and generates realistic younger, older, and target-age visual interpretations.

## Features

- **Portrait Upload & Camera Capture**: Drag-and-drop JPG/PNG/WebP upload, device camera capture with front/back toggle, interactive framing crop, zoom, and 90-degree rotation.
- **Apparent Age Estimation**: Powered server-side by Gemini (`gemini-4-hydrogen`) with face count detection, multi-face person selection, photo quality assessment, and estimated age range.
- **Younger, Older & Age Journey Portraits**: Modular `AgeLensAIProvider` interface in `server/ai/provider.ts` supporting concurrent younger/older transformations and on-demand milestone generation from ages 15 to 90.
- **Light, Dark & System Themes**: Warm editorial light mode and cinematic dark mode with zero-flash initial loading and saved preferences.
- **Share-Card Studio & Comparison**: Interactive drag/keyboard portrait slider, fullscreen gallery lightbox, and Canvas-rendered share cards (`1080×1350`, `1080×1080`, `1080×1920`, `1920×1080`).
- **Privacy by Design**: Temporary in-memory session storage with 30-minute automatic expiration and instant **Delete My Photos** purge.

## Environment Variables

Configure these variables in your environment or **Settings > Secrets**:

- `GEMINI_API_KEY` — Server-side Gemini API key (`gemini-4-hydrogen` works with standard keys; portrait image generation via `gemini-3.1-flash-lite-image` requires a billing-enabled key).
- `AGELENS_IMAGE_MODEL` *(optional)* — Defaults to `gemini-3.1-flash-lite-image`.
- `PORT` *(optional)* — Server port (defaults to `3000`).

## Local Development & Deployment

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite middleware on port 3000)
npm run dev

# Build frontend bundle for production
npm run build

# Start production server
NODE_ENV=production npm start
```

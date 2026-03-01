# Simplify for Outreach MVP

An opinionated MVP for a student recruiting CRM:

- Web app: onboarding, Today feed, contacts, cadences, message drafting
- Chrome extension: one-click capture on LinkedIn and Gmail, export queue

## Structure

- `apps/web` - static CRM dashboard
- `extensions/chrome` - Manifest V3 extension prototype

## Run the web app

Serve the app from the repository root:

```bash
python3 -m http.server 4173 -d apps/web
```

Then open `http://localhost:4173`.

## Load the extension

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select `extensions/chrome`

The popup lets you review and export captured contacts as JSON. The web app supports importing that JSON.

## MVP scope

- Student-specific onboarding
- Daily action feed with recruiting cadences
- Contact profiles with task history and notes
- Manual add and JSON import
- AI-style draft suggestions based on task type and recruiting track
- LinkedIn/Gmail capture prototype without privileged APIs

## Notes

- Data is stored locally in browser storage only.
- No external services are required.
- The extension intentionally avoids background automation or bulk outreach.

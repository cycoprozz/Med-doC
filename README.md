# Med doC

Interactive medical coding and billing study app.

## Deploy On Netlify

This is a static app with no build step.

Option 1: drag-and-drop deploy

1. Open Netlify.
2. Use "Add new site" then "Deploy manually".
3. Drag the `Med doC` folder into Netlify.

Option 2: connect a repository

- Build command: leave blank.
- Publish directory: `.`

## Local Preview

From this folder:

```bash
npm run start
```

Then open:

```text
http://localhost:5173
```

The app saves practice progress in the browser with `localStorage`.


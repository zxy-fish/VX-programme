# Project instructions

## Product scope

- This repository is a native WeChat Mini Program named `suishou-list`.
- Keep `v0.1` focused on a reliable personal task list backed by local storage.
- Do not add login, cloud persistence, sharing, notifications, analytics, or AI unless the user explicitly moves the project to a later milestone.

## Technology

- Use native JavaScript, WXML, and WXSS.
- Do not introduce third-party runtime dependencies without a concrete need and user approval.
- Keep data access behind `miniprogram/utils/task-store.js` so a cloud-backed implementation can replace it later.
- Use local calendar dates (`YYYY-MM-DD`); do not derive a local date using UTC `toISOString()`.

## Quality bar

- Preserve create, read, update, delete, toggle, filtering, and persistence behavior.
- Validate user input at the UI boundary and normalize persisted data in the store.
- Never commit AppSecret, API keys, passwords, access tokens, or production environment credentials.
- Before handing off code changes, run:

```powershell
npm test
npm run check
```

- Test visual and navigation changes in WeChat Developer Tools when it is available to the user.
- Keep `preview/index.html` synchronized whenever a change affects the visible UI in WXML, WXSS, or page JavaScript. The preview is a browser-viewable companion page; WeChat Developer Tools remains the source of truth for native Mini Program behavior.

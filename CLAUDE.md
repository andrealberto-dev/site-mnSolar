# CLAUDE.md — Developer Instructions

## Stack
- HTML5 + CSS3 + Vanilla JavaScript (no frameworks)
- No libraries unless explicitly requested

## Folder structure
project/
├── pages/
├── css/
│   ├── global.css        # resets, base styles
│   ├── variables.css     # colors, typography tokens
│   ├── components.css    # reusable component styles
│   └── [page].css        # page-specific styles
├── js/
│   └── [feature].js
├── assets/
│   ├── images/
│   └── fonts/
└── components/
    └── ui/               # components from 21st.dev go here

## CSS conventions
- Always separate: variables → global → components → page-specific
- Define all colors and typography in variables.css using CSS custom properties
- Never use inline styles
- Mobile-first responsive design

## Code conventions
- File naming: camelCase (ex: heroSection.css, formHandler.js)
- Always comment code blocks explaining purpose
- Arrow functions preferred in JS
- Descriptive variable and function names in English

## 21st.dev components
- Paste component code into /components/ui/
- Adapt to vanilla JS if needed (remove React/JSX syntax)
- Keep original structure, only adjust to match project variables

## Security — TOP PRIORITY
- Sanitize ALL user inputs (forms, URL params, localStorage)
- Never expose sensitive data in client-side JS
- Use Content Security Policy headers
- Prevent XSS: escape output, never use innerHTML with user data
- Validate data both client-side and document server-side requirements
- HTTPS only references in external resources
- No hardcoded credentials or API keys in source code

## Documentation
- Every file must have a header comment explaining its purpose
- Every function must have a comment explaining what it does
- Complex logic must have inline comments
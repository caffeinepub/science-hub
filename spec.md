# Science Hub

## Current State
New project — no App.tsx exists yet. Only UI component library (shadcn) and hooks are present.

## Requested Changes (Diff)

### Add
- Full Science Hub app for Class 6-10 students (CBSE/ICSE)
- Three subjects: Physics, Chemistry, Biology
- Seven content categories: Handwritten Notes, Printed Notes, Important Diagrams, Important Activities, Important Questions, Previous Year Questions, Sample Papers
- Class filter: Class 6 through Class 10
- AI-powered search bar connected to Gemini API
- AI Tutor inside each note (Summary, Explain Simply, Generate Quiz)
- Bookmark/save functionality
- Note detail reader view
- Dark navy sidebar with logo and subject navigation
- Mobile bottom navigation
- Hero dashboard with category grid and recommended notes

### Modify
- index.css: Update OKLCH tokens for a science/education themed dark navy + indigo palette
- tailwind.config.js: Add Bricolage Grotesque display font + Figtree body font

### Remove
- Nothing (new project)

## Implementation Plan
1. Update index.css with OKLCH science-education palette (dark navy primary, indigo accent)
2. Update tailwind.config.js with font families
3. Create App.tsx with full Science Hub UI including sidebar, search, note cards, filters, detail reader, AI tutor panel
4. Store notes as mock data in frontend (static content)
5. Backend: simple canister for bookmarks persistence (optional enhancement)

# Mobile Zen UI (SillyTavern Extension)

A clean, minimal, touch-friendly mobile UI overhaul for SillyTavern with 8 color themes, flexible layout styles, typography controls, and toggles for individual UI components.

## Features
- **Color Themes:** Obsidian (OLED), Graphite, Warm Paper, Snow, Sage Mist, Indigo, Sepia, Rose, plus ST Theme passthrough and custom accent color override.
- **Layouts:** Message styles (`Bubbles`, `Cards`, `Flat`, `Compact`), composer styles (`Floating Pill`, `Docked`, `Compact`), top bar modes (`Slim`, `Floating Pill`, `Auto-Dim`, `Hidden`), full-screen mobile drawer sheets, and an optional Bottom Quick Dock.
- **Component Controls:** Avatars (char/both/none, shape, size), names, timestamps, tap-to-reveal message actions, swipe controls, reasoning blocks, quick reply strip, composer buttons, and Zen Focus reading mode.
- **Typography:** Font family (System Sans, Clean Serif, Mono, ST Default), font size, line height, message spacing, padding, and corner radius.
- **In-Chat Quick Panel:** Swap themes, styles, and quick toggles from the bottom dock or the Extensions wand menu.

## Upload to GitHub & Install in SillyTavern
1. Create a new public (or accessible) repository on GitHub (for example, `mobile-zen-ui`).
2. Extract this zip and upload **all files directly to the root** of the repository (do **not** place them inside an extra subfolder — `manifest.json` must sit at the top level).
3. *(Optional)* Update `"homePage"` inside `manifest.json` to your GitHub repository URL.
4. In SillyTavern, open **Extensions** → **Install extension**.
5. Paste your GitHub repository URL (e.g., `https://github.com/<your-username>/mobile-zen-ui`) and click **Install**.
6. Reload SillyTavern if prompted, then open **Extensions** → **Mobile Zen UI**.

> **Tip:** To test or keep the layout active on desktop/tablet screens, enable **Force Mobile Mode**.

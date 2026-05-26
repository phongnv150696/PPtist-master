---
name: PPTist AI
version: "1.0"
colors:
  primary: "#6366f1"
  secondary: "#a855f7"
  accent: "#10b981"
  neutral: "#f8fafc"
  surface: "#ffffff"
  text-primary: "#0f172a"
  text-secondary: "#64748b"
  dark: "#0f172a"
typography:
  h1:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: "800"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: "1.6"
rounded:
  sm: "4px"
  md: "12px"
  lg: "24px"
spacing:
  xs: "4px"
  sm: "12px"
  md: "24px"
  lg: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.md}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
---

## Overview
PPTist AI features a "Modern SaaS" aesthetic — clean, vibrant, and professional. The UI emphasizes clarity through generous whitespace and a sophisticated indigo-purple gradient theme.

## Visual Identity
The brand identity is built on high-performance productivity and creative empowerment.
- **Indigo (#6366f1):** The core color representing intelligence and reliability.
- **Purple (#a855f7):** Used as an accent to evoke creativity and the "magic" of AI.
- **Limestone foundation (#f8fafc):** A softer-than-white background that reduces eye strain.

## Typography
We use **Inter** for its exceptional legibility on screens. 
- Headlines use Extra-Bold weights with tight letter-spacing.
- Body text uses a comfortable line-height (1.6) for readability.

## Glassmorphism
The interface makes selective use of glassmorphism (`backdrop-filter: blur(10px)`) for floating elements like the Navbar and Auth Overlay to create a sense of layering and depth.

## Micro-animations
Interactions should feel responsive and weighted. Transitions are typically 300ms ease-in-out.

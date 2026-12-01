---
name: Rep Quest
description: A training log set like a sports daily's results page.
colors:
  newsprint: "#fbfbf9"
  newsprint-shade: "#f0f0ec"
  ink: "#0b0b0b"
  ink-secondary: "#3b3b38"
  ink-muted: "#686864"
  hairline: "#cfcfc9"
  cobalt: "#1638d4"
  cobalt-pressed: "#102ba6"
  sloppy-amber: "#9a5a00"
  fail-red: "#c21d17"
typography:
  numeral-xxl:
    fontFamily: "League Gothic, Arial Narrow, sans-serif"
    fontSize: "6rem"
    fontWeight: 400
    lineHeight: 0.86
  headline:
    fontFamily: "League Gothic, Arial Narrow, sans-serif"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 0.9
  section:
    fontFamily: "League Gothic, Arial Narrow, sans-serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  small:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
  control:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.06em"
rounded:
  none: "0px"
spacing:
  gutter: "18px"
  row: "48px"
  section: "34px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.newsprint}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    height: "56px"
    padding: "0 22px"
  button-accent:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.newsprint}"
    rounded: "{rounded.none}"
    height: "56px"
  button-line:
    backgroundColor: "{colors.newsprint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "56px"
  tab-bar:
    backgroundColor: "{colors.newsprint}"
    textColor: "{colors.ink-muted}"
    height: "60px"
---

# Design System: Rep Quest

## Overview

A results page from a sports daily, used as a training log. White newsprint, black ink, strict horizontal rules and huge condensed numerals. The three goal lifts read like scorelines. One cobalt accent marks "now" (the next session, the active set) and records. No cards, no rounding, no shadows: the grid is drawn with rules, not boxed. The owner reads it at arm's length between sets in bright gym light, so contrast is maximal and numbers are the largest thing on every screen.

## Colors

### Primary
- **Ink (#0b0b0b):** all text, rules, primary buttons, filled ruler ticks, selected segments.

### Secondary
- **Cobalt (#1638d4):** the single accent. Next session cell, the active set in the progress strip, the record toast, new-record ruler ticks, goals reached, selected chart mark, active tab marker. Never decoration.

### Neutral
- **Newsprint (#fbfbf9):** ground everywhere. **Newsprint shade (#f0f0ec):** notice blocks and pressed line buttons.
- **Ink secondary (#3b3b38)** for supporting copy, **ink muted (#686864)** for captions and denominators, **hairline (#cfcfc9)** for list separators and empty progress.

### State
- **Sloppy amber (#9a5a00)** and **fail red (#c21d17)** appear only on form ratings, log dots and destructive actions.

### Named Rules
**The One Accent Rule.** Cobalt means "now" or "record". If it is not one of those, it is ink.

## Typography

League Gothic (self-hosted) carries every number and headline, uppercase. Archivo carries text and controls; controls are 700, uppercase, tracked 0.06em. Tabular figures throughout.

### Hierarchy
- Scoreline / target / countdown numerals: 6rem (countdown 9rem), line-height 0.86.
- Screen headlines: 3–4.25rem League Gothic.
- Section heads: 2rem League Gothic over a 3px rule.
- Lift names in scorelines: 1.9rem League Gothic.
- Body 16px, small 14px, labels 12px 600 tracked.

### Named Rules
**The Number Leads Rule.** On any screen, the number that matters (best set, target reps, seconds left) is the largest element.

## Layout

Single column, max 560px, 18px gutters. Masthead: title left, week and phase right, 3px rule plus a 1px rule below (double rule). Sections open with a 3px rule and a League Gothic head. Lists use 1px hairline separators and 48px minimum rows. A primary action dock is pinned above the 60px tab bar on Today; in a workout the Log button is sticky at the bottom.

## Elevation & Depth

Flat. No shadows. Layering only for the bottom sheet (scrim at 55% ink) and the record toast (solid cobalt band from the top).

## Shapes

Square corners everywhere (0px). Borders are inset 2px ink strokes on line buttons, segmented controls and checkboxes; 1.5px strokes on ruler ticks.

## Components

### Buttons
- **Shape:** square (0px).
- **Primary:** ink fill, newsprint text, 56px (66px big), Archivo 700 uppercase.
- **Accent:** cobalt fill, used for "Start test".
- **Line:** transparent with inset 2px ink stroke.
- **Pressed:** scale 0.985 and a step lighter. **Focus:** 3px cobalt outline, 2px offset. **Disabled:** hairline fill, muted text.

### Segmented control
Inset 2px ink frame, equal columns separated by 2px ink; selected = ink fill. Form rating colours the selected segment by state (ink, amber, red).

### Navigation
Bottom tab bar, newsprint ground under a 3px ink rule, four text labels (Today, Progress, Plan, Settings). Active label is ink with a 6px cobalt marker on the rule.

### Rep ruler (signature)
One square tick per goal rep, filled ink up to the best clean set, outlined after. Ticks gained in a new record fill cobalt; a reached goal turns the whole ruler cobalt.

### Scoreline
Lift name (League Gothic) and caption left; best set in 6rem numerals with "/goal" in muted 2.25rem right; rep ruler below; 1px ink rule above.

### Bottom sheet
Used for pause, confirmations and exercise swaps. Newsprint panel with a 3px ink top rule, rising from the bottom.

## Do's and Don'ts

### Do:
- **Do** draw structure with rules (3px for sections, 1px for rows), never boxes.
- **Do** make the number the biggest thing on the screen.
- **Do** reserve cobalt for "now" and records.

### Don't:
- **Don't** add rounded cards, shadows, gradients or progress rings.
- **Don't** reintroduce game devices (XP, levels, bosses, badges); the owner removed them.
- **Don't** put a label above a heading; the heading carries itself.

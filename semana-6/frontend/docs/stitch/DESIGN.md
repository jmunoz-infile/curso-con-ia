---
name: Mini JIRA Design System
colors:
  surface: '#f9f9fb'
  surface-dim: '#d9dadc'
  surface-bright: '#f9f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f5'
  surface-container: '#eeeef0'
  surface-container-high: '#e8e8ea'
  surface-container-highest: '#e2e2e4'
  on-surface: '#1a1c1d'
  on-surface-variant: '#414755'
  inverse-surface: '#2f3132'
  inverse-on-surface: '#f0f0f2'
  outline: '#717786'
  outline-variant: '#c1c6d7'
  surface-tint: '#005bc1'
  primary: '#0058bc'
  on-primary: '#ffffff'
  primary-container: '#0070eb'
  on-primary-container: '#fefcff'
  inverse-primary: '#adc6ff'
  secondary: '#5d5e63'
  on-secondary: '#ffffff'
  secondary-container: '#e0dfe4'
  on-secondary-container: '#626267'
  tertiary: '#9e3d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c64f00'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a41'
  on-primary-fixed-variant: '#004493'
  secondary-fixed: '#e3e2e7'
  secondary-fixed-dim: '#c6c6cb'
  on-secondary-fixed: '#1a1b1f'
  on-secondary-fixed-variant: '#46464b'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb595'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7c2e00'
  background: '#f9f9fb'
  on-background: '#1a1c1d'
  surface-variant: '#e2e2e4'
  status-todo: '#8E8E93'
  status-progress: '#007AFF'
  status-review: '#FFB340'
  status-done: '#34C759'
  priority-high: '#FF3B30'
  priority-medium: '#FF9500'
  priority-low: '#5856D6'
  background-primary: '#FFFFFF'
  surface-elevated: '#FFFFFF'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  gutter-desktop: 24px
  margin-desktop: 40px
  gutter-mobile: 16px
  margin-mobile: 16px
  container-max-width: 1200px
---

## Brand & Style

The brand personality is rooted in **Apple-inspired Minimalism**: a philosophy that prioritizes clarity, precision, and functional beauty. The target audience consists of internal high-velocity teams who require a tool that reduces cognitive load rather than adding to it. 

The UI should evoke a sense of **calm productivity and premium reliability**. By utilizing expansive whitespace, a restrained color palette, and subtle depth, the interface stays out of the user's way. 

### Design Principles
- **Clarity over Decoration:** Every element serves a functional purpose.
- **Intentional Breathing Room:** High padding and generous margins to prevent information density fatigue.
- **Tactile Softness:** Using soft shadows and significant corner rounding to make the digital workspace feel approachable and ergonomic.

## Colors

The palette is anchored by a **Pure White (#FFFFFF)** background to emulate a clean canvas. The **Professional Blue (#007AFF)** serves as the primary action color, ensuring high visibility for interactive elements.

### Color Logic
- **Primary:** Used for main actions, active states, and focus indicators.
- **Neutral:** Used for subtle backgrounds, dividers, and secondary button fills.
- **Semantic Statuses:** 
    - **To-Do:** Neutral Gray suggests a state of stasis/waiting.
    - **In-Progress:** Blue signals active momentum.
    - **Review:** Amber signals caution/attention required.
    - **Done:** Green signals successful completion.
- **Priority Indicators:** High priority utilizes a sharp red to convey urgency, while low priority uses a calm violet.

## Typography

This design system utilizes **Inter** as a highly legible, systematic substitute for San Francisco. The typographic hierarchy is designed to be functional and structured, using weight and slight negative letter-spacing in headlines to achieve the "Apple" editorial look.

### Usage Guidelines
- **Headlines:** Use Bold (700) or SemiBold (600) for page titles and card headings. 
- **Body:** Use the 17px "Body Large" for primary content and 15px for ticket descriptions to maintain readability.
- **Labels:** Use the "Label Small" in uppercase for metadata like Priority or Status labels to create a distinct visual contrast from body text.

## Layout & Spacing

The layout follows a **Fixed Grid** philosophy for desktop to maintain a professional, "app-like" feel on larger monitors, centering the content with a max-width of 1200px. 

### Rhythm & Breakpoints
- **Grid:** A 12-column grid is used for the Dashboard and Ticket Board. In the Board view, columns (To-Do, In-Progress, etc.) are fluid within the container but maintain a fixed 24px gutter.
- **Mobile (Up to 768px):** Transitions to a single-column stack. Margins reduce to 16px. The Ticket Board becomes a horizontally scrollable container or a vertical list with status tabs.
- **Tablet (768px - 1024px):** Uses a 2-column layout for dashboard cards and a compressed 4-column layout for the board.
- **Spacing System:** Based on a 4px baseline. All padding and margins must be multiples of 4 (e.g., 8, 12, 16, 24, 32, 48).

## Elevation & Depth

Hierarchy is established through **Ambient Shadows** and **Tonal Layering** rather than heavy lines.

- **Background:** Pure White (#FFFFFF).
- **Surface Level 1 (Cards/Inputs):** Pure White with a subtle border (#E5E5E7) or a very soft shadow.
- **Shadow-sm:** `0px 1px 3px rgba(0,0,0,0.05), 0px 1px 2px rgba(0,0,0,0.1)` — used for resting ticket cards.
- **Shadow-md:** `0px 4px 6px -1px rgba(0,0,0,0.08), 0px 2px 4px -1px rgba(0,0,0,0.04)` — used for hovered states or active dropdowns.
- **Interaction:** Upon dragging a ticket, increase shadow to `shadow-lg` and apply a slight scale (1.02x) to simulate the item "lifting" off the surface.

## Shapes

The design uses a **Rounded** shape language to create a friendly, modern workspace.

- **Standard Elements (Buttons, Inputs, Small Cards):** 12px (`0.75rem`) corner radius.
- **Large Elements (Modals, Large Dashboard Containers):** 16px (`1rem`) corner radius.
- **Pills:** Status tags and priority indicators should use a fully rounded (9999px) radius to distinguish them from structural elements.

## Components

### Buttons
- **Primary:** Solid Blue (#007AFF) background with White text. 12px radius.
- **Secondary:** Light Gray (#F5F5F7) background with Dark Gray (#1D1D1F) text.
- **Ghost:** No background, Blue text. Used for less prominent actions like "Cancel."

### Ticket Cards
- **Resting:** White background, 1px border (#E5E5E7), `shadow-sm`, 12px padding.
- **Content:** Title in `body-md` (SemiBold), labels in `label-sm`.
- **Hover:** Apply `shadow-md` and a blue tint to the border.

### Input Fields
- **Default:** White background, 1px border (#D1D1D6), 12px radius, 12px padding.
- **Focus:** 2px Blue (#007AFF) border with a soft blue outer glow.

### Chips (Status & Priority)
- **Status:** Semi-transparent version of the status color (10% opacity) with high-contrast text of the same hue.
- **Priority:** Uses a small colored dot next to the label text to keep the UI clean.

### Dashboard Cards
- Large 16px radius. Includes a subtle `shadow-sm`. Header uses `headline-md` with secondary text for descriptions.
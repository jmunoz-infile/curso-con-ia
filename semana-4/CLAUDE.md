name: Lumina Project Systems
colors:
  surface: '#fcf8fb'
  surface-dim: '#dcd9dc'
  surface-bright: '#fcf8fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f5'
  surface-container: '#f0edef'
  surface-container-high: '#eae7ea'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#414755'
  inverse-surface: '#303032'
  inverse-on-surface: '#f3f0f2'
  outline: '#717786'
  outline-variant: '#c1c6d7'
  surface-tint: '#005bc1'
  primary: '#0058bc'
  on-primary: '#ffffff'
  primary-container: '#0070eb'
  on-primary-container: '#fefcff'
  inverse-primary: '#adc6ff'
  secondary: '#5e5e61'
  on-secondary: '#ffffff'
  secondary-container: '#e1dfe2'
  on-secondary-container: '#626265'
  tertiary: '#5a5c60'
  on-tertiary: '#ffffff'
  tertiary-container: '#737479'
  on-tertiary-container: '#fdfcff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a41'
  on-primary-fixed-variant: '#004493'
  secondary-fixed: '#e3e2e5'
  secondary-fixed-dim: '#c7c6c9'
  on-secondary-fixed: '#1b1b1e'
  on-secondary-fixed-variant: '#464649'
  tertiary-fixed: '#e2e2e7'
  tertiary-fixed-dim: '#c6c6cb'
  on-tertiary-fixed: '#1a1c1f'
  on-tertiary-fixed-variant: '#45474b'
  background: '#fcf8fb'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
  status-todo: '#007AFF'
  status-in-progress: '#F59E0B'
  status-done: '#10B981'
  status-blocked: '#EF4444'
  background-app: '#FFFFFF'
  background-subtle: '#F9FAFB'
  border-subtle: '#E5E7EB'
typography:
  display:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  mono-sm:
    fontFamily: jetbrainsMono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  container-max: 1200px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
---
## Brand & Style
The design system is engineered to evoke a sense of **clarity, precision, and executive calm**. Drawing heavy inspiration from modern "Apple-style" aesthetics and the `shadcn/ui` framework, the system prioritizes negative space, high-quality typography, and a "software-as-a-tool" philosophy where the interface recedes to let the user's data take center stage.
The style is **Corporate Modern with Minimalist influences**. It utilizes:
- **Subtle Layering:** Depth is communicated through light-on-light shadows and soft borders rather than heavy colors.
- **Purposeful Color:** Chromatic usage is strictly reserved for functional signaling (status, priority, action).
- **Refined Tactility:** Buttons and interactive elements feel physical through gentle gradients and precise rounding, encouraging a "flow state" for project managers.
## Colors
The palette is anchored in a grayscale foundation to maintain professional neutrality, using **"Crisp White"** for primary surfaces and **"Soft Gray"** for background separation. 
- **Primary (Apple Blue):** Used for primary actions and the "To Do" status. It represents focus and initiation.
- **Status Accents:** These are high-legibility shades of Amber (In Progress), Green (Done), and Red (Blocked/Critical). They should be used sparingly: in small badges, thin indicator bars, or icon tints.
- **Neutrality:** Text uses a deep off-black (#1C1C1E) to reduce eye strain compared to pure black, while secondary metadata uses a mid-tone gray to establish hierarchy.
## Typography
This design system uses **Inter** for all functional UI elements due to its exceptional legibility and neutral, professional tone.
- **Hierarchy:** Use font weight (SemiBold/Bold) rather than size to differentiate headers from body text where possible. This maintains a compact, data-dense layout suitable for expert users.
- **Tracking:** Headlines use slightly tighter letter-spacing (-1% to -2%) to achieve the "Apple" look. Labels and captions use increased tracking for readability at small scales.
- **Markdown Support:** For ticket descriptions, use `body-lg` for readability. Use `jetbrainsMono` for code snippets or technical audit logs within the activity stream.
## Layout & Spacing
The layout follows a **Fixed Grid** philosophy for the central content area to maintain focus, while the sidebar and navigation utilize fluid behaviors.
- **Grid Model:** 12-column system for desktop, 4-column for mobile.
- **Rhythm:** An 8px-based spatial system (4, 8, 16, 24, 32, 48, 64) ensures consistent vertical rhythm.
- **Density:** The project management tool favors a "Comfortable" density for general browsing (24px padding in cards) but switches to "Compact" (12px padding) for data tables and the ticket list view to maximize information density.
- **Breakpoints:**
  - Mobile: < 768px (Single column, full-width cards).
  - Tablet: 768px - 1024px (2-column grid, collapsed sidebar).
  - Desktop: > 1024px (Full sidebar, 3-column Kanban or multi-row grid).
## Elevation & Depth
Hierarchy is established using **Tonal Layers** and **Ambient Shadows**.
- **Level 0 (Background):** `background-subtle` (#F9FAFB).
- **Level 1 (Cards/Sheets):** `background-app` (#FFFFFF) with a 1px border (#E5E7EB) and a very soft, diffused shadow (0 1px 3px 0 rgba(0,0,0,0.05)).
- **Level 2 (Modals/Popovers):** Standard white background with a more pronounced shadow (0 10px 25px -5px rgba(0,0,0,0.1)) and a backdrop blur (8px) on the obscured layer to simulate depth.
- **Interactive States:** On hover, cards should slightly lift (shadow increases) or shift color subtly (#F3F4F6) to provide immediate tactile feedback.
## Shapes
The shape language is **Rounded**, leaning towards a friendly but professional aesthetic.
- **Primary Elements:** Buttons, Input fields, and Badges use a 0.5rem (8px) radius.
- **Containers:** Dashboard cards and Modal containers use `rounded-xl` (1.5rem / 24px) for a modern, "framed" appearance.
- **Badges/Tags:** Status indicators (To Do, In Progress) should use `rounded-full` (Pill-shaped) to distinguish them from interactive buttons.
## Components
### Buttons
- **Primary:** Solid `#007AFF` with white text. High-contrast, 8px radius.
- **Secondary:** `background-subtle` with a 1px border.
- **Ghost:** No border or background; uses primary color for text. Used for secondary actions like "Cancel" or "Add Comment."
### Cards (The "Ticket" Unit)
- White background, 1px light gray border.
- Internal padding of 16px.
- Use a 4px left-border accent color to denote the priority (Red for Critical, Blue for Low).
### Input Fields
- Subtle gray border (#D1D5DB).
- 8px radius.
- On focus: 2px ring of primary blue with 20% opacity.
### Chips & Badges
- Used for "Status" and "Tags."
- Backgrounds should be 10% opacity of the status color (e.g., light green background for "Done") with full-saturation text for high contrast.
### Lists & Activity Feed
- Use a vertical thread line for the audit log.
- Avatar sizes: 32x32px (Circle) for users.
- Metadata (date, actor) always in `body-sm` with secondary gray color.
### Navigation
- Sidebar navigation uses active state highlighting with a subtle light-blue background and a vertical blue pill indicator on the left edge.
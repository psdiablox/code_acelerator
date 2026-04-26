Extract design tokens from a UI design (image, description, or Figma export) and populate shared/design-tokens.json.

## Arguments
$ARGUMENTS — design input: describe the visual style, paste color values, or reference an uploaded image.

## This runs BEFORE init-frontend. design-agent owns this file.

## Steps

### 1. Extract from the input
From $ARGUMENTS, identify:
- **Brand colors**: primary, secondary, accent
- **Semantic colors**: background, surface (cards), border, error, warning, success
- **Text colors**: primary, secondary, placeholder, disabled, inverse
- **Typography**: font family, size scale (xs → 2xl), weight scale, line heights
- **Spacing**: base unit and scale (usually multiples of 4px)
- **Border radius**: sm, md, lg, full
- **Shadows**: sm (subtle), md (card), lg (modal)
- **Breakpoints**: when the layout changes

### 2. Fill shared/design-tokens.json
Write every extracted value. Use px or rem consistently (prefer rem for accessibility).
Example for a clean SaaS dark-light design:
```json
{
  "colors": {
    "primary": "#6366f1",
    "primaryHover": "#4f46e5",
    "secondary": "#ec4899",
    "background": "#f8fafc",
    "surface": "#ffffff",
    "border": "#e2e8f0",
    "error": "#ef4444",
    "warning": "#f59e0b",
    "success": "#10b981",
    "text": {
      "primary": "#0f172a",
      "secondary": "#64748b",
      "placeholder": "#94a3b8",
      "disabled": "#cbd5e1",
      "inverse": "#ffffff"
    }
  },
  "typography": {
    "fontFamily": "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    "fontSize": {
      "xs": "0.75rem",
      "sm": "0.875rem",
      "md": "1rem",
      "lg": "1.125rem",
      "xl": "1.25rem",
      "2xl": "1.5rem",
      "3xl": "1.875rem"
    },
    "fontWeight": {
      "regular": 400,
      "medium": 500,
      "semibold": 600,
      "bold": 700
    },
    "lineHeight": {
      "tight": 1.25,
      "normal": 1.5,
      "relaxed": 1.75
    }
  },
  "spacing": {
    "1": "0.25rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "6": "1.5rem",
    "8": "2rem",
    "12": "3rem",
    "16": "4rem"
  },
  "borderRadius": {
    "sm": "0.375rem",
    "md": "0.5rem",
    "lg": "0.75rem",
    "xl": "1rem",
    "full": "9999px"
  },
  "shadows": {
    "sm": "0 1px 3px rgba(0,0,0,0.08)",
    "md": "0 4px 12px rgba(0,0,0,0.1)",
    "lg": "0 8px 24px rgba(0,0,0,0.12)"
  },
  "breakpoints": {
    "sm": "640px",
    "md": "768px",
    "lg": "1024px",
    "xl": "1280px"
  }
}
```

### 3. Generate CSS custom properties
After populating the JSON, generate `frontend/src/styles/tokens.css`:
```css
:root {
  /* Colors */
  --color-primary: #6366f1;
  --color-primary-hover: #4f46e5;
  /* ... all colors ... */

  /* Typography */
  --font-family: 'Inter', -apple-system, sans-serif;
  --font-size-sm: 0.875rem;
  --font-size-md: 1rem;
  /* ... all sizes ... */

  /* Spacing */
  --spacing-1: 0.25rem;
  --spacing-4: 1rem;
  /* ... */

  /* Radius */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  /* ... */

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.1);
}
```

### 4. Validate
- Every color has sufficient contrast against its background (WCAG AA = 4.5:1 for text)
- Spacing scale is consistent (all multiples of 4px)
- Font size scale has at least 5 steps
- Design-agent approval: confirm tokens before init-frontend proceeds

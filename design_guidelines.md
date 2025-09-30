# Design Guidelines for Notion Clone

## Design Approach: Reference-Based + Design System Hybrid

**Primary Reference**: Notion's actual design patterns and interface
**Supporting System**: Material Design principles for complex interactions
**Justification**: This is a productivity tool requiring maximum usability and familiarity for users migrating from Notion.

## Core Design Principles

1. **Content-First Design**: Interface disappears to let content shine
2. **Progressive Disclosure**: Complex features revealed when needed
3. **Spatial Clarity**: Generous whitespace and clear visual hierarchy
4. **Interaction Consistency**: Predictable patterns across all features

## Color Palette

**Light Mode:**
- Primary: 0 0% 9% (near-black text)
- Secondary: 0 0% 45% (muted text)
- Background: 0 0% 100% (pure white)
- Surface: 0 0% 98% (subtle gray background)
- Border: 0 0% 90% (light gray borders)
- Accent: 205 100% 50% (blue for links/actions)

**Dark Mode:**
- Primary: 0 0% 95% (near-white text)
- Secondary: 0 0% 65% (muted text)
- Background: 0 0% 9% (dark background)
- Surface: 0 0% 12% (darker surface)
- Border: 0 0% 20% (dark borders)
- Accent: 205 80% 60% (softer blue)

## Typography

**Font Stack**: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui
**Hierarchy:**
- Page Title: 28px, semibold
- H1: 24px, semibold  
- H2: 20px, semibold
- H3: 16px, semibold
- Body: 14px, regular
- Caption: 12px, regular

## Layout System

**Spacing Units**: Use Tailwind units of 1, 2, 3, 4, 6, 8, 12, 16 for consistent spacing
**Grid**: 
- Sidebar: 240px fixed width
- Main content: Fluid with max-width constraints
- Database columns: Flexible grid system
- Page margins: 96px max-width container with 24px side padding

## Component Library

### Navigation
- **Sidebar**: Collapsible with workspace switcher, page tree, and templates
- **Breadcrumbs**: Subtle navigation path for nested pages
- **Tab Navigation**: For database views (Table, Board, Calendar, etc.)

### Content Blocks
- **Text Blocks**: Minimal styling with focus on readability
- **Database Blocks**: Clean tables with hover states and inline editing
- **Media Blocks**: Rounded corners (8px) with subtle drop shadows
- **Dividers**: Subtle 1px lines in border color

### Forms & Inputs
- **Input Fields**: Borderless design with bottom borders on focus
- **Dropdowns**: Clean with rounded corners and subtle shadows
- **Buttons**: Minimal primary (filled) and secondary (outline) variants
- **Toggle Switches**: For properties and settings

### Overlays
- **Modals**: Centered with backdrop blur
- **Popovers**: For property editing and quick actions
- **Tooltips**: Minimal black with white text

## Animations

**Minimal Motion Design**:
- Sidebar collapse/expand: 200ms ease-out
- Modal fade-in: 150ms ease-out
- Hover states: 100ms ease-out
- Page transitions: Instant (no animation)
- Block reordering: Smooth 200ms transform

## Key Interface Patterns

### Database Views
- Clean table headers with sort indicators
- Board cards with rounded corners and subtle shadows
- Calendar with clear date hierarchy
- Gallery with consistent image aspect ratios

### Block Editor
- Slash commands (/) for block insertion
- Drag handles on hover (6-dot grip icon)
- Block selection with subtle blue outline
- Inline editing with minimal UI chrome

### Collaboration Features
- Comment threads with clean threading
- User avatars: 24px circular with subtle borders
- Presence indicators: Small colored dots
- Mention highlights: Subtle blue background

## Responsive Considerations

- Sidebar collapses to overlay on mobile
- Database views switch to list view on small screens
- Block editor adapts with simplified toolbar
- Touch-friendly targets (minimum 44px)

This design system prioritizes content readability, interaction efficiency, and the familiar Notion experience while maintaining modern web standards.
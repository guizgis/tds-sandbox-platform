# Connector Frontend Technical Stack & Development Standards

This document summarizes the frontend architecture, technology stack, and coding standards for the Connector project to ensure consistency and facilitate reusability across projects.

## 1. Core Technology Stack

| Category | Technology | Version | Description |
| :--- | :--- | :--- | :--- |
| **Framework** | React | 18.3.1 | Core UI library using Functional Components and Hooks. |
| **Language** | TypeScript | 5.9.3 | Strict typing for safety and better DX. |
| **Build Tool** | Vite | 7.2.4 | Fast ESM-based build tool and dev server. |
| **UI Library** | Ant Design | 6.1.4 | Primary component library (Latest v6 features). |
| **Styling** | Tailwind CSS | 4.1.18 | Utility-first CSS for layout and spacing. |
| **State (Global)** | Zustand | 5.0.10 | Lightweight state management for simple stores. |
| **Data Fetching** | TanStack Query | 5.90.17 | Async state management (caching, synchronization). |
| **Routing** | React Router | 7.11.0 | Client-side routing with lazy loading support. |
| **Utilities** | Axios / CryptoJS | Latest | HTTP client and local data encryption. |

## 2. Directory Architecture

The project follows a **Feature-based Modular Architecture**:

```text
src/
├── modules/                # Feature-specific modules
│   ├── {feature-name}/
│   │   ├── components/     # Module-local UI components
│   │   ├── pages/          # Route-level components (entry points)
│   │   ├── services/       # API call definitions (Axios)
│   │   ├── types/          # TS interfaces/enums for this module
│   │   ├── styles/         # Module-specific SCSS
│   │   └── routes.tsx      # Route definitions for the module
├── shared/                 # Common reusable layer
│   ├── components/         # PageContainer, FormSection, CommonCard, etc.
│   ├── hooks/              # useRequestQuery, useRequestMutation, etc.
│   ├── utils/              # request.ts, crypto.ts, formatters
│   └── types/              # Global API and User types
├── assets/                 # Global static assets (images, svg)
└── App.tsx                 # Main provider and layout wrapper
```

## 3. Development Standards

### 3.1 Components & UI
- **Standardized Containers**: Every main page must wrap its content in `PageContainer`.
- **Form Design**: Use `FormSection` with `variant="shaded"` for grouping form items. This maintains a "stacked card" look with high information density.
- **Card Design**: Use `CommonCard` for list items. Cards should display multi-dimensional metadata (using icons from `@ant-design/icons`).
- **High Density**: Prefer compact layouts (`size="small"` for AntD components) and standardized typography (`12px` for secondary labels, `14px` for primary text).

### 3.2 Data Flow & API
- **Services**: Define APIs in `services/index.ts` using the shared `request` utility.
- **Hooks**: Never call APIs directly in components. Use encapsulated hooks:
  - `useRequestQuery`: For fetching data (GET).
  - `useRequestMutation`: For submitting data (POST/PUT/DELETE).
- **Polymorphism**: For complex configurations (like Policy Strategies), use JSON strings in the database and parse/stringify in the frontend types.

### 3.3 Styling Conventions
- **Tailwind for Layout**: Use Tailwind classes for margins, padding, flexbox, and grid (e.g., `flex gap-4`, `px-6`, `mt-2`).
- **AntD for Logic**: Use Ant Design for complex UI logic (Forms, Tables, Modals).
- **Standard Margins**: The standard side margin for main content is `px-6` (24px) or `px-[24px]`.
- **Colors**: Rely on the Slate/Blue palette for a professional, industrial aesthetic.

### 3.4 Reusable Patterns
- **Split-Pane Layout**: For complex configuration pages (e.g., Policy Creation), use a Tree-based sidebar on the left and a dynamic Form pane on the right.
- **Search Logic**: Standardize search bars with "Search" and "Reset" buttons, aligned to the bottom-right of the search area.

## 4. Environment Configuration
- Uses `.env.{mode}` files for environment variables.
- API proxying is configured in `vite.config.ts`.

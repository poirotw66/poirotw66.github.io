---
title: "Comprehensive Property Management System"
description: "Track tenants, leases, rent, repairs, assets, and prospective tenants. Keep records in the browser or sync them to Google Sheets."
pubDate: 2025-02-28
updatedDate: 2026-10-23
tldr:
  - "Check expiring leases, outstanding rent, and repair requests in one place."
  - "React · TypeScript · Tailwind · Vite · Google Sheets"
  - "Local + cloud dual mode · Google Sheets sync"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: lab
subtitle: "React · TypeScript · Tailwind · Vite · Google Sheets"
repoUrl: "https://github.com/poirotw66/pms_react"
metrics:
  - "React 18"
  - "TypeScript"
  - "Tailwind CSS"
  - "Google Sheets Sync"
impact: "Local + cloud dual mode · Google Sheets sync"
image: "/projects/pms-react/0_homepage.webp"
---

The **Comprehensive Property Management System** keeps tenant, lease, payment, and maintenance records together. You can check which leases expire soon, which payments are overdue, and whether the air conditioner a tenant reported is still under warranty.

Individual landlords can keep records in the browser. Property management teams can sync them to Google Sheets for shared access.

---

## 1. Main Modules and Features

- **Home Dashboard**: Centralizes the display of key information such as soon-to-expire contracts and rent receivables.
- **Tenant and Client Management**: Manages existing tenant profiles and emergency contacts, and can record potential clients' requirements and follow-up status.
- **Property and Asset Management**: Manages basic information for each property, asset details (appliances/furniture/local amenities), maintenance records, and tracks the purchase date, price, and warranty of high-value assets.
- **Contract and Rent Management**: Supports monthly, quarterly, semi-annual, and annual payments, offering consolidated multi-period payments, supplementary payments, and amount reconciliation.
- **Maintenance Tracking System**: Handles tenant maintenance requests, tracking processing progress and resolution status.

---

## 2. System Interface and Operations

### 2.1 Home Dashboard

![Home Dashboard](/projects/pms-react/0_homepage.webp)

After you sign in, the dashboard highlights expiring leases and outstanding payments.

### 2.2 Tenant and Property Management

![Tenant Management Settings](/projects/pms-react/1_custom.webp)
![Property and Asset Management](/projects/pms-react/2_item.webp)

Select the appliances, furniture, and nearby amenities for each property, then assign its tenants.

### 2.3 Contract Management and Period Status

![Contract Management and Rent Status per Period](/projects/pms-react/3_contract.webp)

The system automatically generates the rent period and receivable amount for each term, and marks each period with statuses such as "Not Yet Due / Pending Payment / Paid / Payment Anomaly / Expired".

### 2.4 System Settings and Cloud Sync

![System Settings and Cloud Sync](/projects/pms-react/4_setting.webp)

You can switch between browser storage and Google Sheets cloud synchronization modes at any time, and configure the corresponding Apps Script Web App URL.

---

## 3. Architecture and Tech Stack

### 3.1 Frontend Architecture

- **Framework and Styling**: React 18 + TypeScript, developed with Vite. Tailwind CSS is loaded via CDN and the theme color is configured in `index.html`.
- **State Management**: Uses React Context (`DataContext`) to centrally manage data sources like tenants, properties, and contracts, as well as sync modes.

### 3.2 Data Storage Strategy (Dual Mode)

1. **LocalStorage (Local Mode)**: The default storage method, suitable for rapid local usage and lightweight demos.
2. **Google Sheets (Cloud Sync)**: Communicates with Google Apps Script Web App via the `googleSheets` service to sync multiple worksheets, making multi-person collaboration possible.

---

## 4. Project Development and Deployment

Here’s how the project files are organized.

```text
components/                 # React UI components (Home, Contract Management, Property Management, etc.)
hooks/useLocalStorage.ts    # LocalStorage persistence Hook
contexts/DataContext.tsx    # Global data Context, encapsulating toggle logic
services/googleSheets.ts    # API for communicating with Apps Script
google-apps-script/         # Backend GAS code and SETUP instructions
```

- **Local Development**: Run `npm install` followed by `npx vite` to start.
- **Deployment**: The project is configured with GitHub Actions, automatically building and deploying to GitHub Pages upon pushing to the `main` branch.

## Related reading

- [Portfolio Opening Bell Agent](/en/projects/portfolio-opening-bell-agent/): Compare another dashboard and reporting interface organized around personal business data.
- [Uber Eats Not!!: Looks Orderable, Actually Isn't](/en/projects/fake-uber-eats/): Contrast a frontend interaction demo to distinguish interface flow from persistent business records.

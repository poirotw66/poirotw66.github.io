---
title: "Uber Eats Not!!: Looks Orderable, Actually Isn't"
description: "A parody of Uber Eats hosted on GitHub Pages. Browse 361 real restaurants, simulate checkout, and track a fictional delivery on the map."
pubDate: 2024-05-01
updatedDate: 2026-10-23
tldr:
  - "A parody of Uber Eats hosted on GitHub Pages. Browse 361 real restaurants, simulate checkout, and track a fictional delivery on the map"
  - "Pure Frontend · GitHub Pages · Playwright Crawler · OSRM"
  - "All the appetite, none of the delivery"
audience:
  - "Engineers, technical leads, and product teams interested in how the system was designed and how it performed."
  - "Readers comparing technologies who want to see the results of those choices."
tier: lab
subtitle: "Pure Frontend · GitHub Pages · Playwright Crawler · OSRM"
repoUrl: "https://github.com/poirotw66/fake-uber-eats"
metrics:
  - "361 Restaurant Index"
  - "16 Parody Vehicles"
  - "0 Framework — Pure Frontend"
impact: "All the appetite, none of the delivery."
image: "/projects/fake-uber-eats/og-cover.webp"
---

Hungry at midnight but trying to save money? On **Uber Eats Not!!**, you can fill a cart, check out, and watch a submarine deliver your late-night snack. Your money stays in your account. The snack stays on the screen.

👉 **Live Demo:** [www.bloss0m.com/fake-uber-eats/](http://www.bloss0m.com/fake-uber-eats/)

---

## 1. Project Background and Pain Points

What if you could enjoy browsing menus, filling a cart, and tracking the driver without actually placing an order?

I wanted the site to feel like Uber Eats in Taiwan, with real restaurant listings, menus, and an animated delivery map. Everything had to work on a static site without a dedicated backend or payment processing.

---

## 2. Core Concepts and Solutions

**Uber Eats Not!!** is a pure frontend static website deployed on GitHub Pages. It pre-scrapes real Uber Eats listing data via Playwright and converts the menus into static JSON files and WebP images. Users can fully walk through the process of "selecting a store → menu → shopping cart → checkout → delivery tracking → celebrating the delivery."

- **Visual and Interactive Restoration**: The homepage feed supports search, categorization, and sorting, and implements infinite scrolling for incremental rendering; the shopping cart supports tips and fake checkout amount calculation.
- **Data Scraping Pipeline**: Uses Python (Playwright) to pre-export real data, optimizes image conversion, and allows the webpage to operate by only loading static files.
- **Diverse Spoof Vehicles**: Supports 16 types of delivery vehicles (including helicopters, submarines, UFOs, etc.), switching between different movement modes and routing algorithms based on the vehicle.

---

## 3. Interface and User Experience

### 3.1 Homepage Feed

![Homepage Feed](/projects/fake-uber-eats/01-home-feed.webp)

The default address is around Taipei 101, providing an index of 361 restaurants. It supports sorting by distance, rating, delivery time, etc.

### 3.2 Restaurants and Menus

![Restaurant Menu](/projects/fake-uber-eats/02-restaurant-menu.webp)

Open a restaurant to load its searchable menu from a static JSON file. Compressed WebP images and thumbnails keep the downloads small.

### 3.3 Shopping Cart and Checkout

![Checkout Process](/projects/fake-uber-eats/03-checkout.webp)

Change quantities, add a tip, and pick a payment method. Checkout is simulated, so you won’t be charged.

### 3.4 Spoof Delivery Tracking

![Delivery Tracking](/projects/fake-uber-eats/04-tracking-map.webp)

The map shows the restaurant, courier, and destination. Choose a submarine to take a shortcut underground or a UFO to fly straight over the streets.

### 3.5 Delivery Celebration

![Delivery Celebration](/projects/fake-uber-eats/05-meet-driver-reveal.webp)

Upon delivery, it provides full-screen celebration animations (confetti, emoji rain), mobile phone vibration feedback, and you can give the "fake delivery driver" a five-star rating.

---

## 4. Technical Architecture Analysis

The system is divided into two parts: the data pipeline and the pure frontend webpage:

1. **Python Scraper Data Pipeline**: Playwright scraping → converting images to WebP and generating thumbnails → establishing the JSON Feed index.
2. **Frontend Execution**: Bundled with Vite, pure HTML/CSS/JavaScript, zero React/Vue frameworks, using ESM modularization.
3. **Map and Routing**: Uses Leaflet + OpenStreetMap tiles, paired with OSRM (Open Source Routing Machine) for real road delivery route planning.

Through the pure static site architecture, the original over 300 MB of images are heavily compressed to about 86 MB. The core JS bundle is only about 64 KB (gzip ~20 KB), capable of running smoothly on GitHub Pages.

---

## 5. Conclusion and Disclaimer

“All the appetite, none of the delivery” sums up the joke. Making an imaginary delivery feel real took a menu data pipeline, image compression, and animated routes on a map.

- This project has no affiliation with Uber Eats or Uber; it is purely for parody / educational and entertainment purposes.
- Restaurant names, menus, and images may come from scraped exports of public listings; please do not use them for commercial ordering, impersonating official entities, or any actions that violate terms of service.
- Does not involve real payments, real delivery, or user account systems.

## Related reading

- [Clubhouse Games](/en/projects/clubhouse-games/): See how a static entry point brings together multiple independently playable experiences.
- [Comprehensive Property Management System](/en/projects/property-management-system/): Contrast a frontend experience demo with a management interface that persists business records.

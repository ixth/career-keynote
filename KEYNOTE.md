# Keynote: Recent Experience

Mikhail Menshikov, Senior Frontend Developer · 15 years

I build frontends from scratch, take them to production and keep them running: architecture, delivery, monitoring.

## Career at a glance

- 2025–2026 **Digital Biz Factory:** migrant services and identity verification
- 2023–2025 **inDrive.Services:** marketplace for local tradespeople
- 2021–2022 **Yandex.Business:** advertising and landing pages for businesses
- 2020–2021 **UNIWEB:** Frontend Team Lead; employee training platform, from idea to MVP
- 2016–2020 **HeadHunter:** mobile site for job seekers, accounts for large employers
- 2015–2016 **Lazada:** multi-regional e-commerce, cart, checkout, order tracking
- 2012–2015 **Yandex.Passport:** login, account management, OAuth tokens
- 2011–2012 **TradingView:** charting and technical analysis tools

## Digital Biz Factory

Feb 2025 – Sep 2026

**Context:** a government-scale digital migration and identity platform for foreign citizens in Kazakhstan.

**Scope:** authentication, identity verification, individual identification number application, personal cabinet.

**My part:** set the frontend architecture for two products and owned their frontend delivery. About 1,750 commits and 166 tickets over 19 months.

### Two products

- Migrant-services app: main frontend author (78% of commits), live on the web in 5 languages; the same TypeScript/React codebase also builds Android and iOS apps (Capacitor)
- Identity-verification widget: built from scratch and embedded by partner apps

### Identity verification

- Biometric liveness with VisionLabs LUNA and OCR document recognition with Regula
- Designed the flow around them: document, liveness, face search, geolocation, review, return to the partner
- Failure handling: retries, fallbacks for backend errors, session expiry, request tracing

### API contracts

- Designed TypeSpec specifications as the contract between frontend and backend teams
- Generated typed API clients from OpenAPI (Orval)
- Added MSW mocks for every endpoint, so both sides could develop in parallel and demo ahead of the backend

### Frontend platform

- pnpm and Turborepo monorepo with shared packages
- Feature-Sliced Design with Effector models
- Feature flags, localization, runtime configuration
- Embeddable widgets, plus a sandbox for partner integrators

### Delivery and team

- Adopted the company's existing GitLab CI templates and configured them for our projects: caching, quality gates, automatic stage deploys
- Docker, Android and iOS builds, with release flavours chosen by branch
- Code review, mentoring, onboarding frontend engineers

## inDrive.Services

Apr 2023 – Feb 2025

**Context:** a marketplace where customers post a job and find local tradespeople, on a global site and 7 country domains, in 5 languages.

**Scope:** service catalogue, order creation, user accounts, provider onboarding.

**My part:** joined a three-person frontend effort and within a year became its main owner, with about 83% of 2024 commits.

### SEO

- SSR, metadata, structured data, SEO-optimized content
- Multi-domain SEO: canonicals, hreflang, per-domain sitemaps and robots.txt
- Server-side redirects; migrated the live site to a new URL scheme without breaking old links
- Result: steady organic traffic growth

### Product

- Order form redesign and A/B experiments, including splits by device
- Phone login reworked to call the auth service directly, with timeouts and error handling
- Right-to-left support prepared for Arabic

### Delivery

- Introduced GitHub Actions CI/CD and a multi-stage Docker build
- Automated translations: a change to English copy opens translation pull requests
- Result: release cycle went from bi-weekly to daily

### Observability

- Integrated Sentry, Grafana, and Kibana
- Integrated the Golden Signals dashboard template: Prometheus metrics and alerts on latency, traffic, errors and saturation

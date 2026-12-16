# HomeBuild Auctions

Build the core foundation and authentication system for a 2-role **House Construction & Real Estate Auction Platform** with two strict roles: **Builder** and **Client**.

### Design System & Layout

- Clean, high-trust prop-tech SaaS aesthetic: crisp white surfaces, slate neutral text, deep navy (`#0F172A`) primary buttons/sidebar, emerald green for verified/winning states, and amber for live countdowns/pending actions.

- Include a persistent top-bar **"Quick Demo Switcher (Builder View / Client View)"** so I can test both portals immediately, alongside a full Authentication screen.

### Authentication & Client ID Onboarding Flow

Build a sleek 3-tab Auth screen:

1. **Builder Login:** Email + Password login.

2. **Client Login:** Login using **Client ID** (e.g., `CLT-2026-8492`) + **Password**.

3. **Activate Client ID (First-Time Setup):** A client enters their Builder-issued `Client ID` + 6-digit `Activation Code`, then sets their own custom password to activate their account.

### Builder Client Registry (Initial Module)

- Inside the Builder sidebar, build the **"Clients & Access"** page where the Builder can click **"+ Register New Client"** (Name, Phone, Email, Client Type: _Custom Build Client_ or _Auction Bidder_).

- Submitting auto-generates a unique `Client ID`, a 6-digit `Activation Code` with a 1-click Copy button, and toggles for **EMD Bid Verification** (`Verified` / `Unverified`).

- Seed 2 sample clients: one `Pending Activation` and one `Active & EMD Verified`.

Constraint: Keep all data in clean React state/context for now (do not connect Supabase yet). Focus on responsive layout, clean navigation shells for both roles, and crisp UI polish. Ask me any clarifying questions before building.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3ecc9ec1-2753-43f4-aa99-83c88b239991).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

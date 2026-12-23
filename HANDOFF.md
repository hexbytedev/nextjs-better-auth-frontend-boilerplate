# Handoff: salon frontend

Updated 2026-12-23. Nothing is committed; everything is in the working tree.

## Context

- Frontend: this repo (Next.js 16, Better Auth client, TanStack Query, axios, shadcn base-rhea, bun).
- Backend: `../salon-backend` (Go/Gin) on `http://localhost:8999`; auth server on `http://localhost:8558`.
- API reference: `docs/salon-api.yaml`, and `http://localhost:8999/docs` for the current one.
- UI reference: the prototype in `~/Code/personal/saloooon`.

## How the API layer works

- `lib/api/client.ts`: one axios instance. Signed-in requests get the access token; a 401 gets a new token
  and repeats the request once. When the auth server says the session is over, `components/providers.tsx`
  signs out.
- `lib/api/token.ts`: the token lives in the `morrow_access_token` cookie until it expires.
- `lib/api/hooks.ts` and `keys.ts`: `useApi(qk.x(), fn)` on TanStack Query. Every change on the server
  invalidates all queries.
- Roles come from `GET /me`; `/dashboard` sends each role to its home. There is no role selection.

## Checked in a browser against the local backend

Sign-up, sign-in with `callbackURL`, shop application with documents, platform checks, approval and go-live,
services, team, invitation and acceptance, hours, blocked day, rules, online booking, shop-side booking,
clients, staff check-in, customer cancellation, settings, token refresh after a 401, sign-out.

## Not exercised

- Entering the emailed 6-digit code: the local auth server has codes switched off.
- Platform reject, request documents, suspend and reactivate; offer editing; revoking an invitation;
  walk-in "right now" bookings.
- Passkey, two-factor and social sign-in (only their redirect target changed).

## Look and feel

- The source is the prototype (`~/Code/personal/saloooon/styles/tokens.css`). Tokens are in `app/globals.css`; light theme only.
- Manrope is the body face; the `editorial` utility (Fraunces) is for customer and sign-in headings. Studio and platform headings stay Manrope.
- Sign-in, sign-up and code screens use `components/auth/auth-shell.tsx`; the navbar is hidden on them.
- Not carried over from the prototype: legal links, the sign-up city, terms and marketing fields, and the error status screens.
- Before launch, check the brand panel copy: the quote is a demo persona, and the payment and EU-data claims are the prototype's.

## Password reset and backup codes

- `/forgot-password` and `/reset-password` use Better Auth's link flow; the backup code step is inside sign-in.
- Checked against the local auth server: reset through to the new password, the used-link screen, and sign-in with a backup code. Delivery to a real inbox was not checked.
- The auth server keeps existing sessions after a reset. Turn on `revokeSessionsOnPasswordReset` there.

## Email codes

- `EMAIL_OTP_ENABLED` is on in the backend's compose file. Verify-after-sign-up and emailed-code sign-in were both checked in a browser.
- **Fix before launch:** an account with two-step verification signs in with just the emailed code, no second step. Fix it on the auth server, or turn emailed-code sign-in off.

## Open points

- Not in the API, so not built: payments, payouts, receipts, commission.
- The backend's demo staff have no Zyntime calendar (and the local auth database was emptied), so demo shops
  cannot be booked. Reset the backend's databases and run `make demo`, as its `docs/frontend.md` says.
- The invitation e-mail links to `/invite.html` by default; `next.config.ts` redirects it to `/invite`.
- The token cookie is readable by JavaScript (it has to be, to be sent as a header).

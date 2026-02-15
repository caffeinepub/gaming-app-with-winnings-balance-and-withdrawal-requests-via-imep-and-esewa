# Specification

## Summary
**Goal:** Make withdrawals eSewa-only and add an admin-triggered eSewa payout workflow that aims to complete approved withdrawals within 5 minutes, with clear status visibility and admin-managed configuration.

**Planned changes:**
- Remove/disable IMEP across the withdrawal UI and enforce eSewa-only withdrawals in the backend (reject any non-eSewa withdrawal method with a clear English error).
- Add an eSewa disbursement/payout initiation step when an admin approves a withdrawal, storing payout attempt metadata and updating the withdrawal to paid or failed based on the API result.
- Add admin-only backend methods and a minimal admin UI area to view/update eSewa payout configuration (credentials + endpoints) and optionally run a connectivity/test call if supported.
- Update withdrawal-related user-facing copy to state eSewa-only withdrawals and a 5-minute payout target after approval (without guaranteeing timing), and remove any mention of IMEP.

**User-visible outcome:** Users can request withdrawals via eSewa only and see accurate payout outcomes; admins can configure eSewa integration and, upon approving withdrawals, trigger tracked eSewa payouts that typically complete within ~5 minutes when the eSewa API is available.

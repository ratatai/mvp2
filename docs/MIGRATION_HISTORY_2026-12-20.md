# Marketplace database history, 20 December 2026

This snapshot covers the existing marketplace deployment. It does not change the migration ledger. The two early August migrations differ from the clean-install baseline. Never replay the clean-install sequence on this database.

| Hosted version | Hosted name | Repository source |
| --- | --- | --- |
| 20260822044932 | ratatai_initial_schema_v2 | Legacy schema, distinct from 001_initial_schema.sql |
| 20260822053348 | ratatai_security_hardening_v1 | Legacy policies, distinct from 002_security_hardening.sql |
| 20261006065826 | reconcile_august_schema_to_canonical | 20260929144644_reconcile_august_schema_to_canonical.sql (#37) |
| 20261219180035 | seller_phone_private_by_default | 20261115091209_seller_phone_private_by_default.sql (#39) |
| 20261220120002 | seller_contact_access | 20261220093000_seller_contact_access.sql (#47) |

000_legacy_compatibility.sql has no separate hosted entry. The final three mappings were checked against stored statements by comparing digests after stripping whitespace. The phone default is on a sibling branch. Include both #39 and #47 in release review.

The owner-approved deployment of seller_contact_access succeeded. The public view uses security_invoker and security_barrier. The anon and authenticated roles have SELECT only on this view and lack USAGE on ratatai_contacts. Keep that schema outside the exposed API schemas. The service role can query the view. The archive returned no seller rows through the anonymous API. Supabase security advisor returned zero lints. Positive phone consent cases were tested locally with synthetic records only.

Before a future linked CLI push, compare the ledger again, validate both clean installation and upgrade on isolated instances, and reconcile version identifiers in a reviewed deployment plan. Do not mark the legacy pair as equivalent to the clean baseline or force a push. A new deployment must not run seed data against the existing project.

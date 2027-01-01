# 0006. Keep prayer and adhkar reminders on Android only

**Accepted and locked by the owner, 1 January 2027.**

A browser can suspend or close the PWA before a scheduled reminder fires. The native Android app owns reminder scheduling, permission requests and controls. Keep them out of the PWA, including its settings, walkthrough, service worker and backups. Ignore obsolete reminder fields when importing an older backup.

Prayer times, location choices and reading morning and evening adhkar remain available on the web. This decision applies to future release plans and handoffs. Reopening it requires an explicit owner decision.

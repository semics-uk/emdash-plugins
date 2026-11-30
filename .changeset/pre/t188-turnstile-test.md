---
"@semics-tech/emdash-events": patch
"@semics-tech/emdash-events-suite": patch
---

Test Turnstile on the setup pages (`/_events/setup`, `/_vouchers/setup`): renders the widget with the saved site key and verifies its token with the saved secret, so a site key and secret from different widgets are caught. It runs when the page opens and says in plain words what is wrong, including an admin hostname missing from the widget's allowed hostnames (T188, from lmsc-site).

# LifeLog clinical and security review

The preview stays local and uses fictional records. Independent clinicians and security reviewers must sign off before public release. No commission, external engagement or publication has been made.

## Commission brief for the fetal models

Commission original, licensed educational models at weeks 6, 8, 12, 16, 20, 24, 28, 32, 36 and 40, with agreed intermediate-week transitions and distinct early-stage illustrations. The artist should deliver browser-ready glTF assets and editable source files, with rights for distribution and promotion. Require a provenance record and written permission for any third-party input. Family images and scans are outside scope.

An independent maternity clinician should review the gestational dating, pose, proportions and visible developmental features at each reference week. The clinician should review intermediate frames and the education copy. Show the models at a comfortable viewing size and communicate that the figures link to population references. For length comparisons, disclose the head-to-bottom to head-to-heel change. Use the existing stylised models in the private demo pending approval.

## Independent clinical review

- Verify the transcription and units in the WHO and NHS references and check the presentation on small screens.
- Check the assistant’s Australian sources, escalation wording and behavior with ambiguous questions, medication and personalised advice. Verify that quoted records remain correctly attributed to the selected profile.
- Review feeding scan reliability with calibrated bottles and exact product variants before public use. Measure false acceptance under glare, partial labels, invalid barcodes and unreadable bottle markings.
- Review sleep timer and reminder language, including late delivery and quiet hours. Foreground chimes require an open tab. Configured background push needs independent device testing with the app closed, including iPhone Home Screen installation, Android and desktop, quiet hours, device lock and workspace expiry. A successful development receipt is not a production delivery guarantee.

Relevant references are the [WHO fetal growth study](https://doi.org/10.1371/journal.pmed.1002220), [NHS weekly guides](https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/), [healthdirect emergency guidance](https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero), and [Pregnancy, Birth and Baby formula guidance](https://www.pregnancybirthbaby.org.au/babies/feeding-and-nutrition/feeding-your-baby-with-formula).

## Independent security review

- Verify family isolation and owner, editor and viewer access, including revocation and expired sessions. Verify that handoff checkpoints are visible only to their owner and task claims stay within the family and profile.
- Review authenticated encryption, key separation and file permissions, backups, restore and incident response.
- Confirm camera frames remain on-device and are absent from persistent storage, telemetry and logs. Review the network boundary around curated retailer requests.
- Review record accuracy, safe retries, session and browser behavior across supported devices, and data exposure in exports and generic notifications.
- Replace local preview account linking (Apple, Google, email) and local subscription/Pregnancy+ preview toggles with verified production OAuth 2.0 / Sign in with Apple credentials and server-verified App Store, Google Play, or Stripe billing before public launch.

Keep the preview local until findings are resolved and release approval is explicit.

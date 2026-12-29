# Optional GA4 measurement

The only configuration is the id constant in public/ck-stats.js. An empty value disables the panel and Google requests. Use the web stream ID for christoskataxenos.com. Keep Enhanced Measurement, Google Signals and advertising integrations off. Check the privacy notice and data retention settings before enabling. The script runs only on the canonical HTTPS origin. The separate Vercel hostname is excluded.

Deploy the site first. Check that /ck-stats.js and /ck-measure.html return the actual static files. The compiler branch references the same script from the domain root. No compiler content, URL parameters or prompt fields belong in any event. All blog article paths are grouped into /blog/article. Only the listed routes participate. Changing the ID resets the stored choice.

Run `node --test tests-site/analytics.test.cjs` for the simulated tag queue. In a separate browser profile check the following before publishing widely.

1. With no choice and after rejection, filter Network for gtag/js and g/collect. Neither should load. Confirm the editor still works.
2. Open Cookies and accept. Confirm one page_view per supported route and check the dl, dt and dr fields in collection requests using a harmless dummy query and hash. Stop if unexpected data appears.
3. Run a synthetic program successfully (eap_run), start debugging (eap_debug), import a valid sample (eap_import). Debug completion can also count as a run. Check manual successful diagram compilation (eap_diagrams_compiled or eap_classes_compiled) and explicit tab clicks (eap_ddp_view, eap_dfd_view).
4. Open the prompt result step (prompt_generated) and copy successfully (prompt_copied). Check github_click on home or projects. Compare with GA4 Realtime. Counts represent consenting activity, not enrolled students.
5. Reject again via Cookies. Check that the frame and host GA cookies disappear and subsequent actions send nothing. Repeat with two tabs and a phone. To disable new loads, restore the empty ID and redeploy.

## Ελληνικά

Το κενό ID απενεργοποιεί τη μέτρηση. Η ρύθμιση γίνεται μόνο στο public/ck-stats.js του κεντρικού site. Δημοσίευσε πρώτα το site και μετά τον Compiler. Κράτησε απενεργοποιημένες τις αυτόματες μετρήσεις και τις διαφημιστικές λειτουργίες. Έλεγξε την ενημέρωση απορρήτου πριν από την ενεργοποίηση.

Σε καθαρό προφίλ, έλεγξε ότι πριν από την αποδοχή και μετά την απόρριψη δεν υπάρχουν αιτήματα Analytics. Χρησιμοποίησε δοκιμαστικά δεδομένα και σύγκρινε τα συμβάντα με την αναφορά πραγματικού χρόνου. Έλεγξε ανάκληση από το Cookies σε δύο καρτέλες και σε κινητό. Οι μετρήσεις αφορούν μόνο επισκέπτες που συναίνεσαν.

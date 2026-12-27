# MARSA SELECT offer alerts

The local demo at /alerts/index.html uses browser storage only. No notification is delivered. A blank configuration or mismatched HTTPS origin disables live sign-up. Do not publish the invitations until the service is configured and tested.

## Before activating

1. Choose the permanent HTTPS storefront origin. Browser subscriptions are specific to an origin. Use a separate OneSignal app for a staging origin. Review the provider's data practices and update your privacy notice, retention policy and contact details before inviting real subscribers.
2. In OneSignal, configure Web Push with Custom Code, for promotional subscriptions only. Disable automatic prompts, welcome notifications and other automatic campaigns. Configure the store icon. Use the opt-in buttons supplied here.
3. Set the public App ID and the exact HTTPS origin without a trailing slash in client/public/alerts/config.js. Never put a REST API key, admin token or other secret there. Do not use order contacts as a subscriber list.
4. Check the hosted manifest, icon URLs and /push/onesignal/OneSignalSDKWorker.js. The worker must be served as JavaScript, not the storefront HTML. Confirm any site security policy permits the OneSignal SDK and worker. Test in a supported browser on staging with your own device. On iPhone or iPad, add the store to the Home Screen and open it from there before subscribing.
5. Check the subscribed state and language in OneSignal. Test a device-only notification, opt out via the footer and verify the device is unsubscribed in OneSignal. If a subscriber asks to stop, suppress the subscription immediately. Keep a record of consent, including its wording, scope and date. Review the Qatar NCSA direct marketing guidance before launch.

## Sending a promotion

Use OneSignal's dashboard. Choose only opted-in promotional subscriptions. Include MARSA SELECT and clearly identify the offer. Provide an easy way to stop and a working contact address. Use the store's /alerts/index.html page for preferences. Never include private tracking codes or order information. Preview in both languages, confirm the audience and expiry date, then schedule with the correct Qatar time. Do not send to all subscribers during testing.

Example copy for an actual Eid collection

- MARSA SELECT · Eid offer — Explore our Eid gift collection. Manage alerts in the store footer.
- مرسى سيليكت · عرض العيد — اكتشف هدايا العيد. يمكنك إدارة التنبيهات أسفل صفحة المتجر.

## References

- https://documentation.onesignal.com/docs/en/web-sdk-setup
- https://documentation.onesignal.com/docs/en/onesignal-service-worker
- https://documentation.onesignal.com/docs/en/web-push-for-ios
- https://www.almeezan.qa/EnglishLaws/132016.pdf

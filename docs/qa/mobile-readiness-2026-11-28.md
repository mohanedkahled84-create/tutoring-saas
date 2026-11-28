# Mobile readiness — 28 November 2026

Release: 9.99.15. Tests use local source and isolated API fixtures. No production messages, accounts, attendance, payments, or balances were changed by these browser tests.

## Verified coverage

- `check-mobile-product.cjs`: 789 checks per browser, Chrome and WebKit, with zero failures. Covers 35 teacher, center, and administrator routes at 320×740, 390×844, 430×932, 768×1024, and 812×375. Arabic and English, empty views and populated fixtures with long names. Checks horizontal overflow and content clipped outside the viewport, rather than relying on page scroll width alone.
- Nine real dialogs: student, group, assistant, material/PDF, video, support, message-type request, center session, and room. Checks dialog bounds and horizontal clipping of controls. Opens and closes the actual mobile sidebar.
- Online exam creation steps, paper exam creation steps, OMR scanner view, and paper results view are rendered and checked. This does **not** verify optical recognition accuracy or actual printing.
- Camera lifecycle fixtures verify closing before delayed startup, releasing a stream that resolves after closure, and an understandable permission-denied state. The scanner itself is mocked for these lifecycle checks.
- `check-pro-mobile.cjs`: real branded Pro login and five student panels in both browser engines at 320, 390, and 812 pixels; no overflow or script errors, with fixture student data and empty learning lists.
- Parent browser entry: authentication, siblings, switching, cached state, failures, logout, and teacher-domain handoff at 320/390/768 in both engines.
- Basic student browser entry: authentication, reload, five sections, keyboard navigation, empty/zero states, and logout at 320/390/768/1440 in both engines. Pro upgrade checks confirm cached Basic data cannot override a verified Pro destination.
- Simulated commercial API: plan selection, receipt image upload, transfer submission for review, wallet quote, receipt reset, and account-switch protection at 320/390/768/1440. No live financial transaction was made.
- Existing local regression suite: 696 passed, zero failures. Backend TypeScript build and generated parent/student/phone entry consistency checks passed.

## Changes

Fixed clipped calendar and video filters, narrow platform-address fields and editor grids, center reception buttons, and administrator headings/cards. Long button and badge labels wrap; workspace buttons have at least a 44px height on narrow layouts. Modal and mobile-menu close controls have accessible names and larger touch targets. Dialogs expose their title and modal semantics.

Camera startup is cancelled when the dialog closes. A camera stream resolving after closure is stopped before scan callbacks or polling are enabled.

The commercial and registration browser fixtures were updated to match the current product forms; these are test-harness changes, not changes to payment or registration rules.

## Physical-device pilot still required

WebKit on Windows is an engine check, not an iPhone test. Browser emulation is not an Android hardware test. On one real Android phone and one real iPhone:

1. Open the live teacher domain and the common parent link from WhatsApp. Sign in, switch children where available, refresh, and log out. Check keyboard appearance, portrait/landscape, and safe areas.
2. Allow and deny camera access; close while permission is pending; reopen. Scan a printed QR and Code 128 student card, then repeat the same card to check duplicate handling and verify the recorded attendance in the actual session.
3. Pick a PDF, homework photo, and transfer-receipt photo using Files/Photos and the camera. Confirm progress, validation, completion, and recovery after losing connectivity.
4. Scan actual OMR sheets under representative lighting and confirm identities, marks, and corrections before relying on bulk results.
5. Make any live payment separately with the teacher's knowledge, then verify review/approval and the resulting balance. Browser fixtures only prove the tested interface and request flow.

These checks support a controlled pilot; they are not a claim that every feature or third-party integration has been proven on physical devices.

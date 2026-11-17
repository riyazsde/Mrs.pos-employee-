# Mr Clement Employee Website Frontend

This project is a Vite + React + TypeScript frontend for the employee POS workflow. It includes a payment screen wired to a device bridge for the Z500C hardware SDK.

## Z500C SDK integration

The SDK bundle supplied in the ZIP package is an Android native POS SDK. Since this frontend runs in a browser, the integration is exposed through a bridge layer instead of importing the SDK directly into the React app.

The project exposes the bridge wrapper in `src/services/z500cSdk.ts` and uses it from `src/pages/Payments/Payments.tsx`.

Expected runtime contract:

- `window.Z500C` is preferred.
- `window.Android` / `window.android` are supported as fallbacks.
- `window.webkit.messageHandlers.<bridgeName>.postMessage(...)` is also supported for Android WebView usage.

The adapter supports these operations:

- connect the terminal
- read device status
- open the scanner
- print a receipt
- process a payment
- disconnect the terminal

## Android host bridge template

A native host app skeleton is included under `android/` for embedding the frontend in an Android WebView and exposing the Z500C methods to JavaScript.

This host app must be completed with the actual Z500C SDK library from the downloaded Android SDK package and the exact printer/scanner/payment calls from the device sample app.

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```


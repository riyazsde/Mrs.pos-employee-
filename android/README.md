# Android host bridge for Z500C SDK

This sample is the native side required to connect the Z500C Android SDK to the React frontend.

## How to use

Add the bridge to your Android WebView host:

```java
WebView webView = findViewById(R.id.webView);
webView.getSettings().setJavaScriptEnabled(true);
webView.addJavascriptInterface(new Z500CHostBridge(this, webView), "Z500C");
```

Then load the frontend app. The frontend adapter already expects methods such as:

- `connect()`
- `disconnect()`
- `getStatus()`
- `printReceipt(payload)`
- `openScanner(payload)`
- `processPayment(payload)`

These methods are surfaced as `window.Z500C.*` from JavaScript.

## Native SDK integration notes

The actual Z500C SDK sample in the downloaded bundle binds a payment service via the Android SDK:

```java
mPosPayKernel = posPayKernel.getInstance();
mPosPayKernel.initPaySDK(this, mConnectCallback);
```

This bridge is intentionally thin and should be completed by wiring the real scanner, printer, and EMV calls from the Z500C reference app into the methods above.

## Important

This project does not contain the full Android app or compiled Z500C SDK module, so this file is a host-side integration template rather than a completed native build.

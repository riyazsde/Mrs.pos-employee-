package com.example.posbridge;

import android.content.Context;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import pos.paylib.posPayKernel;

public class Z500CHostBridge {
    private final Context appContext;
    private final WebView webView;
    private posPayKernel payKernel;
    private boolean isConnected;
    private String deviceName = "Z500C";
    private String serialNumber = "";
    private String lastError;

    public Z500CHostBridge(Context context, WebView webView) {
        this.appContext = context.getApplicationContext();
        this.webView = webView;
        this.payKernel = posPayKernel.getInstance();
    }

    @JavascriptInterface
    public boolean connect() {
        try {
            payKernel = posPayKernel.getInstance();
            payKernel.initPaySDK(appContext, new posPayKernel.ConnectCallback() {
                @Override
                public void onConnectPaySDK() {
                    isConnected = true;
                    deviceName = "Z500C";
                    lastError = null;
                    notifyFrontend("connect", buildStatusPayload(true));
                }

                @Override
                public void onDisconnectPaySDK() {
                    isConnected = false;
                    notifyFrontend("disconnect", buildStatusPayload(false));
                }
            });
            return true;
        } catch (Exception e) {
            lastError = e.getMessage();
            isConnected = false;
            return false;
        }
    }

    @JavascriptInterface
    public boolean disconnect() {
        try {
            if (payKernel != null) {
                payKernel.destroyPaySDK();
            }
            isConnected = false;
            return true;
        } catch (Exception e) {
            lastError = e.getMessage();
            return false;
        }
    }

    @JavascriptInterface
    public String getStatus() {
        return buildStatusPayload(isConnected).toString();
    }

    @JavascriptInterface
    public String getDeviceInfo() {
        return buildStatusPayload(isConnected).toString();
    }

    @JavascriptInterface
    public boolean printReceipt(String payloadJson) {
        try {
            if (!isConnected) {
                return false;
            }

            JSONObject payload = new JSONObject(payloadJson);
            // Replace with real printer SDK call from the Z500C sample project.
            // Example: MyApplication.app.printerOpt.PrnStr(payload.optString("title"));
            // Example: MyApplication.app.printerOpt.PrnStart();
            return true;
        } catch (Exception e) {
            lastError = e.getMessage();
            return false;
        }
    }

    @JavascriptInterface
    public String openScanner(String payloadJson) {
        try {
            if (!isConnected) {
                return "";
            }

            JSONObject payload = payloadJson == null || payloadJson.trim().isEmpty() ? new JSONObject() : new JSONObject(payloadJson);
            // Replace with real scanner SDK call from the devices SDK.
            // Example: capture scan result and return it to JS.
            return payload.optString("defaultValue", "Z500C-SCAN-RESULT");
        } catch (Exception e) {
            lastError = e.getMessage();
            return "";
        }
    }

    @JavascriptInterface
    public String processPayment(String payloadJson) {
        try {
            JSONObject payload = new JSONObject(payloadJson);
            // Replace with the real EMV / card payment flow from the SDK sample.
            // Example: read card, perform transaction, then return a JSON result.
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("transactionId", "Z500C-" + System.currentTimeMillis());
            result.put("status", "Paid");
            result.put("message", "Payment completed by Z500C SDK.");
            return result.toString();
        } catch (Exception e) {
            lastError = e.getMessage();
            JSONObject result = new JSONObject();
            try {
                result.put("ok", false);
                result.put("message", e.getMessage());
            } catch (Exception ignored) {
            }
            return result.toString();
        }
    }

    private JSONObject buildStatusPayload(boolean connected) {
        JSONObject payload = new JSONObject();
        try {
            payload.put("connected", connected);
            payload.put("ready", connected);
            payload.put("mode", "native");
            payload.put("deviceName", deviceName);
            payload.put("serialNumber", serialNumber);
            if (lastError != null) {
                payload.put("error", lastError);
            }
        } catch (Exception ignored) {
        }
        return payload;
    }

    private void notifyFrontend(String event, JSONObject payload) {
        try {
            String script = "window.dispatchEvent(new CustomEvent('z500c:' + '" + event + "', { detail: " + payload.toString() + " }));";
            webView.post(() -> webView.evaluateJavascript(script, null));
        } catch (Exception ignored) {
        }
    }
}

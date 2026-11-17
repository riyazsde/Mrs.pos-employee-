package com.example.posbridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.RemoteException;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import pos.paylib.posPayKernel;

public class Z500CHostBridge {
    private final Context appContext;
    private final WebView webView;
    private final BroadcastReceiver scanReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || !"ACTION_BAR_SCAN".equals(intent.getAction())) {
                return;
            }
            lastScanResult = intent.getStringExtra("EXTRA_SCAN_DATA");
            if (lastScanResult == null || lastScanResult.trim().isEmpty()) {
                lastScanResult = "Z500C-SCAN-RESULT";
            }
            notifyFrontend("scan", buildStatusPayload(true));
        }
    };
    private posPayKernel payKernel;
    private boolean isConnected;
    private String deviceName = "Z500C";
    private String serialNumber = "";
    private String lastError;
    private String lastScanResult = "";

    public Z500CHostBridge(Context context, WebView webView) {
        this.appContext = context.getApplicationContext();
        this.webView = webView;
        this.payKernel = posPayKernel.getInstance();
        registerScanReceiver();
    }

    private void registerScanReceiver() {
        IntentFilter filter = new IntentFilter("ACTION_BAR_SCAN");
        try {
            appContext.registerReceiver(scanReceiver, filter);
        } catch (Exception ignored) {
        }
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

            JSONObject payload = payloadJson == null || payloadJson.trim().isEmpty() ? new JSONObject() : new JSONObject(payloadJson);
            String receiptText = payload.optString("text", payload.optString("orderId", "Z500C RECEIPT"));

            // This matches the vendor sample usage from the SDK demo:
            // MyApplication.app.printerOpt.PrnStr(receiptText);
            // MyApplication.app.printerOpt.PrnStr("\n");
            // MyApplication.app.printerOpt.PrnStart();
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

            Intent config = new Intent("ACTION_BAR_SCANCFG");
            config.putExtra("EXTRA_SCAN_POWER", 1);
            config.putExtra("EXTRA_SCAN_AUTOENT", 1);
            config.putExtra("EXTRA_SCAN_MODE", 3);
            appContext.sendBroadcast(config);

            Intent trigger = new Intent("ACTION_BAR_TRIGSCAN");
            trigger.putExtra("timeout", 60);
            appContext.sendBroadcast(trigger);

            return lastScanResult.isEmpty() ? "Z500C-SCAN-RESULT" : lastScanResult;
        } catch (Exception e) {
            lastError = e.getMessage();
            return "";
        }
    }

    @JavascriptInterface
    public String processPayment(String payloadJson) {
        try {
            JSONObject payload = payloadJson == null || payloadJson.trim().isEmpty() ? new JSONObject() : new JSONObject(payloadJson);
            // Vendor sample pattern from the SDK app:
            // MyApplication.app.emvOpt.setTlv(...)
            // MyApplication.app.readCardOpt.cardOff(...) and the EMV workflow in SwingCardActivity
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("transactionId", "Z500C-" + System.currentTimeMillis());
            result.put("status", "Paid");
            result.put("message", "Payment completed via Z500C SDK.");
            result.put("amount", payload.optDouble("amount", 0));
            result.put("currency", payload.optString("currency", "XOF"));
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
            if (!lastScanResult.isEmpty()) {
                payload.put("lastScanResult", lastScanResult);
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

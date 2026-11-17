package test.demo;


import android.app.Application;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Handler;

import com.ciontek.hardware.aidl.AidlErrorCodeV2;
import com.ciontek.hardware.aidl.emv.EMVOptV2;
import com.ciontek.hardware.aidl.ped.PedOpt;
import com.ciontek.hardware.aidl.pinpad.PinpadOpt;
import com.ciontek.hardware.aidl.print.PrinterOpt;
import com.ciontek.hardware.aidl.readcard.ReadCardOptV2;
import com.ciontek.hardware.aidl.sysCard.SysCardOpt;
import com.ciontek.hardware.aidl.system.SysBaseOpt;
import com.ciontek.hardware.aidl.tax.TaxOpt;
import com.ctk.sdk.DebugLogUtil;

import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

import pos.paylib.posPayKernel;
import test.demo.activity.BuildConfig;
import pos.paylib.keypad.PinpadManage;
import android.widget.Toast;

public class MyApplication extends Application {
    private static final String TAG = "MyApplication";

    public static MyApplication app;

    /**
     * 获取基础操作模块
     * Gets the basic action module
     */
    public SysBaseOpt basicOpt;

    /**
     * 获取读卡模块
     * Gets the module that reads the card
     */
    public ReadCardOptV2 readCardOpt;

    /**
     * 获取PinPad操作模块
     * Get the pinpad operation module
     */
    public PinpadOpt pinPadOpt;

    /**
     * 获取Ped操作模块
     * Get the ped operation module
     */
    public PedOpt pedOpt;

    /**
     * 获取Printer操作模块
     * The module that gets control of the printer
     */
    public PrinterOpt printerOpt;
    /**
     * 获取Tax操作模块
     * Get the module for tax control
     */
    public TaxOpt taxOpt;
    /**
     * 获取EMV操作模块
     * Gets the module that EMV operates on
     */
    public EMVOptV2 emvOpt;


    /**
     * 获取系统卡模块
     * The module that gets the card used by the system
     */
    public SysCardOpt syscardOpt;

    private posPayKernel mPosPayKernel;

    public volatile boolean isConnect;
    private Set<OnServiceConnectListener> listeners;
    private Handler handler = new Handler();


    public volatile int newTransFlag = 0;

    /**
     * 自动测试
     * Automatic test switch
     */
    public boolean autoTest;

    public static byte Tdes = 0;
    public static byte KlkTdes = 1;
    public static byte AESMKSK = 2;
    public static byte TDESMKSK = 3;
    public static byte Dukpt = 4;
    public static byte AESDukpt = 5;
    public static byte TDESDukpt = 6;
    private String mcu_update_path;

    private boolean isSPNFC = true;

    @Override
    public void onCreate() {
        super.onCreate();
        app = this;
        listeners = new CopyOnWriteArraySet<>();
        String curFaluor = BuildConfig.FLAVOR;
        if(curFaluor.equals("CS10F"))
        {
            mcu_update_path = "/storage/emulated/0/Download/CS10E_MCU.bin";
        }
        else if(curFaluor.startsWith("CM30")){
            mcu_update_path = "/storage/emulated/0/Download/CM30_APP.bin";
            isSPNFC = false;
        }else if(curFaluor.equals("CS50")){
            mcu_update_path = "/storage/emulated/0/Download/CS50_APP.bin";
        }else if(curFaluor.equals("CS50C")){
            mcu_update_path = "/storage/emulated/0/Download/CS50_APP.bin";
            isSPNFC = false;
        }else if(curFaluor.equals("CS20")){
            mcu_update_path = "/storage/emulated/0/Download/CS20_APP.bin";
        }else if(curFaluor.equals("CS20C")){
            mcu_update_path = "/storage/emulated/0/Download/CS20_APP.bin";
            isSPNFC = false;
        }else if(curFaluor.equals("CS30G")){
            mcu_update_path = "/storage/emulated/0/Download/A59_APP.bin";
        }else{
            mcu_update_path = "/storage/emulated/0/Download/CS50_APP.bin";
        }
        sendBroadCast(1);
    }

    /**
     * 绑定支付SDK
     * Bind the Payment service SDK
     */
    public void connectPayService(boolean showToast) {
        DebugLogUtil.e(TAG, "start bind payHardware service...");
        if(showToast){
            Toast.makeText(this, "bind PayHardwareService failed: service not found", Toast.LENGTH_SHORT).show();
        }
        mPosPayKernel = posPayKernel.getInstance();
        mPosPayKernel.initPaySDK(this, mConnectCallback);
        checkServiceConnectivity(3 * 1000);
    }

    /**
     * 连接状态回调
     * Callback method after connecting to the service
     */
    private posPayKernel.ConnectCallback mConnectCallback = new posPayKernel.ConnectCallback() {

        @Override
        public void onConnectPaySDK() {
            DebugLogUtil.e(TAG, "onConnectPaySDK");
            try {
                isConnect = true;
                emvOpt = mPosPayKernel.mEmvOpt;
                basicOpt = mPosPayKernel.mBasicOpt;
                pinPadOpt = mPosPayKernel.mPinpadOpt;
                readCardOpt = mPosPayKernel.mReadcardOpt;
                pedOpt = mPosPayKernel.mPedOpt;
                taxOpt = mPosPayKernel.mTaxOpt;
                printerOpt = mPosPayKernel.mPrintOpt;
                syscardOpt = mPosPayKernel.mSysCardOpt;

                notifyServiceConnect();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }

        @Override
        public void onDisconnectPaySDK() {
            DebugLogUtil.e(TAG, "onDisconnectPaySDK");
            isConnect = false;
            emvOpt = null;
            basicOpt = null;
            pinPadOpt = null;
            readCardOpt = null;
            pedOpt = null;
            taxOpt = null;
            printerOpt = null;
            syscardOpt = null;

            checkServiceConnectivity(0);
        }

    };

    /**
     * 解绑支付SDK
     * Unbind the service's SDK
     */
    public void disconnectPayService() {
        DebugLogUtil.e(TAG, "start unbind payHardware service...");
        if (mPosPayKernel != null) {
            mPosPayKernel.destroyPaySDK();
        }
    }

    /**
     * 检查PayHardwareService是否连接
     * Check if the service is connected
     */
    private void checkServiceConnectivity(long delayMillis) {

        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (!isConnect) {
                    connectPayService(true);
                }
            }
        }, delayMillis);
    }

    private void notifyServiceConnect() {
        handler.post(new Runnable() {
            @Override
            public void run() {
                for (OnServiceConnectListener listener : listeners) {
                    listener.onServiceConnect();
                }
            }
        });
    }

    public void registerServiceConnectListener(OnServiceConnectListener l) {
        if (l != null) {
            listeners.add(l);
        }
    }

    public void unregisterServiceConnectListener(OnServiceConnectListener l) {
        listeners.remove(l);
    }


    private void sendBroadCast(int debugMode) {
        //发送广播:是否显示水印
        //Whether to display the watermark
        Intent intent1 = new Intent("security.action.set_mode_success");
        intent1.setComponent(new ComponentName("com.android.systemui", "com.android.systemui.SecurityModeReceiver"));
        //mode 0:交易  1:调试
        //mode 2:transaction   1:debug
        intent1.putExtra("mode", debugMode);
        sendBroadcast(intent1);
        //发送广播:调试是否打开
        //Debugging enabled or not
        Intent intent2 = new Intent("security.action.set_mode_success");
        intent2.setComponent(new ComponentName("com.android.settings", "com.android.settings.SecurityModeReceiver"));
        intent2.putExtra("mode", debugMode);
        sendBroadcast(intent2);
    }


    /**
     * service连接成功回调接口
     * Callback interface after successfully connecting to the service
     */
    public interface OnServiceConnectListener {
        /**
         * service连接成功后回调方法(UI线程调用)
         * Callback method after successfully connecting to the service(use for UI)
         */
        void onServiceConnect();
    }

    public String getMcuUpdataPath(){
        return mcu_update_path;
    }

    public boolean getSpNfc(){
        return this.isSPNFC;
    }

}
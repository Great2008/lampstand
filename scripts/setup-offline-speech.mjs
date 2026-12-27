import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const config = JSON.parse(await readFile("capacitor.config.json", "utf8"));
const packagePath = config.appId;
if (!packagePath || !/^[a-zA-Z0-9_.]+$/.test(packagePath)) throw new Error("Invalid Capacitor appId");
const javaDir = join("android/app/src/main/java", ...packagePath.split("."));
const javaFile = join(javaDir, "OfflineSpeechPlugin.java");
await mkdir(javaDir, { recursive: true });

const java = `package ${packagePath};

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;

@CapacitorPlugin(
    name = "OfflineSpeech",
    permissions = { @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }) }
)
public class OfflineSpeechPlugin extends Plugin implements RecognitionListener {
    private SpeechRecognizer recognizer;
    private PluginCall pendingCall;

    @PluginMethod
    public void startListening(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33) {
            call.reject("Offline speech recognition requires Android 13 or later on this device. No online recognizer will be used.");
            return;
        }
        if (!SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext())) {
            call.reject("This device does not currently have an offline English speech recognition service installed. Ask Lamp has not connected to the internet.");
            return;
        }
        if (!getPermissionState("microphone").equals(com.getcapacitor.PermissionState.GRANTED)) {
            requestPermissionForAlias("microphone", call, "microphonePermsCallback");
            return;
        }
        beginRecognition(call);
    }

    @PermissionCallback
    private void microphonePermsCallback(PluginCall call) {
        if (getPermissionState("microphone").equals(com.getcapacitor.PermissionState.GRANTED)) {
            beginRecognition(call);
        } else {
            call.reject("Microphone permission was not granted. No audio was recorded.");
        }
    }

    private void beginRecognition(PluginCall call) {
        try {
            if (recognizer != null) recognizer.destroy();
            pendingCall = call;
            recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(this);
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
            intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
            recognizer.startListening(intent);
        } catch (Exception error) {
            pendingCall = null;
            call.reject("Could not start the on-device speech recognizer: " + error.getMessage());
        }
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        if (recognizer != null) recognizer.stopListening();
        call.resolve();
    }

    @PluginMethod
    public void cancelListening(PluginCall call) {
        if (recognizer != null) recognizer.cancel();
        if (pendingCall != null) {
            pendingCall.reject("Speech input cancelled.");
            pendingCall = null;
        }
        call.resolve();
    }

    @Override public void onReadyForSpeech(Bundle params) { notifyListeners("speechState", state("Listening…")); }
    @Override public void onBeginningOfSpeech() { notifyListeners("speechState", state("Hearing you…")); }
    @Override public void onRmsChanged(float rmsdB) {}
    @Override public void onBufferReceived(byte[] buffer) {}
    @Override public void onEndOfSpeech() { notifyListeners("speechState", state("Processing offline…")); }
    @Override public void onError(int error) {
        if (pendingCall != null) {
            PluginCall call = pendingCall;
            pendingCall = null;
            call.reject("Offline speech recognition failed (code " + error + "). Your audio was not sent online.");
        }
        cleanup();
    }
    @Override public void onResults(Bundle results) {
        ArrayList<String> matches = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (pendingCall != null) {
            PluginCall call = pendingCall;
            pendingCall = null;
            if (matches == null || matches.isEmpty()) call.reject("No speech was recognised. Try again.");
            else {
                JSObject result = new JSObject();
                result.put("text", matches.get(0));
                result.put("alternatives", new org.json.JSONArray(matches));
                call.resolve(result);
            }
        }
        cleanup();
    }
    @Override public void onPartialResults(Bundle results) {
        ArrayList<String> matches = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (matches != null && !matches.isEmpty()) {
            JSObject data = new JSObject();
            data.put("text", matches.get(0));
            notifyListeners("partialResult", data);
        }
    }
    @Override public void onEvent(int eventType, Bundle params) {}
    private JSObject state(String value) { JSObject data = new JSObject(); data.put("message", value); return data; }
    private void cleanup() {
        if (recognizer != null) { recognizer.destroy(); recognizer = null; }
    }
    @Override protected void handleOnDestroy() {
        if (pendingCall != null) { pendingCall.reject("Ask Lamp closed."); pendingCall = null; }
        cleanup();
        super.handleOnDestroy();
    }
}
`;
await writeFile(javaFile, java, "utf8");

const manifest = "android/app/src/main/AndroidManifest.xml";
let xml = await readFile(manifest, "utf8");
if (!xml.includes('android.permission.RECORD_AUDIO')) {
  xml = xml.replace("</manifest>", '    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n</manifest>');
  await writeFile(manifest, xml, "utf8");
}

const main = join("android/app/src/main/java", ...packagePath.split("."), "MainActivity.java");
let activity = await readFile(main, "utf8");
if (!activity.includes("OfflineSpeechPlugin")) {
  activity = activity.replace(/import com\\.getcapacitor\\.BridgeActivity;/, "import com.getcapacitor.BridgeActivity;\nimport android.os.Bundle;\nimport " + packagePath + ".OfflineSpeechPlugin;");
  activity = activity.replace(/public class MainActivity extends BridgeActivity\\s*\\{\\s*\\}/, "public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(OfflineSpeechPlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n}");
  if (!activity.includes("OfflineSpeechPlugin")) throw new Error("Could not register OfflineSpeechPlugin in MainActivity");
  await writeFile(main, activity, "utf8");
}
console.log("Offline-only Android speech plugin installed.");

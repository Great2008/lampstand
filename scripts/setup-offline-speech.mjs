import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const config = JSON.parse(await readFile("capacitor.config.json", "utf8"));
const packagePath = config.appId;
if (!packagePath || !/^[a-zA-Z0-9_.]+$/.test(packagePath)) throw new Error("Invalid Capacitor appId");
const javaDir = join("android/app/src/main/java", ...packagePath.split("."));
const javaFile = join(javaDir, "OfflineSpeechPlugin.java");
await mkdir(javaDir, { recursive: true });

const java = `package ${packagePath};

import android.Manifest;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.vosk.android.SpeechService;
import org.vosk.android.StorageService;

@CapacitorPlugin(
    name = "OfflineSpeech",
    permissions = { @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }) }
)
public class OfflineSpeechPlugin extends Plugin {
    private Model model;
    private SpeechService speechService;
    private PluginCall pendingCall;
    private boolean loadingModel = false;

    @PluginMethod
    public void startListening(PluginCall call) {
        if (!getPermissionState("microphone").equals(com.getcapacitor.PermissionState.GRANTED)) {
            requestPermissionForAlias("microphone", call, "microphonePermsCallback");
            return;
        }
        startWithModel(call);
    }

    @PermissionCallback
    private void microphonePermsCallback(PluginCall call) {
        if (getPermissionState("microphone").equals(com.getcapacitor.PermissionState.GRANTED)) {
            startWithModel(call);
        } else {
            call.reject("Microphone permission was not granted. No audio was recorded or sent online.");
        }
    }

    private void startWithModel(PluginCall call) {
        if (pendingCall != null) {
            call.reject("Offline speech recognition is already running.");
            return;
        }
        pendingCall = call;
        if (model != null) {
            beginRecognition();
            return;
        }
        if (loadingModel) return;
        loadingModel = true;
        notifyListeners("speechState", state("Preparing the offline English model…"));
        StorageService.unpack(getContext(), "model-en-us", "ask-lamp-model",
            loaded -> {
                loadingModel = false;
                model = loaded;
                if (pendingCall != null) beginRecognition();
            },
            error -> {
                loadingModel = false;
                fail("Could not prepare the bundled offline English model: " + error.getMessage());
            });
    }

    private void beginRecognition() {
        try {
            Recognizer recognizer = new Recognizer(model, 16000.0f);
            speechService = new SpeechService(recognizer, 16000.0f);
            notifyListeners("speechState", state("Listening offline…"));
            speechService.startListening(new org.vosk.android.RecognitionListener() {
                @Override public void onPartialResult(String hypothesis) {
                    try {
                        String text = new JSONObject(hypothesis).optString("partial", "");
                        JSObject data = new JSObject();
                        data.put("text", text);
                        notifyListeners("partialResult", data);
                    } catch (Exception ignored) {}
                }
                @Override public void onResult(String hypothesis) {
                    try {
                        String text = new JSONObject(hypothesis).optString("text", "");
                        if (!text.isEmpty()) {
                            JSObject data = new JSObject();
                            data.put("text", text);
                            notifyListeners("partialResult", data);
                        }
                    } catch (Exception ignored) {}
                }
                @Override public void onFinalResult(String hypothesis) { complete(hypothesis); }
                @Override public void onError(Exception error) { fail("Offline speech recognition failed: " + error.getMessage() + ". Your audio was not sent online."); }
                @Override public void onTimeout() {
                    if (pendingCall != null) {
                        try { complete(speechService == null ? "{}" : "{}"); }
                        catch (Exception ignored) { fail("No speech was recognised. Please try again."); }
                    }
                }
            }, 15000);
        } catch (Exception error) {
            fail("Could not start offline speech recognition: " + error.getMessage());
        }
    }

    private void complete(String hypothesis) {
        if (pendingCall == null) return;
        try {
            String text = new JSONObject(hypothesis).optString("text", "").trim();
            if (text.isEmpty()) {
                fail("No speech was recognised. Please try again.");
                return;
            }
            PluginCall call = pendingCall;
            pendingCall = null;
            JSObject result = new JSObject();
            result.put("text", text);
            result.put("alternatives", new org.json.JSONArray().put(text));
            call.resolve(result);
            notifyListeners("speechState", state("Speech recognised offline."));
        } catch (Exception error) {
            fail("Could not read the offline recognition result: " + error.getMessage());
        } finally {
            shutdownSpeech();
        }
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        if (speechService != null) speechService.stop();
        call.resolve();
    }

    @PluginMethod
    public void cancelListening(PluginCall call) {
        if (speechService != null) speechService.cancel();
        if (pendingCall != null) {
            PluginCall pending = pendingCall;
            pendingCall = null;
            pending.reject("Speech input cancelled. No audio was sent online.");
        }
        shutdownSpeech();
        call.resolve();
    }

    private void fail(String message) {
        if (pendingCall != null) {
            PluginCall call = pendingCall;
            pendingCall = null;
            call.reject(message);
        }
        notifyListeners("speechState", state("Offline voice input unavailable."));
        shutdownSpeech();
    }

    private JSObject state(String message) {
        JSObject data = new JSObject();
        data.put("message", message);
        return data;
    }

    private void shutdownSpeech() {
        if (speechService != null) {
            try { speechService.stop(); } catch (Exception ignored) {}
            try { speechService.shutdown(); } catch (Exception ignored) {}
            speechService = null;
        }
    }

    @Override protected void handleOnDestroy() {
        if (pendingCall != null) {
            pendingCall.reject("Ask Lamp closed. No audio was sent online.");
            pendingCall = null;
        }
        shutdownSpeech();
        if (model != null) { model.close(); model = null; }
        super.handleOnDestroy();
    }
}
`;
await writeFile(javaFile, java, "utf8");

const manifest = "android/app/src/main/AndroidManifest.xml";
let xml = await readFile(manifest, "utf8");
if (!xml.includes('android.permission.RECORD_AUDIO')) {
  xml = xml.replace("</manifest>", '    <uses-permission android:name="android.permission.RECORD_AUDIO" />\\n</manifest>');
  await writeFile(manifest, xml, "utf8");
}

// Add Vosk's Android SDK and the bundled model assets module to the generated Capacitor project.
const appGradle = "android/app/build.gradle";
let appBuild = await readFile(appGradle, "utf8");
if (!appBuild.includes("com.alphacephei:vosk-android")) {
  appBuild = appBuild.replace(/dependencies\\s*\\{/, "dependencies {\\n    implementation 'com.alphacephei:vosk-android:0.3.75@aar'\\n    implementation 'net.java.dev.jna:jna:5.18.1@aar'");
  await writeFile(appGradle, appBuild, "utf8");
}
const settingsPath = "android/settings.gradle";
let settings = await readFile(settingsPath, "utf8");
if (!settings.includes("include ':models'")) {
  settings += "\\ninclude ':models'\\n";
  await writeFile(settingsPath, settings, "utf8");
}
await mkdir("android/models", { recursive: true });
await writeFile("android/models/build.gradle", `plugins { id 'com.android.library' }

android {
    namespace "org.vosk.models"
    compileSdkVersion 35
    defaultConfig { minSdkVersion 23 }
    buildFeatures { buildConfig = false }
    sourceSets { main { assets.srcDirs += "$buildDir/generated/assets" } }
}

tasks.register('genUUID') {
    def outputDir = file("$buildDir/generated/assets/model-en-us")
    doLast {
        mkdir outputDir
        new File(outputDir, "uuid").text = UUID.randomUUID().toString()
    }
}
preBuild.dependsOn(genUUID)
`, "utf8");

const main = join("android/app/src/main/java", ...packagePath.split("."), "MainActivity.java");
let activity = await readFile(main, "utf8");
if (!activity.includes("OfflineSpeechPlugin")) {
  activity = activity.replace("import com.getcapacitor.BridgeActivity;", "import com.getcapacitor.BridgeActivity;\\nimport android.os.Bundle;");
  activity = activity.replace("public class MainActivity extends BridgeActivity {", "public class MainActivity extends BridgeActivity {\\n    @Override\\n    public void onCreate(Bundle savedInstanceState) {\\n        registerPlugin(OfflineSpeechPlugin.class);\\n        super.onCreate(savedInstanceState);\\n    }");
  if (!activity.includes("OfflineSpeechPlugin")) throw new Error("Could not register OfflineSpeechPlugin in MainActivity");
  await writeFile(main, activity, "utf8");
}
console.log("Bundled Vosk offline speech recognition installed.");

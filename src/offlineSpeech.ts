import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";

type OfflineSpeechResult = {
  text: string;
  alternatives?: string[];
};

type OfflineSpeechPlugin = {
  startListening(): Promise<OfflineSpeechResult>;
  cancelListening(): Promise<void>;
  addListener(
    eventName: "partialResult",
    listenerFunc: (event: { text: string }) => void,
  ): Promise<PluginListenerHandle>;
};

export const OfflineSpeech = registerPlugin<OfflineSpeechPlugin>("OfflineSpeech");

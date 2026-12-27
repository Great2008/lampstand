import { registerPlugin } from "@capacitor/core";

type OfflineSpeechResult = {
  text: string;
  alternatives?: string[];
};

type OfflineSpeechPlugin = {
  startListening(): Promise<OfflineSpeechResult>;
  cancelListening(): Promise<void>;
};

export const OfflineSpeech = registerPlugin<OfflineSpeechPlugin>("OfflineSpeech");

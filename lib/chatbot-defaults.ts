import { brand } from "@/tailwind.config";

export const CHAT_ACCENT_COLOR = "#173D4D";

export const DEFAULT_CHATBOT_PRIMARY_COLOR = brand.blue;

export const DEFAULT_CHATBOT_APPEARANCE: Record<string, string | number> = {
  primaryColor: CHAT_ACCENT_COLOR,
  secondaryColor: brand.violet,
  backgroundColor: "#ffffff",
  textColor: "#1f2937",
  headerColor: CHAT_ACCENT_COLOR,
  headerTextColor: "#ffffff",
  messageUserBg: CHAT_ACCENT_COLOR,
  messageUserText: "#ffffff",
  messageBotBg: "#ffffff",
  messageBotText: "#1f2937",
  messageBotBorder: "#e5e7eb",
  inputBg: "#ffffff",
  inputBorder: "#e5e7eb",
  inputText: "#1f2937",
  buttonRadius: 6,
  messageRadius: 6,
  widgetRadius: 6,
  fontFamily: "Plus Jakarta Sans",
  fontSize: 14,
  shadowIntensity: 0.15,
  animationSpeed: "normal",
  buttonStyle: "solid",
  position: "bottom-right",
};

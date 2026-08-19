import { brand } from "@/tailwind.config";

export const DEFAULT_CHATBOT_PRIMARY_COLOR = brand.emerald;

export const DEFAULT_CHATBOT_APPEARANCE: Record<string, string | number> = {
  primaryColor: brand.emerald,
  secondaryColor: brand.green,
  backgroundColor: "#ffffff",
  textColor: "#1f2937",
  headerColor: brand.emerald,
  headerTextColor: "#ffffff",
  messageUserBg: brand.emerald,
  messageUserText: "#ffffff",
  messageBotBg: "#ecfdf5",
  messageBotText: "#064e3b",
  inputBg: "#f0fdf9",
  inputBorder: "#a7f3d0",
  inputText: "#1f2937",
  buttonRadius: 18,
  messageRadius: 12,
  widgetRadius: 16,
  fontFamily: "Inter",
  fontSize: 14,
  shadowIntensity: 0.15,
  animationSpeed: "normal",
  buttonStyle: "gradient",
  position: "bottom-right",
};

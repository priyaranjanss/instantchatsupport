/**
 * Words a visitor uses to ask for a person, in English, Hinglish (Roman script)
 * and Hindi (Devanagari). Any match hands the chat to the team right away.
 */
const ENGLISH =
  /\b(talk|speak|chat|connect|transfer)\b[\s\S]{0,40}\b(human|person|agent|someone|somebody|representative|executive|staff|owner|manager)\b|\b(human agent|real person|real human|live agent|live person|customer care|customer service|not a bot|are you a bot|stop the bot)\b|^\s*(human|agent|person|representative)\s*[.!?]*\s*$/i;

const HINGLISH =
  /\b(insaan|insan|banda|bande|aadmi|admi|manushya|executive|agent|kisi|staff)\b[\s\S]{0,30}\b(baat|bat|chahiye|chaiye|connect|bulao|bhejo)\b|\b(baat|bat)\b[\s\S]{0,20}\b(insaan|insan|aadmi|admi|agent|executive|banda)\b|\b(call\s*(karo|kijiye|karein|me)|phone\s*(karo|kijiye|karein))\b|\b(bot\s*(nahi|nahin|se\s*nahi))\b/i;

// Devanagari has no \b in JS regexes, so match the words directly.
const HINDI = /(इंसान|इन्सान|आदमी|एजेंट|कस्टमर केयर|किसी व्यक्ति|किसी से बात|असली व्यक्ति)/;

export function asksForPerson(text: unknown): boolean {
  if (typeof text !== "string" || !text.trim()) return false;
  const value = text.slice(0, 1000);
  return ENGLISH.test(value) || HINGLISH.test(value) || HINDI.test(value);
}

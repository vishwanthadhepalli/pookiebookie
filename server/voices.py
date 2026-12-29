"""The Bulbul voices, per language."""
# language code -> (name for the prompt, bulbul voice).
LANGUAGES = {
    "ta-IN": ("Tamil", "nila_ta_customer"),
    "en-IN": ("English", "roopa_en_conversational"),
    "te-IN": ("Telugu", "kavitha_te_conversation"),
    "kn-IN": ("Kannada", "chaitra_kn_conversation"),
    "ml-IN": ("Malayalam", "anagha_ml_companion"),
    "mr-IN": ("Marathi", "ishita_mr_conversational"),
    "bn-IN": ("Bengali", "roopa_bn_conversational"),
    "gu-IN": ("Gujarati", "pooja_gu_conversational"),
    "pa-IN": ("Punjabi", "harpreet_pa_narration"),
    "od-IN": ("Odia", "rashmita_or_companion"),
    "hi-IN": ("Hindi", "kavya_hi_conversational"),
    # Hindi and Tamil as friends type them, in English letters. The same voices read them.
    "hie-IN": ("Hinglish", "kavya_hi_conversational"),
    "tae-IN": ("Tanglish", "nila_ta_customer"),
}
# Our own codes for those two, and the language Sarvam knows each as.
ROMAN = {"hie-IN": "hi-IN", "tae-IN": "ta-IN"}
# Bulbul v4 Pro storytellers, for recorded narration. Other languages keep their usual voice.
NARRATORS = {
    "ta-IN": "gokul_ta_narration", "en-IN": "aparna_en_companion", "te-IN": "kavitha_te_narration",
    "kn-IN": "suchitra_kn_narration", "mr-IN": "mrunal_mr_narration", "pa-IN": "harpreet_pa_narration",
    "tae-IN": "gokul_ta_narration",
}
# No native v4 Pro voice for these, so they stay on their own Flash voice.
FLASH_ONLY = ("ml-IN", "od-IN")
SECOND_VOICES = {
    "ta-IN": "arun_ta_customer", "en-IN": "dev_en_conversational", "te-IN": "raviteja_te_narration",
    "kn-IN": "chetan_kn_conversation", "ml-IN": "midhun_ml_companion", "mr-IN": "nilesh_mr_conversation",
    "bn-IN": "arnab_bn_conversation", "gu-IN": "bhavik_gu_conversation", "pa-IN": "anand_pa_conversation",
    "od-IN": "manas_or_customer", "hi-IN": "rahul_hi_conversational",
    "hie-IN": "rahul_hi_conversational", "tae-IN": "arun_ta_customer",
}

# code -> (what people call the mix, how friends actually say it). The sample sets the tone only.
SPOKEN = {
    "ta-IN": ("Tanglish", "இந்த tower எவ்ளோ height-னு கண்டுபிடிக்கணும். Angle தெரியும்ல, அத வெச்சு easy-ஆ solve பண்ணலாம்."),
    "hi-IN": ("Hinglish", "देखो, इस tower की height निकालनी है। Angle पता है ना, बस उसी से easily solve हो जाएगा।"),
    "ml-IN": ("Manglish", "നോക്ക്, ഈ tower-ന്റെ height എത്രയാന്ന് കണ്ടുപിടിക്കണം. Angle അറിയാലോ, അത് വെച്ച് easy ആയിട്ട് solve ചെയ്യാം."),
    "te-IN": ("Tenglish", "చూడు, ఈ tower height ఎంతో కనుక్కోవాలి. Angle తెలుసు కదా, దాంతో easy-గా solve చేయొచ్చు."),
    "kn-IN": ("Kanglish", "ನೋಡು, ಈ tower height ಎಷ್ಟು ಅಂತ ಕಂಡುಹಿಡಿಬೇಕು. Angle ಗೊತ್ತಲ್ಲ, ಅದ್ರಿಂದ easy-ಆಗಿ solve ಮಾಡ್ಬೋದು."),
    "mr-IN": ("Marathi-English mix", "बघ, या tower ची height काढायची आहे. Angle माहिती आहे ना, त्यानेच easily solve होईल."),
    "bn-IN": ("Banglish", "দেখ, এই tower-এর height বের করতে হবে। Angle তো জানা আছে, ওটা দিয়েই easily solve হয়ে যাবে।"),
    "gu-IN": ("Gujlish", "જો, આ tower ની height કાઢવાની છે. Angle ખબર છે ને, એનાથી જ easily solve થઈ જશે."),
    "pa-IN": ("Punglish", "ਵੇਖ, ਇਸ tower ਦੀ height ਕੱਢਣੀ ਆ। Angle ਪਤਾ ਈ ਆ, ਉਹਦੇ ਨਾਲ easily solve ਹੋ ਜਾਊ।"),
    "od-IN": ("Odia-English mix", "ଦେଖ, ଏ tower ର height କେତେ ବାହାର କରିବାକୁ ହେବ। Angle ତ ଜଣା ଅଛି, ସେଥିରେ easily solve ହୋଇଯିବ।"),
}


# The tone for the two written in English letters.
TYPED = {
    "hie-IN": "Dekho, is tower ki height nikalni hai. Angle pata hai na, bas usi se easily solve ho jayega.",
    "tae-IN": "Indha tower evlo height-nu kandupidikkanum. Angle theriyum-la, adha vechu easy-a solve pannalaam.",
}


def real(code: str) -> str:
    """The language code to send to Sarvam."""
    return ROMAN.get(code, code)


HARD_WORDS = """
HARD WORDS: books use words people don't say every day ("superfluous", "futile"). Don't just repeat
them or translate them word for word. If you must use one, say at once what it means in everyday
words, then carry on using only the easy words."""


def hard_words(found, book: str) -> list[dict]:
    """The model's word meanings, kept only for words the book really uses."""
    text, kept = book.lower(), {}
    for item in found if isinstance(found, list) else []:
        if not isinstance(item, dict):
            continue
        word, meaning = str(item.get("word", "")).strip()[:60], str(item.get("meaning", "")).strip()[:160]
        if word and meaning and word.lower() in text:
            kept.setdefault(word.lower(), {"word": word, "meaning": meaning})
    return list(kept.values())[:8]


def talk(code: str) -> str:
    """Added to every prompt that writes for a student, so nothing comes out bookish or hard."""
    return _way(code) + HARD_WORDS


def _way(code: str) -> str:
    if code in ROMAN:
        name = LANGUAGES[ROMAN[code]][0]
        return f"""

HOW TO TALK (this overrides anything above about wording or script): {LANGUAGES[code][0]}, the way college
friends type it in chat. Spoken {name} mixed with English, written ONLY in English (Latin) letters,
never in {name} script. School, science and maths words stay in English. Short sentences.
Copy the tone of this sample, not its content: {TYPED[code]}"""
    if code not in SPOKEN:
        return ("\n\nHOW TO TALK: simple everyday English, the way a friend explains it. Short words, "
                "short sentences, no textbook phrasing.")
    mix, sample = SPOKEN[code]
    name = LANGUAGES[code][0]
    return f"""

HOW TO TALK (this overrides anything above about wording): {mix}, exactly how college friends chat.
Never the formal or written {name} of textbooks and news.
- Use the short spoken forms of {name} words, in {name} script.
- Every school, science, maths and common English word stays in English, in English letters
  (angle, height, distance, tower, triangle, problem, find, answer, easy, solve). Never translate
  them and never spell them in {name} script.
- Short sentences.
Copy the tone of this sample, not its content: {sample}"""

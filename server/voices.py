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
}
# Bulbul v4 Pro storytellers, for recorded narration. Other languages keep their usual voice.
NARRATORS = {
    "ta-IN": "gokul_ta_narration", "en-IN": "aparna_en_companion", "te-IN": "kavitha_te_narration",
    "kn-IN": "suchitra_kn_narration", "mr-IN": "mrunal_mr_narration", "pa-IN": "harpreet_pa_narration",
}
# No native v4 Pro voice for these, so they stay on their own Flash voice.
FLASH_ONLY = ("ml-IN", "od-IN")
SECOND_VOICES = {
    "ta-IN": "arun_ta_customer", "en-IN": "dev_en_conversational", "te-IN": "raviteja_te_narration",
    "kn-IN": "chetan_kn_conversation", "ml-IN": "midhun_ml_companion", "mr-IN": "nilesh_mr_conversation",
    "bn-IN": "arnab_bn_conversation", "gu-IN": "bhavik_gu_conversation", "pa-IN": "anand_pa_conversation",
    "od-IN": "manas_or_customer", "hi-IN": "rahul_hi_conversational",
}

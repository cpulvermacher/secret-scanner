// Translations of "password", used to recognize UI labels.
// Keep this limited to actual words for "password": weak, but real passwords must still be reported.
const words = [
    "passwords?", // English, also used as a loanword
    "passwort(?:s|es)?|passwörtern?|kennwort(?:s|es)?|kennwörtern?", // German
    "wachtwoord(?:en)?", // Dutch
    "mots?\\s+de\\s+passe", // French
    "contraseñas?", // Spanish
    "contrasenyes|contrasenya", // Catalan
    "senhas?|palavras?-passe", // Portuguese
    "parola|parole", // Italian, Romanian, Turkish, Latvian
    "parolă|parolei", // Romanian
    "şifre(?:niz|nizi|yi|si)?|parolanız|parolanızı|parolayı", // Turkish
    "lösenord(?:et)?", // Swedish
    "passord(?:et)?", // Norwegian
    "adgangskoden?", // Danish
    "lykilorð", // Icelandic
    "salasana(?:n|t|si)?", // Finnish
    "parool|parooli|salasõna", // Estonian
    "slaptažodis|slaptažodį|slaptažodžio", // Lithuanian
    "hasł[oa]|haseł", // Polish
    "hesl[oa]|hesiel|hesel", // Czech, Slovak
    "jelszó|jelszava|jelszavát|jelszót", // Hungarian
    "geslo|gesla", // Slovenian
    "lozink[aeu]|лозинк[аеу]", // Croatian, Serbian, Macedonian
    "парол(?:ь|я|ю|и|ей|ем|ём|а|ата)", // Russian, Ukrainian, Bulgarian
    "κωδικ(?:ός|ού|ό)\\s+πρόσβασης|συνθηματικό", // Greek
    "סיסמ(?:ה|א|ת|אות)|הסיסמ(?:ה|א)", // Hebrew
    "(?:ال)?كلم(?:ة|ات)\\s+(?:ال)?(?:مرور|سر)", // Arabic
    "(?:رمز|گذرواژه|کلمه)(?:\\s+عبور)?", // Persian
    "पासवर्ड", // Hindi
    "kata\\s+sandi|kata\\s+laluan", // Indonesian, Malay
    "mật\\s+khẩu", // Vietnamese
];

// Written without spaces, or with particles attached to the word, so there are no usable word boundaries
const unsegmentedWords = [
    "密码|密碼|口令", // Chinese
    "パスワード", // Japanese
    "비밀번호|암호|패스워드", // Korean
    "รหัสผ่าน", // Thai
];

const anyWord = `(?:${words.join("|")})`;

// Only punctuation typical for labels. Notably excludes "!", as in "password!"
const labelPattern = new RegExp(`^[\\s*(]*${anyWord}[\\s:：*?.…)]*$`, "iu");
const wordInTextPattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}_])${anyWord}(?![\\p{L}\\p{M}\\p{N}_])`,
    "iu"
);
const unsegmentedPattern = new RegExp(unsegmentedWords.join("|"), "u");

/** returns true if the contents of a string literal are a label or text about passwords, in any known language */
export function isPasswordLabel(literal: string): boolean {
    const text = decodeEscapes(literal).normalize("NFC").trim();

    return (
        labelPattern.test(text) ||
        (/\s/.test(text) && wordInTextPattern.test(text)) ||
        unsegmentedPattern.test(text)
    );
}

/** decodes JS string escapes, as minifiers often escape non-ASCII characters */
function decodeEscapes(literal: string): string {
    return literal.replace(
        /\\(?:u\{([0-9a-f]{1,6})\}|u([0-9a-f]{4})|x([0-9a-f]{2})|([\s\S]))/gi,
        (match, codePoint, unicode, hex, char) => {
            if (char !== undefined) {
                return /[nrt]/.test(char) ? " " : char;
            }
            const code = Number.parseInt(codePoint ?? unicode ?? hex, 16);
            return code <= 0x10ffff ? String.fromCodePoint(code) : match;
        }
    );
}

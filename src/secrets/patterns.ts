import { isPasswordLabel } from "./password-words";

export type SecretType = (typeof patterns)[number]["type"];
export type Severity = "high" | "medium";
export type SecretPattern = {
    type: SecretType;
    pattern: RegExp;
    severity: Severity;
    ignore?: RegExp;
    /** called with the contents of the matched string literal (without quotes) */
    ignoreValue?: (value: string) => boolean;
};

// Matches what follows a key name up to its value, e.g. the `: ` in `password: "..."`.
// The key can also be quoted ({"password": "..."} or config["password"] = "..."), but only if the whole
// quoted key looks like an identifier, and it's not the first branch of a ternary (a ? "password" : "...").
const assignment = String.raw`(?:(?<keyQuote>['"])(?<=(?<!\?\s*)\k<keyQuote>[\w.$-]{0,80}\k<keyQuote>)\]?)?\s*[:=]\s*`;

// secret patterns, ordered from specific to generic
// this allows to identify e.g. the type of an API key instead of giving it a generic label
const patterns = [
    {
        type: "Private Key",
        pattern:
            /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{120,7000}?-----END [A-Z ]*PRIVATE KEY-----/g,
        severity: "high",
    },
    {
        type: "Stripe Access Token",
        // excludes pk (publishable key) prefix. Older keys have 24 characters, newer ones around 100.
        pattern:
            /\b(?:sk|rk)_(?:org_)?(?:test|live|prod)_[a-zA-Z0-9]{24,250}\b/g,
        severity: "high",
    },
    {
        type: "Slack Token",
        // bot (xoxb), user (xoxp), legacy (xoxa/o/r/s), rotating (xoxe, xoxe.xoxb, xoxe.xoxp), and app-level (xapp, xoxe.xapp) tokens
        pattern:
            /\b(?:xox[abeoprs]|xoxe\.xox[bp]|(?:xoxe\.)?xapp)-[0-9][a-zA-Z0-9-]{20,300}(?![\w-])/g,
        severity: "high",
    },
    {
        type: "Slack Webhook URL",
        // slashes may be escaped in JSON
        pattern:
            /\bhttps:(?:\\?\/){2}hooks\.slack\.com\\?\/(?:services|workflows|triggers)(?:\\?\/[a-zA-Z0-9]{8,80}){3,4}(?!\w)/g,
        ignore: /\/X+$/i, // placeholder used in Slack's docs
        severity: "high",
    },
    {
        type: "AWS Access Key",
        pattern: /\b(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16}\b/g,
        severity: "high",
    },
    {
        type: "Google API Key",
        pattern: /\bAIza[0-9A-Za-z\-_]{35}\b/g,
        severity: "medium", // Many types of API keys are meant to be public
    },
    {
        type: "Anthropic API Key",
        // API keys, admin keys and OAuth access tokens
        pattern:
            /\bsk-ant-(?:api|admin|oat)[0-9]{2}-[a-zA-Z0-9_-]{80,300}(?![\w-])/g,
        severity: "high",
    },
    {
        type: "OpenAI API Key",
        // the length around the fixed marker differs between legacy, project, service account and admin keys
        pattern:
            /\bsk-(?:(?:proj|svcacct|admin)-)?[a-zA-Z0-9_-]{20,200}T3BlbkFJ[a-zA-Z0-9_-]{20,200}(?![\w-])/g,
        severity: "high",
    },
    {
        type: "GitHub Token",
        // newer installation tokens have the format ghs_APPID_JWT
        pattern:
            /\b(?:gh[oprsu]_[0-9a-zA-Z]{36}\b|ghs_[0-9a-zA-Z]{1,40}_eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,})/g,
        severity: "high",
    },
    {
        type: "GitHub Fine-Grained PAT",
        pattern: /github_pat_\w{82}/g,
        severity: "high",
    },
    {
        type: "GitLab Token",
        // Excludes feature flag client tokens (glffct), which are used in frontends.
        // Values with only lowercase letters and dashes are more likely to be e.g. CSS classes.
        // Routable tokens end with .<version>.<length and checksum>, some without the version.
        pattern:
            /\bgl(?:pat|oas|dt|rtr?|cbt|jsrt|ptt|ft|imt|agent|wt|soat)-(?![a-z-]{20,300}(?![\w-]))[\w-]{20,300}(?:(?:\.[0-9a-z]{2})?\.[0-9a-z]{9})?(?![\w-])/g,
        severity: "high",
    },
    {
        type: "npm Token",
        pattern: /\bnpm_[a-zA-Z0-9]{36}\b/g,
        severity: "high",
    },
    {
        type: "SendGrid API Key",
        pattern: /\bSG\.[\w-]{22}\.[\w-]{43}(?![\w-])/g,
        severity: "high",
    },
    {
        type: "Hugging Face Token",
        // user access tokens and organization tokens
        pattern: /\b(?:hf|api_org)_[a-zA-Z0-9]{34}\b/g,
        severity: "high",
    },
    {
        type: "Database URL",
        // only if it contains a password. Excludes placeholders like <password> or ${password}
        pattern:
            /\b(?:postgres(?:ql)?|mysql2?|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|mssql|sqlserver):(?:\\?\/){2}[^\s:@/\\'"`<>{}]{0,100}:[^\s@/\\'"`<>{}]{3,200}@[\w.-]+(?::[0-9]+)?/g,
        ignore: /:(?:pass|passw(?:or)?d|\*+|x+)@/i,
        severity: "high",
    },
    {
        type: "JWT",
        pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
        severity: "medium",
    },
    {
        type: "Basic Auth Credentials",
        pattern: /\bBasic\s+[A-Za-z0-9+/]{16,}={0,2}/g,
        severity: "high",
    },
    {
        type: "AWS Secret Key",
        // has no prefix, so it's only recognizable by the name it's assigned to
        pattern: new RegExp(
            String.raw`(?:aws[_-]?secret[_-]?(?:access[_-]?)?key|secret[_-]?access[_-]?key)${assignment}(?<quote>['"])[a-z0-9/+]{40}\k<quote>`,
            "gi"
        ),
        severity: "high",
    },
    // very generic patterns below
    {
        type: "Client Secret",
        // requires a digit to exclude names and other identifiers
        pattern: new RegExp(
            String.raw`client[_-]?secret${assignment}(?<quote>['"])(?=[^'"]*[0-9])[\w.~+/=-]{16,150}\k<quote>`,
            "gi"
        ),
        // Stripe also has "client secrets", which are meant to be used in the browser
        ignore: /['"](?:.*client[_-]?secret|(?:(?:pi|seti|src|cs_test|cs_live)_[a-z0-9]+|accs|cuss)_secret_)/i,
        severity: "high",
    },
    {
        type: "API Key",
        pattern: new RegExp(
            String.raw`\b[\w-]{0,50}?api[_-]?key${assignment}['"][a-zA-Z0-9_\-.=]{20,150}['"]`,
            "gi"
        ),
        ignore: /['"]((\))?\.concat\(|.*api[_-]?key)/i,
        severity: "high",
    },
    {
        type: "Password",
        // value must end with the same quote it started with, but may contain the other one or escapes
        pattern: new RegExp(
            String.raw`passw(?:or)?d${assignment}(?<quote>['"])(?:(?!\k<quote>)[^\\\n]|\\[^\n]){6,60}\k<quote>`,
            "gi"
        ),
        // also excludes translation keys ("login.password.label") and types in API schemas ("string")
        ignore: /['"]([^'"]*password['"]|(\))?\.concat\(|(?:[a-z_]+\.)*password(?:\.[a-z_]+)+['"]$|string['"]$)/i,
        ignoreValue: isPasswordLabel,
        severity: "medium", // frequently matches translation strings
    },
] as const;

// exported as more generic type
export const secretPatterns: readonly SecretPattern[] = patterns;

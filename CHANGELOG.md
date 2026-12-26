# Change Log

## [0.9.1]
- Firefox: add data collection info to the manifest (scripts are scanned locally, and results never leave the browser). Also require version 142 or later for Android.

## [0.9.0]
- Detect GitLab, npm, SendGrid and Hugging Face tokens, Slack webhook URLs, AWS secret keys, client secrets, and database URLs containing a password.
- Detect more formats of Stripe, Slack, OpenAI, Anthropic and GitHub tokens.
- Reduce false positives for 'Password' type: ignore translations of the word "password" and UI texts containing it.
- Detect passwords containing quotes.
- Detect passwords and API keys assigned to quoted keys, e.g. `{"password": "..."}` or `config["apiKey"] = "..."`.

## [0.8.1]
- Fix: `about:` URLs might be shown as source.

## [0.8.0]
- Allow ignoring false positives / known issues per site. Ignored results are hashed and stored only locally.
- Minor UI improvements.

## [0.7.2]
- Update icon.

## [0.7.1]

- Avoid errors if document.body is null.
- Don't add source link for data: URLs.
- Remove unused `activeTab` permission.

## [0.7.0]
- Detect basic auth secrets and JWTs.
- Reduce false positives for 'API Key' type.

## [0.6.0]

- Add severity badge to results.
- Show Google API keys found as medium severity - the majority of those is meant to be public.
- Show passwords found as medium severity - frequently matches UI translations.

## [0.5.1]

- Fix non-zero count being shown without results in some cases

## [0.5.0]

- Chrome: Remove debugger backend functionality

## [0.4.2]

- Clear results on navigation

## [0.4.1]

- Stricter detection of all secret types to reduce false positives

## [0.4.0]

- Fix tab state being lost
- Add support for Firefox
- Detect Anthropic, OpenAI API keys, AWS access keys and GitHub tokens

## [0.3.0]

- Scan scripts in background, without explicitly activating extension
- Filter more false positives

## [0.2.1]

- Show type of discovered secrets
- Filter matches from browser extension content scripts (e.g. password managers)

## [0.1.1]

- Remove unnecessary permissions

## [0.1.0]

- Initial Release

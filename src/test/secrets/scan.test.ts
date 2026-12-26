import { describe, it, expect } from "vitest";
import { scan } from "../../secrets/scan";

describe("scan", () => {
    it("should return empty array for content with no secrets", () => {
        const content = "const greeting = 'hello world';";
        const result = scan(content);
        expect(result).toEqual([]);
    });

    it("should detect private keys", () => {
        const content = `
				const privateKey = \`-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
-----END RSA PRIVATE KEY-----\`;
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("Private Key");
        expect(result[0].match).toContain("-----BEGIN RSA PRIVATE KEY-----");
        expect(result[0].match).toContain("-----END RSA PRIVATE KEY-----");
    });

    it("should detect various PEM format private keys", () => {
        const content = `
				const rsa = \`-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
-----END RSA PRIVATE KEY-----\`;
				const ec = \`-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIBt1YzU1qJ5eQ3p2nGqN3L8QKJ4GV6nN5fD6l8LqNVlJGoAoGCCqGSM49
MHcCAQEEIBt1YzU1qJ5eQ3p2nGqN3L8QKJ4GV6nN5fD6l8LqNVlJGoAoGCCqGSM49
-----END EC PRIVATE KEY-----\`;
				const plain = \`-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDiqJePLVB9RWam
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDiqJePLVB9RWam
-----END PRIVATE KEY-----\`;
			`;
        const result = scan(content);

        expect(result).toHaveLength(3);
        expect(result.map((r) => r.type)).toEqual([
            "Private Key",
            "Private Key",
            "Private Key",
        ]);
    });

    it("should detect Stripe access tokens", () => {
        const content = `
				const testKey = 'sk_test_51H8L9fJyKzNmJqS7QkV4Kq3';
				const liveKey = 'sk_live_51H8L9fJyKzNmJqS7QkV4Kq3';
				const restrictedKey = 'rk_test_51H8L9fJyKzNmJqS7QkV4Kq3';
			`;
        const result = scan(content);

        expect(result).toHaveLength(3);
        result.forEach((secret) => {
            expect(secret.type).toBe("Stripe Access Token");
        });
        expect(result[0].match).toBe("sk_test_51H8L9fJyKzNmJqS7QkV4Kq3");
        expect(result[1].match).toBe("sk_live_51H8L9fJyKzNmJqS7QkV4Kq3");
        expect(result[2].match).toBe("rk_test_51H8L9fJyKzNmJqS7QkV4Kq3");
    });

    it("should detect Slack bot tokens", () => {
        const content = `
				const slackToken = 'xoxb-12345678901-12345678901-abcdefghijklmnopqrstuvwx';
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("Slack Bot Token");
        expect(result[0].match).toBe(
            "xoxb-12345678901-12345678901-abcdefghijklmnopqrstuvwx"
        );
    });

    it("should detect same secret only once", () => {
        const content = `
				const apiKey = 'xoxb-12345678901-12345678901-abcdefghijklmnopqrstuvwx';
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("Slack Bot Token");
    });

    it("should detect API keys with various formats", () => {
        const content = `
				const config = {
					api_key: "abc123def456ghi789jkl",
					apiKey: 'xyz789uvw012mno345pqr',
					api-key = "another-secret-key-value"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(3);
        result.forEach((secret) => {
            expect(secret.type).toBe("API Key");
        });
    });

    it("should detect passwords with various formats", () => {
        const content = `
				const dbConfig = {
					password: "secretpassword123",
					passwd: 'anotherpass456'
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(2);
        expect(result[0].type).toBe("Password");
        expect(result[0].match).toContain('"secretpassword123"');
        expect(result[1].type).toBe("Password");
        expect(result[1].match).toContain("'anotherpass456'");
    });

    it("should detect multiple different secret types in one scan", () => {
        const content = `
				const config = {
					apiKey: "secret--key-123-abcdefgh",
					password: "mypassword123",
					stripeKey: "sk_test_51H8L9fJyKzNmJqS7QkV4Kq3"
				};
				const privateKey = \`-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
-----END RSA PRIVATE KEY-----\`;
			`;
        const result = scan(content);

        expect(result).toHaveLength(4);
        const types = result.map((r) => r.type).sort();
        expect(types).toEqual([
            "API Key",
            "Password",
            "Private Key",
            "Stripe Access Token",
        ]);
    });

    it("should return correct Secret object structure", () => {
        const content = 'const key = "sk_test_51H8L9fJyKzNmJqS7QkV4Kq3";';
        const result = scan(content);

        expect(result).toHaveLength(1);
        const secret = result[0];

        expect(secret.type).toBe("Stripe Access Token");
        expect(typeof secret.pattern).toBe("string");
        expect(typeof secret.match).toBe("string");
    });

    it("should handle multiline content correctly", () => {
        const content = `
				function getConfig() {
					return {
						database: {
							password: "db-secret-123"
						},
						api: {
							api_key: "secret-key-456-abcdefgh"
						}
					};
				}
			`;
        const result = scan(content);

        expect(result).toHaveLength(2);
        expect(result.some((s) => s.type === "Password")).toBe(true);
        expect(result.some((s) => s.type === "API Key")).toBe(true);
    });

    it("should be case insensitive for API keys and passwords", () => {
        const content = `
				const config = {
					API_KEY: "uppercase-key-abcdefghij",
					Password: "mixed-case-something"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(2);
        expect(result.some((s) => s.type === "API Key")).toBe(true);
        expect(result.some((s) => s.type === "Password")).toBe(true);
    });

    it("should ignore placeholder passwords", () => {
        const content = `
				const config = {
					password: "password",
					okta_password: "okta_password"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(0);
    });

    it("should ignore .concat artifacts in passwords", () => {
        const result = scan(
            `"password: ".concat(e instanceof Error?g.message:"?")`
        );
        expect(result).toHaveLength(0);

        const result2 = scan(`"password: ").concat("abc")`);
        expect(result2).toHaveLength(0);
    });

    it("should ignore ,", () => {
        const result = scan(`["password:","email: "]`);
        expect(result).toHaveLength(0);
    });

    it("should still detect real passwords after filtering", () => {
        const content = `
				const config = {
					password: "password",
					real_password: "actualSecret123"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("Password");
        expect(result[0].match).toContain('"actualSecret123"');
    });

    it("should ignore mixed case placeholder passwords", () => {
        const content = `
				const config = {
					PASSWORD: "PASSWORD",
					Password: "Password"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(0);
    });

    it("should ignore placeholder API keys", () => {
        const content = `
                someApiKey: "<place your_api_key here>",
                someOtherApiKey: "MYAPIKEY",
                actualApiKey: 'actualSecret123abcdefgh'
            `;

        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("API Key");
        expect(result[0].match).toBe("actualApiKey: 'actualSecret123abcdefgh'");
    });

    it("should detect AWS access keys", () => {
        const content = `
            apiKey="AKIAAAABBBCCCDDDEEEF",
            dummy="AKIAAAABBBCCCDDDEEEFFFABCABC",
`;
        //second one is too long (before next word boundary)

        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("AWS Access Key");
        expect(result[0].match).toBe("AKIAAAABBBCCCDDDEEEF");
    });

    it("should assign high severity to private keys", () => {
        const content = `
				const privateKey = \`-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
MIIEowIBAAKCAQEA4qiXjy1QfUVmphYeT0QKJ4GV6nN5fD6l8LqNVlJGl2p3K5Hp
-----END RSA PRIVATE KEY-----\`;
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].severity).toBe("high");
    });

    it("should detect JWTs", () => {
        const content = `
            const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
        `;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("JWT");
        expect(result[0].severity).toBe("medium");
        expect(result[0].match).toContain("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9");
    });

    it("should not flag short or incomplete JWT-like strings", () => {
        const content = `const x = "eyJhbGci.eyJzdWI.abc";`; // too short
        const result = scan(content);
        expect(result).toHaveLength(0);
    });

    it("should detect Basic Auth credentials", () => {
        const content = `
            headers["Authorization"] = "Basic dXNlcjpwYXNzd29yZA==";
        `;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].type).toBe("Basic Auth Credentials");
        expect(result[0].severity).toBe("high");
        expect(result[0].match).toContain("Basic dXNlcjpwYXNzd29yZA==");
    });

    it("should not flag Basic Auth realm challenges", () => {
        // WWW-Authenticate challenge — no base64 credentials
        const content = `header = 'Basic realm="My App"';`;
        const result = scan(content);
        expect(result).toHaveLength(0);
    });

    it("should assign medium severity to passwords", () => {
        const content = `
				const dbConfig = {
					password: "secretpassword123"
				};
			`;
        const result = scan(content);

        expect(result).toHaveLength(1);
        expect(result[0].severity).toBe("medium");
    });

    it.each([
        "Passwort",
        "Password:",
        "Password *",
        "Passwords",
        "Wachtwoord",
        "Contraseña",
        String.raw`Contrase\xf1a`,
        String.raw`Contrase\u00F1a`,
        String.raw`Contrase\u{f1}a`,
        "Contrasen\u0303a",
        "Пароль",
        String.raw`has\u0142o`,
        String.raw`\u5bc6\u7801`,
        "パスワードを入力",
        "비밀번호를 입력하세요",
        "Mot de passe",
        "Mot de passe de l'utilisateur",
        String.raw`Mot de passe de l\'utilisateur`,
        "Forgot password?",
        "Passwort eingeben",
        "Введите пароль",
        "Nhập mật khẩu",
    ])("should ignore password label: %s", (value) => {
        expect(scan(`{password:"${value}"}`)).toEqual([]);
    });

    it.each([
        "changeme",
        "hunterhunter",
        "SuperPassword!",
        "password!",
        "password1",
        "Passwort123",
        "my_password_1",
        "P@sswört99",
        String.raw`P@ssw\u00f6rt99`,
        "correct horse battery staple",
        "it's-Secret9",
        String.raw`quote\"Secret9`,
        String.raw`bad\u{ffffff}escape`,
    ])("should still detect weak or unusual password: %s", (value) => {
        const result = scan(`{password:"${value}"}`);

        expect(result).toHaveLength(1);
        expect(result[0].match).toBe(`password:"${value}"`);
    });
});

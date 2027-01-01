import { Link } from 'react-router-dom';
import {APPLICATION_EMAIL, PRIVACY_POLICY_LAST_UPDATED} from "@/utils/constants.ts";

const PrivacyEn = () => {
    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4">
            <div className="max-w-2xl mx-auto">

                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-800">Privacy Policy</h1>
                    <p className="text-sm text-slate-400 mt-1">Last updated: {PRIVACY_POLICY_LAST_UPDATED.en}</p>
                    <p className="text-sm text-slate-500 mt-1">Data Controller: G.K., Athens, Greece</p>
                </div>

                <div className="flex flex-col gap-8">

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">1. Data We Collect</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            When you use Roomies, we collect the following personal data:
                        </p>
                        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li>Email address and username (via Keycloak registration)</li>
                            <li>First name, last name, gender (roommate profile)</li>
                            <li>Phone number (user profile)</li>
                            <li>Usage data: expenses, tasks, messages, ratings, invitations</li>
                            <li>Co-living profile and preferences, if you fill them in: age, smoking, pets, noise level, visitors, preferred roommate gender, whether you are LGBTQ+ friendly, house search criteria (area, rooms, budget)</li>
                            <li>House details and photos you add</li>
                            <li>Technical device information used to send push notifications, if you enable them</li>
                            <li>IP address, used for rate limiting and protection against abuse. For this purpose it is kept only temporarily in memory, removed a few minutes after your last request and not stored in the database. If the limit is exceeded, only part of it is logged</li>
                            {/* Stored by Keycloak as terms_and_conditions (timestamp only, no date of birth) */}
                            <li>Date and time you accepted the Terms of Service and confirmed that you are at least 18 years old (we do not collect your date of birth)</li>
                        </ul>
                        <p className="text-sm text-slate-600 mt-2">
                            The service is intended only for people aged 18 or older. We do not knowingly collect data from minors. If an account is found to belong to a minor, it is deleted together with its data.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">2. Legal Basis (GDPR Art. 6)</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            We process your data based on:
                        </p>
                        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li><strong>Contract performance</strong> - to provide the Roomies service</li>
                            <li><strong>Legitimate interest</strong> - to maintain security and prevent abuse</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">3. How We Use Your Data</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Your data is used exclusively to provide the Roomies service. We do not sell, share or use your data for advertising or profiling purposes.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">4. Data Retention</h2>
                        <ul className="flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li>Active accounts: data is retained for the duration of your use</li>
                            {/* 2 years = RETENTION_YEARS in InactiveUserCleanupScheduler (backend): change both together */}
                            <li>Deactivated accounts: kept closed and permanently deleted after 2 years (automated monthly check)</li>
                            <li>You can deactivate or permanently delete your account from Settings at any time. If you cannot log in, see the <Link to="/delete-account" className="text-indigo-600 hover:underline">account deletion page</Link></li>
                            <li>After permanent deletion, the expenses stay without your name, because your roommates need them for their accounts. The house and its photos stay for as long as other roommates live in it</li>
                            <li>History of administration actions (e.g. an expense deleted by an administrator): kept permanently for security, using only internal numbers, without names, emails or phone numbers</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">5. Your Rights (GDPR)</h2>
                        <p className="text-sm text-slate-600 mb-2">You have the right to:</p>
                        <ul className="flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li>Access your personal data</li>
                            <li>Rectify inaccurate data</li>
                            <li>Request erasure ("right to be forgotten")</li>
                            <li>Data portability</li>
                        </ul>
                        <p className="text-sm text-slate-600 mt-2">
                            To exercise your rights, contact us at: <span className="text-indigo-600">{APPLICATION_EMAIL}</span>
                        </p>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">6. Security</h2>
                        <ul className="flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li>Authentication via Keycloak. Passwords never stored by the application</li>
                            <li>Tokens stored as httpOnly, SameSite=Strict cookies</li>
                            <li>Message content encrypted at rest (AES/GCM)</li>
                            <li>Rate limiting to protect against abuse</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">7. Third Parties (Data Processors)</h2>
                        <ul className="flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li><strong>Keycloak</strong> - identity and access management</li>
                            <li><strong>Railway</strong> - backend and database hosting (EU West region, Amsterdam)</li>
                            <li><strong>Azure Static Web Apps</strong> - frontend hosting</li>
                            <li><strong>Azure Application Insights</strong> - performance and error telemetry (anonymous, cookieless)</li>
                            <li><strong>Sentry (Functional Software Inc.)</strong> - application error tracking
                                (no PII, cookieless). Data hosted in the EU (Frankfurt).
                                Legal basis: legitimate interest (GDPR Art. 6(1)(f)) for service reliability improvements.</li>
                            <li><strong>Umami Cloud</strong> - usage analytics (cookieless, EU data region).
                                For logged-in users, the data is pseudonymised: we link sessions using an internal numeric
                                identifier to improve the service, without sending your name, email or phone number.
                                Legal basis: legitimate interest (GDPR Art. 6(1)(f)).</li>
                            <li><strong>Hetzner</strong> - Keycloak hosting (account sign-in details)</li>
                            <li><strong>Azure Storage</strong> - house photo storage</li>
                            <li><strong>GitHub</strong> - temporary storage of database backups (7 days)</li>
                            <li><strong>Resend</strong> - account emails (e.g. email verification)</li>
                            <li><strong>Google Gemini</strong> - generates the AI house report when you or one of your
                                roommates request it. Amounts, debts and expense and task descriptions are sent, with
                                roommate names replaced by labels. Please avoid personal details in descriptions.</li>
                            <li><strong>Google, Apple, Mozilla, Microsoft</strong> - push notification delivery, depending on
                                your device or browser, if you enable them</li>
                        </ul>
                        <p className="text-sm text-slate-600 mt-2">
                            All your data is stored and processed within the European Union.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">8. Cookies</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            We use strictly necessary cookies only:
                        </p>
                        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-600 list-disc list-inside">
                            <li>Authentication cookies (httpOnly) to keep you signed in</li>
                        </ul>
                        <p className="text-sm text-slate-600 mt-2">
                            We do not use analytics, advertising, or tracking cookies. Performance telemetry operates without cookies.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">9. Contact</h2>
                        <p className="text-sm text-slate-600">
                            For any privacy-related questions or data requests: <span className="text-indigo-600">{APPLICATION_EMAIL}</span>
                        </p>
                    </section>

                </div>
            </div>
        </div>
    );
};

export default PrivacyEn;